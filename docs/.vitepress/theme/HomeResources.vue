<script setup>
import { withBase } from 'vitepress'
import { ArrowUpRight, ArrowRight, BookOpen, FlaskConical, FileText, Download, Table2 } from 'lucide-vue-next'
import { manuals, link } from './collection'
import { data as papers } from './papers.data.js'

const books = [...manuals].reverse().map(book => ({
  title: book.title,
  href: book.url,
  cover: book.cover,
  summary: book.summary,
  meta: book.chapters.length + ' 篇 · 4 个交互实验',
  links: [
    { text:'动手实验', icon:FlaskConical, href:book.chapters.find(c=>c.chapter===20).url },
    { text:'PDF', icon:FileText, href:book.kit+book.pdf, newTab:true },
    { text:'资料包', icon:Download, href:book.kit+book.zip, download:true }
  ]
}))
const library = {
  title: '强化学习论文库',
  href: '/rl-papers/',
  cover: 'dusk',
  newTab: true,
  meta: papers.total + ' 条题录 · ' + papers.guides + ' 篇中文导读',
  summary: '按作者、会议和主题检索 2025–2026 年的论文，或从五组专题对读开始。',
  links: [
    { text:'中文导读', icon:BookOpen, href:'/rl-papers/guide.html', newTab:true },
    { text:'Excel', icon:Table2, href:'/rl-papers/RL-Papers.xlsx', download:true },
    { text:'资料包', icon:Download, href:'/rl-papers/RL-Papers-2025-2026.zip', download:true }
  ]
}
</script>

<template>
  <section id="resources" aria-labelledby="resources-title">
    <div class="section-head">
      <h2 id="resources-title"><i class="accent"></i>学习专题</h2>
      <a class="more" :href="withBase(link('projects'))">交互项目 <ArrowRight :size="16"/></a>
    </div>
    <div class="resources">
      <article v-for="item in [...books, library]" :key="item.href">
        <a class="overview" :href="withBase(item.href)" :target="item.newTab?'_blank':undefined" rel="noopener">
          <img :src="withBase('/art/'+item.cover+'.png')" alt="" width="288" height="180">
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
#resources{padding-top:2.25rem}
.more,.shortcuts a{display:inline-flex;align-items:center;gap:.38rem}
.resources{display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:clamp(1rem,1.8vw,1.55rem);margin-top:1.25rem}
article{display:flex;flex-direction:column;border:1px solid var(--line);border-radius:14px;overflow:hidden}
.overview{flex:1}
.overview:focus-visible{outline-offset:-3px}
.overview img{width:100%;height:clamp(88px,8.4vw,115px);object-fit:cover;object-position:50% 48%;image-rendering:pixelated}
.info{padding:1.05rem 1.25rem 1rem}
h3{display:flex;align-items:center;justify-content:space-between;gap:.4rem;letter-spacing:-.02em}
h3 svg,.info span{color:var(--muted)}
.info span{display:block;font-size:.86rem;margin-top:.22rem}
.info p{color:var(--body);font-size:.94rem;margin-top:.67rem;line-height:1.72;text-wrap:pretty}
.shortcuts{display:flex;align-items:center;justify-content:space-between;gap:.5rem;border-top:1px solid var(--line);margin:0 1.25rem;padding:.22rem 0}
.shortcuts a{font-size:.875rem;min-height:42px;color:var(--body);white-space:nowrap}
.shortcuts a:first-child,.shortcuts a:hover,.overview:hover h3,.overview:hover svg{color:var(--hot)}
@media(min-width:901px) and (max-height:810px){
  #resources{padding-top:1.45rem}
  .resources{margin-top:1rem}
  .overview img{height:86px}
  .info{padding-block:.85rem}
}
@media(max-width:1060px){
  .info{padding:1rem}
  .shortcuts{margin:0 1rem}
  .shortcuts a{font-size:.84rem;gap:.24rem}
  h3{font-size:1.05rem}
}
@media(max-width:900px){
  .resources{grid-template-columns:minmax(0,1fr)}
  .overview{display:flex;gap:1rem;align-items:center;padding:1rem}
  .overview img{width:26%;height:auto;aspect-ratio:1.65;border-radius:8px}
  .info{flex:1;padding:0}
  .info p{margin-top:.35rem}
  .shortcuts{justify-content:flex-start;gap:2rem}
  .shortcuts a{font-size:.9rem;gap:.4rem}
}
@media(max-width:600px){
  #resources{padding-top:1.6rem}
  .resources{gap:.8rem;margin-top:1rem}
  .overview{gap:.85rem}
  .overview img{width:24%;aspect-ratio:1.25}
  h3{font-size:1rem}
  h3 svg,.info p{display:none}
  .info span{font-size:.8125rem}
  .shortcuts{justify-content:space-between;gap:.5rem;padding:0}
  .shortcuts a{font-size:.84rem;gap:.3rem}
}
</style>
