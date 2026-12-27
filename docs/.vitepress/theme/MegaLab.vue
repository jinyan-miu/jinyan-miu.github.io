<script setup>
import { computed, ref } from 'vue'
import { RotateCcw } from 'lucide-vue-next'
import core from '../../megatron/lab-core'

const props=defineProps({number:{type:Number,required:true}})
const axes=['TP','CP','DP','PP','DP × CP']
const fields=[
  [['r','全局 rank',0,63,37,1],['axis','查看进程组',0,4,4,1]],
  [['P','流水线段数 P',1,4,2,1],['m','每副本微批数 m',1,8,3,1]],
  [['level','优化器分片数',0,3,3,1],['extra','同时占用的额外显存',0,60,12,1,' GiB']],
  [['s','每步墙钟时间',1,8,2.5,0.1,' 秒'],['valid','有效标签比例',10,100,100,5,'%']]
][props.number-1]
const values=ref({})
function reset(){ values.value=Object.fromEntries(fields.map(f=>[f[0],f[4]])) }
reset()
const display=(k,unit='')=>k==='level'?2**values.value.level:k==='axis'?axes[values.value.axis]:values.value[k]+unit
const fmt=(n,d=2)=>n.toLocaleString('zh-CN',{maximumFractionDigits:d})
const pct=x=>fmt(x*100)+'%'
const report=computed(()=>{
  const a=values.value
  if(props.number===1){
    const g=core.groups(a.r),members=g[['tp','cp','dp','pp','dc'][a.axis]]
    return {members,position:'rank '+a.r+'　·　t='+g.t+'　c='+g.c+'　d='+g.d+'　p='+g.p,
      note:axes[a.axis]+' 成员　'+members.join('，')}
  }
  if(props.number===2){
    const schedule=core.schedule(a.P,a.m)
    return {schedule,note:'共 '+schedule.steps+' 个时隙，理想空泡率 '+pct(schedule.bubble)+'。'}
  }
  if(props.number===3){
    const m=core.memory(2**a.level,a.extra),max=m.full+a.extra
    return {bars:[['复制状态加额外开销',max,max,' GiB'],['分片状态加额外开销',m.peak,max,' GiB']],
      note:'分片后模型状态约 '+fmt(m.dist)+' GiB，节省 '+fmt(m.full-m.dist)+' GiB。'}
  }
  const t=core.throughput(a.s,a.valid)
  return {bars:[['每秒名义位置',Math.round(t.tokens),Math.round(t.tokens)],['每秒有效标签',Math.round(t.valid),Math.round(t.tokens)]],
    note:'近似 MFU 为 '+pct(t.mfu)+'，纯训练时间约 '+fmt(t.days,1)+' 天。'}
})
</script>

<template>
  <section class="sim">
    <div class="section-head"><strong>实验 {{number}} · 调整参数</strong><button @click="reset"><RotateCcw :size="16"/>恢复默认</button></div>
    <div class="ranges">
      <label v-for="[key,label,min,max,initial,step,unit] in fields" :key="key">
        <span>{{label}}<output>{{display(key,unit)}}</output></span>
        <input type="range" :aria-label="label" :aria-valuetext="String(display(key,unit))" :min="min" :max="max" :step="step" v-model.number="values[key]">
      </label>
    </div>
    <div aria-live="polite">
      <template v-if="report.members">
        <div>{{report.position}}</div>
        <div class="grid" aria-hidden="true">
          <template v-for="r in 64" :key="r">
            <small v-if="(r-1)%8===0">节点 {{(r-1)/8}}</small>
            <b :class="{member:report.members.includes(r-1),selected:r-1===values.r}">{{r-1}}</b>
          </template>
        </div>
      </template>
      <template v-if="report.schedule">
        <div class="timeline" tabindex="0" role="region" aria-label="流水线时间表">
          <div class="stage" v-for="(row,i) in report.schedule.rows" :key="i">
            <small>段 {{i}}</small><b v-for="(cell,j) in row" :key="j" :class="cell[0]">{{cell||'·'}}</b>
          </div>
        </div>
        <small>F 前向　 B 反向　 · 等待</small>
      </template>
      <div class="meter" v-for="[label,v,limit,unit] in report.bars" :key="label">
        <span>{{label}}<strong>{{fmt(v)}}{{unit}}</strong></span>
        <div><i :style="{width:100*v/limit+'%'}"></i></div>
      </div>
      <div class="takeaway">{{report.note}}</div>
    </div>
  </section>
</template>

<style scoped>
.sim{padding:1.35rem;border-radius:14px;border:1px solid var(--line);font-size:.97rem;line-height:1.65;color:var(--body)}
.section-head strong{font-size:1.05rem;color:var(--ink)}
button{font-size:.9rem;gap:6px;color:var(--hot);white-space:nowrap}
.ranges{display:grid;grid-template-columns:1fr 1fr;gap:.9rem 2rem;margin:1.3rem 0}
.sim span{display:flex;justify-content:space-between;gap:.3rem;flex-wrap:wrap}
.sim output{color:var(--hot);font-weight:600}
input{width:100%;display:block;accent-color:var(--orange);margin:.45rem 0}
.grid{display:grid;grid-template-columns:auto repeat(8,minmax(0,1fr));align-items:center;gap:4px;margin-top:.75rem}
.grid small,.stage small{padding-right:6px}
.sim b{border-radius:4px;background:var(--soft);line-height:2.2;text-align:center;font-size:.86rem;font-variant-numeric:tabular-nums;font-weight:500}
.grid .member,.stage .F{background:#356885;color:white}
.grid .selected{background:var(--hot);color:var(--bg);font-weight:700}
.stage .B{background:var(--peach);color:var(--hot)}
.timeline{overflow:auto;padding-bottom:.3rem}
.stage{display:flex;gap:3px;margin:4px 0;align-items:center}
.stage small{flex:0 0 41px}
.stage b{flex:1 0 26px}
.meter{margin:.8rem 0}
.meter>div{margin-top:4px;height:9px;background:var(--soft);border-radius:3px}
.meter i{display:block;height:100%;background:var(--orange);border-radius:3px}
.meter+.meter i{background:#5386a3}
.takeaway{background:var(--soft);margin-top:1rem;border-radius:9px;padding:.8rem 1rem}
@media(max-width:600px){
  .ranges{grid-template-columns:minmax(0,1fr)}
  .sim{padding:1rem}
  .section-head strong{font-size:.95rem}
  .grid{gap:2px}
  .grid b{font-size:.78rem}
}
</style>
