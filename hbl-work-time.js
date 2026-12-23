/* Personal work time. Server timestamps are authoritative for the manual timer. */
((root)=>{
 'use strict';
 const activities=['preparation','grading','organization','conference'];
 const keys=['lesson','duty',...activities];
 const activityKind=value=>value==='supervision'||value==='duty'?'duty':value==='lesson'||activities.includes(value)?value:'organization';
 function totals(intervals,from,to){
  const starts=new Map(),ends=new Map();
  for(const {kind,start,end} of intervals){
   const left=Math.max(start,from),right=Math.min(end,to);
   if(!(left<right))continue;
   (starts.get(left)||starts.set(left,[]).get(left)).push(kind);
   (ends.get(right)||ends.set(right,[]).get(right)).push(kind);
  }
  const points=[...new Set([...starts.keys(),...ends.keys()])].sort((a,b)=>a-b);
  const active=Object.fromEntries(keys.map(key=>[key,0])),sum={...active};
  for(const [index,point] of points.entries()){
   for(const kind of starts.get(point)||[])active[kind]++;
   for(const kind of ends.get(point)||[])active[kind]--;
   const kind=keys.find(key=>active[key]>0);
   if(kind&&index+1<points.length)sum[kind]+=points[index+1]-point;
  }
  return sum;
 }
 function dayTotals(manual,scheduled,dayStart,dayEnd,activation,now){
  // Ob ein Planblock zählt, entscheidet sein Beginn, auch wenn er noch läuft.
  const automatic=scheduled.filter(interval=>interval.start>=activation);
  return totals([...manual,...automatic],Math.max(activation,dayStart),Math.min(now,dayEnd));
 }
 const priorities={manual:5,calendar:4,plan:3,simple:2,retro:1};
 const priority=item=>priorities[item.activity==='simple'?'simple':item.source];
 function resolve(intervals,from,to,smartFrom=from){
  if(!(from<to))return [];
  const starts=new Map(),ends=new Map();
  for(const item of intervals){
   if(!(item.start<to&&item.end>from&&item.start<item.end))continue;
   const start=Math.max(from,item.start),end=Math.min(to,item.end);
   (starts.get(start)||starts.set(start,[]).get(start)).push(item);
   (ends.get(end)||ends.set(end,[]).get(end)).push(item);
  }
  const boundaries=[...new Set([from,to,smartFrom,...starts.keys(),...ends.keys()])]
   .filter(point=>point>=from&&point<=to).sort((a,b)=>a-b);
  const segments=[],active=new Set();
  for(let index=0;index<boundaries.length-1;index++){
   const start=boundaries[index],end=boundaries[index+1];
   for(const item of ends.get(start)||[])active.delete(item);
   for(const item of starts.get(start)||[])active.add(item);
   const candidates=[...active];
   const byKind=(a,b)=>keys.indexOf(a.kind)-keys.indexOf(b.kind);
   candidates.sort((a,b)=>start<smartFrom?Number(a.source==='retro')-Number(b.source==='retro')||byKind(a,b):
    priority(b)-priority(a)||byKind(a,b)||a.start-b.start||a.id.localeCompare(b.id));
   const selected=candidates[0];
   if(!selected)continue;
   const last=segments.at(-1);
   if(last&&last.id===selected.id&&last.end===start)last.end=end;
   else segments.push({...selected,start,end});
  }
  return segments;
 }
 function applyExceptions(intervals,adjustments){
  const byId=new Map(adjustments.filter(item=>item.type!=='retro').map(item=>[item.id,item]));
  return intervals.flatMap(item=>{
   const exception=byId.get(item.id);
   if(exception?.type==='cancel')return [];
   const end=exception?.type==='stop'?Math.min(item.end,Date.parse(exception.end)):item.end;
   return end>item.start?[{...item,end}]:[];
  });
 }
 function activeAt(intervals,now,smartFrom){
  const segment=resolve(intervals,now,now+1,smartFrom)[0];
  return segment&&intervals.find(interval=>interval.id===segment.id);
 }
 const labels={lesson:'Unterricht',duty:'Aufsicht',preparation:'Vorbereitung',grading:'Korrektur',organization:'Organisation/Sonstiges',conference:'Konferenz/Fortbildung'};
 const deadline=record=>record?.confirmedAt?Date.parse(record.confirmedAt)+35*60000:Infinity;
 function recordedIntervals(record,now,exclude=null){
  const activation=Date.parse(record.activated);
  const session=item=>({...item,kind:activityKind(item.activity),source:'manual',start:Math.max(Date.parse(item.start),activation),end:Date.parse(item.end)});
  const manual=(record.sessions||[]).map(session);
  if(record.running)manual.push({...session(record.running),end:Math.min(now+1,deadline(record))});
  const adjustments=record.adjustments||[];
  const retro=adjustments.filter(item=>item.type==='retro'&&item.id!==exclude).map(item=>({
   ...item,kind:item.activity,source:'retro',start:Date.parse(item.start),end:Date.parse(item.end)
  }));
  const automatic=(record.automatic||[]).map(item=>({...item,start:Date.parse(item.start),end:Date.parse(item.end)}));
  const edits=record.edits||[],changed=new Set(edits.map(e=>e.id)),idle=new Set(record.idleStops||[]);
  const originals=[...manual,...retro,...applyExceptions(automatic,adjustments)].filter(e=>!changed.has(e.id));
  const replacements=edits.filter(e=>!e.removed).map(e=>({...e,edited:true,kind:activityKind(e.activity),start:Date.parse(e.start),end:Date.parse(e.end)}));
  return originals.concat(replacements).filter(e=>e.id!==exclude).map(e=>idle.has(e.id)?{...e,idleStop:true}:e);
 }
 root.HblWorkTimeModel={labels,totals,dayTotals,activityKind,resolve,applyExceptions,activeAt,recordedIntervals};
 if(typeof document==='undefined')return;

 const calendar=root.HblCalendarModel;
 const dateFormat=new Intl.DateTimeFormat('sv-SE',{timeZone:'Europe/Berlin',year:'numeric',month:'2-digit',day:'2-digit'});
 const wallClock=new Intl.DateTimeFormat('sv-SE',{timeZone:'Europe/Berlin',hour:'2-digit',minute:'2-digit',hourCycle:'h23'});
 const dayLabel=new Intl.DateTimeFormat('de-DE',{timeZone:'Europe/Berlin',weekday:'long',day:'numeric',month:'numeric'});
 const midnight=date=>calendar.berlinInstant(date,'00:00');
 const today=()=>dateFormat.format(new Date());
 const byId=id=>document.getElementById(id);
 const node=(tag,value)=>{const el=document.createElement(tag);el.textContent=value;return el;};
 const time=duration=>{
  const seconds=Math.max(0,Math.floor(duration/1000));
  return [Math.floor(seconds/3600),Math.floor(seconds/60)%60,seconds%60].map(n=>String(n).padStart(2,'0')).join(':');
 };
 const duration=value=>{
  if(value===0)return '–';
  const minutes=Math.round(value/60000);
  return minutes===0?'< 1 min':Math.floor(minutes/60)+' h '+minutes%60+' min';
 };
 let owner=null,state=null,clockOffset=0,issue='',pending=null,version=0;
 function account(){return root.hblCloudUser?.()?.id||null;}
 async function request(action,data={},range=calendar.monday(today())){
  const bounds={p_from:new Date(midnight(range)).toISOString(),p_to:new Date(midnight(calendar.add(range,7))).toISOString()};
  const result=await root.hblCloudClient.rpc('hbl_work_v5',{...bounds,p_action:action,p_data:data});
  if(result.error||!result.data?.now||!Array.isArray(result.data.sessions)){
   const code=result.error?.message||'';
   throw Error(code.includes('WORK_EDIT_CONFLICT')?'Der Datenstand hat sich geändert. Bitte abgleichen und erneut prüfen.':
    code.includes('WORK_OVERLAP')?'Eine inzwischen erfasste Tätigkeit überschneidet sich. Bitte erneut prüfen.':
    'Arbeitszeit konnte nicht synchronisiert werden. Bitte erneut versuchen.');
  }
  return result.data;
 }
 const serverNow=()=>Date.now()+clockOffset;
 let automaticCache=new Map(),currentActivity=null,showStarts=false;
 function automaticallyScheduled(first,last){
  const cacheKey=first+'/'+last;
  if(automaticCache.has(cacheKey))return automaticCache.get(cacheKey);
  const result=[];
  for(let date=first;date<=last;date=calendar.add(date,1)){
   result.push(...root.hblWorkSchedule(date).map(item=>({...item,source:'plan',
    start:calendar.berlinInstant(date,item.start),end:calendar.berlinInstant(date,item.end)})));
  }
  result.push(...(root.HblCalendar?.workOccurrences?.(first,last)||[]));
  if(automaticCache.size>=12)automaticCache.clear();
  automaticCache.set(cacheKey,result);
  return result;
 }
 function intervals(first,last,now,exclude=null,record=state){
  const activation=Date.parse(record?.activated);
  const policyStart=Date.parse(record?.smartFrom);
  const automatic=automaticallyScheduled(first,last).filter(item=>!(record.edits||[]).some(e=>e.id===item.id)&&item.start>=activation&&
   (item.source!=='calendar'||item.start>=policyStart));
  return [...recordedIntervals(record,now,exclude),...applyExceptions(automatic,record.adjustments||[])];
 }
 const simpleMode=()=>root.hblWorkTrackingMode?.()==='simple';
 function getActive(){
  if(!state?.activated)return null;
  if(state.running&&serverNow()<deadline(state)&&(simpleMode()||state.running.activity==='simple')){
   const session=state.running;
   return {...session,source:'manual',kind:activityKind(session.activity),start:Math.max(Date.parse(session.start),Date.parse(state.activated))};
  }
  const now=serverNow(),date=dateFormat.format(new Date(now));
  return activeAt(intervals(date,date,now),now,Date.parse(state.smartFrom));
 }
 function renderClock(){
  const clock=byId('hblWorkClock');
  if(!clock||simpleMode())return;
  const now=serverNow();
  let elapsed=0;
  if(currentActivity?.source==='manual'&&currentActivity.start>=Date.parse(state.smartFrom)){
   elapsed=now-currentActivity.start;
  }else if(currentActivity){
   const from=currentActivity.start,date=dateFormat.format(new Date(now));
   const first=calendar.add(date,-2);
   const recorded=intervals(first,date,now);
   elapsed=resolve(recorded,from,now,Date.parse(state.smartFrom))
    .filter(part=>part.id===currentActivity.id).reduce((total,part)=>total+part.end-part.start,0);
  }
  const value=currentActivity?time(elapsed):'';
  if(clock.textContent!==value)clock.textContent=value;
 }
 function accept(data){state=data;clockOffset=Date.parse(data.now)-Date.now();automaticCache.clear();issue='';}
 let lastPing=0,interaction=null;
 function confirmPresence(){
  const id=state?.running?.id;
  if(!id||pending||!navigator.onLine||owner!==account()||serverNow()>=deadline(state))return;
  lastPing=Date.now();interaction=null;
  void mutate('confirm',{id});
 }
 function presence(){
  let box=byId('hblPresence');
  const id=state?.running?.id,remaining=deadline(state)-serverNow();
  if(interaction&&interaction!==id)interaction=null;
  if(!id||owner!==account()||remaining>300000||remaining<=0||document.documentElement.dataset.access!=='ready'){
   if(box)box.remove();
   if(interaction&&remaining>0&&Date.now()-lastPing>=60000)confirmPresence();
   return;
  }
  if(!box){
   box=node('aside','');box.id='hblPresence';box.setAttribute('role','alert');
   const yes=node('button','Weiterarbeiten'),stop=node('button','Beenden');
   yes.onclick=confirmPresence;
   stop.onclick=()=>{if(state?.running&&owner===account())void mutate('stop',{id:state.running.id});};
   box.append(node('span',''),yes,stop);document.body.append(box);
  }
  const msg='Arbeitest du noch? Automatisches Ende um '+wallClock.format(new Date(deadline(state)))+' Uhr.'+(!navigator.onLine?' Offline – bitte verbinden.':issue);
  if(box.firstChild.textContent!==msg)box.firstChild.textContent=msg;
  for(const b of box.querySelectorAll('button'))b.disabled=!!pending||!navigator.onLine;
 }
 for(const type of ['pointerdown','keydown','input'])document.addEventListener(type,event=>{
  if(!event.isTrusted||event.repeat||document.hidden||!state?.running||event.target.closest?.('#hblGuide,[data-help],#hblPresence,#hblWorkStop,#hblWorkSimpleToggle,#hblWorkMenu')||deadline(state)-serverNow()<=300000)return;
  interaction=state.running.id;
  if(Date.now()-lastPing>=60000)confirmPresence();
 },true);
 function render(){
  presence();
  const starts=byId('hblWorkStarts'),running=byId('hblWorkRunning'),status=byId('hblWorkStatus');
  if(!starts)return;
  const current=getActive(),simple=simpleMode();
  if(currentActivity?.id!==current?.id)showStarts=false;
  currentActivity=current;
  const menu=byId('hblWorkMenu');
  if(simple&&menu.open)menu.close();
  byId('hblWorkIdle').hidden=simple||!!current;
  byId('hblWorkContext').hidden=simple||!current;
  byId('hblWorkMenuTitle').textContent=current&&!simple?labels[current.kind]:'Arbeit starten';
  starts.hidden=simple||!!current&&!showStarts;
  running.hidden=simple||!current;
  byId('hblWorkDetails').hidden=simple;
  byId('hblWorkSimple').hidden=!simple;
  const disabled=!!pending||!account()||!navigator.onLine;
  const switchButton=byId('hblWorkSimpleToggle');
  byId('hblWorkChoose').disabled=disabled||!state;
  switchButton.disabled=disabled||!state;
  switchButton.setAttribute('aria-checked',String(!!current&&simple));
  switchButton.firstElementChild.textContent=current&&simple?'Stopp':'▶ Arbeit starten';
  for(const button of starts.querySelectorAll('[data-work-start]'))button.disabled=disabled||!state;
  byId('hblWorkOverview').disabled=!!pending||!state?.activated;
  byId('hblWorkStop').disabled=disabled;
  byId('hblWorkRetro').disabled=disabled||!state;
  const cancel=byId('hblWorkCancel'),toggle=byId('hblWorkSwitch');
  cancel.hidden=current?.source!=='plan'||current.kind!=='lesson';
  cancel.disabled=disabled;
  toggle.hidden=!current;
  toggle.textContent=current?.source==='manual'?'Stoppen und wechseln':showStarts?'Auswahl schließen':'Tätigkeit wechseln';
  toggle.disabled=disabled;toggle.setAttribute('aria-expanded',String(showStarts));
  const hero=starts.closest('.hero');
  if(hero){
   if(current&&!simple)hero.dataset.workActivity=current.kind;
   else delete hero.dataset.workActivity;
  }

  if(current&&!simple){
   const activity=byId('hblWorkActivity'),kind=current.kind;
   activity.dataset.activity=kind;
   if(activity.textContent!==labels[kind])activity.textContent=labels[kind];
   const detail=current.course||current.title||'';
   const source=byId('hblWorkSource'),label=(current.source==='manual'?'Manuell':'Automatisch')+(detail?' · '+detail:'');
   if(source.textContent!==label)source.textContent=label;
  }
  root.hblSetDashboardWorkMode?.(simple?'':current?.kind||'',current,serverNow());
  status.textContent=issue||(blockedKey?'Arbeitszeitkonflikt · Bitte Kalender und Dashboard abgleichen.':'')||(!navigator.onLine?'Offline · Zeitstand zuletzt abgeglichen.':pending?'Arbeitszeit wird gespeichert …':'');
  renderClock();
 }
 let readingVersion=null;
 async function load(){
  const user=account();
  if(owner!==user){
   byId('hblWorkMenu')?.close();owner=user;state=null;issue='';projectionKey='';blockedKey='';retryAfter=0;version++;
   document.querySelector('.hbl-work-edit[open]')?.close();render();
  }
  if(!user||!root.hblCloudClient||document.documentElement.dataset.access!=='ready'||pending||!navigator.onLine)return;
  if(readingVersion===version)return;
  const attempt=++version,range=calendar.monday(today());
  readingVersion=attempt;
  try{
   const data=await request('read',{},range);
   if(attempt!==version||account()!==user)return;
   accept(data);render();void project();
  }catch(error){if(attempt===version){issue=error.message;render();}}
  finally{if(readingVersion===attempt)readingVersion=null;}
 }
 function change(activity=null){
  if(activity)return mutate('start',{id:crypto.randomUUID(),activity});
  const current=getActive();
  if(!current)return;
  if(current.source==='manual')return mutate('stop',{id:current.id});
  return adjust('stop_auto',current);
 }
 function toggleSimple(){
  if(!getActive())return mutate('start_simple',{id:crypto.randomUUID()});
  const now=serverNow(),date=dateFormat.format(new Date(now));
  const occurrences=intervals(date,date,now)
   .filter(item=>(item.source==='plan'||item.source==='calendar')&&item.start<=now&&now<item.end)
   .map(item=>({id:item.id,activity:item.kind,start:new Date(item.start).toISOString(),end:new Date(item.end).toISOString()}));
  return mutate('stop_simple',{occurrences});
 }
 function adjust(action,item){
  return mutate(action,{id:item.id,activity:item.kind,
   start:new Date(item.start).toISOString(),end:new Date(item.end).toISOString()});
 }
 function mutate(action,data,range){
  if(pending||!state||!account()||!navigator.onLine)return;
  const user=account(),requestedWeek=range||calendar.monday(today());
  issue='';
  version++;
  pending=(async()=>{
   try{
    const result=await request(action,data,requestedWeek);
    if(account()!==user)return false;
    accept(result);
    if(action!=='confirm'){
     root.HblActions?.pulse?.(16);
     const messages={start:'Arbeitszeit gestartet',start_simple:'Arbeitszeit gestartet',stop:'Arbeitszeit beendet',stop_simple:'Arbeitszeit beendet',
      stop_auto:'Tätigkeit beendet',cancel_auto:'Ausfall gespeichert',save_retro:'Arbeitszeit nachgetragen',correct:'Arbeitszeit korrigiert',
      remove:'Arbeitszeit entfernt',restore:'Arbeitszeit wiederhergestellt',undo_auto:'Änderung rückgängig gemacht'};
     root.HblActions?.notify?.(messages[action]);
    }
    return true;
   }catch(error){if(account()===user)issue=error.message;return false;}
   finally{pending=null;render();root.dispatchEvent(new Event('hbl-work-history-changed'));}
  })();
  render();
  return pending;
 }
 async function history(first,until){
  const result=await root.hblCloudClient.rpc('hbl_work_v5',{p_action:'history',p_data:{},
   p_from:new Date(midnight(first)).toISOString(),p_to:new Date(midnight(until)).toISOString()
  });
  if(result.error||!result.data?.now)throw Error('Arbeitszeitverlauf konnte nicht geladen werden. Bitte erneut versuchen.');
  return result.data;
 }
 let projectionRequested=false;
 let projectionKey='',projectionPending=false,blockedKey='',retryAfter=0;
 function notifyProjection(){
  root.dispatchEvent(new Event('hbl-work-sync-changed'));
 }
 root.hblWorkSyncConflict=()=>!!blockedKey&&owner===account();
 async function project(followUp=false){
  const user=account(),snapshot=root.hblWorkSnapshotRevision?.(),revision=root.HblCalendar?.workRevision?.();
  if(projectionPending){projectionRequested=true;return;}
  if(!state?.activated||!user||owner!==user||snapshot==null||revision==null||root.hblScheduleWriting||!navigator.onLine)return;
  const now=serverNow(),date=dateFormat.format(new Date(now)),until=calendar.add(date,90);
  const key=[user,date,snapshot,revision].join('|');
  if(key===projectionKey||key===blockedKey||Date.now()<retryAfter)return;
  projectionPending=true;
  try{
   const planned=[];
   for(let day=date;day<until;day=calendar.add(day,1)){
    planned.push(...root.hblWorkSchedule(day,true).map(item=>({...item,source:'plan',
     start:calendar.berlinInstant(day,item.start),end:calendar.berlinInstant(day,item.end)})));
   }
   planned.push(...(root.HblCalendar?.workOccurrences?.(date,calendar.add(until,-1))||[]));
   const candidates=planned.filter(item=>item.start>now&&item.start<midnight(until)).map(({id,source,kind,start,end,block})=>({
    id,source,kind,block,start_at:new Date(start).toISOString(),end_at:new Date(end).toISOString()
   }));
   const result=await root.hblCloudClient.rpc('hbl_work_project_v2',{
    p_snapshot:snapshot,p_calendar:revision,p_until:new Date(midnight(until)).toISOString(),p_intervals:candidates
   });
   if(account()!==user)return;
   if(result.error){
    if(result.error.code==='PT409'||result.error.message?.includes('WORK_EDIT_CONFLICT')){
     blockedKey=key;
     notifyProjection();
     render();
     const refresh=[root.hblCheckWorkSnapshot?.()];
     if(!document.querySelector('.personal-calendar-dialog[open]'))refresh.push(root.HblCalendar?.refreshWork());
     await Promise.allSettled(refresh);
     projectionRequested=true;
    }else retryAfter=Date.now()+60000;
    return;
   }
   if(blockedKey){blockedKey='';notifyProjection();render();}
   projectionKey=key;
   root.dispatchEvent(new Event('hbl-work-history-changed'));
  }catch(_){
   if(account()===user)retryAfter=Date.now()+60000;
  }finally{
   projectionPending=false;
   // Refresh events can arrive while a previous revision is still being projected.
   // Fold them into one check. The revision key prevents repeats for unchanged data.
   if(projectionRequested){projectionRequested=false;if(!followUp)void project(true);}
  }
 }
 function formatInstant(value){
  const instant=new Date(value);
  return dayLabel.format(instant)+' · '+wallClock.format(instant);
 }
 function renderAdjustments(dialog,record,from,to){
  const list=dialog.querySelector('[data-work-adjustments]');
  if(!list)return;
  const edits=record.edits||[];
  const records=(record.adjustments||[]).filter(item=>!edits.some(e=>e.id===item.id)&&Date.parse(item.start)<to&&Date.parse(item.end)>=from);
  for(const e of edits){
   if(!e.removed&&e.source==='retro'&&Date.parse(e.start)<to&&Date.parse(e.end)>from)records.push({...e,type:'retro',edited:true});
   records.push({...e,type:'edit'});
  }
  list.replaceChildren(...records.map(item=>{
   const row=node('div',''),description=node('span',formatInstant(item.start)+' · '+(simpleMode()?'Arbeitszeit':labels[activityKind(item.activity)])+
    (item.type==='edit'?(item.removed?' · Gelöscht':' · Korrigiert'):item.type==='stop'?' · Gestoppt':item.type==='cancel'?' · Ausgefallen':' · Nachtrag bis '+wallClock.format(new Date(item.end))));
   const action=node('button',item.type==='retro'?'Bearbeiten':'Rückgängig');
   action.type='button';
   action.onclick=()=>item.type==='retro'?openRetro(item):void mutate(item.type==='edit'?'restore':'undo_auto',{id:item.id,revision:item.revision});
   row.dataset.workAdjustment=item.type;row.append(description,action);return row;
  }));
 }
 function dialogForm(title){
  const dialog=node('dialog',''),form=node('form',''),heading=node('h2',title),status=node('p','');
  dialog.className='grade-dialog hbl-work-edit';
  dialog.setAttribute('aria-label',title);
  status.setAttribute('role','status');
  form.append(heading);dialog.append(form);
  dialog.addEventListener('close',()=>dialog.remove(),{once:true});
  const field=(label,type,value='',choices=null)=>{
   const wrapper=node('label',label),input=node(choices?'select':'input','');
   if(choices)for(const [key,caption] of choices){const option=node('option',caption);option.value=key;input.append(option);}
   else input.type=type;
   input.value=value;wrapper.append(input);form.append(wrapper);return input;
  };
  const show=(caption)=>{
   const actions=node('div',''),submit=node('button',caption),cancel=node('button','Abbrechen');
   actions.className='grade-actions';submit.type='submit';cancel.type='button';cancel.onclick=()=>dialog.close();
   actions.append(submit,cancel);form.append(status,actions);document.body.append(dialog);dialog.showModal();
   return {submit,actions};
  };
  return {dialog,form,status,field,show};
 }
 function openRetro(entry=null,selectedDate=null){
  const ui=dialogForm(entry?'Arbeitszeit bearbeiten':'Arbeitszeit nachtragen');
  const initial=entry?new Date(entry.start):new Date(serverNow());
  const activity=ui.field('Aktivität','',entry?(entry.kind||activityKind(entry.activity)):'lesson',keys.map(key=>[key,labels[key]]));
  const date=ui.field('Datum','date',entry?dateFormat.format(initial):selectedDate||dateFormat.format(initial));date.name='date';date.required=true;date.max=today();
  const block=ui.field('Unterrichtsblock','','',[['','Uhrzeiten frei eingeben'],...(root.hblWorkBlocks?.()||[]).map(b=>[b.n,String(b.n)+'. Block · '+b.start+'–'+b.end])]);
  const start=ui.field('Beginn','time',entry?wallClock.format(initial):'');
  const end=ui.field('Ende','time',entry?wallClock.format(new Date(entry.end)):'');
  start.name='start';end.name='end';start.required=end.required=true;
  const note=ui.field('Notiz (optional)','text',entry?.note||'');note.name='note';note.maxLength=500;
  const course=entry?ui.field('Kurs (optional)','text',entry.course||''):null;
  if(course)course.maxLength=160;
  const finishDate=entry?ui.field('Enddatum','date',dateFormat.format(new Date(entry.end))):null;
  if(finishDate){
   finishDate.required=true;finishDate.max=today();
   date.onchange=()=>{if(dateFormat.format(initial)===dateFormat.format(new Date(entry.end)))finishDate.value=date.value;};
  }
  activity.parentElement.hidden=simpleMode();
  const toggleCourse=()=>{block.parentElement.hidden=simpleMode()||activity.value!=='lesson';};
  activity.onchange=toggleCourse;toggleCourse();
  block.onchange=()=>{
   const selected=root.hblWorkBlocks?.().find(item=>String(item.n)===block.value);
   if(selected){start.value=selected.start;end.value=selected.end;}
  };
  for(const input of [start,end])input.oninput=()=>{block.value='';};
  const {submit,actions}=ui.show('Speichern');
  const fixedId=entry?.id||'retro|'+crypto.randomUUID(),user=account();
  if(entry){
   const remove=node('button','Löschen');remove.type='button';
   remove.onclick=async()=>{
    if(user!==account()||!confirm('Diesen Arbeitszeiteintrag löschen? Du kannst ihn später wiederherstellen.'))return;
    remove.disabled=true;
    if(await mutate('remove',{id:entry.id,revision:entry.edited?entry.revision:null}))ui.dialog.close();
    else{ui.status.textContent=issue||'Bitte zuerst synchronisieren.';remove.disabled=false;}
   };
   actions.append(remove);
  }
  ui.form.onsubmit=async event=>{
   event.preventDefault();
   if(submit.disabled)return;
   if(user!==account())return;
   const draft={date:date.value,start:start.value,end:end.value,activity:activity.value,note:note.value,finish:finishDate?.value||date.value,course:course?.value||''};
   if(!calendar.validDate(draft.date)||!draft.start||!draft.end){ui.status.textContent='Bitte Datum, Beginn und Ende eingeben.';return;}
   const instant=(day,value,old)=>old&&dateFormat.format(new Date(old))===day&&wallClock.format(new Date(old))===value?+new Date(old):calendar.berlinInstant(day,value);
   const from=instant(draft.date,draft.start,entry?.start),to=instant(draft.finish,draft.end,entry?.end);
   if(!(from<to)||to>serverNow()||
    wallClock.format(new Date(from))!==draft.start||wallClock.format(new Date(to))!==draft.end){
    ui.status.textContent='Wähle einen gültigen, bereits abgeschlossenen Zeitraum.';return;
   }
   submit.disabled=true;
   try{
    const snapshotRev=root.hblWorkSnapshotRevision?.(),calendarRev=root.HblCalendar?.workRevision?.();
    if(snapshotRev==null||calendarRev==null)throw Error('Bitte Stundenplan und Kalender zuerst synchronisieren.');
    const record=await history(draft.date,calendar.add(draft.finish,1));
    if(account()!==user||!ui.dialog.open)return;
    if([date.value,start.value,end.value,activity.value,note.value,finishDate?.value||date.value,course?.value||''].join('|')!==Object.values(draft).join('|'))
     throw Error('Die Eingaben wurden geändert. Bitte erneut prüfen.');
    const parts=resolve(recordedIntervals(record,Date.parse(record.now),fixedId),from,to,Date.parse(record.smartFrom));
    const used=parts.reduce((total,part)=>total+part.end-part.start,0);
    if(!entry&&used>=to-from)throw Error('Dieser Zeitraum ist bereits vollständig erfasst. Bitte ändere den Zeitraum.');
    if(entry&&used&&!confirm('Überschneidung von '+duration(used)+'. Die gemeinsame Zeit wird nur einmal gezählt. Trotzdem speichern?'))return;
    if(!entry&&used&&!confirm('Bereits erfasst: '+parts.map(part=>labels[part.kind]).filter((label,index,list)=>list.indexOf(label)===index).join(', ')+
     ' ('+duration(used)+'). Der Nachtrag ergänzt nur '+duration(to-from-used)+'. So speichern?'))return;
    if(await mutate(entry?'correct':'save_retro',{id:fixedId,revision:entry?.edited?entry.revision:null,start:new Date(from).toISOString(),end:new Date(to).toISOString(),
     activity:entry&&(simpleMode()||draft.activity===activityKind(entry.activity))&&entry.activity==='simple'?'simple':draft.activity,note:draft.note,course:draft.course,
     snapshot_revision:snapshotRev,calendar_revision:calendarRev,overlap_confirmed:!!used}))ui.dialog.close();
    else ui.status.textContent=issue||'Bitte zuerst synchronisieren.';
   }catch(error){ui.status.textContent=error.message;}
   finally{submit.disabled=false;}
  };
 }
 function mount(){
  const stop=byId('hblWorkStop');
  if(!stop||stop.onclick)return;
  const menu=byId('hblWorkMenu');
  const choose=()=>{showStarts=false;render();menu.showModal();};
  byId('hblWorkChoose').onclick=byId('hblWorkOptions').onclick=choose;
  menu.querySelector('.work-menu-head button').onclick=()=>menu.close();
  menu.onclose=()=>{showStarts=false;render();};
  stop.onclick=()=>change();
  byId('hblWorkSimpleToggle').onclick=toggleSimple;
  for(const button of byId('hblWorkStarts').querySelectorAll('[data-work-start]'))
   button.onclick=()=>{menu.close();void change(button.dataset.workStart);};
  byId('hblWorkRetro').onclick=()=>{menu.close();openRetro();};
  byId('hblWorkSwitch').onclick=async()=>{
   const current=getActive();
   if(current?.source==='manual'){
    if(!await change()){menu.close();return;}
    if(!menu.open)return;
    showStarts=!!getActive();
   }else showStarts=!showStarts;
   render();
  };
  byId('hblWorkCancel').onclick=()=>{
   const current=getActive();
   if(current?.kind==='lesson'&&current.source==='plan'&&confirm('Diesen Unterrichtsblock als ausgefallen markieren?')){menu.close();void adjust('cancel_auto',current);}
  };
  byId('hblWorkOverview').onclick=()=>{menu.close();root.hblNavigate('?arbeitszeit');};
  render();
 }
 root.hblMiniWork=()=>{
  if(!state?.activated||owner!==account())return '';
  const now=serverNow(),day=dateFormat.format(new Date(now));
  const parts=resolve(intervals(day,day,now),midnight(day),now,Date.parse(state.smartFrom));
  const minutes=Math.floor(parts.reduce((sum,p)=>sum+p.end-p.start,0)/60000);
  return 'Heute · '+Math.floor(minutes/60)+' h '+(minutes%60)+' min';
 };
 root.HblWorkHistory={
  account:()=>document.documentElement.dataset.access==='ready'?account():null,
  history,openRetro,renderAdjustments,duration,error:()=>issue,ready:()=>!!state?.activated,
  cancelLesson:item=>confirm('Diesen Unterrichtsblock als ausgefallen markieren?')&&adjust('cancel_auto',item)
 };
 root.hblWorkBeforeLogout=async()=>{
  if(pending)await pending;
  if(!account())return;
  const current=await request('read');
  if(current.running){accept(await request('stop',{id:current.running.id}));render();}
 };
 root.addEventListener('hbl-cloud-status',()=>{mount();void load();});
 root.addEventListener('hbl-sync-state',()=>{void project();});
 root.addEventListener('hbl-route-changed',()=>{mount();render();});
 for(const event of ['hbl-calendar-sources-changed','hbl-work-calendar-changed','hbl-work-plan-changed','hbl-work-mode-changed'])
  root.addEventListener(event,()=>{automaticCache.clear();render();void project();});
 root.addEventListener('online',()=>{render();void load();});
 root.addEventListener('offline',render);
 document.addEventListener('visibilitychange',()=>{if(!document.hidden)void load();});
 setInterval(()=>{if(!document.hidden){
  presence();
  if(getActive()?.id!==currentActivity?.id)render();
  else{renderClock();root.hblSetDashboardWorkMode?.(simpleMode()?'':currentActivity?.kind||'',currentActivity,serverNow());}
 }},1000);
 setInterval(()=>{if(!document.hidden)void load();},60000);
})(typeof window==='undefined'?globalThis:window);
