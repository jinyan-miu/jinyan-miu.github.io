// Pixel landscapes. All coordinates refer to the original low-resolution grid.
import { deflateSync } from 'node:zlib'
import { mkdirSync, writeFileSync } from 'node:fs'

mkdirSync('docs/public/art', { recursive: true })
let w, h, pixels, seed
const random = () => (seed = (Math.imul(seed,1664525) + 1013904223) >>> 0) / 4294967296
const roll = n => Math.floor(random() * n)
function canvas(width, height, bg) {
  w = width; h = height; pixels = Array(w*h).fill(bg); seed = 52
}
function dot(x,y,c) {
  x = Math.floor(x); y = Math.floor(y)
  if(x>=0 && x<w && y>=0 && y<h) pixels[y*w+x]=c
}
function box(x,y,dx,dy,c) {
  for(let j=0;j<dy;j++) for(let i=0;i<dx;i++) dot(x+i,y+j,c)
}
function line(x,y,X,Y,c) {
  const n = Math.max(1,Math.abs(x-X),Math.abs(y-Y))
  for(let i=0;i<=n;i++) dot(Math.round(x+(X-x)*i/n),Math.round(y+(Y-y)*i/n),c)
}
function disc(x,y,r,c) {
  for(let j=-r;j<=r;j++) {
    const a=Math.round(Math.sqrt(r*r-j*j)); box(x-a,y+j,a*2+1,1,c)
  }
}
function stamp(x,y,rows,palette,k=1) {
  rows.forEach((r,i)=>[...r].forEach((ch,j)=>{if(palette[ch])box(x+j*k,y+i*k,k,k,palette[ch])}))
}
function uint(n) { const b=Buffer.alloc(4); b.writeUInt32BE(n>>>0); return b }
function chunk(tag, data) {
  const d=Buffer.concat([Buffer.from(tag),data])
  let crc=-1
  for(const b of d) {
    crc^=b
    for(let i=0;i<8;i++) crc=(crc>>>1) ^ (crc&1 ? 0xedb88320 : 0)
  }
  return Buffer.concat([uint(data.length),d,uint(~crc)])
}
function save(name,k=1,loc='docs/public/art/') {
  const raw=Buffer.alloc((w*k*4+1)*h*k)
  for(let y=0;y<h*k;y++) for(let x=0;x<w*k;x++){
    const c=pixels[Math.floor(y/k)*w+Math.floor(x/k)]
    if(c) raw.writeUInt32BE(parseInt(c+'ff',16),y*(1+w*k*4)+x*4+1)
  }
  writeFileSync(loc+name+'.png',Buffer.concat([Buffer.from('89504e470d0a1a0a','hex'),
    chunk('IHDR',Buffer.concat([uint(w*k),uint(h*k),Buffer.from([8,6,0,0,0])])),
    chunk('IDAT',deflateSync(raw)),chunk('IEND',Buffer.alloc(0))]))
}
const ink='20232a', orange='ff662c', light='ffac59', red='cd4226'
const face=[
  '..kk..........kk..',
  '..kok........kok..',
  '..kookkkkkkkkook..',
  '.kkkkkkkkkkkkkkkk.',
  '.kkkkkkkkkkkkkkkk.',
  'kkkkkwwkkkkwwkkkkk',
  'kkkkkwwkkkkwwkkkkk',
  'kkkkkkkkttkkkkkkkk',
  '.kkkkkkkkkkkkkkkk.',
  '..kooooooooooook..',
  '...krrrrrrrookk...',
  '...kkkkkkkkkook...',
  '..kkkkkkkkkkkook..',
  '..kkkkkkkkkkkkr...',
  '..kkkkkkkkkkkkkk..',
  '..wwkkkkkkkkkkww..']
canvas(20,20)
stamp(1,2,face,{k:ink,o:orange,r:red,w:'fff8ed',t:light})
save('cat',4)

const spark=(x,y,c,r=2)=>{box(x-r,y,r*2+1,1,c);box(x,y-r,1,r*2+1,c)}
function tree(x,y,height,c,shine) {
  const top=y-height
  line(x,y,x,top,c)
  for(let j=2;j<height*.91;j++) {
    const t=j/height, span=(.04+t*.22)*height*(.53+random()*.5)
    for(let side of [-1,1]){
      const end=span*(.4+.6*random())
      for(let k=0;k<end;k++){
        let yy=Math.floor(top+j+k*.65)+roll(2)
        dot(x+side*k,yy,c)
        if(k<end-1) dot(x+side*k,yy+1,c)
        if(shine && side<0 && k>end*.65 && random()<.33)dot(x+side*k,yy,shine)
      }
    }
  }
}
function profile(keys,rough) {
  let a=[]
  for(let i=1;i<keys.length;i++){
    const [x,y]=keys[i-1], [X,Y]=keys[i]
    for(let j=x;j<X;j++)a[j]=Math.round(y+(Y-y)*(j-x)/(X-x)+rough*(Math.sin(j*.57)*.58+Math.sin(j*.98)*.27+random()-.5))
  }
  return a
}
function peaks(keys,bottom,color,shade,snow,rough=1.4) {
  const a=profile(keys,rough)
  for(let x=keys[0][0];x<a.length;x++){
    const height=bottom-a[x]
    if(height<=0) continue
    const dir=(a[x+3]??a[x])-(a[x-3]??a[x])
    for(let d=0;d<height;d++) {
      const f=dir+Math.sin(x*.4-d*.34)*2.4+Math.sin(x*.83+d*.69)+random()*2
      let col=f>2?shade:color
      if(snow && d<height*.32 && d<1+random()*2+(.8-f)*1.9) col=snow
      if(random()<.23 && d>height*.45)col=color
      dot(x,a[x]+d,col)
    }
  }
}
function cloud(x,y,n,c){
  for(let j=0;j<n;j++){
    const q=Math.sin(j/n*Math.PI)
    const v=Math.round((n*.14)*q*q*(.8+.32*Math.sin(j*.35))+.6*Math.sin(j))
    if(v>0)box(x+j,y-v,1,v,c)
  }
  box(x-3,y,n+8,1,c);box(x+n*.32,y+2,n*.74,1,c)
}
function hero(dark=false) {
  canvas(328,156)
  const [clouds,far,far2,m1,m2,snow,water,wave,low,mid,near,leaf]=dark ?
    ['424554','464c5e','393f52','474f67','343749','74798a','353d4b','697281','354454','253343','141f2e','4d5966'] :
    ['e9e6e1','e2e3e1','d2d6d7','bdc7cb','9daeb8','f5f6f3','e4eced','c2d1d7','8199a8','4d6476','2c3c4a','596e7b']
  disc(153,52,34,orange)
  for(let y=52;y<86;y++) {
    const x=Math.floor(Math.sqrt(34**2-(y-52)**2))
    box(153-x,y,x*2+1,1,y<68?'ff753a':'ff9251')
  }
  for(let [x,y,n] of [[45,49,38],[78,56,39],[179,35,45],[237,44,30],[28,65,27],[275,57,24],[90,36,19],[131,65,18]])cloud(x,y,n,clouds)
  for(const [x,y,n] of [[108,59,35],[170,49,30],[155,70,35],[31,53,22],[220,39,12],[240,46,13]])box(x,y,n,1,clouds)
  for(let [x,y,r] of [[53,30,2],[103,16,1],[244,22,2],[302,61,1],[27,77,1],[190,12,1],[81,61,1]])spark(x,y,orange,r)
  for(let [x,y] of [[90,40],[111,32],[101,38],[206,54],[214,49]]) {
    stamp(x,y,['kk....kk','..k.kk..','...k....'],{k:dark?'a7b4c2':ink})
  }
  const base=113
  peaks([[18,103],[43,80],[79,74],[86,65],[110,81],[142,62],[155,71],[167,62],[184,70],[213,47],[242,76],[276,66],[309,100]],base,far,far2,snow)
  peaks([[6,110],[30,91],[42,89],[65,66],[74,74],[79,72],[96,87],[103,83],[132,96],[170,77],[176,82],[205,61],[227,80],[266,60],[310,100]],base,m1,m2,snow,1.8)
  peaks([[7,111],[28,96],[51,88],[70,95],[80,93],[98,101],[119,102],[134,111],[147,110],[165,100],[185,96],[216,79],[252,98],[291,75],[307,102]],base,low,low,m1)
  for(let x=4;x<310;x++) {
    const depth=Math.round(22*Math.sin(Math.PI*(x-4)/306))
    box(x,base,1,depth,water)
    if(Math.abs(x-149)<random()*13)box(x,base,1,depth,'ffb47c')
  }
  for(let k=0;k<123;k++) {
    let x=35+roll(170),y=base+roll(16)
    if(pixels[y*w+x])box(x,y,2+roll(13),1,k%2===0?snow:wave)
  }
  for(let [keys,col,size] of [
    [[[3,113],[25,103],[49,106],[86,113],[107,116]],mid,8],
    [[[147,118],[167,113],[189,108],[207,94],[243,90],[302,99]],mid,11],
    [[[2,116],[25,113],[40,109],[62,118],[87,122]],near,16],
    [[[154,127],[177,118],[205,110],[254,102],[295,88],[317,113]],near,21]
  ]) {
    const a=profile(keys,.7)
    for(let x=keys[0][0];x<a.length;x++){
      const end=keys.at(-1)[0],amp=Math.min(1,(x-keys[0][0])/22,(end-x)/28)
      const b=Math.round(a[x]*(1-amp)+(keys[0][0]>110?126:121)*amp)
      box(x,a[x],1,b-a[x]+1,col)
      if(roll(3)===0)tree(x,a[x]+1,Math.round(size*amp*random()),col)
    }
  }
  for(let [x,y,z] of [[12,116,15],[21,116,23],[30,116,36],[37,117,22],[52,117,16],[183,125,19],[202,116,30],[266,116,46],[278,116,65],[292,120,51],[306,120,32],[314,119,16]])tree(x,y,z,near,leaf)
  const stone=dark?'1b222d':'333c49',deep=dark?'111720':'1f2632'
  const ridge=profile([[103,135],[137,131],[160,124],[179,122],[188,117],[206,117],[211,111],[229,108],[264,108],[277,114],[292,115],[303,124],[324,128]],1.3)
  for(let x=103;x<324;x++) {
    let a=ridge[x],b=Math.floor(132+Math.sin((x-103)/221*Math.PI)*15+Math.sin(x*.18)*1.5+roll(4))
    for(let y=a;y<b;y++){
      const t=Math.sin(.18*x+.39*y)+Math.sin(.48*x+.52*y)*.6+random()*.4
      dot(x,y,y-a<3 ? (random()>.38?orange:'c34a27') : t>.6 ? stone:deep)
      if(t>1.43 && y-a<10) dot(x,y,leaf)
    }
    if(x<151||x>277||x<221) {
      if(roll(3)) box(x,a-roll(4),1,4,roll(2)?stone:orange)
      if(!roll(7)) {box(x,a-5,1,5,stone);box(x-1,a-6,3,2,orange)}
    }
  }
  for(let [x,y,n,c] of [[49,123,43,near],[75,126,26,low],[15,120,16,mid],[6,118,13,mid],[93,137,56,stone],[137,142,26,stone],[257,146,25,stone],[280,139,15,stone],[112,143,11,low],[318,132,8,near],[174,151,21,stone],[201,154,5,mid]])box(x,y,n,1,c)
  // Cat, silhouetted on the ridge, with a striped tail and a long wind-blown scarf.
  const fur=dark?'101117':'202128',frost=dark?'767887':'464750'
  for(let [x,y] of [[248,106],[251,107],[254,108],[257,109],[260,109],[263,109],[266,108],[268,106],[269,104],[269,102]])disc(x,y,2,fur)
  stamp(223,69,[
    '.kk.........kk..',
    '.kkk.......kkk..',
    '.kkkk.....kkkk..',
    '.kkkkkkkkkkkkk..',
    'kkkkkkkkkkkkkkk.',
    'kkkkkkkkkkkkkkk.',
    'kkkkkkkkkkkkkkk.',
    'kkkkkkkkkkkkkkk.',
    '.kkkkkkkkkkkkk..',
    '..kkkkkkkkkkk...',
    '...oooooooooo...',
    '...rrrrrrrrro...',
    '....kkkkkkkk....',
    '...kkkkkkkkkk...',
    '...kkkkkkkkkk...',
    '...kkkkkkkkkk...',
    '..kkkkkkkkkkkk..',
    '..kkkkkkkkkkkk..',
    '..kkkkkkkkkkkk..',
    '...kkkkkkkkkk...'
  ],{k:fur,r:red,o:orange},2)
  box(225,75,2,3,light);box(223,79,2,8,light)
  box(224,81,2,2,'ffce79');line(221,83,217,82,ink);line(222,85,218,86,ink)
  box(243,87,5,1,frost);box(248,85,2,2,frost)
  for(let i=0;i<44;i++){
    const y=Math.round(90+Math.sin(i*.2)*2-i*.11)
    box(231-i,y,1,5,red);box(231-i,y,1,3,orange)
    if(i>39)box(231-i,y,1,2,light)
  }
  for(let i=0;i<26;i++)box(227-i,93+Math.round(i*.28+Math.sin(i*.21)),1,3,orange)
  box(228,89,21,3,orange);box(227,88,4,6,light)
  save(dark?'night':'ridge',2)
}
hero();hero(true)

function sky(a,b,c) {
  canvas(96,60,a); box(0,19,96,19,b);box(0,38,96,22,c)
  for(let i=0;i<55;i++)box(roll(96),roll(19),roll(2)+1,1,'fffae4')
}
function vista(name,colors) {
  const [a,b,c,d,e,f,g]=colors
  sky(a,b,c);disc(62,19,10,'ffefb2')
  cloud(6,13,31,b);cloud(66,22,27,c)
  peaks([[0,18],[12,25],[27,13],[36,23],[42,20],[65,32],[83,21],[96,27]],40,d,e,'fff7dd',.8)
  peaks([[0,28],[17,34],[37,30],[58,39],[87,29],[96,30]],42,e,e,d)
  for(let j=0;j<58;j++)box(roll(96),42+roll(18),1+roll(15),1,j%6?b:'ffebbd')
  for(let x=0;x<96;x++){
    const depth=Math.max(0,Math.abs(x-51)*.46-6)
    box(x,61-depth,1,depth,f)
    if(!roll(3) && depth>1)tree(x,63-depth,roll(depth*1.8),g,f)
  }
  save(name,3)
}
vista('valley',['6bafce','acdce1','82c3c7','6e9eab','467d90','32536b','19334b'])
vista('dusk',['cb88a5','f9b299','ffdf99','bc7f94','925a76','583d63','312b48'])
vista('alpine',['8296c7','cbd3eb','cbd5dd','879fbc','636698','383b69','242c4b'])
const navy='18203a', cream='fff0cb', peach='ffbd83'
function desk(name,night) {
  sky(...(night?['353455','534a83','9788ae']:['ffd6a1','ffb079','dc8161']))
  const trim=night?'928dd4':'c06c53', wood=night?'534466':'8b4742'
  for(let i=0;i<15;i++)box(roll(96),roll(24)+17,4+roll(20),2,trim)
  box(0,39,96,21,wood);box(0,40,96,13,trim)
  for(let i=0;i<20;i++)box(roll(96),roll(15)+40,4+roll(8),1,wood)
  for(let i=0;i<4;i++)spark(7+roll(80),3+roll(20),cream,1)
  box(13,44,69,4,navy)
  for(let i=0;i<3;i++){
    box(12-i%2*3,40-i*5,20,5,navy);box(14-i%2*3,41-i*5,17,3,i===1?orange:cream)
  }
  box(28,9,39,34,navy);box(30,8,35,36,navy)
  box(29,10,35,30,peach);box(30,9,32,28,cream)
  box(32,12,28,22,wood);box(33,13,27,21,navy)
  stamp(36,19,['o.........o','..o.....o..','....o.o....','..o.....o..','o.........o'],{o:'f99b57'})
  for(let j=0;j<4;j++)box(49,18+3*j,3+roll(7),1,j%2?peach:'8ae4d7')
  box(33,37,4,1,orange);box(51,37,9,1,navy)
  box(33,46,28,6,navy);box(34,46,25,4,cream)
  for(let i=0;i<8;i++)box(35+i*3,47,2,2,wood)
  box(71,34,14,7,navy);box(72,35,12,5,cream);box(70,33,11,11,navy)
  box(71,34,9,9,cream);box(71,35,9,2,wood);box(72,37,6,5,orange)
  for(let j=0;j<8;j++)box(74+Math.sin(j*.8)*1.6,23+j,2,1,cream)
  save(name,3)
}
desk('terminal',false);desk('midnight',true)
