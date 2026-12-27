---
title: "从两卡到多机启动"
summary: "环境、torchrun、日志与验收"
description: "环境、torchrun、日志与验收"
type: knowledge
chapter: 15
topic: Megatron
date: 2026-12-27
cover: dusk
---

先把“程序能启动”“模型能更新”“大规模作业稳定”拆成三个验收项。下面使用官方仓库内置的两卡小模型检查环境，再给出多机启动骨架。命令面向已准备好的 Linux GPU 训练环境，不在 Windows 本地直接运行。示例未在本机执行 GPU 训练。

## 固定源码和运行环境

从 [环境安装](https://docs.nvidia.com/megatron/install) 选择与目标版本匹配的训练环境。使用现成容器时记录镜像摘要、驱动、CUDA、PyTorch、NCCL 和 Transformer Engine。若从源码构建，需要核对扩展的编译依赖，安装 Core 基础包后还应检查训练所需模块。在线指南可能默认指向 nightly，实际行为以固定标签和 --help 为准。

```bash
git clone --branch core_v0.21.0 --depth 1 \
  https://github.com/NVIDIA/Megatron-LM.git Megatron-LM-021
cd Megatron-LM-021
git rev-parse HEAD
nvidia-smi -L
nvidia-smi topo -m
python -c "import torch, megatron.core as mc; print(torch.__version__, torch.version.cuda, torch.cuda.device_count(), mc.__file__)"
```

若源码和 site-packages 有两套 Core，记录 mc.__file__ 实际指向。多机时逐台检查相同路径在各节点的内容。训练前确认数据、缓存和检查点目录权限，以及各节点 GPU 可见性和设备顺序。

## 官方两卡冒烟测试

在上述仓库根目录和已经装好依赖的环境执行。以下是 [首次训练](https://docs.nvidia.com/megatron/quickstart) 的两进程演示，加了独立工作目录。[两卡最小循环](https://raw.githubusercontent.com/NVIDIA/Megatron-LM/core_v0.21.0/examples/run_simple_mcore_train_loop.py) 在当前工作目录保存 ckpt，重复使用同一路径会混淆不同次测试。

```bash
repo="$PWD"
run_dir="$(mktemp -d)"
echo "$run_dir"
(
  set -euo pipefail
  cd "$run_dir"
  export PYTHONPATH="$repo${PYTHONPATH:+:$PYTHONPATH}"
  torchrun --standalone --nproc_per_node=2 \
    "$repo/examples/run_simple_mcore_train_loop.py" 2>&1 | tee train.log
)
```

预期检查如下。两个本地进程各占正确设备，TP=2、PP=1。首次可能编译数据辅助组件。查看 iteration 0 至 4 的输出，确认损失有限，随后检查 ckpt 目录和模型成功加载的信息。模拟随机数据没有真实语言学习目标，不要求五步损失单调下降。此演示的保存路径只验证模型分片读写，不能证明优化器和数据游标可恢复。

## 将真实作业拆成硬件层与训练层

[torchrun](https://docs.pytorch.org/docs/2.8/elastic/run.html) 的 torchrun 为各进程提供 RANK、LOCAL_RANK、WORLD_SIZE 等变量。下面为静态多机骨架。每台机器启动一次，节点序号各不相同。先由作业系统提供节点数、每节点 GPU 数、主节点地址和同一作业使用的端口。

```bash
# Bash 函数。调用时传入已经核验的完整训练参数
launch_gpt() {
  torchrun --nnodes="${NNODES:?}" \
    --nproc_per_node="${GPUS_PER_NODE:?}" \
    --node_rank="${NODE_RANK:?}" \
    --master_addr="${MASTER_ADDR:?}" --master_port="${MASTER_PORT:?}" \
    pretrain_gpt.py "$@"
}
```

如果调度器已经为每张卡启动一个 Python 进程，就不要再让每个进程重复派生一整台的工作进程。64 卡应核对 64 个进程、64 个唯一的全局 rank 和每节点 8 个不同的设备绑定。

## 贯穿案例的部分覆盖参数

以下片段说明换算关系。它还缺分词器、数据、模型变体、学习率、训练时长和存储路径，不能单独启动训练。先在固定仓库打印 `python pretrain_gpt.py --help`，再把这些值合并到匹配模型的完整脚本。

```bash
parallel_args=(
  --tensor-model-parallel-size 4
  --context-parallel-size 2
  --pipeline-model-parallel-size 2
  --sequence-parallel
  --micro-batch-size 2 --global-batch-size 256
  --seq-length 4096 --max-position-embeddings 4096
  --use-distributed-optimizer --bf16
)
```

特意保留基础配置，先确认损失与数值，再单独开通信重叠。小集群不能仅把 NNODES 改小。本例若只有 8 卡，T×C×P=16 已大于 W，需要先换并行方案。

## 验收清单

先两卡确认模拟前后向与保存，再在单机跑一小批真实文本，核对 token、loss 和参数更新，随后跨两节点验证组网和共享存储。最后扩至目标规模，分开测冷启动和稳定窗口。任何一级失败都保留第一条异常及对应 rank 的前序日志。
