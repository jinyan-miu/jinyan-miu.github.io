---
title: "一条轨迹的张量契约"
summary: "token 对齐、mask、packing 与梯度归约"
description: "token 对齐、mask、packing 与梯度归约"
type: knowledge
chapter: 6
topic: RL Infra
date: 2026-12-27
cover: terminal
---

某次重构把回答按长度排序，GPU 利用率上升，训练却逐渐失效。原因是代码仍按相邻四行计算组均值。排序保留了所有 token，也悄悄改变了“与谁比较”。

## 给每条数据一个稳定身份

下面是建议的数据契约，字段名不绑定具体框架。B 表示实际回答数，S 是带输入的总长度，T 是输出区间长度，Vocab 是词表大小。

| 字段 | 形状或粒度 | 验收条件 |
|---|---|---|
| run_id、draw_id、sample_id、attempt | 每个回答 | 同一抽题事件内唯一，重试可去重 |
| prompt_id、group_id | 每个回答 | 允许同题被重复抽中，独立抽样组不合并 |
| policy_version、sampling_spec | 每条或每动作 | 能识别混合版本和温度等变换 |
| input_ids、attention_mask、position_ids | [B,S] | 还原生成前缀、padding 方向和位置 |
| response_ids、action_mask | [B,T] | 工具返回可在输出区，策略 mask 为零 |
| behavior_logp、old_logp、ref_logp | 各 [B,T]，按需 | 注明变换前后，定位到实际动作 |
| reward、reward_status、stop_reason | [B] 或分步 | 答错、超时、截断可区分 |
| values、advantages、returns | 按时间步 | 记录是否含末状态 bootstrap |

一个可靠的逻辑键可以是 `(run_id, draw_id, sample_index)`。attempt 是同一逻辑键下的尝试号。结果提交只接受一个有效尝试。组在跨卡重排前聚合，或按全局组键交换分数和计数，计算后用 sample_id 回填。

## 为什么第一个回答 token 需要前一格的 logits

假设序列已经过 chat template，前两格是输入，后面依次为模型调用、工具返回、模型结论、模型生成的 EOS 和 padding。

```text
索引            0    1    2     3     4     5     6
token          BOS   Q   CALL  OBS   ANS   EOS   PAD
attention       1    1    1     1     1     1     0
action_mask     0    0    1     0     1     1     0
目标来自 logits  —    0    1     2     3     4     5
```

模型需要看见 OBS 才能产生 ANS。OBS 不是它选择的动作，所以在注意力中可见，在损失里排除。EOS 这里是模型采样的，若由环境强插则另记。[Transformers · Chat Templates](https://huggingface.co/docs/transformers/chat_templating) 说明不同模型的角色标记可能不同，重复加入 BOS/EOS 会使整条轨迹错位。[verl · Agent Loop](https://verl.readthedocs.io/en/latest/advance/agent_loop.html) 给出工具返回掩码的实例。

```python
# PyTorch 示意。这里的 mask 与完整 input_ids 等长，PAD 是合法词表 ID
logits = model(input_ids=ids, attention_mask=attn, position_ids=pos).logits
target = ids[:, 1:]
logp = logits[:, :-1].float().log_softmax(-1)
picked = logp.gather(-1, target.unsqueeze(-1)).squeeze(-1)
valid = action_mask[:, 1:].bool() & attn[:, 1:].bool()
selected = picked[valid]
```

这是检查位移的朴素写法，计算的是原始 softmax。生产实现可分块或融合 logprob，避免物化完整 FP32 张量。如果 labels 用 −100 表示忽略，gather 前要用合法索引替换，之后再屏蔽。若 mask 已经是回答区间长度，按区间坐标映射，不要再次右移。

## Packing 会引入三个独立问题

1. 注意力边界。两个样本拼在一起，后者不能看到前者的尾部。使用分段因果注意力或变长 kernel 的累计长度信息。只重置 position_id 不会自动隔离注意力。
2. 标签边界。排除从样本 A 最后位置到 B 首 token 的跨段预测。对每段核对第一个和最后一个有效动作。
3. 还原顺序。保存 offsets 和逆排列。把拼接后逐动作 logprob 拆回原样本，在一致精度与 dropout 设置下和未拼接结果比较。

## DDP 的分母错了会发生什么

两张卡分别有 2 和 8 个有效 token，局部每 token 平均损失为 1 和 3。局部均值再做 DDP 平均给出 2，目标全局 token 均值应为 2.6。假设梯度归约按 D 个副本平均，N 为全局所有累积微批的有效 token 数，则每张卡反传 `D × local_loss_sum / N`。推导很简单，归约的 1/D 恰好抵消前面的 D。归约语义参考 [PyTorch 2.8 · DDP](https://docs.pytorch.org/docs/2.8/generated/torch.nn.parallel.DistributedDataParallel.html)。

使用框架自带的梯度累积缩放时先核对是否另除累积次数。全局 N 为零，所有 rank 共同跳过。局部 N 为零但全局非零，该 rank 仍须参加相同集合通信，保留可微零损失路径。不能靠 NaN 乘零来清洗非有限值。

## 回归测试

固定两道题，一组全对一组全错，正确分组的中心化优势全为零。两组交错排列后仍应为零。随后把其中一条改为相反奖励，应只有该组产生非零优势。最后逐项比较单卡与双卡的有效 token 总数、梯度范数和一个小参数张量。
