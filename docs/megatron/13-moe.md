---
title: "MoE 与专家并行"
summary: "路由、派发、专家计算与负载倾斜"
description: "路由、派发、专家计算与负载倾斜"
type: knowledge
chapter: 13
topic: Megatron
date: 2026-12-27
cover: dusk
---

把稠密 MLP 换成 64 个专家，每个 token 选两个。每次只计算少数专家，参数容量仍显著增长。MoE 的三个独立问题是权重放在哪里、token 发给谁、最慢专家何时做完。

## 跟踪一批 token

输入隐藏状态先经过 router，得到专家分数并选择 top-k。之后按目标专家重排和分发，专家做局部 MLP，再将结果逆向传回并恢复原始 token 顺序，按路由权重组合。反向也需要对应的分发与还原。参见 [MoE Router](https://raw.githubusercontent.com/NVIDIA/Megatron-LM/core_v0.21.0/megatron/core/transformer/moe/router.py)、[Token Dispatcher](https://raw.githubusercontent.com/NVIDIA/Megatron-LM/core_v0.21.0/megatron/core/transformer/moe/token_dispatcher.py)、[MoELayer](https://raw.githubusercontent.com/NVIDIA/Megatron-LM/core_v0.21.0/megatron/core/transformer/moe/moe_layer.py)。

```text
原位置 → 路由索引与门控权重 → 按目标分桶 → 跨 rank 分发
   ↑                                             ↓
加权合并 ← 恢复原位置 ← 回传专家输出 ← 本地专家或分组 GEMM
```

若某个 token 选专家 1 和 5，权重为 0.7 和 0.3，两者输出分别为 [2,0]、[0,4]，合并结果应为 [1.4,1.2]。先用这个小例子验证输出逆排列，再检查打散和跨卡。真实路由可能有不同归一化策略和共享专家。

## 两套进程网格

稠密注意力和专家计算可以在同一组物理进程上使用不同并行维度。限定规则布局、无额外 remat 轴，从 [parallel_state.py](https://raw.githubusercontent.com/NVIDIA/Megatron-LM/core_v0.21.0/megatron/core/parallel_state.py) 的 expert_tensor_model_pipeline_parallel_size 可以得到下表。

| 视图 | 分解 | 本例 |
|---|---|---|
| 稠密 | W = T × C × D × P | 4 × 2 × 4 × 2 = 64 |
| 专家 | W = ETP × EP × EDP × P | 2 × 8 × 2 × 2 = 64 |

ETP 是单个专家的张量并行度，EP 划分专家集合，EDP 是同一专家分片的副本数。64 个专家均分到 EP=8 的组时，每个 EP 坐标负责 8 个专家，每个专家内部再由 2 个 ETP rank 协作。数据全局批量仍根据稠密视图的独立样本副本计算。两个视图分别整除只是初筛，还需验证 PP 对齐、具体后端及 TP 联合 EP 时的 SP 要求。

## 负载不均能吃掉多少速度

假设进入一个路由域的有效 token 为 8192，top-k=2，共 16384 个专家分配，平均每专家 256 个。若最忙的专家收到 480 个，其 max/mean 为 1.875。整体 token 数没变，最慢 rank 却可能决定全层步时。

简化容量策略取 `ceil(容量因子 × 分配数 / 专家数)`。容量因子 1.25 时为 320。最忙专家会产生 160 个超出容量的分配，处理可能包括丢弃、改派或其他策略。无丢弃实现则常需为动态分布承担通信和峰值内存。真实实现还涉及对齐、作用域和共享专家，见 [MoE 指南](https://docs.nvidia.com/megatron/moe) 与 [Switch Transformers](https://arxiv.org/abs/2101.03961)。

## 该采集什么

- 每层、每专家的实际 token 数，路由前和丢弃后分开。报告空专家数、最大值与均值比、路由熵和跨步稳定性。
- 分开记录 permute、dispatch、专家 GEMM、combine 和 inverse permute。若 GEMM 变快而跨节点派发更慢，总步时可能没有改善。
- 记录主损失、均衡辅助损失及系数，防止误把辅助项变化看成语言能力改善。
- 比较激活参数与常驻参数。估算训练计算量时按实际所选专家计，估算权重和优化器容量时要包含未被当步选择的专家。

## 自查

专家总负载恰好均匀，是否意味着网络也均衡？不一定。若一个节点的 token 集中发给远端同一节点，跨机链路仍可能拥塞。按源节点到目的节点记录字节矩阵，再决定是否调整专家布局。
