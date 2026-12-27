---
title: "张量并行 TP"
summary: "矩阵切分、反向通信与词表交叉熵"
description: "矩阵切分、反向通信与词表交叉熵"
type: knowledge
chapter: 7
topic: Megatron
date: 2026-12-27
cover: alpine
---

张量并行的关键问题是，计算完一半矩阵后，下一步能否直接使用局部结果？如果可以，就把通信推迟到数学上必须合并的位置。先读 [Megatron-LM](https://arxiv.org/abs/1909.08053) 的两层 MLP，再读 [TP 线性层](https://raw.githubusercontent.com/NVIDIA/Megatron-LM/core_v0.21.0/megatron/core/tensor_parallel/layers.py) 的 ColumnParallelLinear 和 RowParallelLinear。

## 从最小矩阵推导

本文按 `Y = XW` 书写，W 形状为 [输入,输出]。PyTorch Linear 常把权重存成 [输出,输入]，看实际切分轴前先确认转置约定。

- **列切**。W 按输出维拆成 [W₀,W₁]，两个 rank 都有 X，各算 XWᵢ，得到输出特征的不同部分。若下一步接受分片，无需立即拼接。
- **行切**。W 按输入维上下切，X 也按特征切成 X₀ 和 X₁。每个 rank 算出同形状的局部贡献，Y = X₀W₀ + X₁W₁。需要求和，不能简单拼接。

假定局部隐藏特征分别为 [2,3] 和 [4,5]，对应下投影列向量分别为 [1,2] 和 [3,4]。局部结果是 8、32，合并得到 40。若输出偏置为 1，正确结果为 41。各 rank 提前各加一次偏置再求和会得到 42。

## 一层 8B 模型的局部形状

先只看 T=4，不切上下文，记展平后 token 行数为 M。开启 GQA，门控 MLP。这里列的是数学输出宽度。具体融合顺序和物理存储要回到实现。

| 算子 | 全局输出宽度 | 每个 TP rank | 合并方式 |
|---|---|---|---|
| QKV 列切 | 4096+1024+1024=6144 | 1536，含 8 个 Q 头、各 2 个 K/V 头 | 本地计算所分的头 |
| Attention 输出行切 | 4096 | 输入 1024，输出贡献 4096 | 求和或分散归约 |
| Gate 与 Up 列切 | 28672 | 两份 3584，配对计算门控 | 保持分片 |
| Down 行切 | 4096 | 输入 3584，输出贡献 4096 | 求和或分散归约 |
| 词表输出列切 | 128256 | 32064 | 分布式交叉熵可保留分片 |

**门控配对是容易漏掉的细节**。把全部 gate 行和全部 up 行简单拼起来再连续等分，可能让一个 rank 只拿到 gate。需要按目标布局把相同中间特征的两条投影放在一起。GQA 也要核验 query group 内 Q/K/V 顺序。

## 反向通信为什么出现在另一处

列切前向每个 rank 只产生局部特征。反向对共享输入的梯度是 `Σ dYᵢ Wᵢᵀ`，需要汇总各分支的贡献。行切前向汇总局部输出后，反向可由共同的上游梯度在每个 rank 计算其对应输入分片。[TP 通信映射](https://raw.githubusercontent.com/NVIDIA/Megatron-LM/core_v0.21.0/megatron/core/tensor_parallel/mappings.py) 把复制、归约、分散和收集封装成带反向语义的算子。不能看到前向 all-reduce 就机械地在反向再加一次。

在经典未开 SP 的两投影组合中，通常可以把每个注意力或 MLP 子层理解为前向一次输出求和、反向一次输入梯度求和。融合、重算、额外投影和不同执行后端会改变 trace 里看到的具体次数。

## 不拼词表也能算交叉熵

若各 rank 持有局部 logits zᵢ，真实词 y 只落在一个分片中。按 token 先跨 rank 取全局最大值 a，再求局部指数和并全局求和。持有 y 的 rank 取出目标 logit，其他 rank 提供零，合并得到 z_y。

```text
a = max_i max_j z_ij
s = sum_i sum_j exp(z_ij − a)
NLL = log(s) + a − z_y
```

例如 logits=[0,0,0,0]，正确损失为 log(4)，两个分片各自做 softmax 会错算成 log(2)。反向每个分片只需自己的概率减本地目标指示值。固定标签的 [旧交叉熵入口](https://raw.githubusercontent.com/NVIDIA/Megatron-LM/core_v0.21.0/megatron/core/tensor_parallel/cross_entropy.py) 是兼容入口，指向 `megatron.core.ops.loss.cross_entropy`。融合路径还需检查实际后端。

## 自查

有人建议每次列并行后都 all-gather，保证下一层输入完整。若逐元素激活和后续行并行已经接受切片，这个收集会增加带宽与显存，随后可能又被切开。先列出消费者所需的布局，再决定是否通信。
