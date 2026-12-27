---
title: "标签、掩码与全局损失"
summary: "因果预测、打包和分布式归一化"
description: "因果预测、打包和分布式归一化"
type: knowledge
chapter: 5
topic: Megatron
date: 2026-12-27
cover: midnight
---

训练损失下降得很快，抽样却只会复制输入。最先检查 labels 是否与输入错开一位。接下来检查 loss_mask 的含义和各卡归一化，因为这两处即使有错，张量形状也可能完全正常。

## 从五个 token 开始

在 [GPTDataset](https://raw.githubusercontent.com/NVIDIA/Megatron-LM/core_v0.21.0/megatron/core/datasets/gpt_dataset.py) 的 add_extra_token_to_sequence 路径中，长度 S+1 的文本分成前 S 个输入和后 S 个标签。最后一格输入用来预测额外的第 S+1 个 token。模型若已接收 shifted labels，就不应再按其他框架的习惯重复移动一次。

```text
原始文本         A   B   E   C   D
输入 tokens      A   B   E   C
标签 labels      B   E   C   D
普通损失权重      1   1   1   1
屏蔽 E 后预测     1   1   0   1
按文档重置位置    0   1   2   0
```

这里 E 是前一文档的终点。若按输入为 E 的位置屏蔽 loss，去掉的是 E→C，B→E 仍可训练。若要避免 C 看见前一文档，还需要注意力边界。重置位置编号本身不会阻断注意力。

| 对象 | 影响什么 | 一条可自动化的断言 |
|---|---|---|
| attention_mask 或分段元数据 | 当前位置能看见的历史 | 若要求隔离，改前一段内容不应改变后一段输出 |
| position_ids | RoPE 等使用的位置 | 新段起点与训练约定一致 |
| loss_mask | 哪些预测目标参与优化 | 有效数等于人工枚举的标签数 |
| labels | 要预测哪个词 | 首尾 token 的手算 NLL 与模型结果一致 |

## 从局部损失追到梯度分母

[losses.py](https://raw.githubusercontent.com/NVIDIA/Megatron-LM/core_v0.21.0/megatron/training/losses.py) 的 language_model_loss 对损失和 mask 展平，返回掩码加权损失和、有效 token 个数及用于报告的统计量。损失函数返回的是和，最终按什么除，要继续跟踪 [流水线调度器](https://raw.githubusercontent.com/NVIDIA/Megatron-LM/core_v0.21.0/megatron/core/pipeline_parallel/schedules.py) 和 [finalize_model_grads](https://raw.githubusercontent.com/NVIDIA/Megatron-LM/core_v0.21.0/megatron/core/distributed/finalize_model_grads.py)。

假设两个微批各有 2 和 8 个有效标签，各自损失和为 2 与 24。先算微批均值再平均得到 2，合并全部有效标签得到 26/10 = 2.6。前者每个微批等权，后者每个标签等权。在等长、无掩码的情况下两者可能碰巧相同。

本标签调度器处理三项返回值时，若 calculate_per_token_loss 关闭，可看到按局部有效数和微批数缩放的分支。开启时要继续追总 token 的累计和收尾缩放。其他路径可能有 CP、旧式两项返回值或辅助目标的额外因子。监控里报告的均值和反向传播的分母应分别核实。

## 写自定义 loss 时的检查顺序

1. 选择两条有效长度不同的序列，关闭随机 dropout 和不必要的融合。先在单进程得到总损失、有效数和某一参数梯度。
2. 把相同数据拆成两个微批。保持目标不变，比较累积后的梯度。若有固定倍数偏差，核对框架是否已除以 m。
3. 再拆成两个 DP 副本。若底层梯度取平均而目标按全局有效数 N 归一，数学上可令每副本反传 D × 局部损失和 / N。若框架已有缩放，不要再乘一次 D。
4. 加回 CP 和打包。有效位置在 CP 上各算一次，TP 同伴上的相同标签不得重复计。局部全掩码仍要参加必要的通信。全局全掩码时所有 rank 一致决定怎么处理，避免无监督信号却照常推进优化器状态。

[Bridge Packed Sequences](https://docs.nvidia.com/nemo/megatron-bridge/latest/training/packed-sequences.html) 讨论把多条短样本拼成一个长输入。只拼 token 仍可能引入错误的跨样本依赖。记录每段起点、段长、累计长度、原始样本 ID 与回答区间，比较打包和逐条计算的结果。

## 自查

把 padding token 的 ID 设成 EOS 后，是否能用 `labels != eos_id` 构造所有有效掩码？不能。这样会连真正要学习的结束动作一起去掉。应根据真实长度和段边界判断。
