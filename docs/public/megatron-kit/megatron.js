"use strict";
const MegaLab=(()=>{
  const N = 32*(2*4096**2 + 2*4096*8*128 + 3*4096*14336 + 2*4096) + 2*128256*4096 + 4096;
  const series=n=>Array.from({length:n},(_,i)=>i);
  function groups(r){
    const t=r%4,c=Math.floor(r/4)%2,d=Math.floor(r/8)%4,p=Math.floor(r/32);
    return {t,c,d,p,tp:series(4).map(i=>r-t+i),cp:series(2).map(i=>r+4*(i-c)),
      dp:series(4).map(i=>r+8*(i-d)),pp:[r%32,r%32+32],
      dc:series(8).map(i=>t+32*p+4*i)};
  }
  // Each stage executes one ready item per slot. One slot per forward or backward.
  function schedule(P,m){
    const work=series(P).map(s=>{
      const warm=Math.min(P-1-s,m),q=[];
      for(let i=0;i<warm;i++)q.push(['F',i]);
      for(let i=0;i<m-warm;i++)q.push(['F',i+warm],['B',i]);
      for(let i=m-warm;i<m;i++)q.push(['B',i]);
      return q;
    });
    const end=series(P).map(()=>[]),done=new Set();
    let steps=0;
    while(work.some(row=>row.length)){
      const ready=[];
      for(let s=0;s<P;s++){
        const x=work[s][0];
        if(!x){end[s].push('');continue}
        const [op,i]=x;
        const ok=op==='F'?(s===0||done.has((s-1)+'F'+i)):
           (done.has(s+'F'+i)&&(s===P-1||done.has((s+1)+'B'+i)));
        if(ok){work[s].shift();ready.push(s+op+i)}
        end[s].push(ok?op+i:'');
      }
      if(!ready.length)throw Error('schedule stalled');
      ready.forEach(s=>done.add(s));steps++;
    }
    return {rows:end,steps,bubble:1-2*m/steps};
  }
  function memory(d,extras){
    const unit=N/8/(2**30);
    return {full:18*unit,dist:(6+12/d)*unit,peak:(6+12/d)*unit+extras};
  }
  function throughput(seconds,valid){
    const tokens=256*4096/seconds;
    return {tokens,valid:tokens*valid/100,mfu:6*N*tokens/(64*989e12),days:Math.ceil(1e12/(256*4096))*seconds/86400};
  }
  function check(){
    if(N!==8030261248||groups(37).pp.join()!=='5,37')throw Error('rank');
    for(let r=0;r<64;r++)for(let k of ['tp','cp','dp','pp','dc'])
      if(!groups(r)[k].every(x=>groups(x)[k].join()===groups(r)[k].join()))throw Error('group');
    for(let p=1;p<=8;p++)for(let m=1;m<=32;m++){
      const a=schedule(p,m);
      if(a.steps!==2*(m+p-1)||a.rows.some(x=>x.filter(Boolean).length!==2*m))throw Error('pipeline');
    }
    if(memory(2,0).dist>=memory(1,0).full||Math.abs(throughput(2.5,100).mfu-.31927474286)>1e-8)throw Error('estimate');
    return true;
  }
  return {N,groups,schedule,memory,throughput,check};
})();
if(typeof module!=="undefined"&&module.exports){
  module.exports=MegaLab;
  if(require.main===module)console.log({tests:MegaLab.check(),sample:MegaLab.schedule(2,3)});
}
