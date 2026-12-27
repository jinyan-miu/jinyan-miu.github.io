---
title: "一轮训练到底做了什么"
summary: "Megatron-LM、Core、Bridge 与执行主线"
description: "Megatron-LM、Core、Bridge 与执行主线"
type: knowledge
chapter: 1
topic: Megatron
date: 2026-12-27
cover: midnight
---

打开 Megatron-LM 后，先找一次训练更新的起点和终点。如果把一次 forward 当成一次更新，就会看错日志中的学习率、梯度同步频率和训练成本。贯穿案例里，每个数据副本要处理 32 个微批，优化器才尝试走一步。

## 先区分三个名字

| 名字 | 负责的工作 | 适合从哪里开始 |
|---|---|---|
| NVIDIA Megatron-LM | 源码仓库，包含训练入口、训练框架、Core 模块和示例 | [pretrain_gpt.py](https://raw.githubusercontent.com/NVIDIA/Megatron-LM/core_v0.21.0/pretrain_gpt.py) 把训练任务装配起来 |
| Megatron Core | 可组合的模型、并行通信、流水线、优化器与检查点组件 | [Core 总览](https://docs.nvidia.com/megatron) 和 [两卡最小循环](https://raw.githubusercontent.com/NVIDIA/Megatron-LM/core_v0.21.0/examples/run_simple_mcore_train_loop.py) |
| Megatron Bridge | 建立在 Megatron 生态上的训练配方、模型适配和格式转换工具 | [Megatron Bridge](https://docs.nvidia.com/nemo/megatron-bridge/latest/) 的训练与转换指南 |

安装 Core 库可以调用其 API。若要运行仓库根目录的脚本，还需要对应源码和训练依赖。不同上层系统可以复用同一并行层，却各自组织数据、损失、调度和检查点。排障时首先确定自己的入口。

## 从优化目标反推系统

给定输入 token 序列 x，模型对每个前缀输出下一个 token 的分布。位置 t 的损失为 `−log pθ(x[t+1] ∣ x[0:t+1])`，这里切片右端不包含在内。给有效位置加权求平均，再求参数梯度。预训练已经知道完整正确序列，因果掩码允许整段并行前向。在线自回归生成则必须等模型选出下一个 token。

```text
数据并行副本取得各自样本
   ↓ 同一副本内按 TP、CP、PP 分工
多次微批前向 → 末段计算交叉熵 → 反向传激活梯度
   ↓ 梯度累积，部分通信可与反向重叠
完成归约、检查非有限值、裁剪 → 优化器尝试更新
   ↓ 更新参数分片并按需同步
推进训练计数与学习率 → 记录、验证、可选保存
```

**每个 rank 都有本地视角**。首段持有输入嵌入，中段处理隐藏状态，末段计算词表输出。TP 同伴在计算同一层的不同部分，CP 同伴协作处理同一序列的不同位置。DP 同伴通常持有对应的权重分片，看到不同样本。不能把所有进程打印的 token 数直接相加。

## 用两卡演示理解模块接口

[两卡最小循环](https://raw.githubusercontent.com/NVIDIA/Megatron-LM/core_v0.21.0/examples/run_simple_mcore_train_loop.py) 的演示把 TP 设为 2、PP 设为 1，在两进程下没有额外数据副本。它构造两层小 GPT，隐藏维度 12、注意力头 4、词表 100。模拟数据送到 forward_step_func，调度函数完成前后向。主循环显式调用 finalize_model_grads，再执行 Adam 更新。循环共五轮，最后保存并重新装入模型。

这个例子方便读懂三个接口。模型提供函数决定每个进程构造什么。前向函数返回模型输出和一个稍后计算损失的函数。调度器决定何时调用前向、后向和通信。换成完整预训练程序后，部分收尾工作会由调度路径接管，不应把演示中的每个调用原封不动重复一遍。

## 先做一次纸上跟踪

把一条样本标为 draw=17，保存它的 token ID、有效标签、位置编号和所属 DP 副本。在进入模型、第一层输出、末段损失、梯度归约和参数更新处记录形状与摘要。把 shape、dtype、进程组和逻辑步数写在一起，才能分清“数据不同”与“分片不同”。

## 自查

两卡演示里 micro_batch_size=8、num_microbatches=1，两个进程都在忙。一次更新处理 8 条还是 16 条？这里 D=1，答案是 8 条。两个 TP rank 协作计算同一批。下一篇先算清它们究竟要切哪些矩阵。
