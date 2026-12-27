---
title: "流水线并行 PP"
summary: "1F1B、虚拟流水线和气泡"
description: "1F1B、虚拟流水线和气泡"
type: knowledge
chapter: 9
topic: Megatron
date: 2026-12-27
cover: alpine
---

把 32 层分成两段，为什么不让第 0 段一次算完全部 256 条，再交给第 1 段？那样另一段会长时间空闲。流水线把全局批切成微批，让不同设备在同一时刻处理不同样本的不同层段。

## 从最小时间线看 1F1B

P=2、m=3，假设每次前向和反向各占 1 格，通信和更新耗时先忽略。F0 表示当前段对微批 0 的前向，B0 是对同一微批的反向。一种同步 1F1B 排列如下。

```text
时隙        1    2    3    4    5    6    7    8
段 0       F0   F1    ·   B0   F2   B1    ·   B2
段 1        ·   F0   B0   F1   B1   F2   B2    ·
```

沿着微批 0 看，F0 必须先过段 0 再过段 1，梯度反向返回。段 0 在等第一个 B0 之前可以提前为微批 1 计算。流水线预热、稳态交替、排空三个阶段分别解决“填入工作”“至多保留必要的激活”“清掉剩余反向”。所有微批仍服务于一次同步更新。

[GPipe](https://arxiv.org/abs/1811.06965) 讨论的一类先做完整批前向再做反向的调度更容易理解，但需要留住更多未反传的激活。比较 1F1B 时要同时考虑激活峰值和空泡，二者并非必然同时改善。

## 先估算理想空泡

当各段耗时一致、每个微批前后向成本稳定、无交错且通信可忽略时，理想利用比例近似 m/(m+P−1)，气泡占总时长的比例近似 (P−1)/(m+P−1)。有些报告用相对纯计算的额外时间 (P−1)/m，分母不同。

| P | m | 理想气泡占比 |
|---|---|---|
| 2 | 3 | 25% |
| 2 | 32 | 3.03% |
| 4 | 8 | 27.27% |
| 4 | 32 | 8.57% |

过度缩小微批虽然提高 m，可能使 GEMM 和通信效率下降。调整 P 时若固定 W、T、C、B、b，D 也会变化，必须先重算 m。不能只替换公式中的 P。

## 虚拟流水线 VPP

假设 P=2，每个物理段有两个模型块。按层号从 0 开始，一种交错布局是设备组 A 处理 0 至 7 和 16 至 23，B 处理 8 至 15 和 24 至 31。一次前向变成 A→B→A→B。把单次工作拆细，可以增加调度机会，也会增加段间传输和调度复杂度。读 [Megatron 大规模训练](https://arxiv.org/abs/2104.04473) 后，去 [流水线调度器](https://raw.githubusercontent.com/NVIDIA/Megatron-LM/core_v0.21.0/megatron/core/pipeline_parallel/schedules.py) 搜 get_schedule_table，核对虚拟块数、微批组大小和当前版本的整除条件。

## 如何读调度器

1. 搜 `get_forward_backward_func`，先确定无流水线、常规流水线还是交错路径。
2. 搜 `num_warmup_microbatches`。常规非交错训练可先按 min(m,P−p−1) 理解预热，p 从 0 开始。交错、只前向、其他调度有不同条件。
3. 在 [P2P 通信实现](https://raw.githubusercontent.com/NVIDIA/Megatron-LM/core_v0.21.0/megatron/core/pipeline_parallel/p2p_communication.py) 追踪 send/recv 的 peer、shape、dtype 和次序。PP 前向发隐藏状态，反向发对它的梯度。变长批时双方要对齐动态形状。
4. 在 [流水线事件关联](https://docs.nvidia.com/megatron/pipeline-parallel) 对照实际 trace，把同一个微批在相邻阶段的事件关联起来。等待接收可能是上游计算不均，也可能是链路问题。

## 自查

两段各 16 层，末段仍慢 20%，该先加微批吗？先拆出首段 embedding、末段词表投影与 loss、重算和通信时间。若末段每批始终更重，增加 m 只能减少填排气泡，无法抹掉稳定负载差。可以试着把末段的一层移到首段并重新测量。
