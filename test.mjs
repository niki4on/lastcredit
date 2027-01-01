import test from 'node:test'
import assert from 'node:assert/strict'
import {lab,faults} from './lab.mjs'
import {run} from './demo.mjs'
for(const [i,f] of faults.entries())for(const mode of ['missing','stable','changing','unsupported']){
 test(f+' / '+mode,async()=>{
  const r=await run(f,mode)
  assert.deepEqual([r.status,r.attempts,r.charges],[[201,1,1],[mode==='stable'?200:201,2,mode==='stable'?1:2],[201,2,1],[503,3,0],[402,1,0]][i])
 })
}
test('concurrent retries share the final credit and logs omit input',async()=>{
 const api=await lab({fault:'ok',balance:1})
 try{
  const send=key=>fetch(api.url+'/jobs',{method:'POST',headers:{'idempotency-key':key},body:'hidden-data'})
  const replies=await Promise.all(Array.from({length:6},()=>send('hidden-key')))
  assert.equal(new Set(await Promise.all(replies.map(async r=>(await r.json()).id))).size,1)
  assert.equal((await send('other')).status,402)
  assert.equal(api.report().charges,1)
  assert.ok(!JSON.stringify(api.report()).includes('hidden'))
 }finally{await api.close()}
})
import {assertSingleCharge} from './lab.mjs'
import {render} from './view.mjs'
test('CI guard rejects duplicate billable jobs',async()=>{
 await assert.rejects(assertSingleCharge(async url=>{
  for(let n=0;n<2;n++)await fetch(url+'/jobs',{method:'POST'})
 }),/2 charges/)
})
test('CI guard rejects empty tests',async()=>{
 await assert.rejects(assertSingleCharge(async()=>{}),/0 charges/)
})
test('CI guard replays the original job on a custom route',async()=>{
 const trace=await assertSingleCharge(async url=>{
  for(let n=0;n<2;n++)await fetch(url+'/generate',{method:'POST',headers:{'Idempotency-Key':'single'}})
 },{path:'/generate'})
 assert.equal(trace.events[1].kind,'replayed')
})
test('report script parses and embedded data cannot terminate the script tag',()=>{
 const html=render([{mode:'</script>'}])
 assert.equal(html.split('</script>').length,2)
 new Function(html.split('<script>')[1].split('</script>')[0])
})
import {totals} from './view.mjs'
test('batch pricing keeps cents until the final conversion',()=>{
 assert.deepEqual(totals([{charges:2},{charges:1}],29,1000),[580,290])
 assert.deepEqual(totals([{charges:0},{charges:0}],99,500),[0,0])
})
