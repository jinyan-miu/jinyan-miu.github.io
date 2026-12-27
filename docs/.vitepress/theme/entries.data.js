import { createContentLoader } from 'vitepress'
export default createContentLoader(['notes/**/*.md','rl-infra/[0-9]*.md','megatron/[0-9]*.md'], {
  includeSrc: true,
  transform(files) {
    return files.map(({ url, frontmatter: f, src }) => {
      if (!f.title || !f.date || !['blog','papers','knowledge'].includes(f.type) || !f.topic)
        throw new Error('请检查文章的 title、date、type 和 topic 字段 '+url)
      const body = src.replace(/^---[\s\S]*?\n---/, '').replace(/\([^)]*https?:[^)]*\)/g, '').replace(/[#*_`$>]/g,' ').replace(/\s+/g, ' ')
      return { ...f, url, date: new Date(f.date).toISOString().slice(0,10),
        search: [f.chapter ? String(f.chapter).padStart(2,'0') : '',f.title,f.summary,f.topic,body].join(' ').toLowerCase() }
    }).sort((a,b)=>b.date.localeCompare(a.date) || (a.chapter && b.chapter && a.topic.localeCompare(b.topic)) || (a.chapter||0)-(b.chapter||0))
  }
})
