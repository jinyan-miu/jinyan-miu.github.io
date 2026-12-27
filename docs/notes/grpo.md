---
title: "GRPO 的组内优势怎么算"
summary: "同一道题的四条回答，怎样变成有方向的训练信号？"
type: knowledge
topic: 强化学习
date: 2026-12-08
cover: dusk
---

[DeepSeekMath 论文第 4 节](https://arxiv.org/abs/2402.03300) 介绍了 GRPO。这里单独拆出结果监督下的组内相对奖励，暂时不考虑裁剪、长度归一化与 KL 正则。

## 只比较同一道题

假设四条回答的奖励依次为 0、1、1、2。平均奖励为 1。按总体标准差计算，标准差是 $\sqrt{0.5}$。把奖励减去均值、再除以标准差，得到

$$
(-\sqrt{2},\ 0,\ 0,\ \sqrt{2})
$$

这组信号只说明每条回答相对本组平均表现的好坏。换一道题后，同样得 1 分也可能有正优势或负优势。

## 四条回答全对怎么办

如果四条回答都得 1 分，组内标准差是 0，直接相除会产生无效值。一个简单的教学实现是给这样的组返回全零相对优势。

```python
from statistics import mean, pstdev

def relative(rewards):
    mu, sd = mean(rewards), pstdev(rewards)
    return [(x - mu) / sd if sd else 0.0 for x in rewards]
```

这里选择了总体标准差。和其它实现对照时，要确认标准差的分母、稳定项和掩码规则。组内信号为零也不代表训练的其它损失项都为零。

接下来可读 [PPO 的裁剪目标](./ppo.md)。
