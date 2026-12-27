---
title: "AReaL 源码导读"
summary: "从 MathAgent 到异步准入控制"
description: "从 MathAgent 到异步准入控制"
type: knowledge
chapter: 16
topic: RL Infra
date: 2026-12-27
cover: midnight
---

异步系统里有两个问题经常被合成一个。还能发出多少任务？已经返回的某个 token 是否适合参与当前策略更新？在 AReaL 的代码里，这两件事可以分别核查。

## 从论文问题走到配置

[AReaL 系统论文](https://arxiv.org/abs/2505.24298) 研究长生成造成的等待、异步采样和策略滞后。理解论文时在纸上画两条时间线，一条是推理请求开始、暂停与完成，另一条是训练更新和权重发布。标出每段 token 实际使用的策略。论文方案与后续工程版本有演进，本篇对照 **v2.1.2**。

打开 [AReaL v2.1.2 · GSM8K 入口](https://raw.githubusercontent.com/areal-project/AReaL/v2.1.2/examples/math/gsm8k_rl.py)。入口加载 GRPOConfig，创建 tokenizer 与训练和验证数据，将工作流参数传入 PPOTrainer.train。这里的工作流路径为 `areal.workflow.openai.math_agent.MathAgent`。训练温度来自配置，示例的验证工作流单独改为 0.6。复现实验时将两套解码参数都记下来。

[AReaL v2.1.2 · rl_trainer](https://raw.githubusercontent.com/areal-project/AReaL/v2.1.2/areal/trainer/rl_trainer.py) 的 `prepare_kwargs` 将 `gconfig.n_samples` 作为 group_size 传下去，同时传入动态过滤和不完整组处理相关参数。沿 `_collect_trainable_rollout_batch` 看何时获得可供学习的数据。不要把某个请求返回的时间当成一批可以反传的时间。

## 一份 GSM8K 配置的五个层次

以下是 [AReaL v2.1.2 · GSM8K 配置](https://raw.githubusercontent.com/areal-project/AReaL/v2.1.2/examples/math/gsm8k_grpo.yaml) 的示例值，仅用于阅读。它声明 1 个节点、8 个 GPU，和给 1 张小卡设计的参数相差很大。

| 谁在使用 | 示例字段 | 应核对的含义 |
|---|---|---|
| 数据与生成 | train_dataset.batch_size=256，gconfig.n_samples=4 | 消费单位与每题采样数 |
| 生成与训练引擎 | rollout.backend 为 sglang:d4p1t1，actor.backend 为 fsdp:d4p1t1 | 各自并行布局与进程放置 |
| 准入 | max_concurrent_rollouts=256，max_head_offpolicyness=2 | 并发上限与版本相对额度 |
| 计算 | actor.mb_spec.max_tokens_per_mb=10240 | 微批 token 预算 |
| 目标 | recompute_logprob、use_decoupled_loss 开启，kl_ctl=0 | 旧策略重算与参考惩罚分别确认 |

配置中 reward_norm 的均值和标准差作用在组上，adv_norm 则指向批级。另有 reward_scaling、reward_bias 和 rejection_sampling 设置。调试时依次记录原始分、变换后奖励、组统计、最终优势和有效 mask。只对照原始分无法证明优化目标相同。

## 手算 StalenessManager

从 [AReaL v2.1.2 · RolloutController](https://raw.githubusercontent.com/areal-project/AReaL/v2.1.2/areal/infra/controller/rollout_controller.py) 搜 `StalenessManager`，可看到控制器将版本提供方、并发配置、consumer_batch_size 和 max_head_offpolicyness 接入管理器。[AReaL v2.1.2 · StalenessManager](https://raw.githubusercontent.com/areal-project/AReaL/v2.1.2/areal/infra/staleness_manager.py) 里的 `get_capacity` 给出以下规则。下式假设并发 C 与消费批 B 均为正，A 是累计 accepted，R 是 running，v 是当前版本，h 是许可的 head 滞后。

```text
并发余量 = C − R
版本余量 = (h + v + 1) × B − (A + R)
返回容量 = min(并发余量, 版本余量)
待处理上限 get_pending_limit = (h + 1) × B
```

案例用控制器计数单位，不把它擅自换成 token 或展开后的回答。设 B=32、C=64、h=1、v=5、A=190、R=20。并发余量 44，版本余量 224−210=14，所以还可发 14 个。若训练推进到 v=6 且其他量不变，版本余量变成 46，此时由并发限制为 44。若返回非正，调用方应停止新增提交。

一条请求完成且被接受时，R 减 1、A 加 1，A+R 不变。仅仅完成不一定释放版本额度。拒绝会减少 R 而不增加 A。恢复时看 `on_version_recovered`，用已恢复版本和消费批重建累计接受基数，避免从高版本、零计数突然释放过多额度。

## 准入和损失掩码分别验证

[AReaL v2.1.2 · CLI 参数](https://raw.githubusercontent.com/areal-project/AReaL/v2.1.2/areal/api/cli_args.py) 中 `mask_stale_tokens` 说明了另一层行为。这个开关控制过旧 token 的 actor 损失目标，默认关闭。它不会替代调度，也不会自动拒绝整条轨迹。请求开始时合法，不代表长生成结束时所有 token 都同样新。

做一次三组对照。固定模型、题源、样本预算和生成长度，依次测试 h=0、1、2。每组记录准入等待、版本分布、每题完成时间、有效动作率、丢弃率、独立准确率和 GPU 小时。第二轮仅切换过旧动作掩码。若速度提高但长题参与率下降，按题长重新分层比较。

## 排障练习

GPU 空闲，pending 很多，running 却低于上限。先打印 C−R 和版本余量。若后者为零，查训练是否推进、版本是否正确发布、恢复后的 accepted 是否合理。若两项都为正，再查路由、任务执行器、判题等待和未凑齐的组。
