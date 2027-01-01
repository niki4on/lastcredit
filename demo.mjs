import {lab, faults} from './lab.mjs'
import {writeFile} from 'node:fs/promises'
import {render} from './view.mjs'
export async function run(fault, mode){
 const api=await lab({fault,idempotent:mode!=='unsupported'})
 try{
  let status
  for(let i=0;i<3;i++){
   const headers=mode==='missing'?{}:{'Idempotency-Key':mode==='changing'?'key-'+i:'same-operation'}
   const result=await fetch(api.url+'/jobs',{method:'POST',headers})
   await result.text()
   status=result.status
   if(![429,502,503].includes(status))break
  }
  return {...api.report(),mode,status}
 }finally{await api.close()}
}
if(import.meta.main){
 const runs=[]
 for(const fault of faults)for(const mode of ['missing','stable','changing','unsupported'])runs.push(await run(fault,mode))
 await writeFile('report.json',JSON.stringify(runs,null,2))
 await writeFile('index.html',render(runs))
 console.log('20 simulations → index.html and report.json')
}
