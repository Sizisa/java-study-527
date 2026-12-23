import fs from 'node:fs'
fs.mkdirSync("public/data", {recursive:true})
const read=p=>fs.readFileSync(p,'utf8')
const write=(name,data)=>fs.writeFileSync('public/data/'+name+'.json',JSON.stringify(data))
const raw=JSON.parse(read('questions.json'))
const map=new Map()
let c
for(const line of read('lessons.txt').trim().split('\n')){
 if(!line.includes('|')){c=line;continue}
 const [ids,topic,why,more,code]=line.split('|')
 for(const id of ids.split(' ')){
  if(map.has(id)||!more||!why)throw Error(id)
  map.set(id,{c,topic,why,more,code:code?.replaceAll('\\n','\n')})
 }
}
if(map.size!==527||new Set(raw.map(r=>r.id)).size!==527)throw Error('题数不符')
const data=raw.map(r=>{
 const row={...r,...map.get(r.id)}
 if(!row.focus||!row.why||!row.more||!r.q||!r.a.length||!(r.k==='-'&&r.f||[...r.k].every(k=>r.a[k.charCodeAt(0)-65])))throw Error(r.id)
 return row
})
for(let i=1;i<=11;i++)write(i,data.filter(r=>r.i===i))
write('index',data.map(({id,i,j,t,q,c,topic,f})=>({id,i,j,t,q,c,topic,f})))
console.log(data.length,map.size,new Set(data.map(x=>x.topic)).size,data.filter(x=>x.f).length)
