export function totals(pair, cents, incidents) {
  return pair.map(r=>r.charges*cents*incidents/100)
}
function consoleUI(runs,totals){
 const $=id=>document.getElementById(id)
 const euro=n=>new Intl.NumberFormat('en-IE',{style:'currency',currency:'EUR'}).format(n)
 const labels={missing:'No key',changing:'New key per retry',unsupported:'Key ignored',stable:'Stable key'}
 const explain={
 'lost-reply':'The first job started, but the client saw a 502. Retrying with a stable key lets a supporting provider return the original job.',
 busy:'The provider rejected the first request before creating a job. Both clients retry once and pay for a single job.',
 unavailable:'The provider never accepted the job. Both clients stop after three attempts. Show a fallback and let the user try later.',
 'out-of-credit':'The provider rejected the operation. Neither client retries a billing error.',
 ok:'Both clients receive a successful response on their first attempt. No retries occur.'}
 let timer,step=0,playing=false,pair,summary
 const valid=()=>['cost','count'].every(id=>$(id).validity.valid)
 function updateCost(){
  $('save').disabled=!valid()
  $('share').disabled=!valid()
  if(!valid()){
   $('delta').textContent='—'
   $('math').textContent='Enter a valid price and whole number of events.'
   return
  }
  const cents=Math.round(100*Number($('cost').value)),count=Number($('count').value)
  const amounts=totals(pair,cents,count)
  summary={priceCents:cents,operations:count,totalsEUR:amounts,simulations:pair}
  $('feedback').href='https://github.com/niki4on/lastcredit/issues/new?title='+encodeURIComponent('Replay feedback / '+pair[0].fault)+'&body='+encodeURIComponent('Scenario: '+pair[0].fault+' vs '+pair[0].mode+'\n\nWhat did you expect?\n\nWhat happened?\n\nWhich real-world case is missing?\n\nPlease omit secrets, account details and private logs.')
  $('delta').textContent=euro((pair[0].charges-pair[1].charges)*cents*count/100)
  $('math').textContent=euro(amounts[0])+' vs '+euro(amounts[1])+' across '+count.toLocaleString('en-US')+' operations with this exact failure pattern.'
 }
 function lane(r,j){
  const c=j?'#72f4c2':'#ff936d'
  const path='M14 54 H77 C112 54 100 25 144 25 H235 C278 25 266 81 309 81 H377 C416 81 407 54 451 54 H552'
  const nodes=r.events.map((e,i)=>{
   const [x,y]=[[175,25],[340,81],[493,54]][i]
   return '<g class="node" data-index="'+i+'"><circle cx="'+x+'" cy="'+y+'" r="20" fill="#101620" stroke="'+c+'"/><text x="'+x+'" y="'+(y+5)+'" text-anchor="middle" fill="'+c+'">'+e.status+'</text></g>'
  }).join('')
  return '<section style="--ink:'+c+'"><div class="laneheader"><span><i></i>'+labels[r.mode]+'</span><strong id="bill'+j+'"></strong></div>'+
  '<svg class="scope" viewBox="0 0 568 108" role="img" aria-label="Request path '+labels[r.mode]+'"><path stroke="#344153" fill="none" d="'+path+'"/><path id="line'+j+'" pathLength="100" stroke="'+c+'" stroke-width="2.4" fill="none" d="'+path+'"/><circle cx="14" cy="54" r="5" fill="'+c+'"/>'+nodes+'<path d="M544 48l8 6-8 6" fill="none" stroke="'+c+'" stroke-width="2"/></svg>'+
  '<div class="log">'+r.events.map((e,i)=>'<div class="node" data-index="'+i+'"><code>0'+e.attempt+' / '+e.status+'</code><span>'+e.kind+'</span><b>'+(e.job||'—')+'</b></div>').join('')+'</div></section>'
 }
 function paint(){
  const n=pair[0].attempts
  $('meter').textContent='0'+step+' / 0'+n
  $('back').disabled=step===0
  $('next').disabled=step===n
  $('play').textContent=playing?'Ⅱ  Pause':step===n?'↻  Replay':'▶  Play'
  for(const el of document.querySelectorAll('.node'))el.classList.toggle('future',Number(el.dataset.index)>=step)
  pair.forEach((r,j)=>{
   const charge=r.events[step-1]?.charges||0
   $('bill'+j).textContent=charge+' credit'+(charge===1?'':'s')
   $('line'+j).style.strokeDasharray=(step===n?100:[0,31,62][step])+' 100'
  })
  $('story').textContent=step===n?explain[pair[0].fault]:step===0?'One user action starts both simulations. Step forward to see what the provider records.':pair[0].fault==='lost-reply'?'Both providers already charged one credit. Neither client received the job ID. Step forward to retry.':'The request failed before a charge. Step forward to see the next attempt.'
 }
 function stop(){clearInterval(timer);playing=false}
 function load(){
  stop()
  pair=[$('mode').value,'stable'].map(mode=>runs.find(r=>r.fault===$('fault').value&&r.mode===mode))
  step=pair[0].attempts
  $('lanes').innerHTML=pair.map(lane).join('')
  $('caption').textContent=pair[0].fault==='lost-reply'?'One click. Two charges?':$('fault').selectedOptions[0].text
  paint();updateCost()
 }
 $('play').onclick=()=>{
  if(playing){stop();paint();return}
  if(step===pair[0].attempts)step=0
  playing=true;paint()
  timer=setInterval(()=>{step++;if(step===pair[0].attempts)stop();paint()},1450)
 }
 $('back').onclick=()=>{stop();step--;paint()}
 $('next').onclick=()=>{stop();step++;paint()}
 $('save').onclick=()=>{
  if(!valid())return
  const a=document.createElement('a')
  a.href=URL.createObjectURL(new Blob([JSON.stringify(summary,null,2)],{type:'application/json'}))
  a.download='lastcredit-comparison.json';a.click();setTimeout(()=>URL.revokeObjectURL(a.href),1000)
 }
 const fields=['fault','mode','cost','count']
 const params=new URLSearchParams(location.hash.slice(1))
 for(const id of fields){
  const el=$(id),initial=el.value
  if(params.has(id))el.value=params.get(id)
  if(!el.value||!el.validity.valid)el.value=initial
  el.oninput=()=>{$('url').hidden=true;if(el.tagName==='SELECT')load();else updateCost()}
 }
 $('share').onclick=()=>{
  $('url').value='https://niki4on.github.io/lastcredit/#'+new URLSearchParams(fields.map(k=>[k,$(k).value]))
  $('url').hidden=false;$('url').select()
 }
 load()
}
export function render(runs){
 return `<!doctype html><html lang="en"><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1">
<title>LastCredit — API retry lab</title>
<style>
*{box-sizing:border-box}body{margin:0;color:#eaf1fa;background:#0a1019;font:15px/1.5 system-ui,sans-serif;--mint:#72f4c2;--edge:#283240;--dim:#a4b2c7}
main{width:min(1160px,93%);margin:auto}header,nav,footer,.laneheader,.bar,.actions,.transport{display:flex;align-items:center;gap:14px;flex-wrap:wrap}
header,footer,.bar,.laneheader{justify-content:space-between}
header{height:76px;border-bottom:1px solid var(--edge)}
.logo{font-size:21px;font-weight:750;letter-spacing:-.7px;display:flex;align-items:center;gap:10px}
.logo svg{width:37px}a{color:inherit;text-decoration:none}a:hover{color:var(--mint);text-decoration:underline}
nav{font-size:14px;gap:24px}nav a:first-child{color:var(--mint)}
small,label,.tag,code,.log b,#meter,footer{font:12px/1.5 ui-monospace,Menlo,monospace;color:var(--dim)}
small,label,.tag{text-transform:uppercase;letter-spacing:1.6px}
.intro{display:grid;grid-template-columns:1.3fr 1fr;gap:22px;align-items:end;margin:34px 0 28px}
.tag{color:var(--mint)}h1{font-size:clamp(35px,4.4vw,59px);letter-spacing:-.055em;line-height:1.08;margin:9px 0}
p{margin:0;color:#b9c6d6}label{display:block;font-size:11px}
input,button,select{background:#141e2c;color:#ecf4ff;border:1px solid #354354;border-radius:8px;font:500 14px system-ui;padding:11px 12px;min-height:44px}
select,input{width:100%;margin-top:7px}button,select{cursor:pointer}button:enabled:hover{border-color:var(--mint)}button:disabled{opacity:.42;cursor:default}
input:invalid{border-color:#ff936d}*:focus-visible{outline:2px solid #84caff;outline-offset:3px}
.controls,.calc{display:grid;grid-template-columns:1fr 1fr;gap:12px}
.panel{border:1px solid #334053;background:#101823;border-radius:18px;overflow:hidden}
.bar{padding:14px 22px;background:#151e2b;border-bottom:1px solid var(--edge)}
.transport{gap:7px}#meter{margin-left:9px}#play{min-width:106px;color:#0c2921;background:var(--mint);font-weight:750}
#lanes{display:grid;grid-template-columns:1fr 1fr;background:radial-gradient(#25313f .95px,transparent 1px) 0 0/14px 14px}
section{padding:24px;min-width:0}section+section{border-left:1px solid #334053}
.laneheader span{font-size:19px;font-weight:650;letter-spacing:-.5px}
i{display:inline-block;background:var(--ink);width:9px;height:9px;border-radius:50%;margin-right:11px;box-shadow:0 0 15px var(--ink)}
strong{font:600 16px ui-monospace,monospace;color:var(--ink)}
.scope{width:100%;display:block;margin:20px auto;font:600 15px monospace;overflow:visible}
.scope path[id]{filter:drop-shadow(0 0 5px var(--ink));transition:stroke-dasharray .6s ease}
.log>div{display:grid;grid-template-columns:85px 1fr auto;align-items:center;gap:8px;padding:10px 0;border-top:1px solid var(--edge);font-size:14px}
code{color:var(--ink)}.future{opacity:.17}.node{transition:opacity .32s}
#story{border-top:1px solid var(--edge);padding:16px 24px;color:#dae4ee;background:#141e2c;min-height:76px}
.bottom{display:grid;grid-template-columns:1.1fr 1fr;gap:28px;align-items:center;padding:26px 0}
#delta{display:block;color:var(--mint);font-weight:650;font-size:clamp(30px,4vw,48px);letter-spacing:-.04em;overflow-wrap:anywhere}
#math{font-size:14px}.actions{margin-top:12px;gap:8px}.actions button{flex:1}
footer{padding:21px 0 28px;border-top:1px solid var(--edge)}footer a{color:var(--mint)}
@media(max-width:850px){.intro,.bottom{grid-template-columns:1fr}.intro{margin:20px 0}.laneheader span{font-size:16px}section{padding:14px}.log>div{grid-template-columns:68px 1fr auto}select{font-size:13px;padding:9px}}
@media(max-width:660px){#lanes{grid-template-columns:1fr}section+section{border-left:0;border-top:1px solid var(--edge)}.scope{margin:12px 0}.bar{padding:10px 14px}.bar small{display:none}.controls{grid-template-columns:1fr}.intro{gap:15px}header{height:64px}nav{font-size:13px;gap:12px}#story{padding:14px}.log>div{font-size:13px}.bottom{gap:16px}h1{font-size:34px}.logo{font-size:18px}.logo svg{width:29px}label{letter-spacing:1px}}
@media(prefers-reduced-motion:reduce){*{transition:none!important}}
</style>
<main><header><div class="logo"><svg viewBox="0 0 42 32" fill="none" stroke-width="4" stroke-linecap="round"><path stroke="#ff936d" d="M3 16h8c8 0 9-11 17-11h10"/><path stroke="#72f4c2" d="M3 16h8c8 0 9 11 17 11h10"/></svg>LastCredit</div>
<nav><a id="feedback" href="https://github.com/niki4on/lastcredit/issues/new">Feedback ↗</a><a href="https://github.com/niki4on/lastcredit">GitHub ↗</a></nav></header>
<div class="intro"><div><div class="tag">API retry lab &nbsp; / &nbsp; 01</div><h1 id="caption">One click. Two charges?</h1><p>Follow one request through two clients. Every charge is simulated.</p></div>
<div class="controls"><label>Failure scenario<select id="fault"><option value="lost-reply">502 after acceptance</option><option value="busy">429 before acceptance</option><option value="unavailable">Persistent 503</option><option value="out-of-credit">Empty balance</option><option value="ok">Healthy response</option></select></label>
<label>Compare stable key to<select id="mode"><option value="missing">No key</option><option value="changing">New key per retry</option><option value="unsupported">Provider ignores key</option></select></label></div></div>
<div class="panel"><div class="bar"><small>Request trace / step through each attempt</small>
<div class="transport"><button id="back" aria-label="Previous attempt">←</button><button id="play">Replay</button><button id="next" aria-label="Next attempt">→</button><span id="meter"></span></div></div>
<div id="lanes"></div><div id="story" aria-live="polite"></div></div>
<div class="bottom"><div><small>Projected cost difference · full run</small><output id="delta"></output><p id="math"></p></div>
<div><div class="calc"><label>Cost per job (€)<input id="cost" required type="number" step=".01" value="0.50" min="0" max="10000"></label><label>Operations<input id="count" required type="number" step="1" value="1000" min="1" max="1000000"></label></div>
<div class="actions"><button id="share">Get scenario link</button><button id="save">Export JSON ↓</button></div><input hidden id="url" readonly aria-label="Shareable link"></div></div>
<footer>Local replay · 20 recorded simulations · No API keys<a href="https://github.com/niki4on/lastcredit/issues/new?title=Retry%20scenario%20request">Which failure should we model next? ↗</a></footer>
</main><script>(${consoleUI.toString()})(${JSON.stringify(runs).replaceAll('<','\\u003c')},${totals.toString()})</script></html>`
}
