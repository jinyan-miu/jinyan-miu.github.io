<script setup>
import { ref, computed } from 'vue'
import { withBase } from 'vitepress'
import { RotateCcw } from 'lucide-vue-next'
const ratio=ref(1.4), eps=ref(.2), adv=ref(1)
const value=r=>Math.min(adv.value*r,adv.value*Math.min(1+eps.value,Math.max(1-eps.value,r)))
const curve=computed(()=>Array.from({length:201},(_,i)=>i*2+','+(170-75*value(i/100))).join(' '))
const fields=[['层数',32,512],['KV 头数',8,256],['每头维度',128,1024],['序列长度',4096,1048576],['并发序列数',1,4096]]
const params=ref(fields.map(f=>f[1]))
const bytes=ref(2)
const memory=computed(()=>params.value.every((v,i)=>Number.isInteger(v)&&v>0&&v<=fields[i][2]) ?
  params.value.reduce((x,y)=>x*y,2*bytes.value)/1024**3 : null)
</script>
<template>
  <section class="projects">
    <h1>项目</h1>
    <div class="experiment" id="clip">
      <div class="section-head"><h2>PPO 裁剪实验室</h2><button @click="ratio=1.4;eps=.2;adv=1"><RotateCcw/>重置</button></div>
      <p>改变新旧策略的概率比，看看单个样本对目标函数的贡献。虚线代表未裁剪的目标，橙线代表 PPO 的实际目标。</p>
      <div class="clipgrid">
        <div class="controls">
          <label>优势 A<select v-model.number="adv"><option value="1">正优势 +1</option><option value="-1">负优势 −1</option></select></label>
          <label>概率比 r　{{ratio.toFixed(2)}}<input type="range" min="0" max="2" step=".01" v-model.number="ratio"></label>
          <label>裁剪幅度 ε　{{eps.toFixed(2)}}<input type="range" min=".05" max=".5" step=".05" v-model.number="eps"></label>
        </div>
        <svg viewBox="-28 0 448 209" role="img" aria-label="概率比与 PPO 裁剪目标曲线">
          <g :transform="adv===1?'translate(0,0)':'translate(0,-150)'">
            <rect :x="200*(1-eps)" :y="adv===1?15:170" :width="400*eps" height="155" fill="#ff77251c"/>
            <path :d="'M0 '+(adv===1?15:325)+'V170H400'" fill="none" stroke="currentColor"/>
            <path :d="'M0 170L400 '+(170-150*adv)" stroke="currentColor" stroke-dasharray="6 6"/>
            <polyline :points="curve" fill="none" stroke="var(--orange)" stroke-width="4"/>
            <circle :cx="200*ratio" :cy="170-75*value(ratio)" fill="currentColor" r="6"/>
            <g fill="currentColor" font-size="16"><text x="-25" :y="174-150*adv">{{adv*2}}</text>
              <text v-for="i in [0,1,2]" :key="i" :x="i*200-4" :y="adv===1?193:159">{{i}}</text></g>
          </g>
        </svg>
      </div>
      <p class="output" aria-live="polite">未裁剪 {{(ratio*adv).toFixed(2)}}　·　最终目标 {{value(ratio).toFixed(2)}}　·　{{value(ratio)<ratio*adv?'裁剪生效':'未触发裁剪'}}</p>
      <a :href="withBase('/notes/ppo.html')">阅读 PPO 推导</a>
    </div>
    <div class="experiment" id="cache">
      <div class="section-head"><h2>KV Cache 估算器</h2><button @click="params=fields.map(f=>f[1]);bytes=2"><RotateCcw/>重置</button></div>
      <p>假设各序列等长、各层结构相同，缓存键和值两份张量。结果是所有设备的理论总量，未计入模型权重、分页空位、量化元数据和其它开销。</p>
      <div class="paramgrid">
        <label v-for="([name,initial,max],i) in fields" :key="name">{{name}}<input type="number" min="1" :max="max" v-model.number="params[i]"></label>
        <label>缓存精度<select v-model.number="bytes"><option value="2">FP16 / BF16</option><option value="1">INT8 / FP8</option><option value="4">FP32</option></select></label>
      </div>
      <p class="output" aria-live="polite">{{memory===null?'请在各项范围内填写正整数': 'KV Cache 合计约 '+(memory<0.01?(memory*1024).toPrecision(3)+' MiB':memory.toFixed(2)+' GiB')}}</p>
      <a :href="withBase('/notes/kv-cache.html')">查看计算过程</a>
    </div>
  </section>
</template>
