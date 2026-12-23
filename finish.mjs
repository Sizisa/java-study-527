import fs from 'node:fs'
import {createHash} from 'node:crypto'
const files=fs.readdirSync('dist',{recursive:true}).filter(f=>fs.statSync('dist/'+f).isFile()&&!['_headers','sw.js'].includes(f))
const hash=createHash('sha256');for(const f of files)hash.update(fs.readFileSync('dist/'+f))
let sw=fs.readFileSync('worker.js','utf8').replace('VERSION',hash.digest('hex').slice(0,14)).replace('FILES',JSON.stringify(files.map(x=>'/'+x)))
fs.writeFileSync('dist/sw.js',sw)
const read=file=>fs.readFileSync('dist/'+file,'utf8')
const data=Object.fromEntries(files.filter(x=>x.endsWith('.json')).map(f=>[f.split('/').pop().split('.')[0],JSON.parse(read(f))]))
let html=read('index.html').replace(/<link[^>]*>/g,'').replace(/<script[^>]*><\/script>/,'')
const css=read(files.find(x=>x.endsWith('.css'))),js=read(files.find(x=>x.endsWith('.js')))
html=html.replace('</head>',()=>'<style>'+css+'</style></head>').replace('</body>',()=>'<script>window.__bank='+JSON.stringify(data).replaceAll('<','\\u003c')+'</script><script type="module">'+js.replaceAll('</script','<\\/script')+'</script></body>')
fs.writeFileSync('Java-Study.html',html)
