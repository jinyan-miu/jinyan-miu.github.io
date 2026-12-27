import { data as entries } from './entries.data.js'
import { BrainCircuit, Layers, Network, Cpu, Boxes, BookMarked } from 'lucide-vue-next'

export const sections = { home:'首页', blog:'博客', knowledge:'知识库', papers:'论文笔记', projects:'项目', about:'关于' }
export const link = key => key==='home' ? '/' : '/'+key+'.html'
const config = {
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
export const topicURL = name => '/archive.html?topic='+encodeURIComponent(name)
export { entries }
