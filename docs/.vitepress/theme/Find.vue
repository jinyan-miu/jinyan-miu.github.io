<script setup>
import { computed, ref, nextTick } from 'vue'
import { withBase, useRouter } from 'vitepress'
import { Search, X } from 'lucide-vue-next'
import { sections, entries, recent, manuals, numberLabel } from './collection'
const dialog=ref(null), input=ref(null), query=ref(''), index=ref(0)
const router=useRouter()
const tools=[
  {title:'强化学习论文检索 · 2025–2026', search:'论文库 强化学习论文检索 论文地图 论文搜索 2025 2026 论文导读 rl papers bibtex excel',type:'papers',url:'/rl-papers/',standalone:true},
  {title:'具身智能论文检索 · 2025–2026', search:'具身智能论文库 具身智能论文检索 具身论文库 具身论文检索 机器人 机械臂 灵巧手 触觉 导航 世界模型 强化学习 vla embodied ai robotics 2025 2026 论文导读 论文搜索 papers bibtex csv',type:'papers',url:'/embodied-papers/',standalone:true},
  {title:'PPO 裁剪实验室', search:'ppo clip 裁剪实验室 概率比 优势',type:'projects',url:'/projects.html#clip'},
  {title:'KV Cache 估算器', search:'kv cache 显存 估算器 gqa',type:'projects',url:'/projects.html#cache'}
]
const results=computed(()=>{
  const q=query.value.trim().toLowerCase()
  if(!q) return recent.slice(0,5)
  return [...manuals,...tools,...entries].filter(e=>q.split(/\s+/).every(k=>(e.search+sections[e.type]).includes(k)))
    .sort((a,b)=>Number(b.title.toLowerCase().includes(q))-Number(a.title.toLowerCase().includes(q)))
})
function move(step){
  if(results.value.length) index.value=(index.value+step+results.value.length)%results.value.length
  dialog.value.querySelectorAll('.result')[index.value]?.scrollIntoView({block:'nearest'})
}
function go(){
  const r=results.value[index.value]
  if(r){
    dialog.value.close()
    if(r.standalone) window.location.assign(withBase(r.url))
    else router.go(withBase(r.url))
  }
}
defineExpose({open(){
  index.value=0; query.value=''; dialog.value.showModal()
  nextTick(()=>{ input.value.focus(); dialog.value.querySelector('.results').scrollTop=0 })
}})
</script>
<template>
  <dialog ref="dialog" @click.self="dialog.close()" aria-label="搜索全站">
    <div class="panel">
      <div class="inputrow"><Search/><input v-model="query" type="search" ref="input" placeholder="搜索文章、主题或项目" aria-label="搜索关键词" @input="index=0" @keydown.down.prevent="move(1)" @keydown.up.prevent="move(-1)" @keydown.enter.prevent="!$event.isComposing && go()"><button class="iconbtn" @click="dialog.close()" aria-label="关闭搜索"><X/></button></div>
      <div class="results">
        <div aria-live="polite">{{query.trim() ? (results.length?'找到 '+results.length+' 条结果':'没有找到相关内容，换个关键词试试。'):'最近更新'}}</div>
        <a v-for="(r,i) in results" class="result" :class="{picked:index===i}" :key="r.url" :href="withBase(r.url)" :target="r.standalone?'_blank':undefined" rel="noopener" @click="dialog.close()"><strong>{{r.title}}</strong><span>{{r.chapter?r.topic+' · '+numberLabel(r.chapter):sections[r.type]}}</span></a>
      </div>
    </div>
  </dialog>
</template>
