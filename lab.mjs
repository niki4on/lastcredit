import http from 'node:http'
import {once} from 'node:events'

export const faults = ['ok','lost-reply','busy','unavailable','out-of-credit']
export async function lab({fault='lost-reply', path='/jobs', balance=10, idempotent=true}={}) {
  if (!faults.includes(fault) || !/^\/[a-zA-Z0-9_/-]+$/.test(path) ||
      !Number.isSafeInteger(balance) || balance<0) throw Error('Invalid simulation options')
  const known=new Map(), events=[]
  let charges=0, uploads=0
  const server=http.createServer((req,res)=>{
    req.resume()
    const route=req.url.split('?')[0]
    const reply=(code,data)=> {
      res.writeHead(code,{'Content-Type':'application/json','Retry-After':'0'})
      res.end(JSON.stringify(data))
    }
    const credits=fault==='out-of-credit'?0:balance-charges
    if(req.method==='GET' && route==='/account')return reply(200,{credits})
    if(req.method==='POST' && route==='/images')return reply(201,{id:'fixture-'+ ++uploads})
    if(req.method==='GET' && route.startsWith(path+'/') && [...known.values()].includes(route.slice(path.length+1)))
      return reply(200,{status:'success',resultUrl:'https://example.invalid/simulated'})
    if(req.method!=='POST'||route!==path)return reply(404,{code:'UNKNOWN_ROUTE'})
    const key=req.headers['idempotency-key']
    const attempt=events.length+1
    const event=(status,kind,id=null)=>{
      events.push({attempt,status,kind,job:id,charges})
      reply(status,id && status<300 ? {id} : {code:kind})
    }
    if(fault==='unavailable')return event(503,'unavailable')
    if(fault==='busy' && attempt===1)return event(429,'rate limited')
    if(idempotent && key && known.has(key))return event(200,'replayed',known.get(key))
    if(credits<=0)return event(402,'INSUFFICIENT_CREDITS')
    const id='job-'+ ++charges
    known.set(idempotent && key ? key : Symbol(),id)
    if(fault==='lost-reply' && attempt===1)return event(502,'accepted before error',id)
    return event(201,'accepted',id)
  })
  server.listen(0,'127.0.0.1')
  await once(server,'listening')
  return {
    url:'http://127.0.0.1:'+server.address().port,
    report:()=>({fault,idempotent,charges,attempts:events.length,events:structuredClone(events)}),
    close:async()=>{const done=once(server,'close');server.close();server.closeAllConnections();await done}
  }
}

// Exercise one logical operation. A failed client cannot pass by making zero requests.
export async function assertSingleCharge(operation, options={}) {
  const api=await lab(options)
  try {
    await operation(api.url)
    const trace=api.report()
    if(trace.charges!==1 || !trace.events.some(e=>e.status<300)){
      const error=new Error('Expected one simulated charge and a successful response. Observed '+trace.charges+' charges in '+trace.attempts+' attempts.')
      error.trace=trace
      throw error
    }
    return trace
  }finally{await api.close()}
}
