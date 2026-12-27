---
title: "从预训练到后训练"
summary: "Bridge 转换、SFT、LoRA 与 RL 框架"
description: "Bridge 转换、SFT、LoRA 与 RL 框架"
type: knowledge
chapter: 19
topic: Megatron
date: 2026-12-27
cover: terminal
---

已有一套 Megatron 训练权重，下一步想做 SFT 或接 RL。首先验证同一串 token 在两个后端是否得到一致的下一词分布。只有能解释差异，才能判断后续变化来自训练还是模型搬运。

## 一次格式转换包含哪些契约

[Bridge 转换指南](https://docs.nvidia.com/nemo/megatron-bridge/latest/bridge-guide.html) 和 [权重映射细节](https://docs.nvidia.com/nemo/megatron-bridge/latest/bridge-tech-details.html) 介绍 Hugging Face 与 Megatron 间的模型桥接。导入时先识别受支持的模型结构，再为目标拓扑建立并行布局。映射规则负责参数名称、结构变换、切分和跨组通信。导出时按相反方向还原。检查点分片格式能被读入，仍需验证逻辑含义。

| 需要核查 | 常见错误 | 最小检查 |
|---|---|---|
| Tokenizer、BOS、EOS、词表 padding | 同一句话变成不同 ID | 固定完整 input_ids 比较 |
| RoPE、频率基数、长上下文缩放 | 短前缀通过，长前缀漂移 | 短、中、长位置分别看误差 |
| QKV 与 GQA | 形状正确，头顺序错误 | 给每组 Q/K/V 一个可识别的小张量 |
| Gate / Up | 融合时交换两条支路 | 对比激活前两路与激活后乘积 |
| TP / PP / EP | 分片轴、层号、专家号不一致 | 还原指定层完整张量抽样比对 |
| 输入输出权重 | 应共享却独立，或反向 | 核对配置、数值和一次更新 |

例如 32 个 Q 头、8 个 KV 头，典型按组交错表示包含每组 4 个 Q、1 个 K、1 个 V 头。源端若分别保存 Q、K、V 三个矩阵，直接按行拼起来即使输出宽度同为 6144，也可能打乱分组。应以对应模型的 QKVMapping 为准。

## 做一次有判据的往返验证

先固定分词后的 token、位置和掩码，关闭 dropout 与随机采样。保存源模型 embedding、第一层、若干中间层和最终 logits 的小切片。在目标端按相同前缀重算。比较绝对误差的最大值与分位数、目标 token 的 logprob 差、Top-k 重叠。用同一后端重复执行或高精度基线确定容差，避免给所有模型强加同一阈值。

若 embedding 相同且第一层就偏，优先检查 QKV、归一化和位置。如果只在最后层差异大，检查词表行、共享权重和输出缩放。若教师强制前向一致但随机生成文本不同，继续看温度、截断策略、采样实现和随机数，不能单凭最终文本判错。

## SFT 与 LoRA 会改什么

SFT 仍可用因果交叉熵，但监督 mask 往往只保留 assistant 的目标位置。系统提示、用户输入和工具返回作为上下文可见。打包时防止上个样本末尾预测下个样本开头。对比每样本平均和每有效 token 平均，检查模板新增的特殊符号。

[LoRA](https://arxiv.org/abs/2106.09685) 通过低秩增量改变特定矩阵。若矩阵为 [out,in]，秩 r 的两个因子共有 r×(in+out) 个参数。对 4096×4096 的投影取 r=16，仅 131,072 个增量参数，占原矩阵约 0.78%。还要储存冻结权重、激活和部分通信缓冲。参照 [Bridge PEFT](https://docs.nvidia.com/nemo/megatron-bridge/latest/training/peft.html) 核对适配器目标层、比例、分片方式和推理端是合并还是单独加载。

## 接上 RL Infra 的四个框架

以下链接沿用上一套手册的阅读标签，属于架构对照。它们与本书固定的 Core 标签没有做联合兼容性测试。项目可能固定不同分支和补丁，启动时优先按该项目的依赖组合复现。

| 入口 | 从哪里接着看 | 从 Megatron 侧核对 |
|---|---|---|
| [slime v0.4.0 入口](https://raw.githubusercontent.com/THUDM/slime/v0.4.0/train.py) | actor_model.update_weights 与采样接入 | 训练分片怎样转给推理 TP |
| [verl v0.10.0 入口](https://raw.githubusercontent.com/verl-project/verl/v0.10.0/verl/trainer/main_ppo.py) | TaskRunnerV1、训练器模式和 agent loop | 实际 actor 后端、每更新回答数和掩码 |
| [RLinf v0.4 数学配置](https://raw.githubusercontent.com/RLinf/RLinf/v0.4/examples/reasoning/config/math/qwen2.5-1.5b-grpo-megatron.yaml) | 训练 backend、rollout 和角色放置 | 权重同步周期、组大小与微批 |
| [AReaL v2.1.2 示例](https://raw.githubusercontent.com/areal-project/AReaL/v2.1.2/examples/math/gsm8k_grpo.yaml) | actor.backend、采样与准入配置 | 这个示例是 FSDP，切勿默认它已启用 Megatron |

在 RL 中，策略损失来自采样动作的概率和优势，不能继续用所有位置的 SFT 平均交叉熵代替。[vLLM 权重更新](https://docs.vllm.ai/en/latest/training/weight_updates/) 描述推理侧权重更新。发布时记录训练快照版本、推理副本版本、缓存处理和探针结果。MoE 还需关注不同后端的选路差异，参考 [路由重放设计](https://docs.nvidia.com/megatron/moe/router-replay)。

## 自查

TP4 的训练端迁到 TP2 推理端，词表补齐行数变了。先在完全一致的真实词表与正确掩码下比较 logits 和归一化，检查额外行是否进入 softmax。若只对齐选中词的原始分数，仍可能漏掉概率分母变化。
