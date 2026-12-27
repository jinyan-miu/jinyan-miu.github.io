import { readFileSync, writeFileSync, mkdirSync } from 'node:fs'
import { spawnSync } from 'node:child_process'
import { join } from 'node:path'

const today = new Date()
const d = [today.getFullYear(),today.getMonth()+1,today.getDate()].map(v=>String(v).padStart(2,'0')).join('-')
const content = readFileSync('template.md','utf8').replace(/^date: .+$/m,'date: '+d)
const dir = 'docs/notes'
mkdirSync(dir,{recursive:true})
let file
for(let i=1; ;i++){
  file=join(dir,d+'-note-'+i+'.md')
  try {
    writeFileSync(file,content,{flag:'wx'})
    break
  } catch(e){ if(e.code!=='EEXIST') throw e }
}
console.log('已创建 '+file)
if(!process.argv.includes('--no-editor') && process.platform==='win32'){
  const editor=spawnSync('cmd.exe',['/d','/c','code',file],{stdio:'inherit'})
  if(editor.status!==0) spawnSync('notepad.exe',[file],{stdio:'inherit'})
}
