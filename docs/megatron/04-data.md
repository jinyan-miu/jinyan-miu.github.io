---
title: "从 JSONL 到样本索引"
summary: "分词、预处理、混合采样和数据恢复"
description: "分词、预处理、混合采样和数据恢复"
type: knowledge
chapter: 4
topic: Megatron
date: 2026-12-27
cover: midnight
---

训练进程启动后十分钟没有第一步日志，GPU 全空闲。先确认是不是还在构建数据索引。大语料上，预处理、首次索引构建和稳定取数是三个不同的阶段。

## 从一行文本到两类文件

先保存一份不可变的数据清单。每个来源记录文档数、原始字节、分词后 token 数、去重规则、训练验证切分、采样权重和分词器版本。按文档或题族先切分，再生成训练片段，避免同一篇长文的不同窗口泄漏到验证集。

以下命令示范在匹配标签的 Linux 环境预处理已存在的 JSONL。每行是带 text 字段的对象，分词器目录包含相应配置与词表。使用一个新输出前缀避免覆盖。参数依据 [数据准备](https://docs.nvidia.com/megatron/data-preparation) 和 [preprocess_data.py](https://raw.githubusercontent.com/NVIDIA/Megatron-LM/core_v0.21.0/tools/preprocess_data.py)。

```bash
python tools/preprocess_data.py \
  --input corpus.jsonl --json-keys text \
  --tokenizer-type HuggingFaceTokenizer \
  --tokenizer-model /data/my-tokenizer \
  --output-prefix /data/output/corpus \
  --workers 8 --append-eod
```

固定标签的普通文档路径按前缀、字段和粒度构造文件。这里应检查 `corpus_text_document.bin` 与 `corpus_text_document.idx`，训练数据前缀通常取到 `corpus_text_document`，去掉扩展名。若改为分句、多字段或多分片，按实际输出核对。[IndexedDataset](https://raw.githubusercontent.com/NVIDIA/Megatron-LM/core_v0.21.0/megatron/core/datasets/indexed_dataset.py) 描述二进制序列与索引读写。

**先抽检再并行处理**。取几条中英文、空行、特殊字符和超长记录，验证分词和解码。核对 BOS、EOS、EOD、PAD 的实际 ID，确认原始文本是否已含结束符。重复添加 EOD 会引入“结束后再次结束”的训练目标。参见 [Tokenizer 指南](https://docs.nvidia.com/megatron/tokenizers)。

## 三份训练索引如何配合

在 [GPTDataset](https://raw.githubusercontent.com/NVIDIA/Megatron-LM/core_v0.21.0/megatron/core/datasets/gpt_dataset.py) 搜索 `_build_document_sample_shuffle_indices`。把原始二进制索引和下列训练采样索引分开看。

| 索引 | 输入与输出 | 应检查的问题 |
|---|---|---|
| document_index | 文档排列位置 → 底层文档号 | 是否重复多个 epoch，末个 epoch 怎样处理 |
| sample_index | 样本边界 → 文档排列位置与文档内偏移 | 一条序列何时跨文档 |
| shuffle_index | 数据集访问序号 → 实际样本序号 | 恢复后能否继续同一顺序 |

例如两篇文档依次为 [A,B,E] 和 [C,D,E]，E 表示 EOD。若 S=4，且使用额外一个 token 的连续路径，首个窗口读取 [A,B,E,C,D]。输入为 [A,B,E,C]，目标为 [B,E,C,D]。跨文档是否可见，是否监督 E 后面的 C，取决于下一篇说明的 mask 设置。训练样本边界和原始文档边界不同。

## 混合数据为什么要数 token

假设 A 数据平均每篇 100 个位置，B 平均 900 个。各抽 100 篇时，按文档计各一半，按 token 计约 1:9。若按固定长度完成样本混合，权重更接近序列份额，还要扣除 padding 和掩码。[BlendedMegatronDatasetBuilder](https://raw.githubusercontent.com/NVIDIA/Megatron-LM/core_v0.21.0/megatron/core/datasets/blended_megatron_dataset_builder.py) 可用来查每个 split 如何分配目标样本。实测按来源累计有效标签数、重复次数和验证损失。

## 首批慢和稳态慢分别处理

- 首批慢。记录各 rank 可见的文件名、缓存命中、索引构建者、屏障到达时间和本地磁盘空间。多节点同时访问大量文件时，先确认元数据请求压力。
- 稳态慢。单独测 DataLoader 取批 P50/P99、主机到设备复制和 GPU 等待。扫描 worker 数，观察吞吐何时不再上升。worker 越多，主机内存、页缓存竞争和随机读取也可能增加。
- 恢复错位。比较数据清单、索引缓存键、随机状态、已消费样本和重新分片后的全局 ID 集合。预取队列读到的最后一个样本不一定已经完成更新。延伸读 [Data Loading at Scale](https://docs.nvidia.com/megatron/data-loading)。

## 自查

换分词器后词表大小没变，能否直接复用旧 .bin？仅靠词表大小无法判断。相同整数 ID 可能映射到不同文本，特殊符号或归一化也可能变化。先核对完整映射与分词规则，变化时重做预处理。
