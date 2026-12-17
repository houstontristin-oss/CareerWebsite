// All examples are local. Only fixed demonstration strings and numbers enter the markup.
(() => {
  const panel = document.querySelector('[data-demo]');
  if (!panel) return;
  const $ = id => panel.querySelector('#'+id);
  const report = text => { panel.querySelector('.readout').textContent = text; };
  function stage(index, complete = false) {
    [...$('stages').children].forEach((node, i) => {
      node.className = i < index || complete ? 'done' : i === index ? 'current' : '';
    });
  }

  function cpu() {
    let step=0;
    const program=[...panel.querySelectorAll('.program li')];
    function render() {
      const a=Number($('left').value), b=Number($('right').value);
      const instructions=[
        ['LOAD R1, '+a,'Read the constant '+a,'Send '+a+' to the register input','R1 now holds '+a],
        ['LOAD R2, '+b,'Read the constant '+b,'Send '+b+' to the register input','R2 now holds '+b],
        ['ADD R3, R1, R2','Read R1 and R2','Add '+a+' + '+b+' = '+(a+b),'R3 now holds '+(a+b)],
        ['STORE R3, [8]','Read R3 and address 8','Route '+(a+b)+' to data memory','Memory address 8 now holds '+(a+b)]
      ];
      const active=Math.floor((step-1)/4), phase=(step-1)%4;
      stage(phase, step===16);
      program.forEach((row,i)=>{
        row.textContent=instructions[i][0];
        row.className=i===active?'current':'';
      });
      $('operands').textContent=a+' + '+b;
      const values=[a,b,a+b,a+b].map((v,i)=>step>=(i+1)*4?v:0);
      $('registers').innerHTML=values.map((v,i)=>{
        const name=['R1','R2','R3','M[8]'][i];
        const bits=v.toString(2).padStart(16,'0').split('').map(bit=>
          '<i class="bit'+bit+'"></i>').join('');
        return '<div class="register"><span>'+name+'</span><span class="bits" aria-hidden="true">'+bits+'</span><b>'+v+'</b></div>';
      }).join('');
      $('step').disabled=$('run').disabled=step===16;
      report(!step?'Ready. Step through each instruction or run the whole program.':
        step+'/16 · '+(phase===0?'Fetch ':'')+instructions[active][phase]);
    }
    $('step').onclick=()=>{step=Math.min(16,step+1);render();};
    $('run').onclick=()=>{step=16;render();};
    $('reset').onclick=()=>{step=0;render();};
    $('left').oninput=$('right').oninput=$('reset').onclick;
    render();
  }

  function social() {
    // Index bits correspond to Maya and Sam. Generated using services.feed() on SQLite.
    const feeds = [[["you", "Anyone running this weekend?"]], [["maya", "Meet at the waterfront at eight."], ["you", "Anyone running this weekend?"]], [["sam", "I’ll bring the coffee."], ["you", "Anyone running this weekend?"], ["sam", "First 10K in the books."]], [["sam", "I’ll bring the coffee."], ["maya", "Meet at the waterfront at eight."], ["you", "Anyone running this weekend?"], ["sam", "First 10K in the books."]]];
    let mask=1;
    const accounts=['maya','sam'];
    function render() {
      accounts.forEach((name,i) => {
        const on = Boolean(mask & (1<<i));
        $(name).setAttribute('aria-pressed',String(on));
        $(name).textContent=(on?'Following ':'Follow ')+name[0].toUpperCase()+name.slice(1);
      });
      $('posts').innerHTML=feeds[mask].map(([user,body]) =>
        '<div class="post"><b>@'+user+'</b> '+body+'</div>').join('');
      report(feeds[mask].length+' visible · '+(mask ? 'Newest posts first' : 'Only your own post remains'));
    }
    accounts.forEach((name,i) => $(name).onclick=()=>{mask ^= 1<<i;render();});
    render();
  }

  function portfolio() {
    function render() {
      const scenario=$('scenario').value;
      const data=new FormData();
      data.set('name','Avery');
      data.set('email',scenario==='invalid'?'':'avery@example.org');
      data.set('subject','Portfolio');
      data.set('message','Can we schedule a call?');
      data.set('_gotcha','');
      const invalid=scenario==='invalid', limited=scenario==='limit';
      stage(invalid?0:limited?2:3);
      $('payload').textContent=invalid?'No request created.':JSON.stringify(contactPayload(data),null,2);
      $('outcome').textContent=invalid?'A required field is empty.':limited?'The server asks the visitor to wait.':'The API accepts the message for delivery.';
      report(invalid?'Stopped at the form · Email required':limited?'429 · Too many requests':'✓ Simulated success · Nothing sent');
    }
    $('scenario').onchange=render;
    render();
  }

  function gym() {
    const members=[
      ['Active','Signed','Ready for check-in'],
      ['Active','Missing','Ask for a signed waiver'],
      ['Expired','Signed','Review membership before check-in']
    ];
    function render() {
      const [status,waiver,next]=members[$('member').selectedIndex];
      $('checks').innerHTML=[['Membership',status],['Waiver',waiver]].map(([label,value]) =>
        '<div class="record">'+label+'<b>'+(['Active','Signed'].includes(value)?'✓ ':'! ')+value+'</b></div>').join('');
      report(next);
    }
    $('member').onchange=render;
    render();
  }

  function query() {
    const rows=[['Snow by Friday',75,2400],['Lake freezes',35,4100],['Clear skies',65,550],['Rain at noon',20,800]];
    function render() {
      const p=Number($('prob').value),v=Number($('vol').value),join=$('join').value;
      $('pct').textContent=p+'%';
      $('vol-value').textContent=v;
      $('expression').textContent='probability > '+(p/100).toFixed(2)+' '+join+' volume > '+v;
      let count=0;
      $('markets').innerHTML=rows.map(([name,prob,volume])=>{
        const hit=join==='AND'?prob>p && volume>v:prob>p || volume>v;
        if(hit) count++;
        return '<div class="market '+(hit?'hit':'miss')+'"><span>'+(hit?'✓ ':'– ')+name+'</span><b>'+prob+'%</b><span>'+volume+'</span><i style="width:'+prob+'%"></i></div>';
      }).join('');
      report(count+' of 4 markets match · '+(join==='AND'?'Both conditions required':'Either condition accepted'));
    }
    for (const id of ['prob','vol','join']) $(id).oninput=render;
    render();
  }
  ({cpu,social,portfolio,gym,query})[panel.dataset.demo]();
  panel.hidden=false;
})();
