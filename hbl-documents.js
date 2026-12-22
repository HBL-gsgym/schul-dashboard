/* Private documents. One revision per document, one durable draft per editing chain. */
(()=>{
'use strict';
let database,current;
const uuid=()=>crypto.randomUUID();
function db(){
 if(!database)database=new Promise((resolve,reject)=>{
  const req=indexedDB.open('hbl-documents-v1',1);
  req.onupgradeneeded=()=>{
   for(const name of ['draft','cache','headers','legacy'])req.result.createObjectStore(name,{keyPath:['owner','key']}).createIndex('owner','owner');
  };
  req.onerror=()=>reject(req.error);req.onsuccess=()=>resolve(req.result);
 });
 return database;
}
async function local(s,store,operation){
 const conn=await db();
 return new Promise((resolve,reject)=>{
  const tx=conn.transaction(store,'readwrite');
  const req=operation(tx.objectStore(store));
  tx.oncomplete=()=>resolve(req?.result);tx.onabort=()=>reject(tx.error);
 });
}
const live=s=>s&&s===current&&s.owner===window.hblCloudUser?.()?.id;
function status(s,message='',error=false,code){
 if(!live(s))return;
 if(s.localError)code='S203';
 else if(s.conflict)code='S201';
 const state=error||code?'error':s.changes.size?'pending':'synced';
 s.status={state,code:code||(error?'S204':undefined),message:message||(s.changes.size?'Notizbuch · Änderungen ausstehend':'Notizbuch synchronisiert')};
 window.dispatchEvent(new Event('hbl-sync-state'));
}
async function rpc(s,name,args){
 if(!live(s))throw Error('Konto gewechselt');
 const {data,error}=await window.hblCloudClient.rpc('hbl_document_'+name,args);
 if(error||!live(s)||data==null)throw Error('Dokumentdienst nicht erreichbar');
 return data;
}
function replace(s,id,value){
 const i=s.items.findIndex(n=>n.id===id);
 if(i!==-1)s.items.splice(i,1,...(value?[value]:[]));
 else if(value)s.items.push(value);
}
function notify(s){
 if(live(s))window.HblNotes?.sync();
}
function persist(s,change){
 const row={...change,owner:s.owner};
 // Snapshot before the next editor event. IndexedDB serializes transactions in order.
 row.content=structuredClone(change.content);
 return local(s,'draft',st=>st.put(row)).catch(()=>{
  s.localError=true;status(s,'Lokale Sicherung fehlgeschlagen · bitte geöffnet lassen und exportieren',true);
 });
}
function schedule(s){
 if(!s.timer)s.timer=setTimeout(()=>{s.timer=null;void flush(s);},4000);
}
function edit(n,deleted=false){
 const s=current;
 if(!live(s)||!s.ready)throw Error('Notizbuch noch nicht bereit');
 const old=s.changes.get(n.id);
 const change={id:n.id,base:old?.base??s.versions.get(n.id)??null,key:old?.key||uuid(),token:uuid(),content:deleted?null:n};
 s.changes.set(n.id,change);
 persist(s,change);schedule(s);
 if(!s.localError)status(s);
 return change.token;
}
async function upload(s){
 const batch=[...s.changes.values()].slice(0,20).map(c=>structuredClone(c));
 if(!batch.length)return;
 const results=await rpc(s,'write',{p_changes:batch.map(({key,...item})=>item)});
 let conflict=false;
 for(const sent of batch){
  if(!live(s))return;
  const latest=s.changes.get(sent.id);
  if(!latest)continue;
  if(results[sent.id]===true){
   s.versions.set(sent.id,sent.token);
   if(latest.token!==sent.token){
    latest.base=sent.token;await persist(s,latest);continue;
   }
   s.changes.delete(sent.id);
   await cache(s,sent.id,sent.token,sent.content);
  }else if(results[sent.id]===false){
   // Never replace a newer remote version. Keep edits under a fresh identity.
   if(latest.token!==sent.token)continue;
   conflict=true;
   s.changes.delete(sent.id);replace(s,sent.id,null);
   if(latest.content){
    const copy=latest.content;copy.id=uuid();copy.title='Konfliktkopie · '+(copy.title||'Ohne Titel');
    s.items.push(copy);edit(copy);
    await persist(s,s.changes.get(copy.id));
    if(s.localError)throw Error('Entwurf nicht gesichert');
   }
  }else throw Error('Bestätigung fehlt');
  await local(s,'draft',st=>st.delete([s.owner,sent.key]));
 }
 if(!live(s))return;
 if(conflict){
  s.conflict=true;
  await refresh(s);
 }
 if(s.changes.size)schedule(s);
 if(!s.changes.size)s.localError=false;
 if(s.conflict)status(s,'Notizkonflikt · Cloud-Version erhalten, lokale Änderungen als Kopie prüfen',true);
 else if(!s.localError)status(s);
 notify(s);
}
function flush(s=current){
 if(!live(s)||!s.ready)return Promise.resolve();
 clearTimeout(s.timer);s.timer=null;
 if(s.writing)return s.writing;
 s.writing=upload(s).catch(()=>status(s,'Notizbuch nicht synchronisiert · erneut speichern',true,'S202')).finally(()=>{s.writing=null;});
 return s.writing;
}
// Confirm the exact revision requested by the editor, including an in-flight batch.
async function saveNow(id){
 const s=current;
 if(!live(s)||!s.ready)return false;
 const token=s.changes.get(id)?.token;
 if(!token)return s.versions.has(id)&&!s.conflict&&!s.localError;
 const limit=Math.ceil(s.changes.size/20)+1;
 for(let i=0;i<limit&&live(s)&&s.changes.get(id)?.token===token;i++){
  await flush(s);
  if(!live(s)||s.status?.state==='error')break;
 }
 return live(s)&&!s.changes.has(id)&&s.versions.get(id)===token;
}
// Only clean copies are evicted. Drafts and legacy recovery have separate stores.
async function trimCache(s){
 const rows=await local(s,'headers',st=>st.index('owner').getAll(s.owner));
 const excess=rows.sort((a,b)=>b.cachedAt-a.cachedAt).slice(12);
 if(!excess.length)return;
 const conn=await db();
 const tx=conn.transaction(['cache','headers'],'readwrite');
 for(const row of excess){
  const key=[s.owner,row.key];
  const check=tx.objectStore('headers').get(key);
  check.onsuccess=()=>{
   if(check.result?.cachedAt!==row.cachedAt)return;
   for(const name of ['headers','cache'])tx.objectStore(name).delete(key);
  };
 }
}
async function cache(s,id,version,content){
 try{
  const header=content&&{owner:s.owner,key:id,version,cachedAt:Date.now(),summary:{id,title:content.title,folder:content.folder,format:content.format,
   pinned:content.pinned,time:content.time,pageCount:content.pages.length,minutes:content.minutes?{done:content.minutes.done}:null}};
  await local(s,'cache',st=>content?st.put({owner:s.owner,key:id,version,content}):st.delete([s.owner,id]));
  await local(s,'headers',st=>content?st.put(header):st.delete([s.owner,id]));
  if(content)await trimCache(s);
 }catch{/* A clean cache can always be fetched again. */}
}
async function refresh(s=current){
 if(!live(s)||s.reading)return;
 s.reading=true;
 const before=new Map(s.versions);
 try{
  const rows=await rpc(s,'list',{p_search:''});
  if(!Array.isArray(rows))throw Error();
  const remote=new Set(rows.map(r=>r.summary.id));
  const protect=id=>s.changes.has(id)||before.get(id)!==s.versions.get(id)||window.HblNotes?.editing()===id;
  for(const n of [...s.items])if(!remote.has(n.id)&&!protect(n.id)){
   replace(s,n.id,null);s.versions.delete(n.id);void cache(s,n.id,null,null);
  }
  for(const {version,summary} of rows){
   const id=summary.id;
   if(protect(id)||s.versions.get(id)===version)continue;
   replace(s,id,summary);s.versions.set(id,version);
  }
  s.lastRead=Date.now();
  s.listReady=true;
  if(!s.changes.size&&!s.conflict)status(s);
 }catch{s.listReady=false;status(s,'Dokumentliste offline · lokal verfügbare Fassungen',true,'S202');}
 finally{s.reading=false;notify(s);}
}
// Stage old unsent notes before removing them from a pending dashboard backup.
async function stageLegacy(owner,documents){
 if(!Array.isArray(documents))throw Error('Ungültige Notizsicherung');
 const conn=await db();
 await new Promise((resolve,reject)=>{
  const tx=conn.transaction('legacy','readwrite');
  for(const n of documents){
   if(!n?.id||!Array.isArray(n.pages)){tx.abort();reject(Error('Ungültiges Dokument'));return;}
   tx.objectStore('legacy').put({owner,key:n.id,content:n});
  }
  tx.oncomplete=resolve;tx.onabort=()=>reject(tx.error);
 });
}
async function recover(s){
 const rows=await local(s,'legacy',st=>st.index('owner').getAll(s.owner));
 for(const row of rows){
  if(!live(s))return;
  const remote=await window.hblCloudClient.rpc('hbl_document_read',{p_id:row.key});
  if(!live(s)||remote.error)throw Error('Abgleich der Altsicherung fehlgeschlagen');
  if(!window.hblDocumentEqual(row.content,remote.data?.content)){
   const n=row.content;
   if(remote.data||s.items.some(item=>item.id===n.id)){
    n.id=uuid();n.title='Lokale Kopie · '+(n.title||'Ohne Titel');s.conflict=true;
   }
   s.items.push(n);edit(n);
   await persist(s,s.changes.get(n.id));
   if(s.localError)throw Error('Lokale Sicherung fehlgeschlagen');
  }
  await local(s,'legacy',st=>st.delete([s.owner,row.key]));
 }
}
async function start(){
 const owner=window.hblCloudUser?.()?.id;
 if(!owner||document.documentElement.dataset.access!=='ready'){current=null;return;}
 if(current?.owner===owner)return;
 const s=current={owner,items:[],changes:new Map(),versions:new Map(),ready:false};
 try{
  const [drafts,cached]=await Promise.all(['draft','headers'].map(name=>local(s,name,st=>st.index('owner').getAll(owner))));
  if(!live(s))return;
  for(const row of cached){
   s.versions.set(row.key,row.version);
   s.items.push(row.summary);
  }
  for(const {owner:_,...row} of drafts){
   if(s.changes.has(row.id)){
    if(!row.content)continue;
    row.id=row.content.id=uuid();row.content.title='Lokale Kopie · '+row.content.title;
    row.base=null;row.token=uuid();await persist(s,row);
   }
   s.changes.set(row.id,row);replace(s,row.id,row.content);
  }
 }catch{status(s,'Lokaler Notizspeicher nicht verfügbar',true);return;}
 if(!live(s))return;
 s.ready=true;notify(s);
 await refresh(s);
 try{await recover(s);}catch{status(s,'Alte Notizsicherung lokal erhalten · online neu öffnen',true);}
 if(s.changes.size)await flush(s);
}
async function load(n,forExport=false){
 const s=current;
 if(!live(s)||!s.items.includes(n))return;
 if(n.pages)return n;
 const version=s.versions.get(n.id);
 try{
  const cached=await local(s,'cache',st=>st.get([s.owner,n.id]));
  const row=cached?.version===version?cached:await rpc(s,'read',{p_id:n.id});
  if(!live(s)||!s.items.includes(n)||s.versions.get(n.id)!==version||s.changes.has(n.id))return;
  if(row.content?.id!==n.id)throw Error();
  if(forExport)return row.content;
  Object.assign(n,row.content);delete n.pageCount;
  s.versions.set(n.id,row.version);
  if(row!==cached)void cache(s,n.id,row.version,n);
  return n;
 }catch{status(s,'Dokument nicht verfügbar · bitte Verbindung prüfen',true);}
}
function acknowledge(){
 const s=current;
 if(live(s)&&s.conflict&&!s.changes.size){s.conflict=false;status(s);}
}
async function localBackup(){
 const s=current;
 if(!live(s))return {};
 const rows=await Promise.all(['legacy','draft','cache'].map(name=>local(s,name,st=>st.index('owner').getAll(s.owner))));
 if(!live(s))throw Error('Konto gewechselt');
 return {legacy:rows[0],drafts:rows[1],cache:rows[2],unsaved:[...s.changes.values()]};
}
async function backup(){
 const s=current;
 if(!live(s)||!s.ready)throw Error('Notizbuch noch nicht bereit');
 if(!s.listReady)throw Error('Dokumentliste nicht vollständig');
 if(await local(s,'legacy',st=>st.index('owner').count(s.owner)))throw Error('Alte Notizsicherung noch nicht übertragen');
 const result=[];
 for(const n of [...s.items]){
  const item=await load(n,true);
  if(!item||!live(s))throw Error('Für die vollständige Sicherung bitte online gehen');
  result.push(item);
 }
 return result;
}
async function resume(){
 const s=current;
 if(!live(s)||!s.ready||document.hidden)return;
 if(s.changes.size)await flush(s);
 if(!s.lastRead||Date.now()-s.lastRead>30000){s.lastRead=Date.now();await refresh(s);}
}
window.HblDocuments={resume,stageLegacy,start,load,edit,flush,saveNow,backup,localBackup,refresh,acknowledge,
 canRestore(id,token){
  const s=current;
  return !!token&&live(s)&&s.ready&&s.versions.get(id)===token&&!s.changes.has(id)&&!s.items.some(n=>n.id===id);
 },
 get items(){return live(current)?current.items:[];},
 get ready(){return live(current)&&current.ready;},
 get pending(){return live(current)&&current.changes.size>0;},
 get status(){return live(current)?current.status:null;},
 async search(query){
  const s=current;
  if(!live(s)||!query)return [];
  try{return (await rpc(s,'list',{p_search:query})).map(r=>r.summary.id);}catch{return [];}
 }
};
window.addEventListener('hbl-cloud-status',start);
window.addEventListener('online',resume);
window.addEventListener('focus',resume);
document.addEventListener('visibilitychange',()=>{if(document.hidden)void flush();else void resume();});
})();
