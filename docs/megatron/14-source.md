---
title: "训练源码逐步跟踪"
summary: "pretrain_gpt 入口到 optimizer.step"
description: "pretrain_gpt 入口到 optimizer.step"
type: knowledge
chapter: 14
topic: Megatron
date: 2026-12-27
cover: dusk
---

本篇把前面的概念放回真实代码。阅读基线是 [Core 0.21.0 发布说明](https://github.com/NVIDIA/Megatron-LM/releases/tag/core_v0.21.0) 所示的 core_v0.21.0，发布页短提交为 a2e6256。上游还在调整训练配置和进程组接口，优先搜索函数名，避免记住某一页行号。

## 第一遍只追控制流

```text
pretrain_gpt.py
  parse_and_validate_args → 构造模型、数据与训练配置
  set_run_config → pretrain
    初始化环境与进程组 → 构建模型、优化器、数据迭代器
    训练循环 → train_step
      取微批 → forward_step → 模型、损失回调 → 前后向调度
      完成梯度同步 → optimizer.step → 成功时推进 scheduler
    按配置打点、验证和保存
```

这是一张逻辑路径图，省略重试、蒸馏、图捕获、异常处理和其他模型分支。读 [pretrain_gpt.py](https://raw.githubusercontent.com/NVIDIA/Megatron-LM/core_v0.21.0/pretrain_gpt.py) 的文件末尾，定位 `gpt_config_from_args`、`pretrain_cfg_container_from_args`、`set_run_config`。入口把训练配置、数据集提供函数和绑定好损失的 forward_step 交给 pretrain。旧教程里在入口直接找独立的 def loss_func，可能找不到。

## 八个值得下的断点

| 位置 | 搜索词 | 记录的证据 |
|---|---|---|
| [arguments.py](https://raw.githubusercontent.com/NVIDIA/Megatron-LM/core_v0.21.0/megatron/training/arguments.py)、[argument_utils.py](https://raw.githubusercontent.com/NVIDIA/Megatron-LM/core_v0.21.0/megatron/training/argument_utils.py) | parse_and_validate_args | 解析后参数及被覆盖的默认值 |
| [initialize.py](https://raw.githubusercontent.com/NVIDIA/Megatron-LM/core_v0.21.0/megatron/training/initialize.py)、[parallel_state.py](https://raw.githubusercontent.com/NVIDIA/Megatron-LM/core_v0.21.0/megatron/core/parallel_state.py) | initialize_model_parallel | 进程组成员、并行维度、设备 |
| [model_provider.py](https://raw.githubusercontent.com/NVIDIA/Megatron-LM/core_v0.21.0/model_provider.py)、[GPTModel](https://raw.githubusercontent.com/NVIDIA/Megatron-LM/core_v0.21.0/megatron/core/models/gpt/gpt_model.py) | model_provider、pre_process、post_process | 本 rank 是否包含嵌入和输出层 |
| [pretrain_gpt.py](https://raw.githubusercontent.com/NVIDIA/Megatron-LM/core_v0.21.0/pretrain_gpt.py) | get_batch、forward_step | token、labels、loss_mask 和 packed 元数据 |
| [losses.py](https://raw.githubusercontent.com/NVIDIA/Megatron-LM/core_v0.21.0/megatron/training/losses.py) | build_loss_func、language_model_loss | 原始损失和、有效数、报告字段 |
| [流水线调度器](https://raw.githubusercontent.com/NVIDIA/Megatron-LM/core_v0.21.0/megatron/core/pipeline_parallel/schedules.py) | get_forward_backward_func | 实际调度函数、预热数、微批缩放 |
| [finalize_model_grads](https://raw.githubusercontent.com/NVIDIA/Megatron-LM/core_v0.21.0/megatron/core/distributed/finalize_model_grads.py) | finalize_model_grads | DP 收尾、特殊梯度和总 token |
| [training.py](https://raw.githubusercontent.com/NVIDIA/Megatron-LM/core_v0.21.0/megatron/training/training.py) | train_step、update_successful | 更新结果、范数、跳步、学习率推进量 |

分布式调试不要只停住单个 rank 很久，其他进程可能在 collective 等到超时。更适合先做条件日志，只选一个 step、一个微批和有代表性的首尾 rank，把输出写到各自文件，再用逻辑 ID 排序。

## 第二遍追踪一条张量

先选普通 GPT、无额外 MTP、非 packed 路径。记录数据端 [b,S]，再查 TP 数据分发、CP 切片和嵌入后的 [S_local,b,H]。[GPT 层定义](https://raw.githubusercontent.com/NVIDIA/Megatron-LM/core_v0.21.0/megatron/core/models/gpt/gpt_layer_specs.py) 决定子模块实现，[TransformerBlock](https://raw.githubusercontent.com/NVIDIA/Megatron-LM/core_v0.21.0/megatron/core/transformer/transformer_block.py) 循环层堆叠，[TransformerLayer](https://raw.githubusercontent.com/NVIDIA/Megatron-LM/core_v0.21.0/megatron/core/transformer/transformer_layer.py) 组织 attention 与 MLP。PP 中段接收上游隐藏状态，不应强行假设每个 rank 都会得到完整原始 tokens。

到最后一段，先确认你观察到的是模型原始 logits、每位置交叉熵，还是损失统计。带 labels 的 GPT forward 可以直接走 loss 路径。若输出是 [b,S_local] 的逐位置损失，再做一次词表 softmax 没有意义。

## 第三遍核对更新状态

[training.py](https://raw.githubusercontent.com/NVIDIA/Megatron-LM/core_v0.21.0/megatron/training/training.py) 中先看 model_chunk.zero_grad_buffer 和 optimizer.zero_grad，再追前后向、更新返回值和调度器增量。若启用重叠，部分参数同步发生在下一轮前向使用参数之前。判断参数是否更新时，读取已经完成同步的对应分片。

示例日志字段如下。三个阶段记录相同的 run、step 和 rank，微批事件再加 microbatch_id、vp_stage 和实际样本 ID 摘要。

```text
batch    step=12 rank=37 micro=3  valid_count  shape  dtype
loss     step=12 rank=37 micro=3  loss_sum  denominator  group
update   step=12 rank=37          grad_norm  success  lr  consumed
```

## 自查

loss 报表正常，训练几乎不动。先检查成功更新次数和学习率，其次取某个参数在高精度主副本上的更新范数，再查计算图是否被 detach、梯度是否重复缩放。不能只用日志里一个归约后的 loss 证明反向执行正确。
