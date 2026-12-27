<script setup>
import { ref } from 'vue'
import { withBase } from 'vitepress'
import { Shuffle, X, ArrowRight, Pause, Play } from 'lucide-vue-next'
import { entries } from './collection'

const props = defineProps({still:Boolean})
defineEmits(['motion'])
const pick = ref(null)
const eyes = ref('translate(0 0)')
function follow(event) {
  if (props.still || event.pointerType === 'touch' || matchMedia('(prefers-reduced-motion: reduce)').matches) return
  const box = event.currentTarget.getBoundingClientRect()
  const x = (event.clientX-box.left)/box.width-.51
  const y = (event.clientY-box.top)/box.height-.42
  eyes.value = 'translate('+Math.round(x*13)+' '+Math.round(y*9)+')'
}
function choose(){
  const options = entries.filter(e => e.url !== pick.value?.url)
  pick.value = options[Math.floor(Math.random()*options.length)]
}
</script>

<template>
  <div class="catlab" @keydown.esc="pick=null">
    <button class="stage" aria-label="点击黑猫，随机推荐一篇笔记" @click="choose" @pointermove="follow" @pointerleave="eyes='translate(0 0)'">
      <svg viewBox="0 0 670 426" aria-hidden="true" fill="none" stroke-linejoin="round" stroke-linecap="round">
        <defs>
          <linearGradient id="lab-rim" x1="0" y1="0" x2="1" y2=".45">
            <stop stop-color="#4affed"/><stop offset=".47" stop-color="#298cec"/><stop offset="1" stop-color="#a882ff"/>
          </linearGradient>
          <linearGradient id="lab-metal" x2="0" y2="1">
            <stop stop-color="#385481"/><stop offset=".27" stop-color="#182947"/><stop offset=".85" stop-color="#101a31"/><stop offset="1" stop-color="#314568"/>
          </linearGradient>
          <linearGradient id="lab-face" x1=".16" y1=".08" x2=".86" y2=".94">
            <stop stop-color="#243956"/><stop offset=".48" stop-color="#101932"/><stop offset=".84" stop-color="#070e21"/><stop offset="1" stop-color="#282250"/>
          </linearGradient>
          <linearGradient id="lab-pad" x1=".05" y1=".3" x2=".97" y2=".74">
            <stop stop-color="#116783"/><stop offset=".5" stop-color="#112443"/><stop offset="1" stop-color="#443785"/>
          </linearGradient>
          <linearGradient id="lab-fire" x1=".2" y1="0" x2=".7" y2="1">
            <stop stop-color="#ffd074"/><stop offset=".47" stop-color="#ff8144"/><stop offset="1" stop-color="#e84942"/>
          </linearGradient>
          <radialGradient id="lab-halo">
            <stop stop-color="#5686ff" stop-opacity=".42"/><stop offset="1" stop-color="#5686ff" stop-opacity="0"/>
          </radialGradient>
          <filter id="lab-blur" x="-70%" y="-70%" width="240%" height="240%"><feGaussianBlur stdDeviation="5"/></filter>
          <path id="lab-star" d="M0 -8 Q1 -1 7 0 Q1 1 0 8 Q-1 1 -7 0 Q-1 -1 0 -8" fill="currentColor"/>
          <path id="lab-plate" d="M157 285 L315 224 Q337 215 359 224 L517 285 Q538 294 517 303 L359 365 Q337 374 315 365 L157 303 Q136 294 157 285Z"/>
          <g id="lab-boot">
            <path d="M-19 0 Q-20 -20 0 -20 Q17 -20 21 -4 Q23 6 12 8 L-9 8 Q-19 7 -19 0Z" fill="url(#lab-metal)" stroke="#4f6b9a" stroke-width="1.4"/>
            <path d="M-6 6 V0 M6 6 V0" stroke="#080f23" stroke-width="3"/>
          </g>
        </defs>
        <ellipse cx="339" cy="209" rx="321" ry="215" fill="url(#lab-halo)"/>
        <g class="links" stroke="url(#lab-rim)" stroke-width="1.1">
          <path d="M18 294H86L149 264H215 M42 321H97L167 287 M146 371H184L232 344 M507 265H561L600 281H651 M490 293L564 326H634 M470 327L542 361H584"/>
          <path class="pulse" d="M18 294H86L149 264H215 M490 293L564 326H634" stroke-width="2.5" opacity="1"/>
          <g fill="#53eada" v-for="point in [[18,294],[42,321],[146,371],[651,281],[634,326],[584,361]]" :key="point[0]"><circle :cx="point[0]" :cy="point[1]" r="3"/></g>
        </g>
        <g transform="rotate(-13 337 214)" class="orbit">
          <ellipse cx="337" cy="214" rx="281" ry="93" stroke="url(#lab-rim)" stroke-width="1.25"/>
          <ellipse cx="337" cy="214" rx="300" ry="104" stroke="url(#lab-rim)" stroke-dasharray="3 8"/>
          <ellipse cx="337" cy="214" rx="281" ry="93" stroke="url(#lab-rim)" stroke-width="5" stroke-dasharray="1 338 1 520" class="travel"/>
          <circle cx="64" cy="192" r="5" fill="#51eff4"/><circle cx="592" cy="253" r="6" fill="#ae93ff"/>
        </g>
        <g transform="rotate(19 337 220)" class="orbit second">
          <ellipse cx="337" cy="220" rx="258" ry="102" stroke="url(#lab-rim)" stroke-dasharray="6 5"/>
          <ellipse cx="337" cy="220" rx="258" ry="102" stroke="#b7a7ff" stroke-width="4" stroke-dasharray="1 290 1 623" class="travel"/>
        </g>
        <g v-for="(star,i) in [[83,92],[194,219],[216,54],[453,36],[536,156],[595,101],[607,244],[120,254],[483,361],[220,388],[384,53],[550,309],[73,202]]" :key="i" :transform="'translate('+star.join(' ')+') scale('+(i%3===0?1.15:.61)+')'">
          <use href="#lab-star" class="spark" :style="{animationDelay:-i*.37+'s',color:i%2?'#a294ff':'#4ceade'}"/>
        </g>
        <g class="satellite">
          <g transform="translate(147 134) rotate(-12)">
            <rect x="-28" y="-24" width="56" height="48" rx="13" fill="#12334c" stroke="#3ecfda" stroke-opacity=".8"/>
            <path d="M-10 -7L-18 0L-10 7M10 -7L18 0L10 7M4 -12L-4 12" stroke="#65f8de" stroke-width="3.2"/>
          </g>
        </g>
        <g class="satellite two">
          <g transform="translate(554 235) rotate(13)">
            <path d="M0 -25L23 -12V13L0 26L-23 13V-12Z" fill="#413381" stroke="#b099ff" stroke-width="1.6"/>
            <path d="M-22 -12L0 0L22 -12 M0 0V25" stroke="#bdadff" stroke-width="1.6"/>
            <path d="M0 -24L22 -12L0 0L-22 -12Z" fill="#9883fa" fill-opacity=".64"/>
          </g>
        </g>

        <!-- The circuit board and the cat float as one unit. -->
        <g class="hoverboard">
          <use href="#lab-plate" y="28" fill="url(#lab-rim)" opacity=".25" filter="url(#lab-blur)"/>
          <use href="#lab-plate" y="31" fill="#101b34" stroke="url(#lab-rim)" stroke-width="1.5"/>
          <path d="M147 293V315Q147 321 158 325L315 387Q337 396 359 387L516 325Q527 321 527 315V293L336 360Z" fill="url(#lab-metal)" stroke="#455e97" stroke-width="2"/>
          <use href="#lab-plate" y="10" stroke="url(#lab-rim)" stroke-width="4" opacity=".75" filter="url(#lab-blur)"/>
          <use href="#lab-plate" y="11" stroke="url(#lab-rim)" stroke-width="2.5"/>
          <use href="#lab-plate" fill="url(#lab-pad)" stroke="url(#lab-rim)" stroke-width="2.2"/>
          <g stroke="#80ecff" opacity=".54" stroke-width="1.8">
            <path d="M184 298L203 291H237L264 279 M205 309H244L274 296 M242 324H275L289 315 M309 348L327 341H358L389 329 M449 313H474L490 307 M445 301L467 291H487"/>
            <path d="M192 293L211 286 H244 M383 342L408 331H428"/>
          </g>
          <g v-for="i in 8" :key="i">
            <path :transform="'translate('+(i*16)+' '+(i*6.25)+')'" d="M154 319L162 322" stroke="#64e6ed" stroke-width="3"/>
            <path :transform="'translate('+(-i*16)+' '+(i*6.25)+')'" d="M520 319L512 322" stroke="#ab90ff" stroke-width="3"/>
          </g>
          <ellipse cx="339" cy="299" rx="119" ry="37" fill="#0b152d" stroke="url(#lab-rim)" stroke-width="1.5"/>
          <ellipse cx="335" cy="308" rx="89" ry="24" fill="#3adada" opacity=".29" filter="url(#lab-blur)"/>
          <!-- Tail, scarf and paws -->
          <g class="tail">
            <path d="M388 288C488 343 510 251 470 251C452 251 451 265 453 268" stroke="#826ed1" stroke-width="22"/>
            <path d="M388 288C488 343 510 251 470 251C452 251 451 265 453 268" stroke="#182544" stroke-width="18"/>
            <path d="M484 257Q481 264 476 266 M473 254L471 260" stroke="#8b97c9" stroke-width="3"/>
          </g>
          <path d="M390 218Q423 202 447 221T504 211L496 230L508 238Q483 256 450 239T389 245Z" fill="url(#lab-fire)" stroke="#ffae69" stroke-width="2"/>
          <path d="M431 218Q449 224 458 230T492 227" stroke="#ffc77e" stroke-width="4"/>
          <path d="M282 216Q285 200 331 200Q386 191 397 230L416 275Q427 316 382 316H290Q251 312 262 274Z" fill="url(#lab-face)" stroke="url(#lab-rim)" stroke-width="2.4"/>
          <path d="M295 256Q315 243 333 253Q354 242 376 259L374 304H295Z" fill="#273958"/>
          <path d="M308 272V310 M363 272V310" stroke="#101a2b" stroke-width="4"/>
          <use href="#lab-boot" x="278" y="301"/><use href="#lab-boot" x="397" y="301"/>
          <use href="#lab-boot" x="311" y="311"/><use href="#lab-boot" x="361" y="311"/>
          <path d="M272 217Q318 241 397 215L399 241Q356 260 281 244Z" fill="url(#lab-fire)" stroke="#ffad67" stroke-width="2"/>
          <circle cx="334" cy="249" r="12" fill="#f9c26a" stroke="#8b4929" stroke-width="2"/>
          <path d="M336 241L328 251H334L332 257L340 246H335Z" fill="#864524"/>

          <g class="head">
            <path d="M222 169C214 27 455 26 452 169" stroke="#566caa" stroke-width="16"/>
            <path d="M222 161C218 27 452 26 452 161" stroke="#182a47" stroke-width="10"/>
            <path d="M272 80Q339 44 406 80" stroke="#93acff" stroke-width="3"/>
            <path d="M239 130L238 52Q241 39 257 50L309 89Q335 84 363 89L417 51Q435 38 435 57L433 134C470 213 410 236 336 236C259 236 204 209 239 130Z" fill="url(#lab-face)" stroke="url(#lab-rim)" stroke-width="3.5"/>
            <path d="M251 67L290 95Q262 102 252 119Z" fill="#f98871"/>
            <path d="M421 67L383 95Q408 102 421 119Z" fill="#cf7798"/>
            <path d="M251 68L285 94 M421 68L389 95" stroke="#ffc29e" stroke-width="3"/>
            <path d="M316 91L320 103 M336 88V105 M355 91L352 103" stroke="#395477" stroke-width="6"/>
            <rect x="241" y="119" width="190" height="101" rx="49" fill="#050d21" stroke="#31466d" stroke-width="3"/>
            <path d="M252 145Q263 124 291 124H348" stroke="#5abfcf" stroke-width="2.2" opacity=".6"/>
            <g v-for="(transform,i) in ['translate(0 0)','translate(673 0) scale(-1 1)']" :key="i" :transform="transform">
              <rect x="206" y="134" width="36" height="65" rx="15" fill="url(#lab-metal)" :stroke="i?'#9986ff':'#4bd8e6'" stroke-width="2.5"/>
              <rect x="200" y="145" width="15" height="42" rx="7" fill="#152240" stroke="#5376a6" stroke-width="1.4"/>
              <path d="M223 151V182" :stroke="i?'#b498ff':'#58f8e2'" stroke-width="5"/>
              <path d="M255 190L227 196 M259 198L234 209" stroke="#8dafe4" stroke-width="2.7"/>
              <path d="M271 187L269 192 M279 187L277 192" stroke="#f58e91" stroke-width="3"/>
            </g>
            <g :transform="eyes">
              <g v-if="!pick" class="blink">
                <path d="M294 152V170M378 152V170" stroke="#46ffe5" stroke-width="21" filter="url(#lab-blur)" opacity=".58"/>
                <path d="M294 152V170M378 152V170" stroke="#62f9e5" stroke-width="16"/>
                <path d="M292 151V155M376 151V155" stroke="#d0fffc" stroke-width="5"/>
              </g>
              <path v-else d="M278 165Q294 143 310 165M362 165Q378 143 394 165" stroke="#62f9e5" stroke-width="8"/>
              <path d="M331 175H341L336 180Z" fill="#f5a7a8" stroke="#f5a7a8" stroke-width="3"/>
              <path d="M325 184Q331 191 336 183Q341 191 347 184" stroke="#b8d6f8" stroke-width="3"/>
            </g>
          </g>
        </g>
      </svg>
      <span class="shuffle"><Shuffle :size="15"/>{{pick?'再换一篇':'随机读一篇'}}</span>
    </button>
    <button v-if="!pick" class="motion" @click="$emit('motion')" :aria-label="still?'开启动效':'暂停动效'" :title="still?'开启动效':'暂停动效'">
      <Play v-if="still" :size="14"/><Pause v-else :size="14"/>
    </button>
    <div aria-live="polite">
      <div v-if="pick" class="suggestion">
        <a :href="withBase(pick.url)"><span>{{pick.topic}}</span>{{pick.title}}<ArrowRight :size="16"/></a>
        <button @click="pick=null" aria-label="关闭推荐"><X :size="17"/></button>
      </div>
    </div>
  </div>
</template>

<style scoped>
.catlab{position:relative;min-width:0;isolation:isolate}
.stage{width:100%;display:block;border-radius:24px;position:relative}
.stage>svg{width:100%;height:auto;overflow:visible}
.links{opacity:.66}
.pulse{stroke-dasharray:16 158;animation:dash 4s linear infinite}
.orbit{opacity:.68}
.second{opacity:.48}
.travel{animation:dash 18s linear infinite}
.second .travel{animation-direction:reverse}
.hoverboard{animation:drift 5.2s ease-in-out infinite}
.satellite{animation:drift 4.5s ease-in-out infinite reverse}
.two{animation-delay:-2s}
.spark{animation:twinkle 3s ease-in-out infinite}
.head,.tail,.blink{transform-box:fill-box;transform-origin:50% 80%}
.blink{transform-origin:center;animation:blink 5.9s infinite}
.head{transition:transform .4s}
.stage:hover .head,.stage:focus-visible .head{transform:rotate(-5deg) translateY(-3px)}
.tail{transform-origin:0 80%;animation:wag 3.1s ease-in-out infinite}
.shuffle,.suggestion{position:absolute;display:flex;align-items:center;background:var(--surface);border:1px solid var(--line-strong);box-shadow:0 8px 25px #040f2c24}
.shuffle{font-size:.8rem;font-weight:550;gap:7px;left:74%;top:15%;padding:.44rem .74rem;border-radius:12px 12px 12px 2px;white-space:nowrap;color:var(--ink);transition:border-color .2s,transform .2s}
.shuffle svg,.stage:hover .shuffle,.suggestion a:hover{color:var(--hot)}
.motion{position:absolute;bottom:3%;right:2%;border:1px solid var(--line-strong);width:33px;height:33px;border-radius:50%;color:var(--muted);background:var(--surface)}
.motion:hover{color:var(--hot);border-color:var(--hot)}
@media(prefers-reduced-motion:reduce){.motion{display:none}}
.stage:hover .shuffle{transform:translateY(-3px);border-color:var(--hot)}
.suggestion{bottom:1%;left:50%;transform:translateX(-50%);border-radius:15px;width:max-content;max-width:98%;z-index:1;padding:.28rem .45rem .28rem .95rem;font-size:.94rem}
.suggestion a{padding:.5rem 0;display:flex;align-items:center;gap:10px;text-align:left;font-weight:600}
.suggestion span{font:600 .79rem/1.4 var(--mono);color:var(--hot)}
.suggestion button{width:36px;height:36px;flex-shrink:0;margin-left:.5rem;color:var(--muted)}
@keyframes drift{0%,100%{transform:translateY(0)}50%{transform:translateY(-8px)}}
@keyframes dash{to{stroke-dashoffset:-860}}
@keyframes twinkle{0%,100%{opacity:.36}50%{opacity:1}}
@keyframes blink{0%,43%,46%,100%{transform:scaleY(1)}44%,45%{transform:scaleY(.08)}}
@keyframes wag{0%,100%{transform:rotate(-3deg)}50%{transform:rotate(6deg)}}
@media(max-width:1050px){.shuffle{font-size:.74rem;left:auto;right:0;padding:.36rem .52rem;gap:5px}.suggestion span{display:none}}
@media(max-width:660px){.catlab{width:100%;max-width:430px;margin:1.25rem auto 0}.shuffle{top:5%}.suggestion{font-size:.86rem}}
</style>
