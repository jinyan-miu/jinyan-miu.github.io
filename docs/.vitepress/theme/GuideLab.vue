<script setup>
import { computed, ref } from 'vue'
import { RotateCcw } from 'lucide-vue-next'
import core from '../../rl-infra/lab-core'
const props=defineProps({number:Number})
const fields=[
  [['p','初始成功率',1,99,50,1,'%'],['g','每题回答数 G',2,16,4,1]],
  [['prompts','并发题目数',1,64,32,1],['g','每题回答数 G',1,16,4,1],['prefix','共享前缀长度',0,4096,256,128],['output','回答长度',128,8192,512,128]],
  [['h','滞后额度 h',0,4,1,1],['v','当前版本 v',0,12,5,1],['A','累计接受 A',0,400,190,1],['R','执行中 R',0,64,20,1]],
  [['gen','分池生成',20,120,68,1,' 秒'],['train','分池训练',10,100,57,1,' 秒'],['sync','发布耗时',0,20,4,1,' 秒'],['n','总批数',1,40,8,1]]
][props.number-1]
const values=ref({})
function reset(){ values.value=Object.fromEntries(fields.map(f=>[f[0],f[4]])) }
reset()
const format=v=>Number(v.toFixed(3)).toLocaleString('zh-CN')
const pct=v=>Number((v*100).toFixed(2))+'%'
const report=computed(()=>{
  const args=values.value
  if(props.number===1){
    const g=core.group(args), t=core.train(args)
    return {bars:[['期望混合组数',g.informative,g.groups],['混合组内回答数',g.answers,128-g.unused]],
      intro:'首轮覆盖 '+g.groups+' 道题，剩余 '+g.unused+' 个名额。混合组概率为 '+pct(g.q)+'。',
      curve:t.curve, note:'20 轮后动作 1 的概率从 '+pct(t.curve[0])+' 变为 '+pct(t.curve.at(-1))+'。共 '+t.total+' 组，其中 '+t.used+' 组有区分度。'}
  }
  if(props.number===2){
    const v=core.kv(args)
    return {bars:[['不共享',v.full,v.full,' GiB'],['理想组内共享',v.shared,v.full,' GiB']],
      note:'逻辑位置从 '+format(v.before)+' 个减少到 '+format(v.after)+' 个，理想节约 '+format(v.full-v.shared)+' GiB。'}
  }
  if(props.number===3){
    const v=core.capacity(args), max=Math.max(1,v.concurrent,v.version)
    return {bars:[['并发余量',v.concurrent,max],['版本余量',v.version,max]],
      note:'还可接纳 '+v.admit+' 个任务。'+(v.concurrent===v.version?'两项同时受限。':v.concurrent<v.version?'并发上限先起作用。':'版本额度先起作用。')+'待处理上限为 '+v.pending+'。'}
  }
  const v=core.pipeline(args), max=Math.max(v.total,v.base)
  return {bars:[['混放总耗时',v.base,max,' 秒'],['分池总耗时',v.total,max,' 秒']],
    note:'分池首批 '+v.first+' 秒，稳态每批 '+v.interval+' 秒。'+(v.breakEven?'从第 '+v.breakEven+' 批起分池总耗时更少。':'当前假设下分池不会更快。')}
})
</script>
<template>
  <section class="sim">
    <div class="section-head"><strong>实验 {{number}} · 调整参数</strong><button @click="reset"><RotateCcw :size="16"/>恢复默认</button></div>
    <div class="ranges">
      <label v-for="[id,label,min,max,def,step,unit] in fields" :key="id">
        <span>{{label}}<output>{{values[id]}}{{unit}}</output></span>
        <input type="range" :aria-label="label" :min="min" :max="max" :step="step" v-model.number="values[id]">
      </label>
    </div>
    <div aria-live="polite">
      <div v-if="report.intro">{{report.intro}}</div>
      <div class="meter" v-for="[label,v,limit,unit] in report.bars" :key="label">
        <span>{{label}}<strong>{{format(v)}}{{unit}}</strong></span>
        <div><i :style="{width:Math.max(0,100*v/limit)+'%'}"></i></div>
      </div>
      <div v-if="report.curve" class="curve" aria-hidden="true">
        <i v-for="(p,i) in report.curve" :key="i" :style="{height:p*100+'%'}"></i>
      </div>
      <div class="takeaway">{{report.note}}</div>
    </div>
  </section>
</template>
<style scoped>
.sim{padding:1.35rem;border-radius:14px;border:1px solid var(--line);font-size:.97rem;line-height:1.65;color:var(--body)}
.section-head strong{font-size:1.05rem;color:var(--ink)}
button{font-size:.9rem;gap:6px;color:var(--hot)}
.ranges{display:grid;grid-template-columns:1fr 1fr;gap:.9rem 2rem;margin:1.3rem 0}
.sim span{display:flex;justify-content:space-between;align-items:center}
.sim output{color:var(--hot);font-weight:600}
input{width:100%;display:block;accent-color:var(--orange);margin:.45rem 0}
.meter{margin:.8rem 0}
.meter>div{margin-top:4px;height:9px;background:var(--soft);border-radius:3px}
.sim i{display:block;height:100%;background:var(--orange);border-radius:3px}
.meter+.meter i,.curve i{background:#5386a3}
.curve{height:94px;display:flex;gap:4px;align-items:end;margin-top:1rem}
.curve i{flex:1}
.takeaway{background:var(--soft);margin-top:1rem;border-radius:9px;padding:.8rem 1rem}
@media(max-width:600px){.ranges{grid-template-columns:minmax(0,1fr)}.sim{padding:1rem}}
</style>
