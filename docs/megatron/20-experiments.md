---
title: "四个交互实验"
summary: "进程组、流水线、显存与吞吐"
description: "进程组、流水线、显存与吞吐"
type: knowledge
chapter: 20
topic: Megatron
date: 2026-12-27
cover: terminal
---

<script setup>
import MegaLab from "../.vitepress/theme/MegaLab.vue"
</script>

在每道实验题下调整参数，或打开<a href="/megatron-kit/reader.html#c20" target="_blank" rel="noopener">离线阅读版</a>。需要自己改代码时，可以查看 <a href="/megatron-kit/megatron.js" download>浏览器计算模块</a> 和 <a href="/megatron-kit/check.py" download>Python 自测脚本</a>。实验都在本地运行，不连接集群。

## 实验一　找出 rank 37 的通信伙伴

假设总共 64 个 rank，每台机器连续放置 8 个 rank。T=4、C=2、D=4、P=2。选择一个 rank，再切换观察哪种进程组。每行代表一个节点，选中的成员以底色和下方清单一起标出。

<MegaLab :number="1" />

**先预测再操作**。rank 37 的 TP 同伴都在节点 4，PP 同伴是节点 0 的 rank 5。选 DP×CP 可以看到 8 个成员。把当前 rank 切换成 5，再选 PP，组成员应完全一样。试着解释为什么“优化器按 8 路分片”和“全局批只按 4 个独立副本计算”能同时成立。回读 [06 进程组和物理拓扑](./06-ranks.md)。

## 实验二　给 1F1B 排一张时间表

每一小格代表一段计算时间。F 为前向，B 为反向，数字为从零开始的微批编号，空格代表等待。每一段每个时隙最多执行一个操作。这里前向和反向等时，跨段通信没有额外耗时。

<MegaLab :number="2" />

默认 P=2、m=3，8 个时隙中每段有 6 格计算，空泡率 25%。把 m 增到 8，检查总时隙是否变成 18。然后固定 m 调 P，沿着 F0、B0 追踪第一个样本。若把 F、B 耗时换成不同实测值，需按依赖事件重新排时间，不能继续按格数当秒数。

## 实验三　分片能省多少模型状态

采用 [02 从模型结构算出 8B](./02-architecture.md) 的 N 和 TP×PP=8 的平均分配，BF16 权重、FP32 主梯度和普通 Adam。第一个滑块选择优化器分片规模，第二个输入与模型状态**同一时刻**的额外显存，包含激活、通信区和临时张量。这里用均分作估计，不预测某台服务器一定能跑通。

<MegaLab :number="3" />

默认 d_opt=8、额外占用 12 GiB，平均状态 7.01 GiB，总计约 19.01 GiB。把分片降到 4 时，模型状态增至 8.41 GiB。将额外项调大，观察为什么只增加优化器分片数无法解救所有 OOM。回读 [10 数据并行与分布式优化器](./10-optimizer.md) 和 [12 激活与显存峰值](./12-memory.md)。

## 实验四　相同 MFU，真正学到的 token 可以不同

固定 64 卡、全局批 256、S=4096，每卡假设峰值 989 TFLOP/s。用 6N 口径估算训练负载。有效标签比例只影响有效吞吐，不自动免除在其他位置执行的算子。

<MegaLab :number="4" />

默认 2.5 秒对应每秒 419,430 个名义位置，近似 MFU 为 31.93%。将有效比例降到 75%，有效吞吐应约为每秒 314,573。再将步时改成 2.0 秒，判断哪项测量能说明优化更便宜。天数按完成一万亿名义位置计算，不含评测、保存或停机。

## Python 实验　用独立计算复核切分

在手册目录执行，使用 Python 3.9 或更高版本，只需标准库。Windows 若使用 Python 启动器，可把 python 改为 py -3。

```bash
python labs/check.py --test
python labs/check.py --rank 37
python labs/check.py --world 32 --tp 4 --cp 1 --pp 2 --rank 9
python labs/check.py --batch 250
```

前三条应成功。最后一条故意构造无法完整划分的全局批，预期给出错误并返回非零退出码。第二个配置中 D=4、m=32，CP 改成 1 后权重合组只有 4 个 rank。该工具只覆盖规则网格、固定头数、等层切分和指定的序列切片限制，不会自动验证 GPU 或后端兼容性。

自测在所有 64 个 rank 上检查组成员的一致性。再用不等宽的词表分片验证稳定交叉熵，包括数值很大的 logits。最后用一个两层 tanh 小网络，比较分片前向和完整前向，以及解析输入梯度与中心有限差分。它检查矩阵分块的数学关系，没有调用 NCCL 或运行真实训练。
