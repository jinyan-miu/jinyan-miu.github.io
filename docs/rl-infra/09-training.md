---
title: "训练并行与显存预算"
summary: "FSDP、Megatron、MoE 与通信"
description: "FSDP、Megatron、MoE 与通信"
type: knowledge
chapter: 9
topic: RL Infra
date: 2026-12-27
cover: terminal
---

一台 8 卡机器能否训 7B？先问每张卡在最忙的瞬间同时持有什么。常驻模型、临时完整参数、梯度、优化器、激活、通信区和推理缓存都可能出现在不同时间。

## 写一份可推翻的显存账单

假设 70 亿个可训练参数，BF16 权重 2 B、BF16 梯度 2 B、FP32 主权重 4 B、Adam 一阶和二阶状态各 4 B。模型状态合计 16 B/参数，即 112 GB，约 104.31 GiB。若没有独立主权重、梯度是 FP32、优化器低精度或使用 offload，必须按实际张量重填。GB 用 10^9，GiB 用 2^30。

| 8 路数据并行，理想稳态 | 每参数每卡字节 | 7B 每卡 |
|---|---|---|
| 完整复制 | 16 | 104.31 GiB |
| 仅分优化器及主权重 | 4 + 12/8 | 35.86 GiB |
| 再分梯度 | 2 + 14/8 | 24.45 GiB |
| 三类全分 | 16/8 | 13.04 GiB |

这是按 [ZeRO](https://arxiv.org/abs/1910.02054) 的分片思路建立的简化账单。最后一行仅表示状态下界，单层参数 all-gather、预取重叠、激活、参考模型与临时缓冲都没算。FSDP2 可按模块安排前向前聚集，前向后是否再分片影响驻留和反向前的通信。查 [PyTorch 2.8 · FSDP2](https://docs.pytorch.org/docs/2.8/distributed.fsdp.fully_shard.html) 并在真实 trace 中验证。

## 并行维度解决不同问题

| 维度 | 切分对象 | 代表通信 | 主要限制 |
|---|---|---|---|
| DP | 样本 | 梯度 all-reduce 或分片归约 | 负载不均，副本状态 |
| TP | 层内矩阵、注意力头等 | 层内 all-reduce、all-gather | 高频通信与维度整除 |
| PP | 层段 | 相邻阶段激活与梯度 | 微批数量、流水线空泡 |
| CP | 上下文位置 | 交换或收集注意力所需 KV | 长序列通信代价 |
| EP | MoE 专家 | 分发与合并常用 all-to-all | 路由倾斜、跨节点带宽 |

经典无交叠维度的稠密模型示例，16 卡取 TP=4、PP=2、CP=1，得到 DP=2。每个副本每微批 2 条，累积 8 次，逻辑全局批为 2 × 2 × 8 = 32 条。TP 和 PP 共同计算同一样本，不能再乘进样本数。EP 与其他并行组可能复用 rank，按实际进程组核查，见 [Megatron 并行指南](https://docs.nvidia.com/megatron/parallelism-guide)。

流水线用简化等时模型估算，p 段、m 个微批，一次前向流水的有效比例约 m/(m+p−1)。p=4，m=4 时约 57%，m=16 时约 84%。训练实际受前反向调度、阶段不均与重叠影响。增加微批数会改变调度开销与激活峰值。

## 看懂 trace 上的通信

[NCCL 集合通信](https://docs.nvidia.com/deeplearning/nccl/user-guide/docs/usage/collectives.html) 描述各集合操作的语义。all-reduce 把各卡输入归约并给所有卡结果。reduce-scatter 各取一段归约结果。all-gather 拼回各自持有的分片。若某个 rank 比其他人晚 200 ms 到达集合通信，别的 rank 多出的等待也会显示在通信时间里。先对齐各卡前一个 kernel 结束时间，再怀疑网络。

MoE 要同时记录每层每专家 token 数、最大值与均值之比、丢弃或填充比例、跨机字节数。仅看总 token 数看不出热点。若训练与推理选路不同，除吞吐外还会影响概率一致性，参阅 [MoE 训练与推理路由对齐](https://arxiv.org/abs/2510.11370)。

## 逐项处理 OOM

1. 在加载、首次前向、反向、首次 optimizer.step、权重同步和推理唤醒分别记录 allocated、reserved、设备总占用。第一次更新可能才创建优化器状态。
2. 激活主导时，先降每卡微批 token 上限、长度分桶和激活重计算，重新调累积以保持全局批。注意最长单条仍须装得下。
3. 常驻状态主导时，比较全分片、CPU offload 和 [LoRA](https://arxiv.org/abs/2106.09685)。LoRA 减少可训练状态，基础权重与激活仍需预算。测量 offload 的主机内存和传输。
4. 同步阶段超限时，按层或按桶转换参数，检查是否意外聚集整模型。不要把训练微批调小当成同步峰值的通用解法。

## 自查

理想全分片 13.04 GiB，加一份未分片 BF16 7B 参考权重约 13.04 GiB，再加 16 GiB KV，若同时存在已约 42.08 GiB。若推理休眠后 KV 已释放，应按时间取峰值，不能将不同时段的峰值简单相加。
