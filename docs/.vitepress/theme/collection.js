import { data as entries } from './entries.data.js'
import { BrainCircuit, Layers, Network, Cpu, Boxes, BookMarked, Library } from 'lucide-vue-next'

export const sections = { home:'首页', blog:'博客', knowledge:'知识库', guide:'RL Infra', megatron:'Megatron', papers:'论文笔记', projects:'项目', about:'关于' }
const routes = { home:'/', guide:'/rl-infra/', megatron:'/megatron/' }
export const link = key => routes[key] || '/'+key+'.html'
export const numberLabel=n=>String(n).padStart(2,'0')
export const manuals=[
  {
    type:'megatron', title:'Megatron 大模型训练手册', cover:'midnight', date:'2026-12-27',
    summary:'从两卡训练循环到 64 卡方案，拆解模型并行、显存开销和训练吞吐。',
    intro:'用一个 80 亿参数的语言模型，算清训练预算，画出 64 张卡的通信关系，再跟着源码走完一次更新。四个交互实验可以直接在浏览器里做。',
    kit:'/megatron-kit/', pdf:'Megatron-Training.pdf', pages:54, zip:'Megatron-Training-Kit.zip',
    groups:[[1,5,'模型、预算与数据'],[6,10,'把模型分布到多张卡'],[11,13,'精度、显存与稀疏模型'],
      [14,19,'读源码，跑作业，查故障'],[20,23,'实验与查阅']]
  },
  {
    type:'guide', title:'RL Infra 学习手册', cover:'alpine', date:'2026-12-27',
    summary:'从第一条轨迹开始，读懂训练闭环、系统设计与四个框架的源码。',
    intro:'跟着一条训练样本，从生成、判分和梯度更新，一路追踪到新权重回到推理端。全册 23 篇，含四个框架的源码导读和四个交互实验。',
    kit:'/rl-kit/', pdf:'RL-Infra-Guide.pdf', pages:54, zip:'RL-Infra-Study-Kit.zip',
    groups:[[1,5,'从交互到策略更新'],[6,11,'数据、算力与执行'],[12,14,'Agent 与生产运行'],
      [15,19,'四个框架的源码与选型'],[20,23,'实验与查阅']]
  }
].map(({groups,...info})=>{
  const topic=sections[info.type]
  const chapters=entries.filter(e=>e.chapter && e.topic===topic).sort((a,b)=>a.chapter-b.chapter)
  const parts=groups.map(([start,end,title])=>({title,items:chapters.filter(e=>e.chapter>=start&&e.chapter<=end)}))
  const search=[info.title,info.summary,'学习手册 目录 学习路线 四周计划 pdf 资料包'].join(' ').toLowerCase()
  return {...info,topic,chapters,parts,search,url:link(info.type)}
})
export const recent=[...manuals,...entries.filter(e=>!e.chapter)].sort((a,b)=>b.date.localeCompare(a.date))
const config = {
  'Megatron':[Network,'#5074bb'],
  'RL Infra':[Library,'#df612d'],
  '强化学习':[BrainCircuit,'#ef6c32'],
  'AI Infra':[Layers,'#4882ce'],
  '分布式训练':[Network,'#9470cf'],
  'GPU 与性能':[Cpu,'#28907f'],
  '大语言模型':[Boxes,'#ce8c1d']
}
export const topics = [...new Set([...Object.keys(config),...entries.map(e=>e.topic)])].map(name=>{
  const [icon,color] = config[name] || [BookMarked,'#4786ad']
  return { name, icon, color, count:entries.filter(e=>e.topic===name).length }
}).filter(t=>t.count)
export const topicURL = name => manuals.find(m=>m.topic===name)?.url || '/archive.html?topic='+encodeURIComponent(name)
export { entries }
