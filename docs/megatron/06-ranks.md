---
title: "进程组和物理拓扑"
summary: "从 rank 37 反推 64 卡的通信伙伴"
description: "从 rank 37 反推 64 卡的通信伙伴"
type: knowledge
chapter: 6
topic: Megatron
date: 2026-12-27
cover: alpine
---

如果 rank 37 打印了一次 all-reduce，就能知道它在和谁通信吗？同一个进程同时属于多个组，必须先知道这次调用传入的 group。我们从一个可以手算的布局开始。

## 规定进程顺序

常规稠密例子 W=64，T=4、C=2、D=4、P=2，无额外并行轴、rank offset 或自定义布局。按 [parallel_state.py](https://raw.githubusercontent.com/NVIDIA/Megatron-LM/core_v0.21.0/megatron/core/parallel_state.py) 的一种标准顺序 tp-cp-ep-dp-pp，稠密 token 布局中 ep 取 1。最左侧维度变化最快。坐标从 0 开始。

```text
rank = t + T × (c + C × (d + D × p))
     = t + 4c + 8d + 32p
t = rank mod 4
c = floor(rank/4) mod 2
d = floor(rank/8) mod 4
p = floor(rank/32)
```

代入 37 得 t=1、c=1、d=0、p=1。求某个组只需固定其余坐标，让目标轴从 0 走到上限。下面的列表以成员集合为主，真实通信中的排列顺序以框架构组为准。

| 组 | 成员 | 在做什么 |
|---|---|---|
| TP | 36、37、38、39 | 计算同一层的不同矩阵块 |
| CP | 33、37 | 协作处理不同上下文位置 |
| DP | 37、45、53、61 | 同一模型分片处理不同样本 |
| PP | 5、37 | 相邻模型段传隐藏状态和激活梯度 |
| DP 与 CP 合组 | 33、37、41、45、49、53、57、61 | 聚合同一稠密参数片的梯度贡献 |

注意最后一行。CP 同伴只持有部分位置，对同一参数的梯度贡献不同。合组有 8 个 rank，独立样本副本仍只有 4 个。计算批量的 D 和计算优化器分片的实际组大小 d_opt 可能不同。

## 放到 8 台机器

假设每台 8 卡，global rank 连续映射，每台一个节点。rank 37 位于从 0 数的第 4 台机器，local rank=5。其 TP 和 CP 同伴都在该节点，PP 同伴 5 在节点 0，DP 同伴位于节点 4 至 7。若节点内部互联更快，这种布局能把高频层内通信留在节点内。跨机 DP 梯度与 PP 收发仍会竞争网卡。

```text
PP 段 0    节点 0       节点 1       节点 2       节点 3
           0..7         8..15        16..23       24..31
              ↓            ↓            ↓            ↓
PP 段 1    节点 4       节点 5       节点 6       节点 7
           32..39       40..47       48..55       56..63
同一列内是同一个数据副本的两段，节点内部是 TP × CP
```

这张图是一种可验证的映射。多机启动器可能重新排序设备，容器中的 CUDA 序号也未必等于物理插槽号。启动时打印 hostname、global rank、local rank、可见 GPU 标识和实际进程组成员，再用物理拓扑图核对。

## 从源码取证

在 [parallel_state.py](https://raw.githubusercontent.com/NVIDIA/Megatron-LM/core_v0.21.0/megatron/core/parallel_state.py) 搜索 RankGenerator、token_rank_generator 和 expert_decoder_rank_generator。前者负责组合坐标，后两者解释稠密和专家的不同视图。显式使用 [ProcessGroupCollection](https://raw.githubusercontent.com/NVIDIA/Megatron-LM/core_v0.21.0/megatron/core/process_groups_config.py) 的新路径会把进程组随组件传入。阅读 [进程组接口迁移](https://docs.nvidia.com/megatron/parallel-state-deprecation) 时，重点找当前组件实际使用的成员，避免仅从某个全局 getter 猜测。

```python
# 进程组已经由训练器构建时，使用真实传入的 group 对象
import torch.distributed as dist

def audit_group(name, group):
    members = dist.get_process_group_ranks(group)
    return name, dist.get_rank(), dist.get_rank(group), members
```

仅在该组成员上执行，记录局部 rank 和全局 rank。若某个可选 group 为 None，先跳过或按该 API 的默认组语义解释。参见 [PyTorch Distributed](https://docs.pytorch.org/docs/2.8/distributed.html)。

## 自查

把每台卡数从 8 变为 4，总卡数与 rank 顺序保持不变。rank 33 和 37 分别落在哪？它们位于节点 8 与 9，CP 跨机了。相同并行数字可能产生完全不同的带宽需求。
