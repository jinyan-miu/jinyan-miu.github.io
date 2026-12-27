<script setup>
import { computed, onMounted, onUnmounted, ref, watch } from 'vue'
import { useData, useRoute, withBase } from 'vitepress'
import { Search, Sun, Moon, Menu, X, BookOpen, CalendarDays, FolderOpen, History, SquareTerminal, PanelLeft, Hash, ArrowDown, Terminal } from 'lucide-vue-next'
import { profile } from '../../profile'
import { entries, topics, link, sections, topicURL, manuals, numberLabel } from './collection'
import { data as papers } from './papers.data.js'
import HomeResources from './HomeResources.vue'
import CatLab from './CatLab.vue'
import Guide from './Guide.vue'
import Find from './Find.vue'
import Projects from './Projects.vue'

const { frontmatter: fm, page, isDark } = useData()
const route = useRoute()
const view = computed(()=> page.value.isNotFound ? '404' : fm.value.view || 'article')
const book = computed(()=>manuals.find(m=>fm.value.chapter ? m.topic===fm.value.topic : m.type===view.value))
const active = computed(()=> book.value?.type || fm.value.type || view.value)
const filter = ref('')
const mobile = ref(false)
const still = ref(false)
function toggleMotion(){
  still.value = !still.value
  try { localStorage.setItem('notes-reduce-motion', still.value?'1':'0') } catch {}
}
const finder = ref(null)
const topic = ref('')
const matches = computed(()=>entries.filter(e=>
  (['archive','home'].includes(view.value) || e.type===view.value)
  && (!topic.value || e.topic===topic.value) && (!filter.value || filter.value===e.type)))
const current = computed(()=>entries.find(e=>e.title===fm.value.title))
const reading = computed(()=>entries.filter(e=>e.topic===fm.value.topic && e.title!==fm.value.title))
const outline = computed(()=>page.value.headers || [])
const touchRoute = ()=>{
  filter.value=''
  mobile.value=false
  topic.value = view.value==='archive' ? new URLSearchParams(location.search).get('topic') || '' : ''
}
watch(()=>[route.path,route.query],()=>{if(typeof window!=='undefined') touchRoute()})
function keydown(event) {
  if(event.key==='Escape') mobile.value=false
  if(event.target.closest?.('input, textarea, [contenteditable]')) return
  if(event.key==='/' || ((event.metaKey||event.ctrlKey) && event.key.toLowerCase()==='k')){
    event.preventDefault(); mobile.value=false; finder.value?.open()
  }
}
onMounted(()=>{
  touchRoute()
  try { still.value = localStorage.getItem('notes-reduce-motion') === '1' } catch {}
  window.addEventListener('keydown',keydown)
  window.addEventListener('popstate',touchRoute)
})
onUnmounted(()=>{window.removeEventListener('keydown',keydown);window.removeEventListener('popstate',touchRoute)})
const displayDate = date=>String(date).replaceAll('-','.')
const navLink = key =>withBase(link(key))
const art = name => withBase('/art/'+name+'.png')
const archive = computed(()=>view.value==='archive')
const home = computed(()=>view.value==='home')
const tabs = { '':'全部', blog:'博客', knowledge:'知识库', papers:'论文笔记' }
const latestNotes = entries.filter(e=>!e.chapter).slice(0,5)
const heading = computed(()=>home.value?'最近笔记':archive.value?(topic.value || '全部更新'):sections[view.value])
</script>
<template>
  <a class="skip" href="#main">跳至正文</a>
  <header class="header">
    <div class="read-progress" v-if="view==='article'" aria-hidden="true"></div>
    <div class="wrap navwrap">
      <a class="brand" :href="navLink('home')"><img :src="art('cat')" alt="">{{profile.site}}</a>
      <nav :class="{opened:mobile}" aria-label="主导航">
        <a v-for="(label,key) in sections" :key="key" :href="navLink(key)" :aria-current="active===key?'page':undefined" @click="mobile=false">{{label}}</a>
      </nav>
      <div class="tools">
        <button class="searchbtn" aria-label="搜索全站" @click="mobile=false;finder.open()"><Search :size="18"/><span>搜索</span><kbd>/</kbd></button>
        <button class="iconbtn" :aria-label="isDark?'切换到浅色模式':'切换到深色模式'" @click="isDark=!isDark"><Sun v-if="isDark" /><Moon v-else /></button>
        <button class="iconbtn hamburger" aria-label="导航菜单" :aria-expanded="mobile" @click="mobile=!mobile"><X v-if="mobile"/><Menu v-else/></button>
      </div>
    </div>
  </header>
  <main class="wrap" :class="{still}" id="main" @click="mobile=false">
    <section v-if="home" class="hero">
      <div class="hero-copy">
        <div class="prompt" aria-hidden="true"><Terminal :size="18"/>AI INFRA<span>/</span>LEARNING LOG<i></i></div>
        <h1>你好，我是 <span class="name">{{profile.name}}</span><span class="period">.</span></h1>
        <p>{{profile.intro}}</p>
        <div class="actions">
          <a class="btn primary" href="#resources">探索专题<ArrowDown/></a>
          <a class="btn" :href="withBase('/rl-papers/')" target="_blank" rel="noopener" aria-label="强化学习论文检索"><Search/>RL 论文</a>
          <a class="btn" :href="withBase('/embodied-papers/')" target="_blank" rel="noopener" aria-label="具身智能论文检索"><Search/>具身论文</a>
        </div>
      </div>
      <CatLab :still="still" @motion="toggleMotion"/>
    </section>
    <HomeResources v-if="home"/>
    <div v-if="home || archive || ['knowledge','papers','blog'].includes(view)" class="layout" :class="{landing:home}">
      <section class="feed">
        <a v-if="archive && topic" class="back" :href="navLink('archive')">全部更新</a>
        <div class="section-head">
          <component :is="home?'h2':'h1'"><i class="accent" v-if="home"></i>{{heading}}</component>
          <a v-if="home" class="more" :href="navLink('archive')">查看全部</a>
          <span class="total" v-else>{{matches.length}} 篇</span>
        </div>
        <div class="chips" v-if="archive">
          <button v-for="(label,key) in tabs" :key="key" :aria-pressed="key===filter" @click="filter=key">{{label}}</button>
        </div>
        <div v-else-if="!home" class="chips">
          <button :aria-pressed="!topic" @click="topic=''">全部</button>
          <button v-for="t in topics.filter(t=>entries.some(e=>e.type===view && e.topic===t.name))" :key="t.name" :aria-pressed="topic===t.name" @click="topic=t.name">{{t.name}}</button>
        </div>
        <template v-if="view==='knowledge'">
          <a v-for="manual in manuals.filter(m=>!topic||topic===m.topic)" :key="manual.url" class="manual-banner" :href="withBase(manual.url)">
            <BookOpen/><strong>{{manual.title}}</strong><span>查看目录</span>
          </a>
        </template>
        <a v-if="view==='papers'" class="manual-banner" :href="withBase('/rl-papers/')" target="_blank" rel="noopener">
          <Search :size="18"/><strong>强化学习论文库 · 2025–2026</strong><span>检索论文 ↗</span>
        </a>
        <a v-if="view==='papers'" class="manual-banner" :href="withBase('/embodied-papers/')" target="_blank" rel="noopener">
          <Search :size="18"/><strong>具身智能论文库 · 2025–2026</strong><span>检索论文 ↗</span>
        </a>
        <a class="entry" v-for="e in (home?latestNotes:matches)" :key="e.url" :href="withBase(e.url)">
          <img :src="art(e.cover||'valley')" width="144" height="90" alt="" loading="lazy">
          <div>
            <h3>{{e.chapter?numberLabel(e.chapter)+'　':''}}{{e.title}}</h3>
            <p>{{e.summary}}</p>
            <div class="meta"><time :datetime="e.date"><CalendarDays/>{{displayDate(e.date)}}</time><span>{{sections[e.type]}}</span><span>{{e.topic}}</span></div>
          </div>
        </a>
        <div v-if="!matches.length" class="empty">这个分类下还没有文章。<button @click="filter='';topic=''">显示全部</button></div>
        <a class="more bottom" v-if="home" :href="navLink('archive')">浏览全部 {{entries.length}} 篇内容</a>
      </section>
      <aside class="rail">
        <section class="side">
          <h2><FolderOpen/>主题分类</h2>
          <a v-if="!home" :href="withBase('/rl-papers/')" target="_blank" rel="noopener"><Search style="color:var(--hot)"/>强化学习论文检索<span>{{papers['rl-papers'].total}}</span></a>
          <a v-if="!home" :href="withBase('/embodied-papers/')" target="_blank" rel="noopener"><Search style="color:var(--hot)"/>具身智能论文检索<span>{{papers['embodied-papers'].total}}</span></a>
          <a v-for="t in topics" :key="t.name" :href="withBase(topicURL(t.name))" :class="{selected:t.name===topic}" @click="topic=t.name;filter=''">
            <component :is="t.icon" :style="{color:t.color}"/>{{t.name}}<span>{{t.count}}</span>
          </a>
        </section>
        <section class="side labs">
          <h2><SquareTerminal/>交互项目</h2>
          <a :href="navLink('projects')+'#clip'">PPO 裁剪实验室</a>
          <a :href="navLink('projects')+'#cache'">KV Cache 估算器</a>
        </section>
      </aside>
    </div>
    <Guide v-else-if="book" :key="page.relativePath" :manual="book"/>
    <Projects v-else-if="view==='projects'"/>
    <section v-else-if="view==='about'" class="about">
      <img :src="art('cat')" width="72" alt="">
      <h1>关于我</h1>
      <p v-for="para in profile.about" :key="para">{{para}}</p>
      <div class="actions">
        <a class="btn primary" :href="navLink('archive')"><History/>全部更新</a>
        <a class="btn" href="https://github.com/jinyan-miu" target="_blank" rel="noopener noreferrer">GitHub</a>
      </div>
    </section>
    <section v-else-if="view==='404'" class="about">
      <img :src="art('cat')" width="72" alt=""><h1>没找到这个页面</h1>
      <a class="btn primary" :href="navLink('home')">回到首页</a>
    </section>
    <div v-else class="reading layout">
      <article>
        <a class="back" :href="navLink(active)">{{sections[active]}}</a>
        <h1>{{fm.title}}</h1>
        <div class="meta"><time><CalendarDays/>{{displayDate(current?.date)}}</time><a :href="withBase(topicURL(fm.topic))">{{fm.topic}}</a></div>
        <Content class="prose"/>
        <div class="actions"><a class="btn" :href="navLink(active)"><BookOpen/>更多{{sections[active]}}</a></div>
      </article>
      <aside class="rail">
        <section v-if="outline.length" class="side"><h2><PanelLeft/>文章目录</h2>
          <a v-for="h in outline" :key="h.slug" :href="h.link">{{h.title}}</a>
        </section>
        <section class="side" v-if="reading.length"><h2><Hash/>同主题阅读</h2><a v-for="e in reading" :key="e.url" :href="withBase(e.url)">{{e.title}}</a></section>
      </aside>
    </div>
  </main>
  <footer class="wrap"><span>© {{new Date().getFullYear()}} {{profile.site}}</span><a :href="navLink('archive')">文章归档</a></footer>
  <Find ref="finder"/>
</template>
