function analyzer() {
  const init=(channel=0,rise=true)=>({channel,rise,armed:false,prev:0,ring:Array(8).fill(0),head:0,pre:0,total:0,capture:[],phase:'Idle',a:0,b:8});
  function arm(s) {s.armed=true;s.phase='Waiting';}
  function history(s) {return Array.from({length:s.pre},(_,i)=>s.ring[(s.head-s.pre+i+8)%8]);}
  function tick(s,word) {
    if(!s.armed) return;
    const prev=(s.prev>>s.channel)&1, now=(word>>s.channel)&1;
    const trigger=s.pre===8 && prev!==now && now===Number(s.rise);
    s.total++;
    if(s.phase==='Post-trigger') s.capture.push(word);
    else if(trigger) {s.capture=[...history(s),word];s.phase='Post-trigger';}
    else {s.ring[s.head]=word;s.head=(s.head+1)%8;s.pre=Math.min(8,s.pre+1);}
    s.prev=word;
    if(s.capture.length===16) {s.phase='Captured';s.armed=false;}
  }
  return {init,arm,tick,history};
}
const m=analyzer();
const repeat=(n,fn)=>{for(let i=0;i<n;i++) fn(i);};
const equal=(a,b)=>JSON.stringify(a)===JSON.stringify(b);
const hex=n=>n.toString(16).toUpperCase().padStart(2,'0');
const bin=(n,w)=>n.toString(2).padStart(w,'0');

function runScenario(which){let s=m.init(),pass=false,actual='';const ticks=n=>repeat(n,()=>m.tick(s));
    m.arm(s);const count=which===1?27:8;
    const pre=Array.from({length:count},(_,i)=>(i*2)&14);pre.forEach(v=>m.tick(s,v));
    if(which===2) {m.tick(s,2);m.tick(s,0);pass=s.phase==='Waiting'&&s.capture.length===0;actual='CH1 toggled · waiting for CH0';}
    else {m.tick(s,1);const tail=[3,4,5,6,7,8,9];tail.forEach(v=>m.tick(s,v));pass=s.phase==='Captured'&&equal(s.capture,[...pre.slice(-8),1,...tail]);actual='16 ordered samples · trigger at index 8';}
return {s,pass,actual};}
const esc=v=>String(v).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const btn=(label,action,kind='',disabled=false)=>'<button data-act="'+esc(action)+'" class="'+kind+'" '+(disabled?'disabled':'')+'>'+esc(label)+'</button>';
const num=(label,key,value,min,max)=>'<label class="field">'+label+'<input type="number" data-field="'+key+'" min="'+min+'" max="'+max+'" step="1" value="'+value+'"></label>';
const select=(label,key,values,current)=>'<label class="field">'+label+'<select data-field="'+key+'">'+values.map(([v,l])=>'<option value="'+v+'" '+(String(v)===String(current)?'selected':'')+'>'+esc(l)+'</option>').join('')+'</select></label>';
const group=(...parts)=>'<div class="group">'+parts.join('')+'</div>';
const hint=t=>'<p class="hint">'+esc(t)+'</p>';
const tags=a=>'<div class="tags">'+a.map(t=>'<span class="tag">'+esc(t)+'</span>').join('')+'</div>';
const svg=(w,h,label,body,cls='svgplot')=>'<svg class="'+cls+'" role="img" aria-label="'+esc(label)+'" viewBox="0 0 '+w+' '+h+'">'+body+'</svg>';
const line=(x,y,a,b,col='var(--accent)',sw=2,extra='')=>'<line x1="'+x+'" y1="'+y+'" x2="'+a+'" y2="'+b+'" stroke="'+col+'" stroke-width="'+sw+'" '+extra+'/>';
const dot=(x,y,r,col)=>'<circle cx="'+x+'" cy="'+y+'" r="'+r+'" fill="'+col+'"/>';
const label=(x,y,t,size=12,col='var(--dark)')=>'<text x="'+x+'" y="'+y+'" text-anchor="middle" font-family="Consolas,monospace" font-size="'+size+'" fill="'+col+'">'+esc(t)+'</text>';
const pathline=(pts,color,width=3)=>'<polyline fill="none" stroke="'+color+'" stroke-width="'+width+'" stroke-linejoin="round" points="'+pts.join(' ')+'"/>';
const kicker=t=>`<span class="eyebrow">${esc(t)}</span>`;
const metric=(k,v)=>`<div class="metric"><small>${esc(k)}</small><output>${esc(v)}</output></div>`;
const btns=(...a)=>`<div class="buttons">${a.join('')}</div>`;
const note=t=>`<p class="note">${esc(t)}</p>`;
const fmt=(n)=>String(n).padStart(2,'0');
const seq=(n,f)=>Array.from({length:n},(_,i)=>f(i)).join('');
const info=(tag,title,description)=>`<div class="copy">${kicker(tag)}<h1>${title}</h1>${note(description)}</div>`;
const gridLines=(w,h,nx,ny,color)=>seq(nx+1,i=>line(w*i/nx,0,w*i/nx,h,color,1))+seq(ny+1,i=>line(0,h*i/ny,w,h*i/ny,color,1));
function logicPage(s,m,u){
 const data=s.capture.length?s.capture:m.history(s),colors=['#9ce5a0','#f4bd68','#bcb0fa','#78d9f4'];
 const compact=matchMedia('(max-width:600px)').matches;
 const left=compact?48:68,spacing=compact?24:48,x=i=>left+i*spacing,w=x(16)+8;let art='';
 for(let i=0;i<=16;i++){art+=line(x(i),22,x(i),211,'#36465a',1);if(i<16&&i%2===0)art+=label(x(i)+11,16,s.capture.length?i-8:i,14,'#c2cfd8');}
 for(let ch=0;ch<4;ch++){const y=44+45*ch;art+=label(28,y+10,'CH'+ch,16,colors[ch])+line(left,y+22,x(16),y+22,'#243649',1);let pts=[];data.forEach((v,i)=>{const yy=y+(v&(1<<ch)?0:19);pts.push(`${x(i)},${yy}`,`${x(i+1)},${yy}`);});art+=pathline(pts,colors[ch],3);}
 if(s.capture.length)art+=line(x(8),19,x(8),209,'#f7c668',2,'stroke-dasharray="4 4"')+label(x(8),228,'T',14,'#ffcb6a');
 for(const [p,k,c] of [[s.a,'A','#f0c9df'],[s.b,'B','#b9ebf9']])art+=line(x(p)+5,25,x(p)+5,206,c,1.5)+label(x(p)+9,216,k,13,c);
 return `<div class="analyzer"><div class="an-head">${info('On-chip instrumentation','Logic analyzer','Arm a channel, capture an edge, then measure the distance between two samples.')}<div class="arm-state"><i></i>${s.phase}</div></div><div class="an-tools">${select('Trigger','channel',[0,1,2,3].map(i=>[i,'CH'+i]),s.channel)}${select('Edge','rise',[[1,'Rising'],[0,'Falling']],+s.rise)}${btn('Arm / re-arm','arm','primary')}</div><section class="an-screen" aria-label="Logic capture">${svg(w,235,'Digital trace. '+s.phase+'. '+data.length+' samples. Cursors '+s.a+' and '+s.b,art)}<div class="trace-key">${s.capture.length?'Tick 0 = trigger slot':'Pre-trigger history'} · Drag cursor A or B, or edit its value below.</div></section><div class="an-control"><div>${kicker('Digital inputs')}<div class="an-inputs">${seq(4,i=>btn('CH'+i+' '+((u.word>>i)&1),'ch:'+i,u.word&(1<<i)?'sel':''))}</div>${btns(btn('Sample inputs','step','',!s.armed),btn('Feed 20 samples','feed','',!s.armed))}</div><div class="cursor-tools">${num('Cursor A','a',s.a,0,15)}${num('Cursor B','b',s.b,0,15)}${metric('Distance',Math.abs(s.b-s.a)+' ticks')}</div></div></div>`;
}
const $=id=>document.getElementById(id);
const cases=[["Capture window","8 earlier + 1 trigger + 7 later"],["Ring wraparound","Keep the last 8 of 27 earlier samples"],["Wrong channel","CH1 edges leave CH0 trigger armed"]];
let u={s:m.init(),chosen:-1,result:'',pulses:0,word:0};

u.s=runScenario(0).s; u.word=u.s.prev;
function clearResult(){u.chosen=-1;u.result='';}
function draw(){
  $('lab').innerHTML=logicPage(u.s,m,u);
  $('result').textContent=u.result;
  $('cases').innerHTML=cases.map(([name,goal],i)=>'<button class="case" data-case="'+i+'"><b>'+esc(name)+'</b><span>'+esc(goal)+'</span></button>').join('');
}
$('reset').onclick=()=>{u.s=m.init();u.pulses=0;u.word=0;clearResult();draw();};
$('cases').onclick=e=>{const b=e.target.closest('[data-case]');if(!b)return;
  const id=+b.dataset.case, r=runScenario(id);u.s=r.s;u.pulses=0;u.word=u.s.prev??0;u.chosen=id;
  u.result=(r.pass?'Passed':'Failed')+' · '+r.actual;draw();$('testpop').hidePopover();$('testmenu').focus();};
$('all').onclick=()=>{$('dlgTitle').textContent='All 10 demos';$('dlgBody').innerHTML="<nav class=\"catalog\"><a href=\"https://thinh-2149.github.io/matrix-keypad-scanner/\"><img loading=\"lazy\" src=\"https://thinh-2149.github.io/matrix-keypad-scanner/preview.jpg\" alt=\"\"><span>Matrix Keypad Scanner</span></a><a href=\"https://thinh-2149.github.io/quadrature-decoder/\"><img loading=\"lazy\" src=\"https://thinh-2149.github.io/quadrature-decoder/preview.jpg\" alt=\"\"><span>Quadrature Dial Decoder</span></a><a href=\"https://thinh-2149.github.io/four-lane-sorter/\"><img loading=\"lazy\" src=\"https://thinh-2149.github.io/four-lane-sorter/preview.jpg\" alt=\"\"><span>Four-Lane Sorting Network</span></a><a href=\"https://thinh-2149.github.io/integer-square-root/\"><img loading=\"lazy\" src=\"https://thinh-2149.github.io/integer-square-root/preview.jpg\" alt=\"\"><span>Integer Square Root</span></a><a href=\"https://thinh-2149.github.io/run-length-encoder/\"><img loading=\"lazy\" src=\"https://thinh-2149.github.io/run-length-encoder/preview.jpg\" alt=\"\"><span>Run-Length Stream Encoder</span></a><a href=\"https://thinh-2149.github.io/dds-wave-generator/\"><img loading=\"lazy\" src=\"https://thinh-2149.github.io/dds-wave-generator/preview.jpg\" alt=\"\"><span>Digital Waveform Synthesizer</span></a><a href=\"https://thinh-2149.github.io/sram-self-test/\"><img loading=\"lazy\" src=\"https://thinh-2149.github.io/sram-self-test/preview.jpg\" alt=\"\"><span>SRAM Self-Test Controller</span></a><a href=\"https://thinh-2149.github.io/interrupt-controller/\"><img loading=\"lazy\" src=\"https://thinh-2149.github.io/interrupt-controller/preview.jpg\" alt=\"\"><span>Priority Interrupt Controller</span></a><a href=\"https://thinh-2149.github.io/byte-copy-dma/\"><img loading=\"lazy\" src=\"https://thinh-2149.github.io/byte-copy-dma/preview.jpg\" alt=\"\"><span>Byte-Copy DMA Engine</span></a><a href=\"https://thinh-2149.github.io/triggered-logic-analyzer/\"><img loading=\"lazy\" src=\"https://thinh-2149.github.io/triggered-logic-analyzer/preview.jpg\" alt=\"\"><span>Triggered Logic Analyzer</span></a></nav>";$('dialog').showModal();};
$('close').onclick=()=>$('dialog').close();
$('prev').onclick=()=>location.assign('https://thinh-2149.github.io/byte-copy-dma/');
$('next').disabled=true;
function act(action){const s=u.s,[what,arg]=action.split(':');clearResult();
if(what==='arm'){u.s=m.init(s.channel,s.rise);u.s.a=s.a;u.s.b=s.b;m.arm(u.s);}
      else if(what==='ch')u.word^=1<<Number(arg);
      else if(what==='feed'){repeat(20,()=>{if(s.armed){u.word=(u.word+1)&15;m.tick(s,u.word);}});}
      else m.tick(s,u.word);
  draw();
}
function change(key,value){const s=u.s;clearResult();
if(key==='a'||key==='b')s[key]=value;
      else {u.s=m.init(key==='channel'?value:s.channel,key==='rise'?!!value:s.rise);u.s.a=s.a;u.s.b=s.b;}
  draw();
}
$('lab').onclick=e=>{const b=e.target.closest('[data-act]');if(!b)return;const a=b.dataset.act;act(a);if(e.detail===0)$('lab').querySelector('[data-act="'+CSS.escape(a)+'"]')?.focus({preventScroll:true});};

$('lab').onchange=e=>{
  const t=e.target;if(!t.dataset.field)return;
  const v=t.tagName==='INPUT'?Math.max(+t.min,Math.min(+t.max,Math.trunc(Number(t.value)||0))):Number(t.value);
  change(t.dataset.field,v);
};

// The numeric editors provide the same marker positions as the trace gesture.
let activeCursor=null;
function traceTick(e){
  const el=document.querySelector('.an-screen svg');
  if(!el)return null;
  const pt=el.createSVGPoint();pt.x=e.clientX;pt.y=e.clientY;
  const local=pt.matrixTransform(el.getScreenCTM().inverse());
  const compact=matchMedia('(max-width:600px)').matches,left=compact?48:68,spacing=compact?24:48;
  if(!activeCursor && (local.x<left || local.x>left+16*spacing || local.y<0 || local.y>235))return null;
  return Math.min(15,Math.max(0,Math.floor((local.x-left)/spacing)));
}
$('lab').addEventListener('pointerdown',e=>{
 if(!e.target.closest('.an-screen svg'))return;
 const t=traceTick(e);if(t===null)return;const s=u.s;
 const key=Math.abs(t-s.a)<=Math.abs(t-s.b)?'a':'b';
 activeCursor={key,pointer:e.pointerId};$('lab').setPointerCapture(e.pointerId);
 s[key]=t;clearResult(u);draw();e.preventDefault();
});
$('lab').addEventListener('pointermove',e=>{
 if(activeCursor?.pointer!==e.pointerId)return;
 const t=traceTick(e);if(t!==null&&t!==u.s[activeCursor.key]){u.s[activeCursor.key]=t;draw();}
});
for(const event of ['pointerup','pointercancel','lostpointercapture'])$('lab').addEventListener(event,()=>{activeCursor=null;});
matchMedia('(max-width:600px)').addEventListener('change',()=>{draw();});

draw();
const samplePanel=document.querySelector('.record');
let recording;
function showSamples(){
    if(!recording)return;
    const first=document.querySelector('#first-cycle');
    const offset=Math.min(recording.rows.length-1,Math.max(0,Math.floor(Number(first.value)||1)-1));
    first.value=offset+1;
    const rows=recording.rows.slice(offset,offset+16);
    document.querySelector('#recorded').innerHTML='<table><thead><tr>'+recording.signals.map(s=>'<th>'+esc(s)+'</th>').join('')+'</tr></thead><tbody>'+rows.map(row=>'<tr>'+row.map(x=>'<td>'+esc(x)+'</td>').join('')+'</tr>').join('')+'</tbody></table>';
    document.querySelector('#trace-status').textContent=`Icarus Verilog · cycles ${offset+1}–${offset+rows.length} of ${recording.rows.length}. Port values are hexadecimal.`;
}
samplePanel.addEventListener('toggle',async()=>{
    if(!samplePanel.open || recording)return;
    try{
        const revision=document.querySelector('meta[name="revision"]').content;
        const response=await fetch('samples.json?v='+encodeURIComponent(revision));
        if(!response.ok)throw Error('HTTP '+response.status);
        const data=await response.json();
        if(data.revision!==revision || !data.rows.length)throw Error('Trace revision unavailable');
        recording=data;
        document.querySelector('#first-cycle').max=recording.rows.length;
        showSamples();
    }catch(error){document.querySelector('#trace-status').textContent='Trace unavailable. Close and reopen to retry.';}
});
document.querySelector('#first-cycle').addEventListener('change',showSamples);
