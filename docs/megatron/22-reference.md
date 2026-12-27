---
title: "配置速查与闭卷自测"
summary: "参数映射、易混概念、计算题与答案"
description: "参数映射、易混概念、计算题与答案"
type: knowledge
chapter: 22
topic: Megatron
date: 2026-12-27
cover: valley
---

这是一页读启动脚本时用的索引。名称以本书选择的 Megatron-LM 入口和官方指南为参照。上层框架可能改用 YAML、Python dataclass 或其他名称，同一个字段也可能在组装后被覆盖。最终以目标版本的 --help、配置打印和实际进程组为准。

## 从启动参数找到实际对象

| 常见入口参数或字段 | 含义 | 首先检查 |
|---|---|---|
| --num-layers | Transformer 层数 L | PP 布局和虚拟块是否能容纳 |
| --hidden-size | 隐藏维 H | 与头数、头维、残差是否匹配 |
| --ffn-hidden-size | MLP 中间宽 F | 门控双投影与 TP 分块 |
| --num-attention-heads | 查询头数 A | 每 TP rank 分到多少头 |
| --num-query-groups | GQA 查询组数 K | 模型是否启用对应 GQA 语义 |
| --seq-length | 输入长度 S | 数据索引与位置编码是否一致 |
| --max-position-embeddings | 模型位置配置 | 长上下文缩放与 checkpoint |
| --tensor-model-parallel-size | TP | 机内链路、头和矩阵整除 |
| --sequence-parallel | SP | 复用 TP，不增加世界大小 |
| --context-parallel-size | CP | 长度、注意力后端与通信 |
| --pipeline-model-parallel-size | PP | 切层、P2P、首尾段负载 |
| --num-layers-per-virtual-pipeline-stage | 虚拟块的层数 | 它不等于模型块个数 |
| --micro-batch-size | b | 每数据副本每次微批序列数 |
| --global-batch-size | B | 固定批时能否被 b×D 整除 |
| --use-distributed-optimizer | 优化器分片 | 实际分片组、状态 dtype |
| --overlap-grad-reduce | 梯度归约与反向重叠 | 桶就绪和尾部等待 |
| --overlap-param-gather | 参数收集与后续计算重叠 | 是否在需要前完成收集 |
| --expert-model-parallel-size | EP | 专家总数、设备放置和副本 |
| --expert-tensor-parallel-size | ETP | 单个专家矩阵的并行宽度 |
| --moe-router-topk | 选中的专家数 | 分配数、路由平衡和额外工作 |
| --moe-token-dispatcher-type | token 派发方式 | 后端可用性和跨节点流量 |
| --bf16 | BF16 混合精度 | 主权重、梯度和关键计算的 dtype |
| --train-iters / --train-samples | 按更新或按样本规划训练 | 检查互斥、调度单位与恢复进度 |

参照 [并行策略指南](https://docs.nvidia.com/megatron/parallelism-guide)、[MoE 指南](https://docs.nvidia.com/megatron/moe) 和 [arguments.py](https://raw.githubusercontent.com/NVIDIA/Megatron-LM/core_v0.21.0/megatron/training/arguments.py)。找不到命令行字符串时看 [argument_utils.py](https://raw.githubusercontent.com/NVIDIA/Megatron-LM/core_v0.21.0/megatron/training/argument_utils.py) 的参数生成逻辑。完整参数清单和字段默认值应从所用代码环境生成，避免把这里的阅读索引当作启动文件。

## 容易混淆的术语

| 名称 | 技术含义 | 排障提醒 |
|---|---|---|
| rank / local rank | 全局进程序号 / 本机进程序号 | 可见设备顺序可能重映射 |
| GEMM | 通用矩阵乘法 | 过小的局部矩阵可能跑不满 |
| HBM | GPU 高带宽内存 | 容量和带宽是两个问题 |
| 1F1B / VPP | 一次前向交替一次反向 / 虚拟流水线 | 分别描述调度顺序和切块 |
| AG / RS / AR / A2A | 收集 / 分散归约 / 全归约 / 全互换 | 要同时标注组、消息量和调用频率 |
| Activation checkpointing | 少存激活并在反向重算 | 与磁盘训练检查点区分 |
| MTP | 多 token 预测 | 有辅助头时重新核对标签和损失，见 [多 token 预测](https://raw.githubusercontent.com/NVIDIA/Megatron-LM/core_v0.21.0/megatron/core/transformer/multi_token_prediction.py) |
| MFU | 模型计算速率相对理论峰值 | 写明 FLOPs 口径与设备精度 |
| PPL | 困惑度，按自然对数时为 exp(平均 NLL) | 先统一词表、评测集和 mask |
| SFT / PEFT | 监督微调 / 参数高效微调 | 一个描述目标，一个描述更新范围 |

## 十道闭卷题

1. 64 卡、T=4、C=2、P=2、b=2、B=256，D 与 m 各是多少？
2. rank 37 的上下文同伴和流水线同伴分别是谁？
3. 列并行的输入梯度为什么需要合并？
4. K 从 8 改成 32，最直接增大哪两块权重？
5. 为什么 SP 不增加独立的数据副本？
6. 8 个连续位置的因果注意力，两卡怎样分查询才各有 18 个合法注意力对？
7. 为什么 d_opt 从 4 提到 8，状态显存不减半？
8. 模型状态仅 7 GiB，实测峰值 40 GiB，优先收集哪些信息？
9. 32 卡 4 秒一步，64 卡 2.5 秒一步，全局批相同。强扩展效率是多少？
10. HF 导入后采样答案不同，最有信息量的第一个对照是什么？

## 参考答案

1. D=4，m=32。回读 [03 训练预算与批量换算](./03-batch.md)。
2. CP 同伴 33，PP 同伴 5，限本书给定的维度顺序。回读 [06 进程组和物理拓扑](./06-ranks.md)。
3. 共享输入参与所有输出分片，输入梯度是各分支贡献之和。回读 [07 张量并行 TP](./07-tensor.md)。
4. K 和 V 投影。Q 和 O 的宽度保持原样。回读 [02 从模型结构算出 8B](./02-architecture.md)。
5. 它复用 TP 组，改变部分激活的存储。回读 [08 序列与上下文并行](./08-context.md)。
6. 一张取 0、1、6、7，另一张取 2、3、4、5。回读 [08 序列与上下文并行](./08-context.md)。
7. 常驻的 6 B 没有一起分掉。每参数从 9 B 到 7.5 B。回读 [10 数据并行与分布式优化器](./10-optimizer.md)。
8. 分 rank、分阶段记录 allocated、reserved、设备总占用和在途微批。回读 [12 激活与显存峰值](./12-memory.md)。
9. (4/2.5)/2 = 80%。回读 [17 吞吐与 MFU 实测方法](./17-performance.md)。
10. 固定同一前缀 token 和同一掩码，对比 teacher forcing 下的目标概率及逐层输出。回读 [19 从预训练到后训练](./19-post-training.md)。
