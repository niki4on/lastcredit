import {assertSingleCharge} from './lab.mjs'

// Swap this function for your own client pointed at the injected test URL.
async function generate(baseURL) {
  const key=crypto.randomUUID()
  for(let i=0;i<2;i++){
    const response=await fetch(baseURL+'/jobs',{
      method:'POST',
      headers:{'Idempotency-Key':key}
    })
    if(response.ok)return response.json()
    await response.text()
    if(response.status!==502)break
  }
  throw Error('Generation failed')
}

console.table((await assertSingleCharge(generate)).events)
