import { data as entries } from './entries.data.js'
import { BrainCircuit, Layers, Network, Cpu, Boxes, BookMarked, Library } from 'lucide-vue-next'

export const sections = { home:'首页', blog:'博客', knowledge:'知识库', guide:'RL Infra', papers:'论文笔记', projects:'项目', about:'关于' }
export const link = key => key==='home' ? '/' : key==='guide' ? '/rl-infra/' : '/'+key+'.html'
export const chapters=entries.filter(e=>e.chapter).sort((a,b)=>a.chapter-b.chapter)
export const numberLabel=n=>String(n).padStart(2,'0')
export const parts=[
  [1,5,'从交互到策略更新'],[6,11,'数据、算力与执行'],[12,14,'Agent 与生产运行'],
  [15,19,'四个框架的源码与选型'],[20,23,'实验与查阅']
].map(([start,end,title])=>({title,items:chapters.filter(e=>e.chapter>=start&&e.chapter<=end)}))
export const manual={ type:'guide', url:link('guide'), title:'RL Infra 学习手册', topic:'RL Infra',
  summary:'从第一条轨迹开始，读懂训练闭环、系统设计与四个框架的源码。',
  date:'2026-12-27', cover:'alpine', search:'rl infra 学习手册 目录 学习路线 四周计划 pdf 资料包' }
export const recent=[manual,...entries.filter(e=>!e.chapter)].sort((a,b)=>b.date.localeCompare(a.date))
const config = {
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
export const topicURL = name => name==='RL Infra' ? link('guide') : '/archive.html?topic='+encodeURIComponent(name)
export { entries }
