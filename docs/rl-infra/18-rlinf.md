---
title: "RLinf 源码导读"
summary: "从数学推理到具身环境"
description: "从数学推理到具身环境"
type: knowledge
chapter: 18
topic: RL Infra
date: 2026-12-27
cover: midnight
---

一个数学推理任务可以把完整回答交给验证器。一个抓取仿真任务里，下一张图像必须等上一段动作执行后才出现。RLinf 适合用来观察这两种执行流怎样共用进程、通信和资源放置抽象。

## 先把流程与设备画成两张图

[RLinf 系统论文](https://arxiv.org/abs/2509.15965) 提出 Macro-to-Micro Flow Transformation。先描述宏观算法里的角色和数据依赖，再考虑切换、流水化与资源映射。一个角色可以由多个进程组成，物理 GPU 也可能被多个阶段分时复用。[RLinf · 框架导览](https://rlinf.readthedocs.io/en/latest/rst_source/start/walkthrough.html) 的导览给出了以下阅读坐标，代码部分固定到 **v0.4**。

| 抽象 | 去源码里找什么 | 调试问题 |
|---|---|---|
| Runner | 一次迭代的调用顺序和等待点 | 谁必须等谁 |
| Worker / WorkerGroup | 执行某一角色的进程组 | 每个 rank 实际拿到哪些样本 |
| Channel | 角色间传递数据的通道 | 谁生产，谁消费，是否排队 |
| Placement | component_placement 与并行策略 | 哪些角色共享设备，何时需要腾出显存 |
| Handle | 异步调用的完成句柄 | 何时 wait，错误在哪里暴露 |

## 路线 A　数学 GRPO

[RLinf v0.4 · 数学配置](https://raw.githubusercontent.com/RLinf/RLinf/v0.4/examples/reasoning/config/math/qwen2.5-1.5b-grpo-megatron.yaml) 中的例子使用 16 节点，actor、rollout、reward 的 placement 为 all，策略训练后端为 Megatron，生成配置选择 SGLang。不要把仓库的规模直接套到自己的机器。[RLinf · 数学示例](https://rlinf.readthedocs.io/en/latest/rst_source/examples/agentic/math_reasoning/reasoning.html) 给出单机覆盖示例，仍需满足 TP、显存和实际环境要求。

| 参数 | 该标签示例值 | 阅读提示 |
|---|---|---|
| data.rollout_batch_size | 512 | 看 StatefulDataLoader 怎样构造题目批 |
| algorithm.group_size | 16 | 在请求构造时携带 |
| algorithm.n_minibatches | 4 | 从训练侧核对分批数与更新次数 |
| algorithm.training_batch_size_per_gpu | 1 | 训练微批，不能当成全局题数 |
| algorithm.logprob_forward_micro_batch_size | 1 | 概率重算可单独控制 |
| algorithm.adv_type / loss_agg_func | grpo / token-mean | 还要核对 normalize_advantages |
| runner.seq_length / data.max_prompt_length | 28672 / 1024 | 此例上限差为 27648，并非平均生成长度 |

[RLinf v0.4 · ReasoningRunner](https://raw.githubusercontent.com/RLinf/RLinf/v0.4/rlinf/runners/reasoning_runner.py) 里数据加载批为 rollout_batch_size 乘可选的 max_num_gen_batches，后者在该处缺省为 1。`_put_batch` 将 group_size 和 rollout_dp_size 交给请求构造函数。按单轮每题完整采样、无补采筛选，名义规模为 512 × 16 = 8192 个回答。活跃并发另看生成引擎限制。

沿 `run` 找到 put batch、同步权重、rollout、compute_rewards。若开启 recompute_logprobs，再走 actor_inference。若有 Critic，再走价值推理。之后 actor.run_training 从对应输入通道取数据。画图要按开关删去未触发的分支。

**评测提醒**。该数学 YAML 的 train_data_paths 和 val_data_paths 指向同一份文件，val_rollout_batch_size 为空。它可以用来读流程，不能据此声称得到了独立验证结果。启用验证时给两者配置按题族隔离的文件并核对实际题目 ID。

## 路线 B　具身仿真

从 [RLinf v0.4 · 具身训练入口](https://raw.githubusercontent.com/RLinf/RLinf/v0.4/examples/embodiment/train_embodied_agent.py) 搜 `HybridComponentPlacement` 和 `create_group`，看 Actor、MultiStepRolloutWorker、EnvWorker 以及可选奖励组怎样 launch。再切到 [RLinf v0.4 · EmbodiedRunner](https://raw.githubusercontent.com/RLinf/RLinf/v0.4/rlinf/runners/embodied_runner.py) 的 `run`。下图按通道的接收者标名称。

```text
Env.interact ── 观测等 / Rollout 通道 ──→ Rollout.generate
     ↑                                         │
     └──────── 动作 / Env 通道 ────────────────┤
                                               ↓
                         Actor 通道 → recv_rollout_trajectories
                                      → 优势和回报 → run_training
```

Runner 根据 weight_sync_interval 同步推理权重。先启动环境交互和推理，再由 actor 接收轨迹，等相关句柄后计算优势和回报并训练。这里两个方向的通道存在循环依赖。如果启动环境后立刻同步等待它完成，而它正等策略给动作，另一侧根本没有启动，就可能卡死。

做一个 [RLinf · LIBERO 示例](https://rlinf.readthedocs.io/en/latest/rst_source/examples/embodied/libero.html) 风格的仿真设计练习。16 个环境各执行 64 个物理步，若每次模型调用输出 8 步动作块且全部执行，无提前终止，则共 1024 个环境步、128 次单环境策略决策。若 16 个环境一同推理，理想情况下只有 8 个批量调用轮次。实际遇到动作块中途成功或 reset 时，要记录真实执行长度、有效动作与末状态，不能把未执行动作也算进回报。

## 排障练习

仿真窗口中 GPU 利用率低，actor_channel 长期为空。先量环境步耗时、相机帧传输和推理批等待。若 Rollout 通道一直空，优先查环境生产。若观测已堆积，而 Env 通道无动作，查推理服务或通道匹配。若两侧都活跃却没有轨迹，查片段封口、提前终止和 actor 接收条件。
