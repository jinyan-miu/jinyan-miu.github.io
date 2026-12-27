---
title: "KV Cache 到底占多少显存？"
summary: "从张量形状出发，算清层数、序列长度和 KV 头数的影响。"
type: knowledge
topic: 大语言模型
date: 2026-12-15
cover: dusk
---

自回归推理每次生成新 token 时，可以复用之前位置的键和值。这个缓存会随有效上下文变长而增大。

## 数清各个维度

设模型有 $L$ 层，批内 $B$ 条序列，每条长 $T$，每层有 $H_{kv}$ 个键值头，每个头的维度为 $D$。每个元素占 $s$ 字节。假设各层相同、没有共享前缀且保存所有位置，缓存总字节数为

$$
M=2 \times L \times B \times T \times H_{kv} \times D \times s
$$

最前面的 2 对应键和值。对于分组查询注意力，要用键值头的数量。查询头可能更多。

## 一个 512 MiB 的例子

代入 32 层、1 条长度为 4096 的序列、8 个 KV 头、头维度 128 和两字节元素，得到 536,870,912 字节，也就是 512 MiB。

```python
def cache_gib(layers, batch, length, kv_heads, dim, size=2):
    total = 2 * layers * batch * length * kv_heads * dim * size
    return total / (1024 ** 3)

print(cache_gib(32, 1, 4096, 8, 128))  # 0.5
```

## 从理论值到部署值

各请求长度不一致时，把 $B \times T$ 换成各请求实际长度之和。分页分配会有未填满的块，共享前缀能减少重复存储。跨卡切分也可能引入复制，所以总量不能直接当作单卡值。

试试 [KV Cache 估算器](../projects.md#cache)，或对照 [GQA 论文](https://arxiv.org/abs/2305.13245) 和 [PagedAttention 论文](https://arxiv.org/abs/2309.06180)。
