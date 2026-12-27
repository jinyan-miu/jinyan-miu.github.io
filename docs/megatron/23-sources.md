---
title: "论文与源码阅读地图"
summary: "按主题索引所有参考资料"
description: "按主题索引所有参考资料"
type: knowledge
chapter: 23
topic: Megatron
date: 2026-12-27
cover: valley
---

这里列出 92 个参考入口。同一仓库的不同源文件分别计数。论文用来追设计动机，固定标签源码用来核实行为，开发指南用来查约束与工具用法。NVIDIA 的无版本文档可能默认展示 nightly，Bridge 与下游项目也有独立版本，请勿把它们当成已经联合验证的依赖清单。

## 最短精读路线

1. 先读 Megatron-LM 原论文的两层 MLP 图，再读张量并行层。用 [07 张量并行 TP](./07-tensor.md) 中的两张卡证明为什么一处求和就够。
2. 从 2021 年的 Megatron 大规模训练论文追到 pipeline_parallel/schedules.py。画出 [09 流水线并行 PP](./09-pipeline.md) 的 8 个时隙。
3. 对照 2022 年的激活重计算论文和分布式优化器的显存表。分清减少激活与减少优化器状态的两种收益。
4. 打开两卡演示、pretrain_gpt.py、training.py，标出取数、反向、更新与保存。按 [14 训练源码逐步跟踪](./14-source.md) 记录你能实际观测的字段。
5. 做 [21 综合项目与实验报告](./21-design.md) 的对照计划，按问题回查下面的源码。若在当前版本找不到旧教程里的函数，先查兼容入口和发布说明。

## 训练原理

| 资料 | 带着什么问题读 |
|---|---|
| [Transformer](https://arxiv.org/abs/1706.03762) | 注意力与残差 |
| [Megatron-LM](https://arxiv.org/abs/1909.08053) | 列切与行切 |
| [Megatron 大规模训练](https://arxiv.org/abs/2104.04473) | 批量和交错流水 |
| [Reducing Activation Recomputation](https://arxiv.org/abs/2205.05198) | SP 与选择性重计算 |
| [GPipe](https://arxiv.org/abs/1811.06965) | 流水线切分和气泡 |
| [ZeRO](https://arxiv.org/abs/1910.02054) | 状态分片 |
| [GQA](https://arxiv.org/abs/2305.13245) | 查询头和 KV 头 |
| [FlashAttention](https://arxiv.org/abs/2205.14135) | IO 与分块 |
| [GLU Variants](https://arxiv.org/abs/2002.05202) | 门控 MLP |
| [RMSNorm](https://arxiv.org/abs/1910.07467) | 均方根归一化 |
| [RoFormer](https://arxiv.org/abs/2104.09864) | 旋转位置编码 |
| [Adam](https://arxiv.org/abs/1412.6980) | 一阶与二阶矩 |
| [混合精度训练](https://arxiv.org/abs/1710.03740) | 主权重与缩放 |
| [Switch Transformers](https://arxiv.org/abs/2101.03961) | 专家路由和容量 |
| [DeepSpeed-Ulysses](https://arxiv.org/abs/2309.14509) | 全互换切序列与头 |
| [Chinchilla](https://arxiv.org/abs/2203.15556) | 模型、数据与计算预算 |
| [LoRA](https://arxiv.org/abs/2106.09685) | 增量矩阵 |

## 官方开发指南

| 资料 | 带着什么问题读 |
|---|---|
| [Core 0.21.0 发布说明](https://github.com/NVIDIA/Megatron-LM/releases/tag/core_v0.21.0) | 本书源码基线 |
| [Core 总览](https://docs.nvidia.com/megatron) | 库与训练程序的边界 |
| [环境安装](https://docs.nvidia.com/megatron/install) | 核对容器和构建依赖 |
| [首次训练](https://docs.nvidia.com/megatron/quickstart) | 最小两卡例子 |
| [并行策略指南](https://docs.nvidia.com/megatron/parallelism-guide) | 先判断切分对象 |
| [数据准备](https://docs.nvidia.com/megatron/data-preparation) | 预处理与文件命名 |
| [Data Loading at Scale](https://docs.nvidia.com/megatron/data-loading) | 索引与文件系统压力 |
| [Tokenizer 指南](https://docs.nvidia.com/megatron/tokenizers) | 特殊符号和词表 |
| [分布式优化器](https://docs.nvidia.com/megatron/dist-optimizer) | 按 dtype 计算每参数字节 |
| [Megatron-FSDP](https://docs.nvidia.com/megatron/megatron-fsdp) | 分片级别 |
| [MoE 指南](https://docs.nvidia.com/megatron/moe) | 路由、调度和参数约束 |
| [激活卸载](https://docs.nvidia.com/megatron/fine-grained-activation-offloading) | 显存和传输交换 |
| [可观测性](https://docs.nvidia.com/megatron/observability) | 跟踪阶段和跨度 |
| [流水线事件关联](https://docs.nvidia.com/megatron/pipeline-parallel) | 对齐多进程时间线 |
| [确定性训练](https://docs.nvidia.com/megatron/deterministic-training) | 可复现性边界 |
| [进程组接口迁移](https://docs.nvidia.com/megatron/parallel-state-deprecation) | 显式传递进程组 |
| [路由重放设计](https://docs.nvidia.com/megatron/moe/router-replay) | 训练与采样的一致性 |

## 固定标签的训练入口和数据

| 资料 | 带着什么问题读 |
|---|---|
| [两卡最小循环](https://raw.githubusercontent.com/NVIDIA/Megatron-LM/core_v0.21.0/examples/run_simple_mcore_train_loop.py) | 先读 main 和保存路径 |
| [pretrain_gpt.py](https://raw.githubusercontent.com/NVIDIA/Megatron-LM/core_v0.21.0/pretrain_gpt.py) | 模型、取数与前向 |
| [model_provider.py](https://raw.githubusercontent.com/NVIDIA/Megatron-LM/core_v0.21.0/model_provider.py) | 模型分段构建 |
| [training.py](https://raw.githubusercontent.com/NVIDIA/Megatron-LM/core_v0.21.0/megatron/training/training.py) | pretrain 和 train_step |
| [arguments.py](https://raw.githubusercontent.com/NVIDIA/Megatron-LM/core_v0.21.0/megatron/training/arguments.py) | 检查约束与参数验证 |
| [argument_utils.py](https://raw.githubusercontent.com/NVIDIA/Megatron-LM/core_v0.21.0/megatron/training/argument_utils.py) | 参数生成逻辑 |
| [initialize.py](https://raw.githubusercontent.com/NVIDIA/Megatron-LM/core_v0.21.0/megatron/training/initialize.py) | 初始化和随机数 |
| [checkpointing.py](https://raw.githubusercontent.com/NVIDIA/Megatron-LM/core_v0.21.0/megatron/training/checkpointing.py) | 保存和恢复策略 |
| [losses.py](https://raw.githubusercontent.com/NVIDIA/Megatron-LM/core_v0.21.0/megatron/training/losses.py) | 损失和有效 token 计数 |
| [preprocess_data.py](https://raw.githubusercontent.com/NVIDIA/Megatron-LM/core_v0.21.0/tools/preprocess_data.py) | 文件前缀和字段 |
| [GPTDataset](https://raw.githubusercontent.com/NVIDIA/Megatron-LM/core_v0.21.0/megatron/core/datasets/gpt_dataset.py) | 样本索引、错位与掩码 |
| [IndexedDataset](https://raw.githubusercontent.com/NVIDIA/Megatron-LM/core_v0.21.0/megatron/core/datasets/indexed_dataset.py) | 底层索引布局 |
| [BlendedMegatronDatasetBuilder](https://raw.githubusercontent.com/NVIDIA/Megatron-LM/core_v0.21.0/megatron/core/datasets/blended_megatron_dataset_builder.py) | 混合数据构建 |

## 固定标签的 Core 实现

| 资料 | 带着什么问题读 |
|---|---|
| [parallel_state.py](https://raw.githubusercontent.com/NVIDIA/Megatron-LM/core_v0.21.0/megatron/core/parallel_state.py) | RankGenerator 与组成员 |
| [ProcessGroupCollection](https://raw.githubusercontent.com/NVIDIA/Megatron-LM/core_v0.21.0/megatron/core/process_groups_config.py) | 传递 TP、DP 等通信组 |
| [微批计算器](https://raw.githubusercontent.com/NVIDIA/Megatron-LM/core_v0.21.0/megatron/core/num_microbatches_calculator.py) | 固定批量和爬坡 |
| [GPTModel](https://raw.githubusercontent.com/NVIDIA/Megatron-LM/core_v0.21.0/megatron/core/models/gpt/gpt_model.py) | Embedding、Decoder 和输出 |
| [GPT 层定义](https://raw.githubusercontent.com/NVIDIA/Megatron-LM/core_v0.21.0/megatron/core/models/gpt/gpt_layer_specs.py) | 本地实现与加速组件 |
| [TransformerBlock](https://raw.githubusercontent.com/NVIDIA/Megatron-LM/core_v0.21.0/megatron/core/transformer/transformer_block.py) | 层堆叠与重计算 |
| [TransformerLayer](https://raw.githubusercontent.com/NVIDIA/Megatron-LM/core_v0.21.0/megatron/core/transformer/transformer_layer.py) | 单层残差路径 |
| [Attention](https://raw.githubusercontent.com/NVIDIA/Megatron-LM/core_v0.21.0/megatron/core/transformer/attention.py) | QKV 与输出投影 |
| [MLP](https://raw.githubusercontent.com/NVIDIA/Megatron-LM/core_v0.21.0/megatron/core/transformer/mlp.py) | 门控与两次投影 |
| [TP 线性层](https://raw.githubusercontent.com/NVIDIA/Megatron-LM/core_v0.21.0/megatron/core/tensor_parallel/layers.py) | 列并行与行并行 |
| [TP 通信映射](https://raw.githubusercontent.com/NVIDIA/Megatron-LM/core_v0.21.0/megatron/core/tensor_parallel/mappings.py) | 前向与反向配对 |
| [旧交叉熵入口](https://raw.githubusercontent.com/NVIDIA/Megatron-LM/core_v0.21.0/megatron/core/tensor_parallel/cross_entropy.py) | 查看迁移目标 |
| [Core 工具函数](https://raw.githubusercontent.com/NVIDIA/Megatron-LM/core_v0.21.0/megatron/core/utils.py) | CP 切片与数据分发 |
| [流水线调度器](https://raw.githubusercontent.com/NVIDIA/Megatron-LM/core_v0.21.0/megatron/core/pipeline_parallel/schedules.py) | 调度选择与损失缩放 |
| [P2P 通信实现](https://raw.githubusercontent.com/NVIDIA/Megatron-LM/core_v0.21.0/megatron/core/pipeline_parallel/p2p_communication.py) | 相邻阶段收发 |
| [Megatron DDP](https://raw.githubusercontent.com/NVIDIA/Megatron-LM/core_v0.21.0/megatron/core/distributed/distributed_data_parallel.py) | 梯度同步和发布 |
| [DDP 配置](https://raw.githubusercontent.com/NVIDIA/Megatron-LM/core_v0.21.0/megatron/core/distributed/distributed_data_parallel_config.py) | 分桶和重叠开关 |
| [finalize_model_grads](https://raw.githubusercontent.com/NVIDIA/Megatron-LM/core_v0.21.0/megatron/core/distributed/finalize_model_grads.py) | 特殊参数与全局缩放 |
| [DistributedOptimizer](https://raw.githubusercontent.com/NVIDIA/Megatron-LM/core_v0.21.0/megatron/core/optimizer/distrib_optimizer.py) | 分片与更新 |
| [优化器包装](https://raw.githubusercontent.com/NVIDIA/Megatron-LM/core_v0.21.0/megatron/core/optimizer/optimizer.py) | 梯度检查与裁剪 |
| [OptimizerParamScheduler](https://raw.githubusercontent.com/NVIDIA/Megatron-LM/core_v0.21.0/megatron/core/optimizer_param_scheduler.py) | 学习率和权重衰减 |
| [分布式检查点](https://raw.githubusercontent.com/NVIDIA/Megatron-LM/core_v0.21.0/megatron/core/dist_checkpointing/serialization.py) | 分片状态保存和加载 |
| [MoE Router](https://raw.githubusercontent.com/NVIDIA/Megatron-LM/core_v0.21.0/megatron/core/transformer/moe/router.py) | TopK 与负载均衡 |
| [Token Dispatcher](https://raw.githubusercontent.com/NVIDIA/Megatron-LM/core_v0.21.0/megatron/core/transformer/moe/token_dispatcher.py) | 分发与合并 |
| [MoELayer](https://raw.githubusercontent.com/NVIDIA/Megatron-LM/core_v0.21.0/megatron/core/transformer/moe/moe_layer.py) | 专家前后向 |
| [多 token 预测](https://raw.githubusercontent.com/NVIDIA/Megatron-LM/core_v0.21.0/megatron/core/transformer/multi_token_prediction.py) | 辅助预测头与 loss |

## 工具链与下游

| 资料 | 带着什么问题读 |
|---|---|
| [Transformer Engine 精度指南](https://docs.nvidia.com/deeplearning/transformer-engine/examples/fp8_primer.html) | FP8 格式和缩放 |
| [torchrun](https://docs.pytorch.org/docs/2.8/elastic/run.html) | 进程、节点与 rendezvous |
| [PyTorch Distributed](https://docs.pytorch.org/docs/2.8/distributed.html) | 进程组和分布式调试 |
| [PyTorch Profiler](https://docs.pytorch.org/docs/2.8/profiler.html) | 短窗口采集 |
| [CUDA 语义](https://docs.pytorch.org/docs/2.8/notes/cuda.html) | 异步计时与内存 |
| [NCCL 集合通信](https://docs.nvidia.com/deeplearning/nccl/user-guide/docs/usage/collectives.html) | 操作语义与 rank 顺序 |
| [NCCL 故障指南](https://docs.nvidia.com/deeplearning/nccl/user-guide/docs/troubleshooting.html) | 排查拓扑与传输 |
| [nccl-tests](https://github.com/NVIDIA/nccl-tests) | 独立带宽和正确性测试 |
| [Nsight Systems](https://docs.nvidia.com/nsight-systems/UserGuide/index.html) | 观察跨流并发和空洞 |
| [Megatron Bridge](https://docs.nvidia.com/nemo/megatron-bridge/latest/) | 训练配方与模型互转 |
| [Bridge 转换指南](https://docs.nvidia.com/nemo/megatron-bridge/latest/bridge-guide.html) | HF 导入与导出 |
| [权重映射细节](https://docs.nvidia.com/nemo/megatron-bridge/latest/bridge-tech-details.html) | QKV 与门控合并 |
| [Bridge PEFT](https://docs.nvidia.com/nemo/megatron-bridge/latest/training/peft.html) | 适配器配置 |
| [Bridge Packed Sequences](https://docs.nvidia.com/nemo/megatron-bridge/latest/training/packed-sequences.html) | 分段注意力与打包 |
| [vLLM 权重更新](https://docs.vllm.ai/en/latest/training/weight_updates/) | 推理侧权重切换 |
| [verl v0.10.0 入口](https://raw.githubusercontent.com/verl-project/verl/v0.10.0/verl/trainer/main_ppo.py) | 角色和训练器 |
| [slime v0.4.0 入口](https://raw.githubusercontent.com/THUDM/slime/v0.4.0/train.py) | 更新与发布 |
| [AReaL v2.1.2 示例](https://raw.githubusercontent.com/areal-project/AReaL/v2.1.2/examples/math/gsm8k_grpo.yaml) | 辨识实际训练后端 |
| [RLinf v0.4 数学配置](https://raw.githubusercontent.com/RLinf/RLinf/v0.4/examples/reasoning/config/math/qwen2.5-1.5b-grpo-megatron.yaml) | Megatron 与采样器的资源分配 |

## 升级一个版本时

保留旧环境的参数、数据清单、固定 token 样本和检查点。对比新旧入口的 CLI 解析、进程组、损失缩放、默认通信方式和保存格式。跑通固定样本的前向、一次更新以及保存恢复后，再扩大训练规模。
