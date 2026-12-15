const studio=document.querySelector('main')
let db, revision=0
function snapshot(){
 return {title:project.textContent,bpm,volume:master.value,tracks:list.map(({kind,name,from,to,steps,vol,mute,solo,audio})=>{
 let samples=null
 if(audio){
 samples=new Float32Array(audio.length)
 for(let c=0;c<audio.numberOfChannels;c++){
 const channel=audio.getChannelData(c)
 for(let i=0;i<samples.length;i++)samples[i]+=channel[i]/audio.numberOfChannels
 }}
 return {kind,name,from,to,steps,vol,mute,solo,samples,rate:audio?.sampleRate}
 })}
}
function restore(data){
 const tracksToLoad=data.tracks.map(({samples,rate,...t})=>{
 if(![...types,'Audio'].includes(t.kind)||t.steps.length!==16||!(t.to>t.from))throw Error()
 let audio=null
 if(t.kind==='Audio'){audio=ctx.createBuffer(1,samples.length,rate);audio.copyToChannel(samples,0)}
 return {...t,audio}
 })
 if(!(data.bpm>=50&&data.bpm<=200))throw Error()
 stopButton.click()
 list.forEach(t=>t.gain.disconnect())
 list=[];sel=null;serial=0
 project.textContent=data.title;tempo.value=bpm=data.bpm;master.value=data.volume;master.oninput()
 for(let t of tracksToLoad){let item=create(t.kind,t.steps,t.audio,t.name);Object.assign(item,t);render(item)}
 sel=list[0];draw()
}
function save(){
 if(!db)return
 let id=++revision
 try{
 const tx=db.transaction('songs','readwrite')
 tx.oncomplete=()=>{if(id===revision)saved.textContent='Saved on this device'}
 tx.onabort=failed
 tx.objectStore('songs').put(snapshot(),'latest')
 saved.textContent='Saving…'
 }catch{failed()}
}
function failed(){saved.textContent='Autosave unavailable. Use Project → Save a copy.'}
function ready(){
 studio.inert=projects.disabled=exportBtn.disabled=false
 const redraw=draw
 draw=()=>{redraw();save()}
 studio.addEventListener('change',e=>{if(e.target.type==='range')save()})
 rename.addEventListener('click',save)
}
studio.inert=projects.disabled=exportBtn.disabled=true
try{
 const request=indexedDB.open('gus-looper-v1',1)
 request.onupgradeneeded=()=>request.result.createObjectStore('songs')
 request.onerror=()=>{failed();ready()}
 request.onsuccess=()=>{
 db=request.result
 const read=db.transaction('songs').objectStore('songs').get('latest')
 read.onerror=()=>{db=null;failed();ready()}
 read.onsuccess=()=>{
 try{if(read.result)restore(read.result);saved.textContent='Autosave on · This device'}
 catch{db=null;failed()}
 ready()
 }
 }
}catch{failed();ready()}
projects.onclick=()=>{
 modal.innerHTML='<h2>Project</h2><p>Autosave keeps the latest song in this browser. Save a copy before starting another or moving devices.</p><button id=backup>Save a copy</button><button id=loadSong>Open a copy</button><input hidden type=file id=songFile><button id=fresh>New blank song</button><form method=dialog><button>Close</button></form>'
 backup.onclick=()=>{
 let data=snapshot(),parts=[]
 for(let t of data.tracks)if(t.samples){parts.push(t.samples);t.samples=t.samples.length}
 let a=document.createElement('a')
 a.href=URL.createObjectURL(new Blob([JSON.stringify(data),'\n',...parts],{type:'application/octet-stream'}))
 a.download=data.title+'.gus';a.click();setTimeout(()=>URL.revokeObjectURL(a.href),60000)
 }
 loadSong.onclick=()=>songFile.click()
 songFile.onchange=async e=>{
 try{
 let bytes=new Uint8Array(await e.target.files[0].arrayBuffer()),end=bytes.indexOf(10)
 if(end<0)throw Error()
 let data=JSON.parse(new TextDecoder().decode(bytes.subarray(0,end))),i=end+1
 for(let t of data.tracks)if(t.samples){let n=t.samples*4;t.samples=new Float32Array(bytes.slice(i,i+n).buffer);i+=n}
 if(i!==bytes.length)throw Error()
 if(confirm('Replace the current song and its autosave?')){restore(data);modal.close()}
 }catch{alert('Could not read this .gus project.')}
 }
 fresh.onclick=()=>{if(confirm('Replace this song and its autosave with a blank song?')){restore({title:'New song',bpm:96,volume:75,tracks:[]});modal.close()}}
 modal.showModal()
}
if(location.protocol==='https:'&&'serviceWorker' in navigator)navigator.serviceWorker.register('./sw.js')
