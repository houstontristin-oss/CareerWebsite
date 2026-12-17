const fs=require('fs'),vm=require('vm'),assert=require('assert');
const main=fs.readFileSync('assets/js/main.js','utf8');
const demo=fs.readFileSync('assets/js/showcase.js','utf8');
const formCode=main.slice(main.indexOf('function contactPayload'),main.indexOf('// Submit the form'));
const tested = new Set();
for (const file of fs.readdirSync('projects')){
 if (!file.endsWith(".html")) continue; const html=fs.readFileSync('projects/'+file,'utf8');
 const match=html.match(/data-demo="(.*?)"/);
 if(!match)continue;
 const key=match[1], els={};
 for (const [,id] of html.matchAll(/id="(.*?)"/g))els[id]={setAttribute(k,v){this[k]=v},selectedIndex:0};
 els.readout={};
 if(key==='cpu'||key==='portfolio')els.stages.children=[{},{},{},{}];
 if(key==='cpu'){els.left.value=7;els.right.value=5}
 if(key==='query'){els.prob.value=50;els.vol.value=1000;els.join.value='AND'}
 const panel={dataset:{demo:key},querySelector:s=>els[s.slice(1)],querySelectorAll:()=>[...html.matchAll(/<li>([^<]+)<\/li>/g)].map(m=>({textContent:m[1]}))};
 vm.runInNewContext(formCode+demo,{document:{querySelector:()=>panel},FormData});
 assert(!panel.hidden);
 switch(key){
 case 'cpu':
 for(let i=1;i<=16;i++){els.step.onclick();assert(els.readout.textContent.startsWith(i+'/'))}
 assert(els.registers.innerHTML.endsWith('<b>12</b></div>'));els.reset.onclick();assert(!els.step.disabled);els.run.onclick();assert(els.step.disabled);
 els.left.value=255;els.right.value=255;els.left.oninput();els.run.onclick();assert(els.registers.innerHTML.endsWith('<b>510</b></div>'));break;
 case 'social':
 for(const [i,n] of ['sam','maya','sam','maya'].entries()){els[n].onclick();assert.equal(els.readout.textContent[0],[4,3,1,2][i])} break;
 case 'query':
 assert.equal(els.readout.textContent[0],1);els.join.value='OR';els.join.oninput();assert.equal(els.readout.textContent[0],3);els.prob.value=100;els.vol.value=5000;els.vol.oninput();assert.equal(els.readout.textContent[0],0);break;
 case 'gym':
 for(let i=0;i<3;i++){els.member.selectedIndex=i;els.member.onchange();assert(els.readout.textContent.startsWith(['Ready','Ask','Review'][i]))} break;
 case 'portfolio':
 for(const [i,n] of ['ok','limit','invalid'].entries()){els.scenario.value=n;els.scenario.onchange();assert(els.readout.textContent.startsWith(['✓','429','Stopped'][i]))}break;
 }
 tested.add(key);
 console.log(key,'passed');
}
assert.deepStrictEqual([...tested].sort(), ['cpu','gym','portfolio','query','social']);
(async()=>{
for(const status of [200,429,500]){
 const form={addEventListener:(e,f)=>form.submit=f, reportValidity:()=>true,reset(){}};
 const indicator={classList:{add(s){indicator.state=s}}};
 const elements={'#contact-form':form,'#contact-status':indicator,'#contact-submit':{},'#message-count':{}};
 const c={AbortController,setTimeout,clearTimeout,document:{querySelector:q=>elements[q]},window:{location:{hostname:'localhost'}},console:{error(){}},FormData:class{get(n){return n}},fetch:async(url,opt)=>{assert.equal(JSON.parse(opt.body).email,'email');return {status,ok:status===200,json:async()=>({message:'Sent'})}}};
 vm.runInNewContext(main,c);await form.submit({preventDefault(){}});
 assert.equal(indicator.state,status===200?'success':'error');
 assert.equal(indicator.textContent.includes('✓'),status===200);
 assert(!elements['#contact-submit'].disabled)
}
console.log('mock contact passed')
})();
