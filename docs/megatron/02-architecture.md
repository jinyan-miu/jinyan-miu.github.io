---
title: "从模型结构算出 8B"
summary: "GQA、SwiGLU、RMSNorm 与参数量"
description: "GQA、SwiGLU、RMSNorm 与参数量"
type: knowledge
chapter: 2
topic: Megatron
date: 2026-12-27
cover: midnight
---

贯穿模型采用 32 层 decoder、GQA、SwiGLU 和 RMSNorm。我们从矩阵形状把 N 算到个位。这样才能知道改词表或 KV 头数究竟改变了多少参数，也能解释为什么均分层数并不一定均分显存。

## 固定模型规格

| 记号 | 数值 | 约定 |
|---|---|---|
| L、H | 32、4096 | 层数与隐藏维度 |
| A、K、d | 32、8、128 | 查询头、KV 头、单头维度，A × d = H |
| F | 14336 | 门控前馈的中间宽度 |
| V | 128256 | 已按本例并行要求对齐的词表行数 |
| S | 4096 | 训练序列长度，位置编码使用 RoPE |
| 其他 | 无线性偏置 | 输入与输出权重不共享，每层两个 RMSNorm，末尾再一个 |

读 [Transformer](https://arxiv.org/abs/1706.03762) 把握残差主干，结合 [RMSNorm](https://arxiv.org/abs/1910.07467) 与 [RoFormer](https://arxiv.org/abs/2104.09864) 区分归一化和位置信息。这里采用简化的 pre-norm 算法，先归一化再进子层。RoPE 旋转 Q 和 K 的分量，标准实现不需要逐位置可训练嵌入表。

```text
h = x + Attention(RMSNorm(x))
y = h + W_down [ SiLU(W_gate RMSNorm(h)) ⊙ (W_up RMSNorm(h)) ]
```

上式是算子记法，实际 forward 只需为 MLP 分支算一次归一化。与 [TransformerLayer](https://raw.githubusercontent.com/NVIDIA/Megatron-LM/core_v0.21.0/megatron/core/transformer/transformer_layer.py)、[Attention](https://raw.githubusercontent.com/NVIDIA/Megatron-LM/core_v0.21.0/megatron/core/transformer/attention.py) 和 [MLP](https://raw.githubusercontent.com/NVIDIA/Megatron-LM/core_v0.21.0/megatron/core/transformer/mlp.py) 对照时，注意优化内核可能融合归一化、偏置、门控、残差或 dropout。

## 一层中有哪些矩阵

每个查询头有自己的 Q，每 4 个查询头共享一对 K、V 头。K 和 V 各自产生 8 × 128 = 1024 个特征。输出投影仍然从 H 回到 H。见 [GQA](https://arxiv.org/abs/2305.13245)。

| 部件 | 参数公式 | 本例参数 |
|---|---|---|
| Q、O 两个投影 | 2H² | 33,554,432 |
| K、V 两个投影 | 2HKd | 8,388,608 |
| Attention 小计 | 2H² + 2HKd | 41,943,040 |
| SwiGLU 上投影与门控、下投影 | 3HF | 176,160,768 |
| 两个 RMSNorm | 2H | 8,192 |
| 单层合计 | 前三类相加 | 218,112,000 |

[GLU Variants](https://arxiv.org/abs/2002.05202) 的门控结构需要两条输入投影和一条输出投影。若按普通两矩阵 MLP 算，会少算 HF。把两条输入投影融合成一个算子，只改变存储布局和执行方式。

## 从层扩展到整模

```text
N = L × (2H² + 2HKd + 3HF + 2H) + 2VH + H
  = 32 × 218,112,000 + 2 × 525,336,576 + 4,096
  = 8,030,261,248
```

其中 56.37 亿参数在 MLP。把 K 从 8 改为 32，额外增加 32 × 2 × 4096 × 24 × 128 = 805,306,368 个参数。把 S 从 4096 改为 8192，在其他条件不变时参数量不变，激活量、注意力计算与通信却会改变。

如果共享输入输出权重，独立参数少 525,336,576 个。首尾 PP 阶段仍可能各需物理副本和梯度同步。若词表为并行对齐补了占位行，存储按实际分配行数算，解码和训练还要检查补齐行的语义。

## 自查

假设不做张量切分，展平一条微批的 2 × 4096 个位置，直接存 BF16 全词表 logits。仅这一个张量约 `8192 × 128256 × 2 / 2^30 = 1.957 GiB`。为何训练栈常保留词表分片并在分片上计算交叉熵？[07 张量并行 TP](./07-tensor.md) 给出不收集完整词表也能归一化的方法。
