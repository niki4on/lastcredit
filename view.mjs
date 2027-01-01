export function render(runs) {
return `<!doctype html>
<html lang="en"><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1">
<title>LastCredit — Retry simulator</title>
<style>
*{box-sizing:border-box}body{margin:0 auto;background:#f5f4ee;color:#192f31;max-width:1120px;padding:3vh 5vw 6vh;font:16px/1.45 system-ui,sans-serif}
header,footer,.row{display:flex;align-items:center;justify-content:space-between;gap:14px;flex-wrap:wrap}
header{border-bottom:1px solid #bec7bf;padding-bottom:18px}strong{font-size:21px;letter-spacing:-.7px}b{color:#12806a}
small,label,footer{font:600 12px/1.5 ui-monospace,monospace;text-transform:uppercase;letter-spacing:1px}
h1{font-size:clamp(35px,5.1vw,65px);line-height:1.04;letter-spacing:-.055em;margin:40px 0 14px;max-width:790px}
p{margin:8px 0 24px;color:#425657;max-width:720px}
select,input{font:500 16px system-ui;color:inherit;background:white;padding:11px 12px;border:1px solid #b9c3bc;border-radius:9px;display:block;width:100%;margin-top:5px}
.controls{display:grid;grid-template-columns:1.2fr 1fr .65fr;gap:16px;margin:27px 0}
#cards{display:grid;grid-template-columns:1fr 1fr;gap:15px}
article{border:1px solid #d5dad3;background:#fff;border-radius:20px;padding:24px}
article:last-child{background:#123838;color:#edfff8}article:last-child b{color:#a2e8b3}
h2{font-size:20px;margin:0}output{font-size:51px;letter-spacing:-2px;font-weight:650}em{font-style:normal;font-size:14px}
ol{padding:0;list-style:none}li{display:flex;align-items:center;gap:10px;font-size:14px;padding:12px 0;border-top:1px solid #8a9e993d}
code{font-weight:bold;font-size:13px;border-radius:6px;padding:5px 8px;background:#d3f3d9;color:#164b38}code.warn{background:#ffd9c6;color:#7a3115}
li span{margin-left:auto;font:12px monospace}#note{margin:16px 0 26px;background:#e6eadf;border-radius:12px;padding:18px}a{color:inherit}footer{color:#566763}button{color:inherit;background:none;border:1px solid;border-radius:20px;padding:8px 15px;cursor:pointer}
@media(max-width:680px){#cards,.controls{grid-template-columns:1fr}article{padding:18px}h1{margin-top:24px}li{flex-wrap:wrap}}
</style>
<header><strong><b>◍</b> LastCredit</strong><small>Interactive replay / offline</small></header>
<h1>One click. Two charges?</h1>
<p>Replay a paid API call under failure. Both clients retry the same operation. The trace shows when the simulated provider actually creates a job.</p>
<div class="controls">
<label>Failure<select id="fault"><option value="lost-reply">502 after acceptance</option><option value="busy">429 before acceptance</option><option value="unavailable">Persistent 503</option><option value="out-of-credit">Empty balance</option><option value="ok">Healthy response</option></select></label>
<label>Compare stable key with<select id="mode"><option value="missing">No key</option><option value="changing">New key per attempt</option><option value="unsupported">Provider ignores key</option></select></label>
<label>€ per job<input id="cost" type="number" value="0.50" min="0" max="1000000" step="0.01"></label></div>
<section id="cards" aria-live="polite"></section>
<div id="note"></div>
<footer><span>Simulated credits · no live billing</span><button id="save">Export comparison</button><a href="https://github.com/niki4on/lastcredit">Source ↗</a></footer>
<script>
const runs=${JSON.stringify(runs).replaceAll('<','\\u003c')}
const $=id=>document.getElementById(id)
const labels={missing:'No key',changing:'New key each time',unsupported:'Key ignored',stable:'One key per operation'}
const explanations={'lost-reply':'The first job was accepted before the 502. A stable key lets a supporting provider return that same job on retry.',busy:'The first attempt was rate limited before any job started. Both retries succeeded.',unavailable:'All three attempts failed before acceptance. Stop retrying and show a useful fallback.','out-of-credit':'The simulated provider rejected the request. Retrying cannot refill a balance.',ok:'Both calls succeeded on their first attempt. No retry was needed.'}
function compare(){
 const price=Math.min(1e6,Math.max(0,Number($('cost').value)||0))
 const pair=[$('mode').value,'stable'].map(mode=>runs.find(r=>r.mode===mode&&r.fault===$('fault').value))
 $('cards').innerHTML=pair.map(r=>'<article><div class="row"><h2>'+labels[r.mode]+'</h2><small>'+r.attempts+' POST</small></div><div class="row"><output>€'+(r.charges*price).toFixed(2)+'</output><em>'+r.charges+' credits used</em></div><ol>'+r.events.map(e=>'<li><code class="'+(e.status>=400?'warn':'')+'">'+e.status+'</code>'+e.kind+'<span>'+(e.job||'—')+'</span></li>').join('')+'</ol><b>'+ (r.status<300?'Job returned':'No result')+'</b></article>').join('')
 $('note').textContent=explanations[$('fault').value]+' Cost difference per operation: €'+((pair[0].charges-pair[1].charges)*price).toFixed(2)+'.'
 return {unitPriceEUR:price,simulations:pair}
}
document.oninput=compare
$('save').onclick=()=>{const a=document.createElement('a');a.href=URL.createObjectURL(new Blob([JSON.stringify(compare(),null,2)],{type:'application/json'}));a.download='lastcredit-comparison.json';a.click();setTimeout(()=>URL.revokeObjectURL(a.href),1000)}
compare()
</script></html>`
}
