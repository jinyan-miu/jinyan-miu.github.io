import { defineConfig } from 'vitepress'
import { profile } from '../profile.js'

const base = (process.env.SITE_BASE || '/').replace(/\/+$/, '/')
export default defineConfig({
  title: profile.site,
  description: profile.intro,
  lang: 'zh-CN',
  base,
  outDir: '../dist',
  head: [['link', { rel:'icon', href:base+'art/cat.png' }]],
  appearance: { initialValue: 'light' },
  markdown: { math: true, headers: true },
  lastUpdated: false,
  vue: { template: { compilerOptions: { isCustomElement: t => t.startsWith('mjx-') } } }
})
