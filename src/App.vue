<script setup lang="ts">
import {computed,ref,reactive,watch,onMounted,nextTick} from 'vue'
import {get,set} from 'idb-keyval'
import {BookOpen,Bookmark,ArrowRight,ChevronLeft,ChevronRight,ChevronDown,Check,Sun,Moon,Shuffle,Timer,Search,NotebookPen,CircleX,Download,Upload,Layers,ArrowLeft,CloudDownload,GraduationCap,X,PanelTop,CheckCircle2} from 'lucide-vue-next'
interface Row{id:string;i:number;j:number;q:string;t:string;c:string;topic:string;f:boolean}
interface Full extends Row{focus:string;a:string[];k:string;why:string;more:string;n:string;code?:string}
interface History{star?:boolean;seen?:boolean;master?:boolean;note?:string;ok?:boolean}
type Dict<T>=Record<string,T>
const key='shiti-v1', letters='ABCDEF',idx=ref<Row[]>([]),cache=new Map<number,Promise<Full[]>>()
const offline=(window as any).__bank
async function load(file:string){if(offline)return offline[file];const res=await fetch('/data/'+file+'.json');if(!res.ok)throw Error();return res.json()}
function paper(i:number):Promise<Full[]>{if(!cache.has(i))cache.set(i,load(String(i)).catch(e=>{cache.delete(i);throw e}));return cache.get(i)!}
const blank=()=>({records:{} as Dict<History>,dark:matchMedia('(prefers-color-scheme: dark)').matches,size:10,last:'1.1',mode:0,run:[] as string[],title:'',page:0,answers:{} as Dict<string>,studyAnswers:{} as Dict<string>,end:0,result:'',version:1})
const db=reactive(blank()),ready=ref(false),err=ref(''),msg=ref(''),home=ref(true),kw=ref(''),section=ref(0),limit=ref(20),mins=ref(30),cat=ref(''),type=ref(''),filter=ref(''),randomCount=[10,20,30,50],sizes=[10,20,50],modes=['背题','练习','模拟考试']
const active=computed(()=>db.end>0),review=computed(()=>!!db.result),clock=ref(Date.now()),left=computed(()=>Math.max(0,Math.ceil((db.end-clock.value)/1000)))
const labels=['按套刷题','专项练习','高频考点'],kinds=['单选','多选','判断'],rowMap=computed(()=>Object.fromEntries(idx.value.map(r=>[r.id,r])))
const shown=ref<Full[]>([]),busy=ref(false),opened=ref<Dict<boolean>>({}),edit=ref<Dict<boolean>>({}),marked=ref<Dict<boolean>>({})
const hist=(id:string)=>db.records[id]||{}, rec=(id:string)=>db.records[id]??={}
const count=(arr:Row[],f:(h:History)=>any)=>arr.filter(x=>f(hist(x.id))).length
const seen=computed(()=>count(idx.value,h=>h.seen)),stars=computed(()=>count(idx.value,h=>h.star)),wrong=computed(()=>count(idx.value,h=>h.ok===false))
const rate=computed(()=>{const n=count(idx.value,h=>h.ok!=null);return n?Math.round(100*(n-wrong.value)/n)+'%':'—'})
const groups=computed(()=>{
 const by=new Map<string,Row[]>()
 for(const r of idx.value){let name=section.value===0?'第 '+r.i+' 套':section.value===1?r.c:r.topic;if(!by.has(name))by.set(name,[]);by.get(name)!.push(r)}
 let list=[...by].map(([name,rows])=>({name,rows,done:count(rows,r=>r.seen),times:new Set(rows.map(r=>r.i)).size}))
 if(section.value===2)list=list.filter(x=>x.times>=2).sort((a,b)=>b.times-a.times||b.rows.length-a.rows.length)
 return list
})
const hits=computed(()=>idx.value.filter(r=>(!cat.value||r.c===cat.value)&&(!type.value||r.t===type.value)&&(!filter.value||[!hist(r.id).seen,hist(r.id).master,r.f,hist(r.id).note][Number(filter.value)-1])&&[r.q,r.topic,r.id,r.c].join(' ').toLowerCase().includes(kw.value.toLowerCase().trim())))
const hasFilter=computed(()=>kw.value||cat.value||type.value||filter.value)
let timer:number,version=0
function toast(s:string){msg.value=s;clearTimeout(timer);timer=window.setTimeout(()=>msg.value='',3200)}
function persist(){const obj=JSON.parse(JSON.stringify(db));set(key,obj).catch(()=>{try{localStorage.setItem(key,JSON.stringify(obj))}catch{toast('当前环境无法保存，请导出记录')}})}
watch(db,()=>{if(ready.value)persist()},{deep:true})
watch(()=>db.dark,v=>document.documentElement.classList.toggle('night',v),{immediate:true})
const answers=computed(()=>db.mode===0?db.studyAnswers:db.answers)
const pageCount=computed(()=>Math.ceil(db.run.length/db.size)),answered=computed(()=>db.run.filter(id=>answers.value[id]).length)
async function display(page=0,focus=''){
 const v=++version;db.page=Math.max(0,Math.min(page,pageCount.value-1));busy.value=true;err.value=''
 const ids=db.run.slice(db.page*db.size,(db.page+1)*db.size)
 try{
 const rows=await Promise.all(ids.map(async id=>(await paper(rowMap.value[id].i)).find(r=>r.id===id)!))
 if(v!==version)return
 shown.value=rows
 if(!active.value&&!review.value)db.last=focus||ids[0]
 }catch{err.value='题目未加载成功，请联网后重试。'}
 finally{if(v===version){busy.value=false;await nextTick();scrollTo(0,0);if(focus)document.getElementById('q'+focus)?.scrollIntoView({block:'start'})}}
}
function start(rows:Row[],title:string,mode=db.mode,focus=''){
 if(active.value)return resume()
 if(!rows.length){toast('暂无符合条件的题目');return}
 db.run=rows.map(x=>x.id);db.title=title;db.mode=mode;db.answers={};db.result='';opened.value={};edit.value={};marked.value={}
 home.value=false
 if(mode===2){clock.value=Date.now();db.end=clock.value+mins.value*60000}
 display(Math.floor(db.run.indexOf(focus)/db.size),focus)
}
const ask=window.confirm.bind(window)
function resume():void{if(!db.run.length)return start(groupsFor(1),'第 1 套',0);home.value=false;display(db.page,Math.floor(db.run.indexOf(db.last)/db.size)===db.page&&!active.value&&!review.value?db.last:'')}
const groupsFor=(i:number)=>idx.value.filter(x=>x.i===i)
function back(){home.value=true;scrollTo(0,0)}
function list(which:string){start(idx.value.filter(x=>which==='收藏'?hist(x.id).star:hist(x.id).ok===false),which,which==='收藏'?0:1)}
function mix(exam=false){
 let rows=hits.value.filter(r=>!exam||!r.f)
 for(let i=rows.length-1;i>0;i--){let j=Math.floor(Math.random()*(i+1));[rows[j],rows[i]]=[rows[i],rows[j]]}
 start(rows.slice(0,limit.value),exam?'限时模拟':'随机练习',exam?2:1)
}
function choose(r:Full,s:string){if(review.value)return
 const v=answers.value[r.id]||''
 answers.value[r.id]=v.includes(s)?v.replace(s,''):r.t==='多选'?[...v,s].sort().join(''):s
 if(active.value)return
 db.last=r.id
 const wrongChoice=!r.f&&[...answers.value[r.id]].some(option=>!r.k.includes(option))
 marked.value[r.id]=opened.value[r.id]=wrongChoice
 if(wrongChoice){
  if(db.mode===1)mark(r)
  else rec(r.id).seen=true
 }
}
function mark(r:Full){const h=rec(r.id);h.seen=true;if(!r.f)h.ok=answers.value[r.id]===r.k;marked.value[r.id]=true}
function toggle(r:Full){
 if(active.value)return
 let yes=opened.value[r.id]=!opened.value[r.id]
 if(!review.value){db.last=r.id;if(yes){rec(r.id).seen=true;if(db.mode===1&&answers.value[r.id])mark(r)}}
}
const all=computed(()=>shown.value.length&&shown.value.every(r=>opened.value[r.id]))
function expand(){let yes=!all.value;for(let r of shown.value)if(!!opened.value[r.id]!==yes)toggle(r)}
let submitting=false
async function submit(auto=false){
 if(submitting||!active.value)return
 if(!auto&&!confirm('已作答 '+answered.value+' / '+db.run.length+'，确认交卷？未答计为错误，待辨析题不计分。'))return
 submitting=true
 try{
 const rows=await Promise.all(db.run.map(async id=>(await paper(rowMap.value[id].i)).find(r=>r.id===id)!))
 let n=0,good=0
 for(const r of rows){mark(r);if(!r.f){n++;if(hist(r.id).ok)good++}}
 db.result=(auto?'时间到 · ':'')+'答对 '+good+' / '+n+' 题'+(n?' · '+Math.round(100*good/n)+' 分':'')+' · 待辨析 '+(rows.length-n)+' 题'
 db.end=0;home.value=false;opened.value={};display()
 }catch{toast('交卷需读取题库，请恢复网络后重试')}finally{submitting=false}
}
function jump(id:string){const i=db.run.indexOf(id);if(i>=0)display(Math.floor(i/db.size),id)}
function dump(){const url=URL.createObjectURL(new Blob([JSON.stringify({version:1,records:db.records})],{type:'application/json'}));const a=document.createElement('a');a.href=url;a.download='shiti-'+Date.now()+'.json';a.click();setTimeout(()=>URL.revokeObjectURL(url),1000)}
async function restore(e:Event){let input=e.target as HTMLInputElement;try{
 let file=input.files?.[0];if(!file)return
 const b=JSON.parse(await file.text());if(b.version!==1||!b.records||typeof b.records!=='object'||Array.isArray(b.records))throw Error()
 let updates:Dict<History>={}
 for(const id of Object.keys(b.records)){if(!Object.hasOwn(rowMap.value,id))throw Error();let h=b.records[id];if(!h||typeof h!=='object')throw Error()
 updates[id]={star:h.star===true,master:h.master===true,ok:typeof h.ok==='boolean'?h.ok:undefined,seen:h.seen===true,note:typeof h.note==='string'?h.note.slice(0,5000):''}}
 if(confirm('合并 '+Object.keys(updates).length+' 条记录？同题使用导入记录。')){Object.assign(db.records,updates);toast('记录已导入')}
 }catch{toast('无法识别备份文件')}finally{input.value=''}}
async function boot(){try{idx.value=await load('index');let saved;try{saved=await get(key)}catch{}
 if(!saved)try{saved=JSON.parse(localStorage.getItem(key)||'null')}catch{}
 if(saved?.version===1&&saved.run.every((id:string)=>Object.hasOwn(rowMap.value,id))){
  Object.assign(db,saved)
  if(db.mode===0&&!saved.studyAnswers){db.studyAnswers=db.answers;db.answers={}}
 }
 ready.value=true;if(active.value)resume()
 }catch{err.value='题库索引加载失败，请刷新重试'}}
onMounted(boot)
setInterval(()=>{clock.value=Date.now();if(active.value&&!left.value)submit(true)},1000)
const offlineReady=ref(!!offline)
async function saveOffline(){try{toast('正在缓存全部试卷…');await Promise.all(Array.from({length:11},(_,i)=>paper(i+1)));if(!offline){if(!navigator.serviceWorker)throw Error();let reg=await navigator.serviceWorker.ready;reg.active?.postMessage('save')}else toast('单文件版可直接离线使用')}catch{toast('缓存失败，请检查网络或浏览器设置')}}
navigator.serviceWorker?.addEventListener('message',e=>{offlineReady.value=e.data==='ok';toast(offlineReady.value?'已缓存全部试卷，可离线打开':'缓存失败，请重试')})
function reset(){kw.value=cat.value=type.value=filter.value=''}
const visible=(r:Full)=>!active.value&&opened.value[r.id]
const letter=(i:number)=>letters[i]
</script>
<template>
<header><div class="wrap flex items-center gap-3"><button class="logo" @click="back"><BookOpen/>拾题</button><span class="sub">Java 面试题库</span><div class="grow"></div>
<button v-if="!home" @click="back"><ArrowLeft/>首页</button>
<button v-if="!active" @click="list('错题')"><CircleX/>错题 {{wrong}}</button>
<button v-if="!active" @click="list('收藏')"><Bookmark/>收藏 {{stars}}</button>
<button aria-label="切换配色" @click="db.dark=!db.dark"><Sun v-if="db.dark"/><Moon v-else/></button></div></header>
<main class="wrap">
<div v-if="!ready">{{err||'正在打开题库…'}}</div>
<template v-else-if="home">
<section class="hero">
<div class="intro"><div class="kicker">JAVA　 /　 INTERVIEW NOTES</div>
<h1>{{active?'考试进行中':db.run.length?'继续上次练习':'从第一套开始'}}</h1>
<p>{{db.run.length?db.title+'　·　'+(review?'查看成绩':active?'已答 '+answered+' 题':'第 '+(db.page+1)+' 页'):'11 套试卷　·　527 道题　·　103 个考点'}}</p>
<button class="go" @click="resume">{{active?'返回考场':db.run.length?'继续学习':'开始背题'}}<ArrowRight/></button></div>
<svg class="heroArt" viewBox="0 0 320 220" aria-hidden="true">
<defs><pattern id="dots" width="14" height="14" patternUnits="userSpaceOnUse"><circle fill="white" opacity=".32" cx="3" cy="3" r="1.2"/></pattern></defs>
<circle cx="158" cy="110" r="109" fill="url(#dots)"/>
<g transform="translate(30,20)"><g v-for="(t,i) in [63,34,5]" :key="t" :transform="'translate(0,'+t+')'"><path d="M18 65L138 8L243 51V71L124 130L18 86Z" :fill="['#0b268c','#439fa2','#d5e3ff'][i]"/><path d="M124 111L243 51V71L124 130" fill="#f1f4ff"/><path d="M18 65L138 8L243 51L124 111Z" :fill="['#507cff','#97f2cd','#fff'][i]"/></g>
<path d="M160 102l23 -11v35l-12 -3 -11 14Z" fill="#ffac48"/>
<g transform="matrix(.81 .35 -.87 .43 137 56)" fill="none" stroke="#254cce" stroke-width="9"><path d="M-22 -24L-46 0L-22 24M22 -24L46 0L22 24M7 -34L-7 34"/></g></g><path d="M256 9l5 15 15 5-15 5-5 15-5-15-15-5 15-5Z" fill="#ffda88"/></svg>
<div class="stats"><div><strong>{{seen}}<small> / 527</small></strong>已学习</div><div><strong>{{rate}}</strong>正确率</div><div><strong>{{count(idx,h=>h.master)}}</strong>已掌握</div></div>
</section>
<div v-if="active" class="box">剩余 {{Math.floor(left/60)}} 分 {{left%60}} 秒。请先完成当前考试。</div>
<template v-else>
<section class="filters flex flex-wrap gap-2 items-center">
<label class="search"><Search/><input type="search" placeholder="搜索题干、考点、题号" aria-label="搜索" v-model="kw"></label>
<select v-model="cat" aria-label="分类"><option value="">全部分类</option><option v-for="c in new Set(idx.map(x=>x.c))" :key="c">{{c}}</option></select>
<select v-model="type" aria-label="题型"><option value="">全部题型</option><option v-for="t in kinds" :key="t">{{t}}</option></select>
<select v-model="filter" aria-label="状态"><option value="">全部状态</option><option value="1">未学习</option><option value="2">已掌握</option><option value="3">待辨析</option><option value="4">有笔记</option></select>
<button v-if="hasFilter" @click="reset">清空</button>
</section>
<div class="columns">
<div>
<nav class="flex items-center gap-4" v-if="!hasFilter"><button v-for="(name,i) in labels" :key="name" :class="{chosen:i===section}" @click="section=i">{{name}}</button></nav>
<div class="tabs" v-if="hasFilter"><b>匹配 {{hits.length}} 题</b><button @click="start(hits,'筛选练习',0)">学习全部 <ArrowRight/></button></div>
<div v-if="hasFilter" class="results"><button v-for="r in hits" :key="r.id" @click="start(hits,'筛选练习',0,r.id)"><span>{{r.id}}</span>{{r.q}}</button></div>
<div v-else class="tiles">
<button v-for="(g,i) in groups" :key="g.name" class="tile" @click="start(g.rows,g.name,0)">
<div class="flex items-center gap-3"><span class="number">{{String(i+1).padStart(2,'0')}}</span><b>{{g.name}}</b><ChevronRight class="ml-auto"/></div>
<div class="caption"><span>{{section===2?g.times+' 套涉及':section===1?'专项练习':g.rows[0].i===8?'单选专练':g.rows[0].i===9?'多选专练':'综合练习'}}</span><span>{{g.done}} / {{g.rows.length}} 题</span></div>
<div class="progress"><i :style="{width:g.done/g.rows.length*100+'%'}"></i></div>
</button></div>
</div>
<aside><section class="box"><h2><Shuffle/>自由组卷</h2><p>从{{hasFilter?'筛选结果':'全部题库'}}中随机抽取</p>
<div class="flex gap-1"><button class="grow" v-for="n in randomCount" :key="n" :class="{soft:n===limit}" @click="limit=n">{{n}} 题</button></div>
<button class="primary wide" @click="mix()">开始随机练习 <ArrowRight/></button>
<hr><h2><Timer/>限时模拟</h2><p>沿用上方题量，排除待辨析题。题量不足时按实际数量出题。</p>
<div class="flex gap-2"><select aria-label="时长" v-model="mins"><option v-for="n in [5,15,30,45,60,90]" :value="n" :key="n">{{n}} 分钟</option></select><button class="soft grow" @click="mix(true)">进入考试</button></div>
</section>
<section class="box"><h2><Layers/>本地记录</h2><p>记录只保存在当前浏览器。换设备前请导出备份。</p>
<div class="flex gap-1"><button @click="dump"><Download/>导出</button><label class="btn"><Upload/>导入<input hidden type="file" accept=".json" @change="restore"></label></div>
<button class="wide" @click="saveOffline"><CloudDownload/>{{offlineReady?'已支持离线练习':'缓存全部试卷'}}</button></section></aside>
</div></template></template>
<template v-else>
<div class="studyTitle"><div><small>JAVA　 /　{{db.run.length}} 题</small><h1>{{db.title}}</h1></div>
<div v-if="active" class="row"><Timer/> {{Math.floor(left/60)}}:{{String(left%60).padStart(2,'0')}}　{{answered}} / {{db.run.length}}<button class="primary" @click="submit()">交卷</button></div>
<div v-else-if="review" class="row"><b>{{db.result}}</b><button @click="start(db.run.map(id=>rowMap[id]),db.title,1)">重新练习</button></div>
<div v-else class="switch"><button v-for="(m,i) in modes" :key="m" :class="{soft:db.mode===i}" @click="(i!==2||ask('本组共 '+db.run.length+' 题，限时 '+mins+' 分钟，开始考试？'))&&start(db.run.map(id=>rowMap[id]),db.title,i,i===2?'':db.run[db.page*db.size])">{{m}}</button></div></div>
<div class="tools row"><select aria-label="每页题数" v-model="db.size" @change="display(0)"><option v-for="n in sizes" :value="n" :key="n">每页 {{n}} 题</option></select>
<select aria-label="跳题" value="" @change="jump(($event.target as HTMLSelectElement).value);($event.target as HTMLSelectElement).value=''"><option value="" disabled>跳至题号</option><option v-for="(id,i) in db.run" :key="id" :value="id">{{i+1}} · {{id}} {{answers[id]?'✓':''}}</option></select>
<button v-if="!active" @click="expand">{{all?'收起本页':'展开本页'}}</button>
<div class="row ml-auto"><button aria-label="上页" :disabled="!db.page" @click="display(db.page-1)"><ChevronLeft/></button>{{db.page+1}} / {{pageCount}}<button aria-label="下页" :disabled="db.page+1===pageCount" @click="display(db.page+1)"><ChevronRight/></button></div></div>
<div v-if="err" class="box">{{err}}<button @click="display(db.page)">重试</button></div>
<div v-else-if="busy">正在加载试卷…</div>
<template v-else><article v-for="r in shown" :id="'q'+r.id" :key="r.id">
<div class="row meta"><b>{{r.id}}</b><span>{{r.t}}</span><span v-if="!active">{{r.c}}</span><span class="warn" v-if="r.f">待辨析 · 不计分</span>
<button v-if="!active" class="ml-auto" aria-label="收藏题目" :class="{saved:hist(r.id).star}" @click="rec(r.id).star=!hist(r.id).star"><Bookmark :fill="hist(r.id).star?'currentColor':'none'"/></button></div>
<h3>{{r.q}}</h3>
<button v-for="(opt,i) in r.a" :key="i" :disabled="review" :aria-pressed="!!answers[r.id]?.includes(letter(i))" class="option" :class="{multi:r.t==='多选',picked:answers[r.id]?.includes(letter(i)),good:visible(r)&&r.k.includes(letter(i)),bad:visible(r)&&!r.f&&answers[r.id]?.includes(letter(i))&&!r.k.includes(letter(i))}" @click="choose(r,letter(i))"><i>{{letter(i)}}</i><span>{{opt}}</span><Check v-if="answers[r.id]?.includes(letter(i))" class="ml-auto"/></button>
<div class="row actions" v-if="!active"><button class="soft" @click="toggle(r)">{{visible(r)?'收起答案':db.mode===1&&answers[r.id]?'核对答案':'查看答案与解析'}}<ChevronDown :class="{flip:visible(r)}"/></button>
<small v-if="(marked[r.id]||review)&&!r.f" :class="{warn:answers[r.id]!==r.k}">{{!answers[r.id]?'未作答':answers[r.id]===r.k?'回答正确':'回答错误'}}</small>
<button class="ml-auto" aria-label="笔记" @click="edit[r.id]=!edit[r.id]"><NotebookPen/>{{hist(r.id).note?'有笔记':'笔记'}}</button>
<button :class="{soft:hist(r.id).master}" @click="rec(r.id).master=!hist(r.id).master"><CheckCircle2/>{{hist(r.id).master?'已掌握':'标记掌握'}}</button></div>
<textarea v-if="edit[r.id]&&!active" maxlength="5000" placeholder="写下你的理解，将自动保存…" :value="hist(r.id).note" @input="rec(r.id).note=($event.target as HTMLTextAreaElement).value"></textarea>
<section class="explain" v-if="visible(r)">
<h4>{{r.f?'参考判断':'参考答案'}}　{{r.k==='-'?'无唯一适用选项':r.k+(r.t==='判断'?(r.k==='A'?' · 正确':' · 错误'):'')}}</h4>
<p class="focus">{{r.focus}}</p>
<p v-if="r.n && r.f" class="notice">{{r.n}}</p>
<h5>原理解析</h5><p>{{r.why}}</p>
<pre v-if="r.code"><code><span v-for="(part,k) in r.code.split(/(\/\/[^\n]*|&quot;[^&quot;]*&quot;|\b(?:new|return|public|int|long|try|finally|if|for)\b)/g)" :key="k" :class="k%2?'syntax':''">{{part}}</span></code></pre>
<h5>相关知识 · {{r.topic}}</h5><p>{{r.more}}</p>
<button @click="start(idx.filter(x=>x.topic===r.topic),r.topic,0)">同考点练习 · {{idx.filter(x=>x.topic===r.topic).length}} 题 <ArrowRight/></button>
</section></article></template>
<div class="row justify-center"><button :disabled="db.page===0" @click="display(db.page-1)">上一页</button><span>{{db.page+1}} / {{pageCount}}</span><button class="primary" v-if="db.page+1<pageCount" @click="display(db.page+1)">下一页 <ArrowRight/></button><button v-else-if="active" class="primary" @click="submit()">交卷</button><button v-else @click="back">回到首页</button></div>
</template>
<footer>拾题　·　Java 后端面试复习　 /　参考答案由整理者推导，非官方答案。待辨析题不计分。</footer>
</main><div class="toast" role="status" v-if="msg">{{msg}}</div>
</template>
