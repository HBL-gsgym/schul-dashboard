/* One persistent indicator follows the active navigation, including cached course tabs. */
(()=>{
 const root=document.documentElement;
 const labels={synced:'Synchronisiert',pending:'Ausstehend',error:'Sync-Problem'};
 let scheduled=false;
 function visible(node){return node&&!node.hidden&&getComputedStyle(node).display!=='none'&&getComputedStyle(node).visibility!=='hidden';}
 const codes={
  S100:['Offline','HBL prÃ¼ft erneut, sobald die Verbindung zurÃ¼ck ist.'],
  S101:['Dashboard-Konflikt','Die Cloud enthÃ¤lt einen anderen Stand. Zuerst lokal sichern, bevor du neu lÃ¤dst oder abgleichst.'],
  S102:['Dashboard nicht erreichbar','Der automatische Abgleich versucht es erneut. PrÃ¼fe bei wiederholten Fehlern deine Verbindung.'],
  S103:['Dashboard-Abgleich fehlgeschlagen','PrÃ¼fe die Statusmeldung und sichere lokale Ã„nderungen vor dem Abgleich.'],
  S104:['Lokale Sicherung fehlgeschlagen','Lass die App geÃ¶ffnet und exportiere die Daten sofort. PrÃ¼fe den freien GerÃ¤tespeicher.'],
  S105:['Lokale Ã„nderungen wiederhergestellt','Sichere die lokale Fassung und wÃ¤hle â€žErneut speichernâ€œ.'],
  S201:['Notizkonflikt','Ã–ffne das Notizbuch und prÃ¼fe die lokale Kopie neben der Cloud-Fassung.'],
  S202:['Notizbuch-Abgleich unterbrochen','HBL versucht es erneut. PrÃ¼fe die Verbindung und offene EntwÃ¼rfe.'],
  S203:['Notizspeicher nicht verfÃ¼gbar','Lass die App geÃ¶ffnet und sichere offene Texte separat. PrÃ¼fe den GerÃ¤tespeicher.'],
  S204:['Dokument nicht verfÃ¼gbar','PrÃ¼fe die Verbindung und Ã¶ffne die betroffene Notiz oder das Protokoll erneut.'],
  S301:['Arbeitszeitkonflikt','PrÃ¼fe Kalender und Dashboard. Sichere offene Ã„nderungen und gleiche dann beide ab.']
 };
 const transient=new Set(['S102','S202']);
 let account,issues=[],previous=new Map(),retry;
 function history(){
  if(!account)return [];
  try{
   const rows=JSON.parse(localStorage.getItem('hbl-sync-log:'+account)||'[]');
   return rows.filter(r=>r&&Object.hasOwn(codes,r.code)&&Number.isSafeInteger(r.at)&&Math.abs(r.at)<8.64e15).slice(0,10);
  }catch{return [];}
 }
 function resolve(){
  const user=window.hblCloudUser?.()?.id;
  if(account!==user){account=user;previous.clear();clearTimeout(retry);retry=null;}
  const cloud=window.hblSyncState,docs=window.HblDocuments?.status;
  const current=new Map();
  function add(code,event){
   const old=previous.get(code);
   const attempts=(old?.attempts||0)+(old?.event===event?0:1);
   const state=code==='S100'||(transient.has(code)&&attempts<3)?'pending':'error';
   current.set(code,{code,event,attempts,state,message:code+' Â· '+codes[code][0]});
   if(account&&!old){
    try{localStorage.setItem('hbl-sync-log:'+account,JSON.stringify([{at:Date.now(),code},...history()].slice(0,10)));}catch{}
   }
  }
  if(cloud?.code)add(cloud.code,cloud);
  if(docs?.code)add(docs.code,docs);
  if(window.hblWorkSyncConflict?.())add('S301',true);
  if(navigator.onLine===false&&!current.has('S100'))add('S100',true);
  previous=current;
  issues=[...current.values()].sort((a,b)=>Number(b.state==='error')-Number(a.state==='error'));
  const doc=current.get('S202');
  if(!doc||doc.state==='error'){clearTimeout(retry);retry=null;}
  else if(!retry&&navigator.onLine&&!document.hidden){
   retry=setTimeout(()=>{
    retry=null;
    if(account===window.hblCloudUser?.()?.id&&navigator.onLine&&!document.hidden&&window.HblDocuments?.status?.code==='S202')
     void window.HblDocuments.resume();
   },35000);
  }
  return issues[0]||(docs?.state==='pending'?docs:cloud)||{state:'pending',message:'Synchronisierung wird geprÃ¼ft'};
 }
 function details(host){
  const summary=host.querySelector('summary'),list=host.querySelector('ol');
  const rows=history();
  summary.textContent='Verlauf auf diesem GerÃ¤t ('+rows.length+'/10)';
  list.replaceChildren(...rows.map(({at,code})=>{
   const li=document.createElement('li');
   li.textContent=new Date(at).toLocaleString('de-DE')+' Â· '+code+' Â· '+codes[code][0];
   return li;
  }));
  host.querySelector('[data-current-issues]').replaceChildren(...issues.map(({code,state})=>{
   const p=document.createElement('p');
   p.textContent=code+' Â· '+codes[code][0]+' â€“ '+codes[code][1]+(state==='error'&&transient.has(code)?' Mehrfach fehlgeschlagen.':'');
   return p;
  }));
 }
 window.HblSyncInfo={codes,details};
 function render(){
  scheduled=false;
  const button=document.getElementById('hblSyncNotice');if(!button)return;
  const state=resolve();
  window.dispatchEvent(new Event('hbl-sync-details'));
  const label=labels[state.state]||labels.pending;
  button.dataset.sync=state.state;
  button.title=state.message+' · Synchronisierung öffnen';
  button.setAttribute('aria-label',button.title);
  const symbol=document.createElement('span');symbol.className='sync-symbol';symbol.append(window.hblNavIcon(Object.hasOwn(labels,state.state)?state.state:'pending'));symbol.setAttribute('aria-hidden','true');
  const text=document.createElement('span');text.className='sync-label';text.textContent=label;
  button.replaceChildren(symbol,text);
  const desktop=document.getElementById('workspaceNav'),mobile=document.getElementById('hblMobileNav'),quick=document.getElementById('hblQuickbar');
  const mini=root.hasAttribute('data-mini-nav')&&document.getElementById('hblMiniNav');
  const host=mini|| (visible(desktop)?desktop:visible(mobile)?mobile:visible(quick)?quick:document.body);
  button.dataset.docked=String(host!==document.body);
  if(button.parentNode!==host){host.prepend(button);window.dispatchEvent(new Event('hbl-sync-mounted'));}
 }
 function schedule(){if(!scheduled){scheduled=true;requestAnimationFrame(render);}}
 window.addEventListener('hbl-work-sync-changed',render);
 window.addEventListener('hbl-sync-state',render);
 for(const name of ['resize','hbl-route-changed','hbl-cloud-status'])window.addEventListener(name,schedule);
 new MutationObserver(schedule).observe(root,{attributes:true,attributeFilter:['data-platform','data-dock','data-compact','data-mini-nav']});
 schedule();
})();
