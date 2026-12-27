"use strict";
const RLLab = (() => {
  // A binary action produces reward 1 with probability p, independently per draw.
  function group({p=50,g=4,budget=128}) {
    const x=p/100, groups=Math.floor(budget/g), q=Math.max(0,1-x**g-(1-x)**g);
    return {groups, q, informative:groups*q, answers:g*groups*q, unused:budget-groups*g};
  }
  // A one-state bandit. One logit, one policy update per batch, frozen baseline.
  function train({p=50,g=4,budget=128,steps=20,seed=7,lr=0.1}) {
    let state=seed>>>0;
    const random=()=>((state=(Math.imul(1664525,state)+1013904223)>>>0)/4294967296);
    const sigmoid=x=>1/(1+Math.exp(-x));
    let z=Math.log(p/(100-p)), curve=[p/100], used=0;
    const n=Math.floor(budget/g);
    for(let t=0;t<steps;t++){
      let prob=sigmoid(z), grad=0;
      for(let j=0;j<n;j++){
        const a=Array.from({length:g},()=>Number(random()<prob));
        const m=a.reduce((v,w)=>v+w,0)/g;
        const std=Math.sqrt(m*(1-m)*g/(g-1));
        if(std>0) used++;
        for(const act of a) grad+=(act-m)/(std+1e-6)*(act-prob);
      }
      z+=lr*grad/(n*g);
      curve.push(sigmoid(z));
    }
    return {curve, used, total:n*steps};
  }
  function kv({layers=32,heads=8,dim=128,bytes=2,prompts=32,g=4,prefix=256,output=512}) {
    const per=2*layers*heads*dim*bytes;
    const before=prompts*g*(prefix+output), after=prompts*(prefix+g*output);
    return {per, before, after, full:per*before/2**30, shared:per*after/2**30};
  }
  function capacity({B=32,C=64,h=1,v=5,A=190,R=20}) {
    const concurrent=C-R,version=(h+v+1)*B-(A+R);
    return {concurrent,version,admit:Math.max(0,Math.min(concurrent,version)),pending:(h+1)*B};
  }
  function pipeline({gen=68,train=57,sync=4,n=8,serial=80}) {
    const first=gen+train+sync,interval=Math.max(gen,train)+sync;
    const total=first+(n-1)*interval;
    const breakEven=serial>interval?Math.floor((first-interval)/(serial-interval))+1:null;
    return {first,interval,total,base:n*serial,breakEven};
  }
  function check() {
    const near=(x,y)=>{if(!Number.isFinite(x)||Math.abs(x-y)>1e-8) throw Error(x+" != "+y)};
    near(group({}).informative,28); near(group({p:10}).q,0.3438); near(group({p:100}).q,0);
    near(group({g:8}).answers,127); near(group({g:5}).unused,3);
    near(kv({}).full,12); near(kv({}).shared,9); near(kv({g:1}).full,kv({g:1}).shared);
    near(capacity({}).admit,14); near(capacity({v:6}).admit,44); near(capacity({A:230}).admit,0);
    near(pipeline({}).total,633); near(pipeline({n:4}).total,345); near(pipeline({}).breakEven,8);
    if(pipeline({gen:84,train:42}).breakEven!==null) throw Error("pipeline");
    const demo=train({}); near(demo.curve.length,21); near(demo.curve[20],train({}).curve[20]);
    if(!(demo.curve[20]>0.5 && demo.curve[20]<1)) throw Error("bandit");
    return true;
  }
  return {group,train,kv,capacity,pipeline,check};
})();
if(typeof module!=="undefined" && module.exports){
  module.exports=RLLab;
  if(typeof require!=="undefined" && require.main===module){
    RLLab.check();
    console.log(JSON.stringify({group:RLLab.group({}),bandit:RLLab.train({}),kv:RLLab.kv({}),capacity:RLLab.capacity({}),pipeline:RLLab.pipeline({})},null,2));
  }
}
