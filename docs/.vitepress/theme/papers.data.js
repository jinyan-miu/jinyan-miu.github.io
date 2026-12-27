import { readFileSync } from 'node:fs'
import { basename, dirname } from 'node:path'

// Keep both indexes off the homepage. Only the totals and guide counts enter its bundle.
export default {
  watch: ['../../public/rl-papers/papers.json', '../../public/embodied-papers/papers.json'],
  load(files) {
    return Object.fromEntries(files.map(file => {
      const rows = JSON.parse(readFileSync(file, 'utf8'))
      return [basename(dirname(file)), {
        total: rows.length.toLocaleString('zh-CN'),
        guides: rows.filter(p => p.order).length
      }]
    }))
  }
}
