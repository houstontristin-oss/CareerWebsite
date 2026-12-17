const fs=require('fs'),assert=require('assert'),vm=require('vm');
let code=fs.readFileSync('assets/js/night.js','utf8').replace('  landscape();','  globalThis.getState=()=>({x,y,joints,time,trees}); landscape();');
for(const width of [320,390,850,1280,1920]){
const handlers={}, gradient={addColorStop(){}},ctx=new Proxy({},{get:()=>()=>gradient});
const elem={clientWidth:width,clientHeight:180,getContext:()=>ctx,addEventListener(){},style:{setProperty(){},removeProperty(){}}};
const reduced={matches:false}, flight={...elem};let frame;
const sandbox={scrollY:0,innerHeight:900,location:{},document:{querySelectorAll:()=>[],querySelector:s=>s==='#flight'?flight:elem,body:elem,documentElement:elem,addEventListener:(k,f)=>handlers[k]=f},addEventListener(){},matchMedia:()=>reduced,IntersectionObserver:class{observe(){}},performance:{now:()=>0},requestAnimationFrame:f=>frame=f,cancelAnimationFrame:()=>frame=null};
vm.runInNewContext(code,sandbox);
// A high-refresh display should skip the first idle frame.
frame(8);
assert.equal(sandbox.getState().time, 0);
frame(34);
assert(sandbox.getState().time > 0);
let t=34, min=0,max=0;
for(const [x,y] of [[width*.8,25],[width*.2,125],[width*.2,45],[width*.9,95]]){
handlers.pointermove({target:flight,offsetX:x,offsetY:y});
for(let k=0;k<135;k++){
frame(t+=1000/60);
for(const tree of sandbox.getState().trees){min=Math.min(min,tree.bend);max=Math.max(max,tree.bend)}
const j=sandbox.getState().joints;
for(let i=1;i<j.length;i++)assert(Math.abs(Math.hypot(j[i].x-j[i-1].x,j[i].y-j[i-1].y)-2)<1e-6);
}
let state=sandbox.getState();console.log(width,x,y,Math.round(state.x*2),Math.round(state.y*2));assert(Math.hypot(x-state.x*2,y-state.y*2)<16);
}
console.log("wind",width,min,max);assert(min<-.1 && max>.1);reduced.matches=true;reduced.onchange();assert(!frame);
reduced.matches=false;reduced.onchange();assert(frame);
sandbox.document.hidden=true;handlers.visibilitychange();assert(!frame);
sandbox.document.hidden=false;handlers.visibilitychange();assert(frame);
}
