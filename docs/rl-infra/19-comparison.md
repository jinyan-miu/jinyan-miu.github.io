---
title: "框架选型与对照实验"
summary: "统一四个框架的训练口径"
description: "统一四个框架的训练口径"
type: knowledge
chapter: 19
topic: RL Infra
date: 2026-12-27
cover: midnight
---

选框架之前，先写下你必须改动哪一层。是优势公式、推理后端、长任务调度，还是环境循环？本篇提供首选阅读路径和可重复对照协议。各框架能力有重叠，推荐路径只代表学习切入点。

## 四个框架放到同一轮训练里

| 想解决的问题 | 优先读 | 第一处断点 | 和谁对照 |
|---|---|---|---|
| 想追踪样本从生成、优势到 actor 更新 | [15 verl 源码导读](./15-verl.md) | TaskRunnerV1、trainer_base._update_actor | RLinf 的 Runner 与 Channel |
| 想判断异步队列为什么停发或过度超前 | [16 AReaL 源码导读](./16-areal.md) | StalenessManager.get_capacity | verl 的同步与异步模式 |
| 想从 Megatron 和 SGLang 两边修改训练循环 | [17 slime 源码导读](./17-slime.md) | train.py、generate_and_rm_group | AReaL 的工作流和调度分界 |
| 需要把数学推理和具身仿真放在一起学 | [18 RLinf 源码导读](./18-rlinf.md) | ReasoningRunner、EmbodiedRunner | RLlib 的 EnvRunner 和 Learner |

## 对齐 32 道题的配置

统一目标为每轮 32 个抽题实例、每题 4 个单轮回答、整批做一次策略更新。先不开动态补采，假定没有丢样本、无额外 epoch、并行度可整除。以下是**要核查的配置片段**，不是完整启动文件。各自随仓库附带的原始示例值见专篇。

| 框架 | 题目批 | 组大小 | 让一轮约为一次更新 | 还要检查 |
|---|---|---|---|---|
| verl v0.10.0 | data.train_batch_size=32 | actor_rollout_ref.rollout.n=4 | actor_rollout_ref.actor.ppo_mini_batch_size=32 | 本路径内部乘 n，确认实际送入 128 条 |
| AReaL v2.1.2 | train_dataset.batch_size=32 | gconfig.n_samples=4 | actor.ppo_n_minibatches=1 | consumer_batch_size 引用、过滤与双重归一化 |
| slime v0.4.0 | --rollout-batch-size 32 | --n-samples-per-prompt 4 | --global-batch-size 128 | 是否另设每轮步数、实际动态批 |
| RLinf v0.4 | data.rollout_batch_size=32 | algorithm.group_size=4 | algorithm.n_minibatches=1 | max_num_gen_batches、梯度累积与每卡微批 |

回查各自证据。verl 读 [verl v0.10.0 · trainer_base](https://raw.githubusercontent.com/verl-project/verl/v0.10.0/verl/trainer/ppo/v1/trainer_base.py)，AReaL 读 [AReaL v2.1.2 · GSM8K 配置](https://raw.githubusercontent.com/areal-project/AReaL/v2.1.2/examples/math/gsm8k_grpo.yaml) 和 [AReaL v2.1.2 · rl_trainer](https://raw.githubusercontent.com/areal-project/AReaL/v2.1.2/areal/trainer/rl_trainer.py)，slime 读 [slime v0.4.0 · arguments](https://raw.githubusercontent.com/THUDM/slime/v0.4.0/slime/utils/arguments.py)，RLinf 读 [RLinf v0.4 · 数学配置](https://raw.githubusercontent.com/RLinf/RLinf/v0.4/examples/reasoning/config/math/qwen2.5-1.5b-grpo-megatron.yaml) 和 [RLinf v0.4 · ReasoningRunner](https://raw.githubusercontent.com/RLinf/RLinf/v0.4/rlinf/runners/reasoning_runner.py)。最终验收记录为 `unique_draws=32、unique_samples=128、每组 4 条、optimizer_step_delta=1`。若实现使用多轨迹工作流、过滤、不完整组或填充，先解释偏差再比较。

## 配置一样之后还要对齐什么

| 层次 | 最小证据 | 缺失时会怎样 |
|---|---|---|
| 数据 | 同一份原始输入、渲染后 IDs、标签与切分版本 | 模型看到的题不同 |
| 生成 | 模型快照、温度、top-p/k、EOS、最大长度、抽样种子 | 候选难度和长度不同 |
| 概率 | 实际行为、重算锚点、参考、当前策略的定义和 mask | 比值校正不再可比 |
| 奖励 | parser、服务失败、截断、KL、归一化顺序 | 同答不同分 |
| 优化 | std 自由度、上下裁剪、token/回答分母、epoch、梯度累积 | 同名 GRPO 更新不同 |
| 资源 | GPU 型号与数量、互联、CPU、环境并发、缓存冷热 | 把硬件差异当作框架差异 |
| 成本 | 开始和结束边界、预热、丢弃、发布、评测与恢复 | 子阶段峰值冒充端到端成绩 |

## 分三轮做实验

**第一轮，固定轨迹验公式**。用两道题各四条答案。A 组奖励 [1,0,1,0]，B 组 [0,0,0,0]。先禁用额外奖励和后续标准化，比较打分、组均值、组标准差、优势、有效 token 数、损失分子和分母。换序再跑。若引擎难以注入固定样本，导出中间量用独立小函数重算。

**第二轮，固定权重验推理**。用相同 token 序列做 teacher forcing，对照选定位置的 logprob，分别开关模板、量化、MoE 路由与解码变换。用相同采样预算统计长度、截断和组合格率。不同后端相同 seed 未必逐字一致，不能把差异全部归为训练 bug。

**第三轮，闭环验收益**。用相同的模型、验证集、卡时和数据范围，先同步再逐项打开异步、混放或动态过滤。每轮记录有效动作吞吐、发布开销、版本差 P95、单位合格组成本、留出集准确率和区间。若一种实现不能关闭某项算法变更，标为“系统与算法联合对照”，不要作单一归因。

## 其他值得知道的项目

| 项目 | 适合回答的问题 | 读完带回主线 |
|---|---|---|
| [TRL v0.16.1 · GRPO](https://huggingface.co/docs/trl/v0.16.1/grpo_trainer) | 一个 Trainer 如何接入数据和 Python 评分函数 | 在 [TRL v0.16.1 · Trainer 源码](https://raw.githubusercontent.com/huggingface/trl/v0.16.1/trl/trainer/grpo_trainer.py) 找跨进程汇总与整除检查 |
| [OpenRLHF 论文](https://arxiv.org/abs/2405.11143)、[OpenRLHF 仓库](https://github.com/OpenRLHF/OpenRLHF) | 如何在 Ray 上组织多角色 RLHF | 写下 actor、critic、ref 和奖励进程的资源需求 |
| [ROLL 系统论文](https://arxiv.org/abs/2506.06122) | 多任务与资源调度有哪些设计 | 对照按任务设配额和负载均衡 |
| [NeMo RL 仓库](https://github.com/NVIDIA-NeMo/RL) | 训练与生成后端怎样组合 | 核对支持的模型、并行和权重转换方式 |
| [RLlib · Scaling Guide](https://docs.ray.io/en/latest/rllib/scaling-guide.html) | 环境采样与 learner 怎样分别扩展 | 区分环境数、推理批和学习器数 |

## 决策练习

只有一台机器，最关心多轮工具任务，应选哪个？先用完成一条自定义轨迹所需改动量筛选两个候选。要求能保留动作 mask、记录工具等待、切换权重以及回放失败。再用目标硬件实测峰值和每百个成功任务的成本。若还要接仿真环境，把环境驱动、观测传输和可恢复性加入硬约束。没有满足这些约束的统一测速数据时，给出候选和验证办法比排名更有用。
