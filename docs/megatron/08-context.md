---
title: "序列与上下文并行"
summary: "SP、CP、长序列和分块注意力"
description: "SP、CP、长序列和分块注意力"
type: knowledge
chapter: 8
topic: Megatron
date: 2026-12-27
cover: alpine
---

SP 和 CP 都会让某些张量的序列维变短，二者解决的瓶颈不同。判断一项优化是哪类，可以问一个具体问题。一个注意力头在算 QKᵀ 时，是否还需要跨另一组 rank 才能看全上下文？

## SP 复用 TP 组

在经典 Megatron TP 实现里，一些 dropout、残差和归一化区域的激活会在 TP 组内复制。[Reducing Activation Recomputation](https://arxiv.org/abs/2205.05198) 讨论把这些区域沿序列切开保存。在需要完整局部上下文做列并行投影前 all-gather，行并行输出则用 reduce-scatter 得到下一份序列片。

```text
分片残差 → 本地归一化 → TP all-gather
  → 列切 QKV 或 Gate/Up → 局部计算 → 行切投影
  → TP reduce-scatter → 分片残差
```

SP 使用现有 TP 组，世界大小公式里没有额外的 SP 倍数。它使部分激活缩小，不能将所有激活统统除以 T。访问不同位置的复制参数也必须在正确的组上汇总梯度，例如某些归一化权重。见 [finalize_model_grads](https://raw.githubusercontent.com/NVIDIA/Megatron-LM/core_v0.21.0/megatron/core/distributed/finalize_model_grads.py)。

## CP 拆开完整上下文

CP 让多个 rank 协作计算同一条序列的注意力。每个 rank 拥有一部分查询，但因果可见范围可能延伸到其他 rank。常见方案让 KV 分块轮转、收集 KV，或者在序列与头布局之间做 all-to-all。比较不同方案时关注 KV 头数、可用内存、通信延迟与实现对掩码的支持。[并行策略指南](https://docs.nvidia.com/megatron/parallelism-guide) 和 [DeepSpeed-Ulysses](https://arxiv.org/abs/2309.14509) 适合对照。

为什么不能直接把前半段给 rank 0，后半段给 rank 1，然后独立做两个因果注意力？后半段看不见前半段，模型目标已经变化。即便通信补齐了上下文，后半段仍有更多合法注意力对。

## 用 8 个位置算因果负载均衡

位置从 0 到 7，每行合法的 key 数量依次为 1 至 8。两张卡连续均分，工作量分别约 1+2+3+4=10 与 5+6+7+8=26。若切为四个等长块，并让每个 rank 各取一头一尾，则为下表。

| CP rank | 分到的块 | 原始位置 | 合法注意力对 |
|---|---|---|---|
| 0 | 0 和 3 | 0、1、6、7 | 1+2+7+8=18 |
| 1 | 1 和 2 | 2、3、4、5 | 3+4+5+6=18 |

在 [Core 工具函数](https://raw.githubusercontent.com/NVIDIA/Megatron-LM/core_v0.21.0/megatron/core/utils.py) 搜 `_get_batch_on_this_cp_rank_per_sequence_balancing`。该路径按 2C 块分配首尾组合，需要对应长度能进行等分。变长或 packed 路径可能使用不同元数据。位置 ID、标签和掩码也必须按照同一映射切分。

## TP 与 CP 同时存在时追一次形状

按 [序列,微批,隐藏] 表示布局。S=4096、b=2、H=4096、C=2、T=4。单个 CP rank 对应 2048 个位置，启用 SP 后某段残差局部形状为 [512,2,4096]，BF16 约 8 MiB。TP 收集后是 [2048,2,4096]，约 32 MiB。列切 QKV 输出 [2048,2,1536]，约 12 MiB。注意使用 CP 时的“收集完成”指本 CP 持有的位置。

## FlashAttention 与长序列的边界

[FlashAttention](https://arxiv.org/abs/2205.14135) 用分块和在线 softmax 减少高带宽显存读写，避免把整张注意力分数矩阵持久写回。全量稠密注意力的理论算术工作量仍随序列长度平方增长。若 S 翻倍而每步 token 固定，序列数减半，整步的注意力二次项仍大约翻倍。

## 自查

T=4，C=2，开启 SP 后是不是又多了 4 倍样本？没有。SP 只改变特定区域的驻留布局，CP 在同一条样本内分担工作，独立样本副本数仍为 D。
