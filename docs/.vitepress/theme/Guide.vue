<script setup>
import { computed } from 'vue'
import { useData, withBase } from 'vitepress'
import { Library, BookOpen, FileText, Download, FlaskConical, List, BookOpenText } from 'lucide-vue-next'
import { numberLabel } from './collection'
import TopicArt from './TopicArt.vue'

const {manual}=defineProps({manual:{type:Object,required:true}})
const {chapters,parts}=manual
const {frontmatter:fm,page}=useData()
const n=computed(()=>fm.value.chapter||0)
const currentPart=computed(()=>parts.find(p=>p.items.some(item=>item.chapter===n.value)))
const previous=computed(()=>chapters[n.value-2]||manual)
const next=computed(()=>chapters[n.value]||manual)
const pdf=withBase(manual.kit+manual.pdf)
const zip=withBase(manual.kit+manual.zip)
const reader=withBase(manual.kit+'reader.html')
</script>

<template>
  <div v-if="!n" class="guide-home">
    <header class="guide-intro">
      <div>
        <div class="guide-tag"><Library :size="18"/>知识库 · 系列课程</div>
        <h1>{{manual.title}}</h1>
        <p>{{manual.intro}}</p>
        <div class="actions">
          <a class="btn primary" :href="withBase(chapters[0].url)"><BookOpen/>开始阅读</a>
          <a class="btn" :href="withBase(chapters[19].url)"><FlaskConical/>动手实验</a>
        </div>
      </div>
      <div class="visual guide-art" :class="manual.type"><TopicArt :kind="manual.type"/></div>
    </header>
    <div class="layout reading">
      <article class="guide-main">
        <section v-for="(part,i) in parts" :key="part.title" :id="'part-'+(i+1)" class="part">
          <h2><i class="accent"></i>{{part.title}}</h2>
          <a class="lesson" v-for="e in part.items" :key="e.url" :href="withBase(e.url)">
            <span>{{numberLabel(e.chapter)}}</span><strong>{{e.title}}</strong><small>{{e.summary}}</small>
          </a>
        </section>
        <section id="plan">
          <h2><i class="accent"></i>学习路线</h2>
          <p>建议具备基本 Python、概率与深度学习常识。遇到不熟悉的缩写，可以随时翻阅<a :href="withBase(chapters[21].url)">{{chapters[21].title}}</a>。</p>
          <Content class="prose"/>
        </section>
      </article>
      <aside class="rail">
        <div class="side guide-links">
          <h2><Download/>配套资料</h2>
          <a :href="pdf" target="_blank" rel="noopener"><FileText/>阅读 PDF<span>{{manual.pages}} 页</span></a>
          <a :href="zip" download><Download/>下载完整资料包<span>ZIP</span></a>
          <a :href="reader" target="_blank" rel="noopener"><BookOpenText/>打开离线阅读版</a>
        </div>
        <div class="side">
          <h2><List/>快速定位</h2>
          <a v-for="(part,i) in parts" :key="i" :href="'#part-'+(i+1)">{{part.title}}</a>
          <a href="#plan">学习路线与四周计划</a>
        </div>
      </aside>
    </div>
  </div>
  <div v-else class="layout reading guide-chapter">
    <article>
      <div class="section-head crumb">
        <a class="back" :href="withBase(manual.url)"><Library :size="17"/>{{manual.title}}</a>
        <span>第 {{numberLabel(n)}} 篇 / 共 {{chapters.length}} 篇</span>
      </div>
      <h1>{{fm.title}}</h1>
      <p class="sub">{{fm.summary}}</p>
      <Content class="prose"/>
      <div class="pager">
        <a :href="withBase(previous.url)"><small>{{n===1?'返回目录':'上一篇'}}</small>{{previous.title}}</a>
        <a :href="withBase(next.url)"><small>{{n===chapters.length?'返回目录':'下一篇'}}</small>{{next.title}}</a>
      </div>
    </article>
    <aside class="rail">
      <div class="side" v-if="page.headers.length">
        <h2><List/>本篇目录</h2>
        <a v-for="h in page.headers" :key="h.slug" :href="h.link">{{h.title}}</a>
      </div>
      <div class="side siblings">
        <h2>{{currentPart.title}}</h2>
        <a v-for="e in currentPart.items" :key="e.url" :aria-current="n===e.chapter?'page':undefined" :href="withBase(e.url)"><small>{{numberLabel(e.chapter)}}</small>{{e.title}}</a>
        <a class="guide-back" :href="withBase(manual.url)">查看全部 {{chapters.length}} 篇</a>
      </div>
    </aside>
  </div>
</template>

<style scoped>
.guide-intro{display:flex;justify-content:space-between;gap:3rem;align-items:center;padding:3.25rem 0;border-bottom:1px solid var(--line)}
.guide-art{width:35%;aspect-ratio:2.35;border-radius:16px;flex-shrink:0}
.guide-tag,.crumb .back{display:flex;align-items:center;gap:.55rem;color:var(--hot);font-size:.95rem;margin:0 0 .8rem}
.guide-intro h1{font-size:clamp(1.85rem,4vw,2.8rem)}
.guide-intro p,#plan>p,.sub{max-width:40rem;color:var(--body);font-size:1.0625rem;line-height:1.9;margin:1rem 0 1.4rem}
.guide-home .layout{padding-top:2.5rem}
.part{margin-bottom:3.2rem}
.part h2{margin-bottom:1rem}
.lesson{display:grid;grid-template-columns:2.4rem 1fr;column-gap:.6rem;padding:1.05rem 0;border-bottom:1px solid var(--line)}
.lesson span,.siblings small{font:500 .95rem/1.85 ui-monospace,Consolas,monospace;color:var(--muted)}
.lesson strong{font-size:1.08rem}
.lesson small{grid-column:2;color:var(--muted);font-size:.925rem;margin-top:.14rem}
.lesson:hover strong,#plan>p a,.siblings a[aria-current],.guide-back,.pager a:hover{color:var(--hot)}
.guide-links a span{padding:.08rem .4rem}
.crumb{margin-bottom:1.2rem}
.crumb .back{margin:0}
.crumb span,.pager small{color:var(--muted);font-size:.875rem}
.sub{max-width:none;margin:.7rem 0 2rem;padding-bottom:1.5rem;border-bottom:1px solid var(--line)}
.guide-chapter .side a{font-size:.925rem;padding:.4rem 0}
.siblings .guide-back{border-top:1px solid var(--line);padding-top:.8rem;margin-top:.6rem}
.pager{display:grid;grid-template-columns:1fr 1fr;gap:1rem;margin:2.8rem 0 .25rem}
.pager a{border:1px solid var(--line);border-radius:12px;padding:1rem 1.2rem;font-weight:550}
.pager a:last-child{text-align:right}
.pager small{display:block;margin-bottom:.25rem;font-weight:400}
@media(max-width:820px){
  .guide-home .rail{grid-row:1;grid-template-columns:1fr}
  .guide-home .rail .side:last-child{display:none}
  .guide-links{display:flex;flex-wrap:wrap;gap:5px 18px;align-items:center;padding:0;border:none}
  .guide-links h2{display:none}
  .guide-links a{font-size:.875rem;gap:6px;padding:.25rem 0}
  .guide-links a span{display:none}
  .guide-intro{padding:2rem 0;gap:1.25rem}
  .guide-home .layout{padding-top:1.3rem}
}
@media(max-width:660px){
  .guide-art{display:none}
  .guide-intro p{font-size:1rem}
  .lesson{grid-template-columns:1.75rem 1fr}
  .pager{gap:.6rem}
  .pager a{font-size:.93rem;padding:.8rem}
  .crumb span,.crumb .back{font-size:.84rem}
  .guide-links a svg{width:16px}
}
</style>
