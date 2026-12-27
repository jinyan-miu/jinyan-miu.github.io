---
title: "slime 源码导读"
summary: "Megatron、SGLang 与权重更新"
description: "Megatron、SGLang 与权重更新"
type: knowledge
chapter: 17
topic: RL Infra
date: 2026-12-27
cover: midnight
---

如果工作中经常改 Megatron 训练参数、SGLang 生成方式或自定义打分函数，可以从 slime 的入口开始读。建议把一次更新前后的权重发布画出来，再跟踪一个 Sample 在生成、评分和训练之间增加了哪些字段。

## 先确认入口版本

本篇取 **v0.4.0**。[slime v0.4.0 · 发布说明](https://github.com/THUDM/slime/releases/tag/v0.4.0) 说明该版本同步和全异步路径共用 train.py，旧的单步异策略驱动 train_async.py 已移除，异步编排交给 rollout 实现。检索到旧命令时先对照版本。看到 `async_train` 也不能据此断言整条训练链已经异步重叠。

沿 [slime v0.4.0 · train.py](https://raw.githubusercontent.com/THUDM/slime/v0.4.0/train.py) 的 `main` 和 `train` 读三段。

1. 初始化时先创建或重新连接 rollout 资源，再建 actor 和可选 critic。按配置装入权重，首次 update_weights 后发出 training_ready。这个初始发布决定第一批数据来自谁。
2. 每个 rollout_id 取得 `rollout_manager.generate` 的结果，按需 offload。若使用 Critic，追踪 value_refs 怎样传给 actor，以及 critic-only 阶段的分支。观察 ray.get 究竟等待哪一个结果。
3. 调用 `training_completed` 后按间隔保存。准备下一轮时暂停 rollout admission、调用 actor_model.update_weights，若还有后续轮次则恢复接入。可选恢复 KV 与评测。最后一轮有意区别对待，不能把未继续发新任务直接报作死锁。

入口的等待只描述驱动层依赖。后台是否已提前生成、哪些任务跨版本、暂停的是接入还是正在运行的请求，都要继续看实际 rollout 实现和时间线。

## 把三种批大小搬到同一张纸上

[slime v0.4.0 · Qwen3 训练脚本](https://raw.githubusercontent.com/THUDM/slime/v0.4.0/scripts/run-qwen3-4B.sh) 给出的 Qwen3-4B 示例选用组相对优势、动态批、每卡 token 预算 9216、每个推理引擎 2 卡，且启用 colocate。它的裁剪配置分别为 0.2 和 0.28。示例同时存在 use-kl-loss 标志与 0.00 的系数，核对损失贡献和是否分配参考资源是两个问题。

| 参数 | 示例值 | 对统一案例的建议值 | 单位 |
|---|---|---|---|
| --rollout-batch-size | 32 | 32 | 每轮 prompt |
| --n-samples-per-prompt | 8 | 4 | 每题回答 |
| --global-batch-size | 256 | 128 | 每训练更新样本 |
| --rollout-max-response-len | 8192 | 先统一为 1024 | 每回答输出上限 |

[slime v0.4.0 · arguments](https://raw.githubusercontent.com/THUDM/slime/v0.4.0/slime/utils/arguments.py) 对全局批的注释区分 prompt 和 sample。在单轮全保留、完整均分、无额外复用时，`更新数 = rollout_batch_size × n_samples_per_prompt / global_batch_size`。例子是 32 × 8 / 256 = 1。若只把组大小改到 4 却保留全局批 256，该轮只交付 128 条，不能直接满足原计划。检查参数互斥、整除与多轮累积设计。

## 跟着 Sample 查概率

打开 [slime v0.4.0 · SGLang Rollout](https://raw.githubusercontent.com/THUDM/slime/v0.4.0/slime/rollout/sglang_rollout.py)，从 `_prepare_prompt_ids` 进入 `generate`，再看 `generate_and_rm_group`。读代码时建立以下断点表。

| 位置 | 保存哪些证据 | 能发现什么 |
|---|---|---|
| 准备请求 | prompt token 数、采样参数、剩余长度 | 模板重复、续写错误 |
| 解析生成响应 | 后端返回的 token ID 和对应 logprob 长度 | 丢首 token、概率未返回 |
| 继续或中止 | status、已有 response_length、组内编号 | 重复追加、把截断当作正常结束 |
| 同组评分 | group_index、reward 是否缺失、组级函数输出顺序 | 兄弟样本错配 |
| 发往学习器 | 训练有效 mask、版本、每条分数 | 数据类型、padding 或筛选错误 |

当后端返回文本和 token IDs 时优先保留原始 token 证据。重新 tokenize 文本不一定还原相同切分。若加入工具结果，输出区长度与有行为概率的动作数可能不同，应显式保存动作位置映射。

## 从小到大选择扩展点

只改评分，先查 `--custom-rm-path` 和 `--custom-reward-post-process-path`。改单样本工具调用，查 `--custom-generate-function-path`。若要改变批级提交、过滤、分组或重试，再看 `--rollout-function-path`，该版本参数定义中的默认路径指向 sglang_rollout.generate_rollout。先核对你的模式和启动脚本是否覆盖默认值。

## 排障练习

出现“采样输出正常，发布新权重后立刻 OOM”。记录 offload 前后、装入权重、update_weights、onload_kv 四个点的卡级显存，切出最小失败层。若峰值在 update_weights，先查整层聚集、布局转换和旧缓冲未释放。若峰值在 onload_kv，调试缓存预算和恢复顺序。
