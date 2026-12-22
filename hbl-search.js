/* Persönliche Suche. Nur die bereits geladenen Quellen des aktiven Kontos. */
(()=>{
'use strict';
const normalize=value=>String(value??'').toLowerCase().normalize('NFD')
 .replace(/\p{M}/gu,'').replace(/ß/g,'ss').replace(/\s+/g,' ').trim();
function match(rows,query){
 const q=normalize(query);
 if(!q)return [];
 const words=q.split(' '),hits=[];
 for(const row of rows){
  const fields=[row.title,row.detail,...row.fields].filter(Boolean).map(normalize);
  const joined=fields.join(' ');
  if(!words.every(w=>w.length===1&&words.length>1?(' '+joined).includes(' '+w):joined.includes(w)))continue;
  const rank=fields.includes(q)?0:words.every(w=>(' '+joined).includes(' '+w))?1:2;
  hits.push({...row,rank});
 }
 return hits.sort((a,b)=>a.rank-b.rank||a.priority-b.priority);
}
if(typeof document==='undefined'){globalThis.HblSearch={match};return;}
const groups=[
 ['Kurse','mitarbeit'],['Schülerliste','account'],['Aufgaben & Korrekturen','aufgaben'],
 ['Kalender','kalender'],['Notizen & Protokolle','notebook'],['Links','links']
];
const account=()=>document.documentElement.dataset.access==='ready'&&window.hblCloudUser?.()?.id;
const date=value=>value?.split('-').reverse().join('.')||'';
let dates;
function sources(fresh=false){
 const rows=[],missing=[];
 function add(group,id,title,detail,fields,open,priority=2){
  rows.push({group,key:JSON.stringify([group,id]),title,detail,fields,open,priority});
 }
 const current=window.HblMini?.lesson()?.id;
 for(const c of PARTICIPATION_COURSES){
  const meta=prepDone.__coursesV1?.courses?.[c.id];
  if(c.archived||meta?.archived)continue;
  const priority=c.id===current?0:meta?.favorite?1:2;
  const fields=[c.short,c.group,c.subject,meta?.subject,meta?.group,c.label];
  const course=()=>hblNavigate('?kurs='+encodeURIComponent(c.id));
  add(0,c.id,c.label,c.group||'',fields,course,priority);
  const students=prepDone.__participation?.classes?.[c.id]?.students||[];
  students.forEach((s,i)=>{
   const nr=HblClassRosters.numberOf(s,i);
   add(1,[c.id,s.id],s.name||s.alias||'Nr. '+nr,c.label+' · Nr. '+nr,[...fields,s.alias,String(nr)],
    ()=>{if(course())HblCoursePage.studentProfile(s.id);},priority);
  });
 }
 for(const t of getTasks()){
  if(!t?.id)continue;
  add(2,t.id,t.title,[t.course,date(t.due),t.done?'Erledigt':'Offen'].filter(Boolean).join(' · '),[t.course,t.due],()=>{
   if(t.done)return HblCalendar.showCompleted(t);
   if(!HblMini.open('aufgaben'))hblNavigate('./');
   const tile=hblTileById('aufgaben');
   if(tile?.hidden)tile.hidden=false;
   if(tile?.classList.contains('tile-collapsed'))hblSetTileFold(tile,false,false);
   editTask(t.id);
   requestAnimationFrame(()=>document.getElementById('taskForm')?.scrollIntoView({block:'center'}));
  });
 }
 const calendar=dates=window.HblCalendar?.searchDates(fresh?null:dates);
 if(!calendar?.available)missing.push('Kalender');
 for(const e of calendar?.entries||[]){
  const period=date(e.start)+(e.end===e.start?'':' – '+date(e.end));
  add(3,e.id,e.title,[period,e.time,e.place].filter(Boolean).join(' · '),[e.place,e.start,e.end,date(e.start)],e.open);
 }
 if(hblFeatureEnabled('notes')){
  const notes=window.HblNotes?.searchTitles();
  if(!notes)missing.push('Notizen');
  for(const n of notes||[]){
   if(!navigator.onLine&&!n.local){if(!missing.includes('Notizen'))missing.push('Notizen');continue;}
   add(4,n.id,n.title||'Ohne Titel',n.protocol?'Protokoll':'Notiz',[],()=>HblNotes.openById(n.id));
  }
 }
 for(const l of window.hblSearchLinks?.()||[]){
  if(/^https?:\/\//i.test(l.url))add(5,[l.category,l.url,l.title],l.title,l.category,[],()=>window.open(l.url,'_blank','noopener,noreferrer'));
 }
 return {rows,missing};
}
const dialog=document.createElement('dialog');
dialog.id='hblSearch';
dialog.setAttribute('aria-label','In HBL suchen');
dialog.innerHTML='<header><input type="search" aria-label="In HBL suchen" placeholder="In HBL suchen …" autocomplete="off" spellcheck="false" autofocus><button type="button">Schließen</button></header><small role="status"></small><div class="hits"></div>';
document.body.append(dialog);
const input=dialog.querySelector('input'),status=dialog.querySelector('small'),list=dialog.querySelector('.hits');
let owner,focus,y,timer,refresh,after,signature;
const expanded=new Set();
function reset(){
 clearTimeout(timer);clearInterval(refresh);
 dates=null;owner=null;input.value='';signature=null;expanded.clear();list.replaceChildren();status.textContent='';
 window.visualViewport?.removeEventListener('resize',fitKeyboard);
 dialog.close();
 if(focus?.isConnected)focus.focus({preventScroll:true});
 focus=null;window.scrollTo({top:y,behavior:'instant'});
}
function close(next){
 if(!dialog.open)return;
 after=next||(()=>{});
 reset();
 if(history.state?.hblSearch)history.back();
 else finish();
}
function finish(){const action=after;after=null;action?.();}
window.addEventListener('popstate',event=>{
 if(dialog.open||after||history.state?.hblSearch){
  event.stopImmediatePropagation();
  if(dialog.open)reset();
  finish();
 }
},true);
function choose(row){
 const id=owner;
 const launch=()=>{
  if(!id||account()!==id)return;
  const live=sources(true).rows.find(x=>x.key===row.key);
  dates=null;
  if(live&&live.title===row.title&&live.detail===row.detail)live.open();
 };
 if(!id||account()!==id)return close();
 const live=sources(true).rows.find(x=>x.key===row.key);
 if(!live||live.title!==row.title||live.detail!==row.detail){
  render();status.textContent='Eintrag verändert oder nicht mehr verfügbar. Bitte erneut auswählen.';return;
 }
 if(row.group===2){
  const form=document.getElementById('taskForm')||hblViewCache.get('home')?.querySelector('#taskForm');
  const task=getTasks().find(t=>JSON.stringify([2,t.id])===row.key);
  if(task&&!task.done&&form&&!form.hidden&&editingTaskId!==task.id){
   status.textContent='Bitte zuerst über + Neu den Aufgabenentwurf fortsetzen und speichern oder abbrechen.';
   return;
  }
 }
 if(row.group===5){live.open();close();return;}
 close(launch);
}
function node(tag,text){const el=document.createElement(tag);el.textContent=text;return el;}
function render(){
 if(!dialog.open)return;
 if(account()!==owner)return close();
 if(!input.value.trim()){
  status.textContent='Suche nach Kurs, Name, Aufgabe, Termin, Notiz oder Link.';
  list.replaceChildren();signature=null;return;
 }
 const {rows,missing}=sources(),hits=match(rows,input.value);
 const hint=(navigator.onLine?'':'Offline · ')+(hits.length?hits.length+' Treffer':'Keine Treffer')+
  ' · Kalender −90 bis +180 Tage'+(missing.length?' · Unvollständig: '+missing.join(', '):'');
 const stamp=JSON.stringify([hint,...hits.map(h=>[h.key,h.title,h.detail])]);
 if(signature===stamp)return;
 signature=stamp;status.textContent=hint;
 const fragment=document.createDocumentFragment();
 for(const group of new Set(hits.map(h=>h.group))){
  const entries=hits.filter(h=>h.group===group),[name,icon]=groups[group];
  const heading=node('h3',name+' · '+entries.length);heading.prepend(hblNavIcon(icon));fragment.append(heading);
  for(const row of entries.slice(0,expanded.has(group)?undefined:3)){
   const button=node('button','');button.type='button';
   button.append(node('strong',row.title),node('small',row.detail));
   button.onclick=()=>choose(row);fragment.append(button);
  }
  if(entries.length>3&&!expanded.has(group)){
   const more=node('button','Alle '+entries.length+' anzeigen');
   more.className='more';more.onclick=()=>{
    const index=[...list.querySelectorAll('button')].indexOf(more);
    expanded.add(group);signature=null;render();list.querySelectorAll('button')[index]?.focus();
   };fragment.append(more);
  }
 }
 list.replaceChildren(fragment);
}
function fitKeyboard(){
 const viewport=window.visualViewport;
 if(!viewport||!dialog.open)return;
 dialog.style.setProperty('--search-height',Math.floor(viewport.height*.92)+'px');
 dialog.style.setProperty('--search-inset',Math.max(0,innerHeight-viewport.height-viewport.offsetTop)+'px');
}
function open(){
 if(after||!account()||document.querySelector('dialog[open],.hbl-plan-overlay:not([hidden])'))return;
 focus=document.activeElement;y=scrollY;owner=account();
 history.pushState({hblSearch:true},'',location.href);
 dialog.showModal();input.focus();fitKeyboard();render();
 window.visualViewport?.addEventListener('resize',fitKeyboard);
 refresh=setInterval(()=>{if(!document.hidden)render();},3000);
}
function check(){if(dialog.open&&account()!==owner)close();}
new MutationObserver(check).observe(document.documentElement,{attributes:true,attributeFilter:['data-access']});
window.addEventListener('hbl-cloud-status',check);
window.addEventListener('hbl-calendar-sources-changed',()=>{dates=null;if(dialog.open)render();});
input.oninput=()=>{
 clearTimeout(timer);expanded.clear();list.replaceChildren();signature=null;list.scrollTop=0;
 timer=setTimeout(render,70);
};
dialog.querySelector('header button').onclick=()=>close();
dialog.oncancel=e=>{e.preventDefault();close();};
dialog.onkeydown=e=>{
 if(e.isComposing)return;
 if(e.key==='Enter'&&e.target===input){
  e.preventDefault();render();list.querySelector('button')?.click();return;
 }
 if(!['ArrowUp','ArrowDown'].includes(e.key))return;
 e.preventDefault();render();
 const targets=[input,...list.querySelectorAll('button')];
 targets[(targets.indexOf(e.target)+(e.key==='ArrowDown'?1:-1)+targets.length)%targets.length].focus();
};
window.addEventListener('keydown',e=>{
 if((e.ctrlKey||e.metaKey)&&e.key.toLowerCase()==='k'&&account()){
  e.preventDefault();open();
 }
});
window.HblSearch={open};
})();
