---
title: "论文与源码阅读地图"
summary: "按问题检索一手资料"
description: "按问题检索一手资料"
type: knowledge
chapter: 23
topic: RL Infra
date: 2026-12-27
cover: dusk
---

这里收录 88 个资料入口，包括论文、文档、示例配置和源码文件。同一项目的多个源码入口分别计数。优先查原始论文中的问题定义，再拿固定标签源码核对具体行为。源码采用上游只读原文链接，浏览器中可搜索函数名。版本化内容按各节标签阅读，latest 和项目主页会随上游变化。

## 第一轮精读顺序

1. [02 从单进程到分布式采样](./02-distributed-rl.md) 配 IMPALA。画出 actor、learner 和被延迟的数据，解释 V-trace 的作用。
2. [04 手算一次 PPO 更新](./04-ppo.md) 配 PPO 与 GAE。亲手推一次正负优势的裁剪分支。
3. [05 从 GRPO 到 DAPO](./05-grpo.md) 配 DeepSeekMath、DAPO 与 Dr. GRPO。分开回答谁做基线、谁决定分母、谁负责筛选。
4. [08 Rollout 推理引擎](./08-rollout.md) 和 [09 训练并行与显存预算](./09-training.md) 配 PagedAttention 与 ZeRO。写出一张推理和训练的分阶段内存表。
5. [10 资源放置与权重同步](./10-placement.md) 和 [11 异步训练与策略偏差](./11-async.md) 配 HybridFlow、AReaL、RLinf。标出各自解决的资源限制和论文实验所用的硬件条件。
6. [15 verl 源码导读](./15-verl.md) 到 [19 框架选型与对照实验](./19-comparison.md) 配四套源代码。把同一题的四个回答一路追到 optimizer step。slime 的入口与版本变化直接核对发布说明。

## 基础理论与环境

| 原始资料 | 阅读时要解决的问题 |
|---|---|
| [Spinning Up · RL 基本概念](https://spinningup.openai.com/en/latest/spinningup/rl_intro.html) | 区分状态、观测、轨迹与回报 |
| [Gymnasium · 时间上限](https://gymnasium.farama.org/tutorials/gymnasium_basics/handling_time_limits/) | 核对何时保留 bootstrap |
| [DQN](https://arxiv.org/abs/1312.5602) | 顺序数据为什么需要重放 |
| [Prioritized Experience Replay](https://arxiv.org/abs/1511.05952) | 优先级采样如何改变分布 |
| [Ape-X](https://arxiv.org/abs/1803.00933) | 分布式采样与集中式重放 |
| [A3C](https://proceedings.mlr.press/v48/mniha16.html) | 并行环境和异步梯度 |
| [IMPALA](https://proceedings.mlr.press/v80/espeholt18a.html) | 策略滞后与 V-trace 的两类权重 |
| [SEED RL](https://arxiv.org/abs/1910.06591) | 中心化推理的吞吐与延迟 |
| [Reverb](https://arxiv.org/abs/2102.04736) | 重放表、限速与序列存储 |
| [Soft Actor-Critic](https://arxiv.org/abs/1801.01290) | 连续控制中的离策略学习 |
| [Offline RL 综述](https://arxiv.org/abs/2005.01643) | 固定数据的分布外风险 |
| [EnvPool](https://arxiv.org/abs/2206.10558) | CPU 环境并行 |
| [Isaac Gym](https://arxiv.org/abs/2108.10470) | GPU 物理仿真与张量数据流 |
| [RLlib · Scaling Guide](https://docs.ray.io/en/latest/rllib/scaling-guide.html) | 分别扩展环境和学习器 |

## 策略优化与评测

| 原始资料 | 阅读时要解决的问题 |
|---|---|
| [GAE](https://arxiv.org/abs/1506.02438) | 把 TD 误差串成优势 |
| [PPO](https://arxiv.org/abs/1707.06347) | 截断目标的符号和边界 |
| [InstructGPT](https://arxiv.org/abs/2203.02155) | 示范、偏好与策略训练的分工 |
| [DPO](https://arxiv.org/abs/2305.18290) | 偏好对的隐式奖励 |
| [DeepSeekMath](https://arxiv.org/abs/2402.03300) | 定位 GRPO 与组内基线 |
| [DeepSeek-R1](https://arxiv.org/abs/2501.12948) | 区分 R1-Zero 与多阶段训练 |
| [Back to Basics · RLOO](https://arxiv.org/abs/2402.14740) | 留一基线与序列级梯度 |
| [DAPO](https://arxiv.org/abs/2503.14476) | 分离裁剪、动态采样、长度与聚合 |
| [Understanding R1-Zero-Like Training](https://arxiv.org/abs/2503.20783) | 长度与题目难度偏差 |
| [Reward Model Overoptimization](https://arxiv.org/abs/2210.10760) | 代理分数与目标分数分离 |
| [HumanEval · pass@k](https://arxiv.org/abs/2107.03374) | 无放回子集成功率估计 |
| [Statistical Precipice](https://arxiv.org/abs/2108.13264) | 少量重复实验的统计不确定性 |
| [SWE-Gym](https://arxiv.org/abs/2412.21139) | 可执行环境与验证器 |
| [Agent Lightning](https://arxiv.org/abs/2508.03680) | Agent 执行与训练解耦 |

## 推理、训练与通信

| 原始资料 | 阅读时要解决的问题 |
|---|---|
| [PagedAttention](https://arxiv.org/abs/2309.06180) | KV 分块和共享 |
| [SGLang](https://arxiv.org/abs/2312.07104) | 结构化调用与前缀复用 |
| [FlashAttention](https://arxiv.org/abs/2205.14135) | 分块计算减少 HBM 读写 |
| [GQA](https://arxiv.org/abs/2305.13245) | 查 KV 头数的意义 |
| [vLLM · Prefix Caching](https://docs.vllm.ai/en/latest/features/automatic_prefix_caching/) | 区分 prefill 和 decode 收益 |
| [vLLM · Weight Updates](https://docs.vllm.ai/en/latest/training/weight_updates/) | 暂停、发布和恢复 |
| [vLLM · Sleep Mode](https://docs.vllm.ai/en/latest/features/sleep_mode/) | 休眠时哪些状态被释放 |
| [Transformers · Chat Templates](https://huggingface.co/docs/transformers/chat_templating) | 核对控制 token 与重复特殊符 |
| [ZeRO](https://arxiv.org/abs/1910.02054) | 模型状态分片的层次 |
| [Megatron 并行指南](https://docs.nvidia.com/megatron/parallelism-guide) | 组合 TP、PP、CP、EP |
| [NCCL 集合通信](https://docs.nvidia.com/deeplearning/nccl/user-guide/docs/usage/collectives.html) | 通信双方的形状和顺序 |
| [LoRA](https://arxiv.org/abs/2106.09685) | 可训练参数与基础权重的区别 |
| [PyTorch 2.8 · FSDP2](https://docs.pytorch.org/docs/2.8/distributed.fsdp.fully_shard.html) | 参数何时恢复与再分片 |
| [PyTorch 2.8 · DDP](https://docs.pytorch.org/docs/2.8/generated/torch.nn.parallel.DistributedDataParallel.html) | 多卡归约的缩放 |
| [PyTorch 2.8 · torch.std](https://docs.pytorch.org/docs/2.8/generated/torch.std.html) | 标准差的自由度 |
| [PyTorch 2.8 · Profiler](https://docs.pytorch.org/docs/2.8/profiler.html) | 采集时间线和显存 |
| [PyTorch 2.8 · DCP](https://docs.pytorch.org/docs/2.8/distributed.checkpoint.html) | 分片保存与重载 |
| [PyTorch 2.8 · 可复现性](https://docs.pytorch.org/docs/2.8/notes/randomness.html) | 相同种子的边界 |
| [Ray · Placement Groups](https://docs.ray.io/en/latest/ray-core/scheduling/placement-group.html) | 联合申请与放置资源 |
| [Ray · 限制待处理任务](https://docs.ray.io/en/latest/ray-core/patterns/limit-pending-tasks.html) | 用等待施加背压 |
| [MoE 训练与推理路由对齐](https://arxiv.org/abs/2510.11370) | 区分路由差异和版本差异 |

## 系统论文与扩展框架

| 原始资料 | 阅读时要解决的问题 |
|---|---|
| [HybridFlow](https://arxiv.org/abs/2409.19256) | 混合控制与重分片 |
| [AReaL 系统论文](https://arxiv.org/abs/2505.24298) | 异步生成与解耦的优化目标 |
| [RLinf 系统论文](https://arxiv.org/abs/2509.15965) | 从宏观流程到微观执行 |
| [StreamRL](https://arxiv.org/abs/2504.15930) | 生成与训练解耦 |
| [OpenRLHF 论文](https://arxiv.org/abs/2405.11143) | Ray 上的角色与资源 |
| [OpenRLHF 仓库](https://github.com/OpenRLHF/OpenRLHF) | 对照部署与训练用法 |
| [ROLL 系统论文](https://arxiv.org/abs/2506.06122) | 多任务和资源调度 |
| [NeMo RL 仓库](https://github.com/NVIDIA-NeMo/RL) | 查看训练与生成后端组合 |
| [TRL v0.16.1 · GRPO](https://huggingface.co/docs/trl/v0.16.1/grpo_trainer) | 小规模 Trainer 接口 |
| [TRL v0.16.1 · Trainer 源码](https://raw.githubusercontent.com/huggingface/trl/v0.16.1/trl/trainer/grpo_trainer.py) | 检查重复采样、跨卡聚合与整除条件 |

## 四个框架的代码与文档

| 原始资料 | 阅读时要解决的问题 |
|---|---|
| [verl v0.10.0 · main_ppo](https://raw.githubusercontent.com/verl-project/verl/v0.10.0/verl/trainer/main_ppo.py) | 查 TaskRunnerV1 和 AgentLoopManagerTQ |
| [verl v0.10.0 · v1 导出](https://raw.githubusercontent.com/verl-project/verl/v0.10.0/verl/trainer/ppo/v1/__init__.py) | 找三种训练器 |
| [verl v0.10.0 · trainer_base](https://raw.githubusercontent.com/verl-project/verl/v0.10.0/verl/trainer/ppo/v1/trainer_base.py) | 看更新前怎样乘以 n |
| [verl v0.10.0 · 配置](https://raw.githubusercontent.com/verl-project/verl/v0.10.0/verl/trainer/config/ppo_trainer.yaml) | 找 trainer_mode 和优势参数 |
| [verl v0.10.0 · Qwen3 脚本](https://raw.githubusercontent.com/verl-project/verl/v0.10.0/examples/grpo_trainer/run_qwen3_8b_fsdp.sh) | 核对环境变量覆盖 |
| [verl v0.10.0 · GRPO 说明](https://raw.githubusercontent.com/verl-project/verl/v0.10.0/examples/grpo_trainer/README.md) | 对照算法开关 |
| [verl v0.5.0 · ray_trainer](https://raw.githubusercontent.com/verl-project/verl/v0.5.0/verl/trainer/ppo/ray_trainer.py) | 沿旧版 fit 跟踪一批数据 |
| [verl v0.5.0 · core_algos](https://raw.githubusercontent.com/verl-project/verl/v0.5.0/verl/trainer/ppo/core_algos.py) | 核对按 UID 聚合和标准差 |
| [verl · Rollout Correction](https://verl.readthedocs.io/en/latest/algo/rollout_corr.html) | 区分 IS 和拒绝采样 |
| [verl · Agent Loop](https://verl.readthedocs.io/en/latest/advance/agent_loop.html) | 核对工具返回的 mask |
| [AReaL v2.1.2 · GSM8K 入口](https://raw.githubusercontent.com/areal-project/AReaL/v2.1.2/examples/math/gsm8k_rl.py) | 从配置到 MathAgent |
| [AReaL v2.1.2 · GSM8K 配置](https://raw.githubusercontent.com/areal-project/AReaL/v2.1.2/examples/math/gsm8k_grpo.yaml) | 对照组归一化与批归一化 |
| [AReaL v2.1.2 · StalenessManager](https://raw.githubusercontent.com/areal-project/AReaL/v2.1.2/areal/infra/staleness_manager.py) | 手算可接纳量 |
| [AReaL v2.1.2 · CLI 参数](https://raw.githubusercontent.com/areal-project/AReaL/v2.1.2/areal/api/cli_args.py) | 区分并发限制与陈旧 token 掩码 |
| [AReaL v2.1.2 · RolloutController](https://raw.githubusercontent.com/areal-project/AReaL/v2.1.2/areal/infra/controller/rollout_controller.py) | 定位任务提交和完成 |
| [slime v0.4.0 · 发布说明](https://github.com/THUDM/slime/releases/tag/v0.4.0) | 识别过时的异步入口 |
| [slime v0.4.0 · train.py](https://raw.githubusercontent.com/THUDM/slime/v0.4.0/train.py) | 观察暂停接入、更新和恢复 |
| [slime v0.4.0 · Qwen3 训练脚本](https://raw.githubusercontent.com/THUDM/slime/v0.4.0/scripts/run-qwen3-4B.sh) | 手算采样和全局批 |
| [slime v0.4.0 · SGLang Rollout](https://raw.githubusercontent.com/THUDM/slime/v0.4.0/slime/rollout/sglang_rollout.py) | 找到生成请求和样本处理 |
| [slime v0.4.0 · arguments](https://raw.githubusercontent.com/THUDM/slime/v0.4.0/slime/utils/arguments.py) | 核查参数语义和约束 |
| [RLinf · 框架导览](https://rlinf.readthedocs.io/en/latest/rst_source/start/walkthrough.html) | 角色、通道和资源放置 |
| [RLinf v0.4 · 数学配置](https://raw.githubusercontent.com/RLinf/RLinf/v0.4/examples/reasoning/config/math/qwen2.5-1.5b-grpo-megatron.yaml) | 检查节点数、组大小和聚合 |
| [RLinf v0.4 · ReasoningRunner](https://raw.githubusercontent.com/RLinf/RLinf/v0.4/rlinf/runners/reasoning_runner.py) | 追踪 batch 和可选分支 |
| [RLinf v0.4 · 具身训练入口](https://raw.githubusercontent.com/RLinf/RLinf/v0.4/examples/embodiment/train_embodied_agent.py) | 查 WorkerGroup 创建 |
| [RLinf v0.4 · EmbodiedRunner](https://raw.githubusercontent.com/RLinf/RLinf/v0.4/rlinf/runners/embodied_runner.py) | 画出环境与推理之间的闭环 |
| [RLinf · 数学示例](https://rlinf.readthedocs.io/en/latest/rst_source/examples/agentic/math_reasoning/reasoning.html) | 检查单机覆盖值和数据路径 |
| [RLinf · LIBERO 示例](https://rlinf.readthedocs.io/en/latest/rst_source/examples/embodied/libero.html) | 对照任务和评测设置 |
| [verl v0.10.0 · core_algos](https://raw.githubusercontent.com/verl-project/verl/v0.10.0/verl/trainer/ppo/core_algos.py) | 复核 GRPO 组统计与可选标准化 |
| [AReaL v2.1.2 · rl_trainer](https://raw.githubusercontent.com/areal-project/AReaL/v2.1.2/areal/trainer/rl_trainer.py) | 查看 prepare_batch 的组参数和价值分支 |

## 维护方法

遇到新版本，先记录标签和提交，再检查启动脚本、最终配置、批量换算、概率来源和权重发布路径。抽取固定小批重复 [20 动手实验室](./20-labs.md) 的验收，注明哪些差异会影响训练语义。论文结果只在对应模型、任务、硬件和基线下成立，不直接移作本机预期。
