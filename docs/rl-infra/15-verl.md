---
title: "verl 源码导读"
summary: "沿着一批数据读两代训练器"
description: "沿着一批数据读两代训练器"
type: knowledge
chapter: 15
topic: RL Infra
date: 2026-12-27
cover: alpine
---

读 verl 建议带一个问题进去。给 32 道题各采 4 条，把 actor 的 ppo_mini_batch_size 设成 8，传到训练工作组的是 8 条还是 32 条？快速入门页里容易忽略单位，源码能给出直接证据。

## 论文与代码分别解决什么问题

[HybridFlow](https://arxiv.org/abs/2409.19256) 讨论如何在跨角色的全局编排和单模型内部的分布式执行之间分工。上层控制器描述依赖，底层各角色以自己的并行布局工作。策略训练可能用 FSDP，推理用不同 TP，资源切换时要解决权重重分片。这个设计思路可迁移，类名与调用关系则要按版本阅读。

本篇固定 **v0.10.0**，另给一条 v0.5.0 路线用于对照旧教程。源码链接打开的是对应标签原文，建议直接搜索下列符号。

## 跟踪 v0.10.0 的一批数据

1. 在 [verl v0.10.0 · main_ppo](https://raw.githubusercontent.com/verl-project/verl/v0.10.0/verl/trainer/main_ppo.py) 搜索 `main`。Hydra 组合配置后，根据 `need_reference_policy`、`need_critic` 做校验，再交给 `run_ppo` 和 `TaskRunnerV1`。训练入口名含 PPO 不意味着一定启动 Critic。
2. 查 `get_trainer_cls`。训练模式来自 `trainer.v1.trainer_mode`。[verl v0.10.0 · v1 导出](https://raw.githubusercontent.com/verl-project/verl/v0.10.0/verl/trainer/ppo/v1/__init__.py) 导出同步、混放异步、分离异步三种实现。[verl v0.10.0 · 配置](https://raw.githubusercontent.com/verl-project/verl/v0.10.0/verl/trainer/config/ppo_trainer.yaml) 这份基础 YAML 的模式为 sync。先读同步路径再看重叠。
3. 回到 TaskRunnerV1，定位 `AgentLoopManagerTQ`、训练器初始化和 `fit`。区分控制消息与 TransferQueue 里的轨迹字段。调试时记录 partition、keys、组 ID 和字段尺寸，避免把整批张量拉回控制进程。
4. 在 [verl v0.10.0 · trainer_base](https://raw.githubusercontent.com/verl-project/verl/v0.10.0/verl/trainer/ppo/v1/trainer_base.py) 搜索 `compute_rollout_correction_and_add_to_batch` 和 `compute_advantage_for_multi_trajectories`。在满足配置和字段条件时做校正，再算优势，随后将 advantages、returns 等写回队列。核对 response_mask 是否在过滤后变化。
5. 在 [verl v0.10.0 · core_algos](https://raw.githubusercontent.com/verl-project/verl/v0.10.0/verl/trainer/ppo/core_algos.py) 搜 `compute_grpo_outcome_advantage`。非向量化路径先按 index 收集序列分数，再中心化，可选标准差缩放。常规多样本组用 torch.std，ε 为 1e−6。单样本有特殊分支，不能当作正常 GRPO。还存在向量化函数，排障时确认实际选中谁。
6. 回到 trainer_base 的 `_update_actor`。该路径将 `ppo_mini_batch_size` 乘 `rollout.n`，把结果写到传给工作组的 mini_batch_size 等字段。这里就是开头问题的答案。

## 用一份脚本反推批量

[verl v0.10.0 · Qwen3 脚本](https://raw.githubusercontent.com/verl-project/verl/v0.10.0/examples/grpo_trainer/run_qwen3_8b_fsdp.sh) 的一般初始值包含 TRAIN_BATCH_SIZE=1024、ROLLOUT_N=5、PPO_MINI_BATCH_SIZE=256，脚本还会根据设备和覆盖参数调整。先读脚本尾部拼出的最终参数，再看真正加载的配置。[verl v0.10.0 · GRPO 说明](https://raw.githubusercontent.com/verl-project/verl/v0.10.0/examples/grpo_trainer/README.md) 列出 GRPO 相关开关。

| 项 | 上述初值，未触发覆盖 | 贯穿案例 |
|---|---|---|
| data.train_batch_size | 1024 | 32 |
| actor_rollout_ref.rollout.n | 5 | 4 |
| 本轮回答数 | 5120 | 128 |
| actor_rollout_ref.actor.ppo_mini_batch_size | 256 | 8 |
| 此路径每个更新小批的目标回答数 | 1280 | 32 |
| 每个优化 epoch 的小批数 | 4 | 4 |

假设单轮单答案轨迹、无额外过滤和补齐、完整均分、每小批做一次优化。动态微批 token 预算只在更新小批内部决定怎么切工作量。若要与每轮仅一次更新的方案对齐，将案例配置中的 8 改为 32，观察训练器实收 128 条。最终以优化器计数确认为准。

## 改一个算法开关，追到成本变化

脚本选择 `algorithm.adv_estimator=grpo`，并把 `algorithm.use_kl_in_reward` 关闭，另设 `actor_rollout_ref.actor.use_kl_loss=True`。奖励中没有 KL 并不表示不算参考概率。把参考项作为变量实验时同时核对两个开关、系数、其他分支依赖与实际启动的角色。

现在把 `algorithm.norm_adv_by_std_in_grpo` 从真改为假。对组 [1,0,1,0]，固定其他归一化时，预期优势从约 ±0.866 变为 ±0.5。若最终梯度尺度没按这个比例变化，查是否还有批级标准化、梯度裁剪、长度聚合和优化器的自适应缩放。

## 旧教程的读法

在 [verl v0.5.0 · ray_trainer](https://raw.githubusercontent.com/verl-project/verl/v0.5.0/verl/trainer/ppo/ray_trainer.py) 搜 `RayPPOTrainer` 和 `fit`，沿生成、给源数据分配 uid、重复和合并、可选重排、奖励、旧策略 logprob、参考与估值、优势、更新去读。[verl v0.5.0 · core_algos](https://raw.githubusercontent.com/verl-project/verl/v0.5.0/verl/trainer/ppo/core_algos.py) 提供旧版组统计。旧版的 DataProto 和新版队列字段操作都需维持“样本和分数一一对应”，具体断点位置已改变。

## 排障练习

把负载均衡打开后，原始答案逐条打分一致，组优势却变了。先对每个样本导出 `(uid, sample_id, score, valid_tokens, advantage)`，按 uid 加 sample_id 排序对比。若全组分数集合变化，排查重排与关联。集合相同而数值变化，核对标准差、组缺失、奖励塑形和聚合。不要先调学习率。
