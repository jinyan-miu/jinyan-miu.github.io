<script setup>
defineProps({kind: {type: String, required: true}})
const dots = [[36,88],[81,58],[137,88],[74,141],[8,128],[122,30],[16,35],[146,130],[324,47],[366,84],[287,111],[313,145],[405,138],[297,13],[386,12],[420,52]]
const lines = [[0,1],[0,3],[0,4],[0,6],[1,2],[1,5],[1,6],[1,3],[2,5],[2,7],[2,3],[3,4],[3,7],[5,6],[8,9],[8,10],[8,13],[8,14],[9,10],[9,11],[9,12],[9,15],[10,11],[11,12],[12,15],[14,15],[14,9]]
</script>

<template>
  <svg class="artwork" viewBox="0 0 420 160" preserveAspectRatio="xMidYMid slice" aria-hidden="true" fill="none" stroke-linecap="round" stroke-linejoin="round">
    <g v-if="kind==='guide'">
      <defs>
        <linearGradient id="freq">
          <stop stop-color="#2589de"/><stop offset=".34" stop-color="#53f6cd"/><stop offset=".64" stop-color="#46ecea"/><stop offset="1" stop-color="#6083ff"/>
        </linearGradient>
      </defs>
      <path d="M0 80H420" stroke="#57efdb" stroke-dasharray="2 7" opacity=".45"/>
      <g class="signal">
        <path v-for="i in 28" :key="i" :d="'M-16 '+(93-i*1.5)+' C54 '+(50+i*4)+' 81 '+(30-i*1.2)+' 141 '+(98+i*.6)+' S223 '+(-103+i*9.1)+' 279 '+(69+i*1.5)+' S368 '+(165-i*6.5)+' 440 '+(36+i*2)"
              stroke="url(#freq)" :opacity=".25+Math.abs(14-i)*.036" :stroke-width="i%7===0?1.45:.82"/>
        <path class="sweep" d="M-16 86 C54 70 81 24 141 101 S223 -57.5 279 76.5 S368 132.5 440 46" stroke="#ccfff9" stroke-width="2.2" stroke-dasharray="24 180"/>
      </g>
      <g v-for="(p,i) in [[60,65],[141,101],[225,42],[326,124]]" :key="i" :transform="'translate('+p.join(' ')+')'">
        <circle r="9" stroke="#67fff2" opacity=".54"/><circle r="3.5" fill="#9fffee" class="shine"/>
      </g>
    </g>
    <g v-else-if="kind==='megatron'">
      <defs>
        <linearGradient id="gpu" x2="1" y2=".3">
          <stop stop-color="#5650c6"/><stop offset=".52" stop-color="#a89aff"/><stop offset="1" stop-color="#443a9b"/>
        </linearGradient>
        <g id="tile">
          <path d="M-63 0V10L0 39L63 10V0L0 30Z" fill="#312886" stroke="#9b8dff" stroke-width="1.3"/>
          <path d="M0 30V39L63 10V0Z" fill="#191359"/>
          <path d="M-63 0L0 -29L63 0L0 29Z" fill="url(#gpu)" stroke="#e3dcff" stroke-width="1.6"/>
          <path d="M-49 0L0 -22L49 0L0 22Z" stroke="#e1dcff"/>
          <path v-for="j in 5" :key="j" :d="'M'+(-48+6*j)+' '+(12+2.76*j)+'l2 1'" stroke="#e2e6ff" stroke-width="2"/>
        </g>
        <g id="trace" stroke-width="1.2" stroke="#9487ff">
          <path d="M197 63L92 14H61 M174 74L94 37H24 M170 84L101 52H36L-20 30 M162 89H75L27 66H0 M183 94L95 135H65L-5 167 M150 95L66 95L-28 142 M138 119L66 154"/>
          <circle cx="61" cy="14" r="3"/><circle cx="24" cy="37" r="3"/><circle cx="65" cy="135" r="3"/>
          <path d="M174 74L94 37H24 M162 89H75L27 66H0 M150 95L66 95L-28 142" stroke="#ddd9ff" class="sweep" stroke-dasharray="5 110" stroke-width="2.6"/>
        </g>
      </defs>
      <use href="#trace" opacity=".78"/><use href="#trace" transform="translate(420 0) scale(-1 1)" opacity=".78"/>
      <g transform="translate(210 103)">
        <use href="#tile"/><use href="#tile" y="-21"/>
        <g class="chip">
          <use href="#tile" y="-42"/>
          <path d="M-27 -42L0 -54L27 -42L0 -30Z" fill="#f4f2ff" stroke="#fff" stroke-width="1.6"/>
          <path d="M-14 -42L0 -48L14 -42L0 -36Z" fill="#8a6afb"/>
        </g>
      </g>
    </g>
    <g v-else-if="kind==='embodied'">
      <defs>
        <linearGradient id="arm" x2=".25" y2="1">
          <stop stop-color="#edfcff"/><stop offset="1" stop-color="#66b7ff"/>
        </linearGradient>
        <g id="joint">
          <circle r="14" stroke="#a4deff" stroke-width="2" fill="#133463"/>
          <circle r="8" fill="#488df1"/><circle r="4" fill="#b4f8ff"/>
        </g>
      </defs>
      <g stroke="#419bea" stroke-width="1.5" opacity=".7">
        <path d="M8 55H87L132 100H153M0 79H84L122 117M420 93H339L307 125H283M420 72H333L314 91H295"/>
        <path d="M84 131H346M104 138H319M96 66A115 107 0 0 1 320 90" stroke-dasharray="3 9"/>
        <circle v-for="[x,y] in [[87,55],[84,79],[339,93],[333,72],[110,131],[295,91]]" :key="x" :cx="x" :cy="y" r="3" fill="#85dbff" class="shine"/>
      </g>
      <ellipse cx="182" cy="130" rx="53" ry="6" fill="#4086ed" opacity=".36"/>
      <path d="M149 126V119L157 113H207L215 119V126Z" fill="url(#arm)"/>
      <path d="M160 113L168 93H196L204 113Z" stroke="#7cc6ff" stroke-width="2" fill="#185094"/>
      <path d="M182 95L151 49L210 30L257 62" stroke="#183767" stroke-width="27"/>
      <path d="M182 95L151 49L210 30L257 62" stroke="url(#arm)" stroke-width="21"/>
      <path d="M167 71L170 76 M170 43L192 36 M227 42L242 52" stroke="#316dc4" stroke-width="6"/>
      <use href="#joint" x="182" y="96"/><use href="#joint" x="151" y="49"/><use href="#joint" x="210" y="30"/>
      <g class="claw">
        <path d="M257 64V78M244 78H270" stroke="url(#arm)" stroke-width="12"/>
        <path d="M241 82L232 95L237 104M273 82L282 95L277 104" stroke="#96dcff" stroke-width="5"/>
        <use href="#joint" transform="translate(257 62) scale(.8)"/>
      </g>
      <g stroke="#7cffff" stroke-width="1.6" class="sample">
        <path d="M257 93L272 101V118L257 126L242 118V101Z" fill="#0d718e"/>
        <path d="M242 101L257 109L272 101L257 93Z" fill="#52dad7"/>
        <path d="M257 109V126"/>
      </g>
    </g>
    <g v-else>
      <defs>
        <linearGradient id="paper-sheet" x2=".5" y2="1">
          <stop stop-color="#ffbf92"/><stop offset="1" stop-color="#ffa380"/>
        </linearGradient>
      </defs>
      <g stroke="#fa9667" opacity=".5">
        <path v-for="[a,b] in lines" :key="a+'-'+b" :d="'M'+dots[a].join(' ')+'L'+dots[b].join(' ')"/>
        <path d="M137 88L210 72L324 47 M122 30L210 72L146 130 M210 72L287 111L366 84" stroke-dasharray="4 5"/>
      </g>
      <g v-for="(p,i) in dots" :key="i" :transform="'translate('+p.join(' ')+')'">
        <circle v-if="i%3===0" r="10" stroke="#ff9c73" opacity=".4"/>
        <circle :r="i%3===0?4:2.8" fill="#ffb185" class="shine" :style="{animationDelay:-i*.33+'s'}"/>
      </g>
      <g transform="translate(210 80)" stroke-width="1.8">
        <rect class="page back" x="-36" y="-47" width="72" height="94" rx="7" fill="#5c2b38" stroke="#de725c"/>
        <rect class="page middle" x="-36" y="-47" width="72" height="94" rx="7" fill="#95413d" stroke="#fc9976"/>
        <g transform="rotate(8)">
          <rect x="-36" y="-47" width="72" height="94" rx="7" fill="#412436" stroke="url(#paper-sheet)"/>
          <rect x="-24" y="-34" width="25" height="17" rx="2" fill="#fe9e72"/>
          <path d="M8 -31H24M8 -22H21 M-24 -6H24 M-24 2H15 M-24 10H19 M-24 18H24 M-24 26H-4" stroke="#ffbc95" stroke-width="2.6"/>
        </g>
        <g class="lens">
          <circle cx="31" cy="21" r="19" fill="#562938" stroke="#ffd6ab" stroke-width="4"/>
          <path d="M45 35L60 50" stroke="#ffb982" stroke-width="7"/>
          <path d="M21 22Q22 13 31 12" stroke="#ffdcbc" stroke-width="3"/>
        </g>
      </g>
    </g>
  </svg>
</template>

<style scoped>
.artwork{display:block;width:100%;height:100%;color:var(--tint)}
.shine{animation:glimmer 3.5s ease-in-out infinite}
.sweep{animation:signal 8s linear infinite}
.sample,.claw{transition:transform .4s ease}
a:hover .sample,a:hover .claw{transform:translateY(-6px)}
.chip,.page,.lens,.signal{transition:transform .55s cubic-bezier(.22,.8,.24,1)}
.back{transform:translateX(-18px) rotate(-17deg)}
.middle{transform:translateX(-9px) rotate(-5deg)}
a:hover .back{transform:translateX(-31px) rotate(-25deg)}
a:hover .middle{transform:translateX(-15px) rotate(-10deg)}
a:hover .lens{transform:translate(8px,-8px)}
a:hover .chip{transform:translateY(-9px)}
a:hover .signal{transform:scaleY(1.13) translateY(-9px)}
@keyframes signal{to{stroke-dashoffset:-612}}
@keyframes glimmer{0%,100%{opacity:1}50%{opacity:.6}}
</style>
