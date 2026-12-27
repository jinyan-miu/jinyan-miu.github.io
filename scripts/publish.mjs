import { spawnSync } from 'node:child_process'
import { readFileSync, readdirSync, existsSync } from 'node:fs'
import { createInterface } from 'node:readline/promises'

const repo = 'https://github.com/jinyan-miu/jinyan-miu.github.io'
const checkOnly = process.argv.includes('--check')
function run(program,args,quiet=false){
  const result = spawnSync(program,args,{encoding:'utf8',stdio:quiet?['inherit','pipe','inherit']:'inherit'})
  if(result.error || result.status!==0) throw new Error('操作未完成。请检查上面的提示、网络和 Git 登录状态。')
  return result.stdout?.trim()
}
const git=(...args)=>run('git',args,true)
async function publish(){
  if(git('remote','get-url','--push','origin')!==repo+'.git' || git('branch','--show-current')!=='main')
    throw new Error('目标并非预期的个人站 main 分支，已停止。')
  if(!existsSync('node_modules/vitepress/bin/vitepress.js')) throw new Error('请先运行 start.cmd 安装依赖。')
  if(!checkOnly){
    console.log('正在检查 GitHub 上是否有更新…')
    run('git',['fetch','origin','main'])
    run('git',['merge','--ff-only','origin/main'])
  }
  for(const path of readdirSync('docs/notes',{recursive:true}).filter(x=>x.endsWith('.md'))){
    if(/^title: "文章标题"\s*$/m.test(readFileSync('docs/notes/'+path,'utf8')))
      throw new Error('请先写好 '+path+'，或把它移到项目文件夹以外。')
  }
  console.log('正在构建并检查链接…')
  run(process.execPath,['node_modules/vitepress/bin/vitepress.js','build','docs'])
  const paths=['docs','scripts','package.json','package-lock.json','README.md','template.md','start.cmd','new-note.cmd','publish.cmd','.gitignore','.github/workflows/pages.yml']
  const changes=git('-c','core.quotePath=false','status','--short','-uall','--',...paths)
  const ahead=git('log','--oneline','origin/main..HEAD')
  if(changes) console.log('本次改动\n'+changes)
  if(ahead) console.log('待推送的提交\n'+ahead)
  if(checkOnly) return console.log('本地检查结束，没有上传。')
  if(!changes&&!ahead) return console.log('已与 GitHub 同步，无需重复发布。')
  const rl=createInterface({input:process.stdin,output:process.stdout})
  const reply=await rl.question('以上改动将公开到 '+repo+' ，确认发布请输入 Y 并回车，其他输入取消。 ')
  rl.close()
  if(reply.trim().toUpperCase()!=='Y')return console.log('已取消，保留所有本地修改。')
  if(changes){
    run('git',['add','-A','--',...paths])
    run('git',['commit','-m','更新个人学习手记 '+new Date().toLocaleDateString('sv-SE'),'--',...paths])
  }
  run('git',['push','origin','main'])
  console.log('已推送到 GitHub，等待自动部署。\n发布进度  '+repo+'/actions\n分享网址  https://jinyan-miu.github.io/')
}
publish().catch(e=>{console.error(e.message);process.exitCode=1})
