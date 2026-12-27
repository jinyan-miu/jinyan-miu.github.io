---
title: "数据并行与分布式优化器"
summary: "DDP、分桶、分片、FSDP 和重叠"
description: "DDP、分桶、分片、FSDP 和重叠"
type: knowledge
chapter: 10
topic: Megatron
date: 2026-12-27
cover: alpine
---

同一张卡在反向结束时有本地梯度，其他 DP 副本也有对应梯度。大家都需要下一步使用的参数，却不必都保存每个参数的 Adam 状态。理解这点，就能把梯度归约、参数收集和优化器分片串起来。

## 先读通信操作的语义

| 操作 | 输入到输出 | 常见用途 |
|---|---|---|
| All-reduce | 各卡同形输入 → 每卡完整归约结果 | 传统复制式 DDP |
| Reduce-scatter | 归约后每卡只留一段 | 各自更新所负责参数 |
| All-gather | 不同分片 → 每卡拼出完整集合 | 更新后还原下一次前向所需参数 |
| All-to-all | 每卡发不同块给各目标并收回对应块 | 专家分发、部分长序列布局 |

语义见 [NCCL 集合通信](https://docs.nvidia.com/deeplearning/nccl/user-guide/docs/usage/collectives.html)。同一个 SUM all-reduce 在数学上可分解为相应的 reduce-scatter 和 all-gather。优化器分片在这两者中间插入了更新，所以前半段运的是梯度，后半段运的是新参数，二者 dtype 可以不同。

## 经典分布式优化器怎样省显存

用 [分布式优化器](https://docs.nvidia.com/megatron/dist-optimizer) 给出的 BF16 模型参数、FP32 主梯度、FP32 主参数和 Adam 状态作账。d_opt 是实际优化器分片组大小。只算模型状态，暂不含激活、通信临时区、padding 和其他复制参数。

| 状态 | 普通复制，每参数字节 | 经典分布式优化器 |
|---|---|---|
| BF16 模型权重 | 2 | 2 |
| FP32 主梯度缓冲 | 4 | 4 |
| FP32 主权重 | 4 | 4/d_opt |
| FP32 Adam 两个矩 | 8 | 8/d_opt |
| 合计 | 18 | 6 + 12/d_opt |

贯穿模型按 TP×PP 理想平均，每卡对应约 1,003,782,656 个参数。完全复制状态约 16.83 GiB，d_opt=4 时约 8.41 GiB，d_opt=8 时约 7.01 GiB。CP 参与权重梯度合组时，普通布局可达到 8 路。若启用多个分布式优化器实例、专家组、不同 dtype 或更深分片，按实际分片组重新计算。

经典路径仍保存供前向使用的本地模型分片。[Megatron-FSDP](https://docs.nvidia.com/megatron/megatron-fsdp) 中进一步分片参数的策略会在计算前按需收集，引入另一个显存和通信权衡。[ZeRO](https://arxiv.org/abs/1910.02054) 是理解分片层次的背景。不要把三者的字节公式互换。

## 为什么梯度要分桶

假设 1000 个小张量分别启动一次通信，启动延迟可能比传输本身更贵。把若干参数的梯度放进同一个连续 bucket，桶内反向就绪后发起归约，可以用后续层的反向计算覆盖它。桶太大则等最后一个梯度很久，太小则启动频繁。

在 [Megatron DDP](https://raw.githubusercontent.com/NVIDIA/Megatron-LM/core_v0.21.0/megatron/core/distributed/distributed_data_parallel.py) 搜 finish_grad_sync，在 [DDP 配置](https://raw.githubusercontent.com/NVIDIA/Megatron-LM/core_v0.21.0/megatron/core/distributed/distributed_data_parallel_config.py) 查 overlap_grad_reduce 和 overlap_param_gather，配合 [DistributedOptimizer](https://raw.githubusercontent.com/NVIDIA/Megatron-LM/core_v0.21.0/megatron/core/optimizer/distrib_optimizer.py) 看梯度分片怎样对应到主参数。启用重叠后，前向访问参数前必须确保所需收集已完成。通信和 GEMM 同时出现不等于免费，可能争用显存带宽或执行资源。

## 一步更新的验收点

- 开始前清空本地累积缓冲和优化器梯度，确认上一步通信不再占用待复用空间。
- 前 m−1 个微批通常以本地累积为主。最后一个微批启动或完成必要归约。实际同步点受流水线与重叠策略影响。
- [finalize_model_grads](https://raw.githubusercontent.com/NVIDIA/Megatron-LM/core_v0.21.0/megatron/core/distributed/finalize_model_grads.py) 处理数据并行收尾、部分复制参数梯度和可选 token 缩放。检查共享嵌入、归一化权重是否按正确的组处理。
- 更新分片后收集参数。用固定输入校验同一模型副本的输出，核对全局梯度范数是否错误重复计算了复制参数。

## 自查

把 d_opt 从 8 加到 16，模型状态会再减半吗？按上述公式从每参数 7.5 B 降到 6.75 B，仅减少 10%。常驻部分决定了继续扩大分片组的收益上限。
