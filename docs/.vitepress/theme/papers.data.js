import { readFileSync } from 'node:fs'

// Only the two counts go into the main site bundle. The full index stays on the paper search page.
export default {
  watch: ['../../public/rl-papers/papers.json'],
  load([file]) {
    const rows = JSON.parse(readFileSync(file, 'utf8'))
    return {
      total: rows.length.toLocaleString('zh-CN'),
      guides: rows.filter(p => p.order).length
    }
  }
}
