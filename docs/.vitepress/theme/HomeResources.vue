<script setup>
import { withBase } from 'vitepress'
import { ArrowUpRight, ArrowRight, BookOpen, FlaskConical, FileText, Download, Table2 } from 'lucide-vue-next'
import { manuals, link } from './collection'
import { data as papers } from './papers.data.js'
import TopicArt from './TopicArt.vue'

const books = [...manuals].reverse().map(book => ({
  title: book.title,
  href: book.url,
  kind: book.type,
  summary: book.summary,
  meta: book.chapters.length + ' 篇 · 4 个交互实验',
  links: [
    { text:'动手实验', icon:FlaskConical, href:book.chapters.find(c=>c.chapter===20).url },
    { text:'PDF', icon:FileText, href:book.kit+book.pdf, newTab:true },
    { text:'资料包', icon:Download, href:book.kit+book.zip, download:true }
  ]
}))
const libraries = [{
  title: '强化学习论文库',
  href: '/rl-papers/',
  kind: 'papers',
  newTab: true,
  summary: '按作者、会议和主题检索 2025–2026 年的论文，或从五组专题对读开始。',
  links: [
    { text:'中文导读', icon:BookOpen, href:'/rl-papers/guide.html', newTab:true },
    { text:'Excel', icon:Table2, href:'/rl-papers/RL-Papers.xlsx', download:true },
    { text:'资料包', icon:Download, href:'/rl-papers/RL-Papers-2025-2026.zip', download:true }
  ]
}, {
  title: '具身智能论文库',
  href: '/embodied-papers/',
  kind: 'embodied',
  newTab: true,
  summary: '从 8 条路线入手，读机器人控制、VLA 和世界模型方向的论文。',
  links: [
    { text:'中文导读', icon:BookOpen, href:'/embodied-papers/guide.html', newTab:true },
    { text:'CSV', icon:Table2, href:'/embodied-papers/papers.csv', download:true },
    { text:'资料包', icon:Download, href:'/embodied-papers/Embodied-Papers-2025-2026.zip', download:true }
  ]
}].map(item => {
  const stats = papers[item.href.split('/')[1]]
  return { ...item, meta: stats.total + ' 条题录 · ' + stats.guides + ' 篇中文导读' }
})
</script>

<template>
  <section id="resources" aria-labelledby="resources-title">
    <div class="section-head">
      <h2 id="resources-title"><i class="accent"></i>学习专题</h2>
      <a class="more" :href="withBase(link('projects'))">交互项目 <ArrowRight :size="16"/></a>
    </div>
    <div class="resources">
      <article v-for="item in [...books, ...libraries]" :key="item.href" :class="item.kind">
        <a class="overview" :href="withBase(item.href)" :target="item.newTab?'_blank':undefined" rel="noopener">
          <div class="visual"><TopicArt :kind="item.kind"/></div>
          <div class="info">
            <h3>{{item.title}}<component :is="item.newTab?ArrowUpRight:ArrowRight" :size="18"/></h3>
            <span>{{item.meta}}</span>
            <p>{{item.summary}}</p>
          </div>
        </a>
        <div class="shortcuts">
          <a v-for="action in item.links" :key="action.href" :href="withBase(action.href)"
             :target="action.newTab?'_blank':undefined" :download="action.download?action.href.split('/').pop():undefined"
             rel="noopener" :aria-label="item.title+' · '+action.text">
            <component :is="action.icon" :size="16"/>{{action.text}}
          </a>
        </div>
      </article>
    </div>
  </section>
</template>

<style scoped>
#resources{padding-top:1.5rem;position:relative}
.more,.shortcuts a{display:inline-flex;align-items:center;gap:.4rem}
.resources{display:grid;grid-template-columns:repeat(4,minmax(0,1fr));gap:clamp(1rem,1.35vw,1.25rem);margin-top:1.2rem}
article{display:flex;flex-direction:column;border:1px solid var(--line-strong);border-radius:18px;overflow:hidden;background:var(--surface);transition:transform .25s,border-color .25s,box-shadow .25s}
.overview{flex:1}
.overview:focus-visible{outline-offset:-3px}
.visual{height:clamp(112px,10.6vw,144px);border-bottom:1px solid var(--line)}
.info{padding:1.2rem 1.3rem 1rem}
h3{display:flex;align-items:center;justify-content:space-between;gap:.3rem;letter-spacing:-.02em;font-size:1.25rem}
h3 svg{color:var(--muted);transition:transform .2s}
.info span{display:block;color:var(--key);font-size:.855rem;font-weight:540;margin-top:.3rem;font-variant-numeric:tabular-nums}
.info p{color:var(--body);font-size:.94rem;margin-top:.57rem;line-height:1.75;text-wrap:pretty}
.shortcuts{display:flex;align-items:center;justify-content:space-between;gap:.5rem;border-top:1px solid var(--line);margin:0 1.3rem;padding:.31rem 0}
.shortcuts a{font-size:.875rem;min-height:42px;color:var(--body);white-space:nowrap}
.shortcuts a:first-child,.shortcuts a:hover,.overview:hover h3,.overview:hover svg{color:var(--key)}
article:hover,article:focus-within{transform:translateY(-4px);border-color:color-mix(in srgb,var(--key) 66%,var(--line));box-shadow:0 12px 32px color-mix(in srgb,var(--key) 9%,transparent)}
.overview:hover svg:not(.artwork){transform:translateX(3px)}
@media(min-width:901px) and (max-height:810px){
  #resources{padding-top:1.1rem}
  .resources{margin-top:.9rem}
  .visual{height:110px}
  .info{padding-block:.86rem}
  .shortcuts{padding:.1rem 0}
}
@media(min-width:1161px){
  .visual{height:114px}
  .shortcuts{margin:0 .88rem}
  .info{padding:1rem 1rem .9rem}
  h3{font-size:1.085rem}
  .shortcuts a{font-size:.83rem;gap:.24rem}
  .info span{font-size:.81rem}
  .info p{font-size:.9rem}
}
@media(max-width:1160px){
  .resources{grid-template-columns:repeat(2,minmax(0,1fr))}
  .info{padding:1rem}
  .shortcuts{margin:0 1rem}
  .shortcuts a{font-size:.84rem;gap:.24rem}
  h3{font-size:1.05rem}
}
@media(max-width:800px){
  .resources{grid-template-columns:minmax(0,1fr)}
  .overview{display:flex;gap:1rem;align-items:center;padding:1rem}
  .visual{width:31%;height:auto;aspect-ratio:1.9;border-radius:11px}
  .info{flex:1;padding:0}
  .info p{margin-top:.35rem}
  .shortcuts{justify-content:flex-start;gap:2rem}
  .shortcuts a{font-size:.9rem;gap:.4rem}
}
@media(max-width:600px){
  #resources{padding-top:1.15rem}
  .resources{gap:.9rem;margin-top:1rem}
  .overview{gap:.85rem}
  .visual{width:26%;aspect-ratio:1.2}
  h3{font-size:1rem}
  h3 svg,.info p{display:none}
  .info span{font-size:.8125rem}
  .shortcuts{justify-content:space-between;gap:.5rem;padding:0}
  .shortcuts a{font-size:.84rem;gap:.3rem}
}
</style>
