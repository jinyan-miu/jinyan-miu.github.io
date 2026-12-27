---
title: "激活与显存峰值"
summary: "重计算、卸载和阶段容量核算"
description: "重计算、卸载和阶段容量核算"
type: knowledge
chapter: 12
topic: Megatron
date: 2026-12-27
cover: dusk
---

上篇算出每卡约 7.01 GiB 的模型状态。即使显卡容量很大，长上下文、流水线在途激活、临时聚集或首次编译仍可能成为峰值。容量规划需要在同一时刻加总各项，再对时间取最大。

## 先算单个张量

在 S=4096、b=2、H=4096 时，一个完整 BF16 隐藏状态占 64 MiB。C=2 后每个 CP rank 约 32 MiB，若该位置还按 T=4 的 SP 切分，则只留 8 MiB。

注意力若显式物化 [b,A,S,S] 的 BF16 矩阵，单层全量即 2 × 32 × 4096² × 2 B = 2 GiB。按 TP 切头、CP 切查询会改变局部形状。FlashAttention 等实现避免保留完整分数矩阵，实际保存的统计量与中间值要看后端。不能把这里的 2 GiB 直接乘 L 当作真实峰值。

## 哪些激活活得最久

训练前向需为反向保存输入或中间值。假设只保留每层一个 8 MiB 的检查点张量，每段 16 层，某时刻有 2 个尚未反向的微批，那么这一部分为 8 × 16 × 2 = 256 MiB。这里没有算 QKV、门控张量、归一化统计、通信缓冲等。它是一项可检验的子预算。

m=32 不代表任何时刻都保存 32 份激活。1F1B 中不同阶段的在途数不同，首段通常比末段要早开始、等更久。若改为交错调度，还要按物理进程中同时驻留的虚拟块统计。

## 三种降低激活峰值的方法

| 方法 | 改变的量 | 代价与验收 |
|---|---|---|
| 降低 b，增加 m | 每个微批的激活 | 保持 B 不变，看 GEMM 效率与气泡 |
| 选择性或整段重计算 | 少留中间结果，反向时重跑部分前向 | 多做计算，检查 dropout 的 RNG 是否一致 |
| 激活卸载 | 暂时把部分张量移至主机 | 消耗主机内存与互联带宽，检查预取是否及时 |

[TransformerBlock](https://raw.githubusercontent.com/NVIDIA/Megatron-LM/core_v0.21.0/megatron/core/transformer/transformer_block.py) 中可搜索 recompute_granularity。selective 和 full 代表不同保存边界，能指定的子模块以该版本后端为准。[激活卸载](https://docs.nvidia.com/megatron/fine-grained-activation-offloading) 提供更细粒度的卸载思路。已经启用融合注意力的任务，重算注意力所能额外省下的空间可能小于预期。每次只改一项，记录峰值变化和步时变化。

## 给真实作业加观测点

```python
# 诊断窗口示意。同步会改变重叠行为，稳定测吞吐时移除逐阶段同步
import torch
torch.cuda.synchronize()
torch.cuda.reset_peak_memory_stats()
run_one_window()
torch.cuda.synchronize()
gib = 2 ** 30
print(torch.cuda.max_memory_allocated() / gib,
      torch.cuda.max_memory_reserved() / gib)
```

[CUDA 语义](https://docs.pytorch.org/docs/2.8/notes/cuda.html) 区分分配器已分配和保留的内存。reserved 包含已分配部分，二者不能相加。设备级读数还可能包含通信库或外部算子分配。同步采样要覆盖所有关键 rank，尤其是首段和末段。把稳定步的峰值与第一次创建优化器状态、保存和恢复的峰值分列。

## 拿到 OOM 日志后的判断

初始化失败先看模型是否在切分前就整体上卡。前向末端失败看词表 logits、长度和 attention 后端。反向失败看保存的中间张量、梯度缓冲和通信并发。首次更新失败看 Adam 状态与梯度范数工作区。只在保存时失败则查是否错误地合并了所有分片。

## 自查

两条时间线一条显示最大激活 13 GiB，另一条显示最大临时张量 9 GiB。能否直接认定这两项峰值是 22 GiB？只有峰值同一时刻发生才成立。拿不到同时刻明细时，可把 22 GiB 写作保守上界，并注明未知的重叠程度。
