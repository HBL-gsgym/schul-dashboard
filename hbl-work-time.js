/* Personal work time. Server timestamps are authoritative for the manual timer. */
((root)=>{
 'use strict';
 const activities=['preparation','grading','organization','conference'];
 const keys=['lesson','duty',...activities];
 const activityKind=value=>value==='supervision'?'duty':value==='lesson'||activities.includes(value)?value:'organization';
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
 const priorities={manual:4,calendar:3,plan:2,retro:1};
 function resolve(intervals,from,to,smartFrom=from){
  const candidates=intervals.filter(item=>item.start<to&&item.end>from);
  const boundaries=[...new Set([from,to,smartFrom,...candidates.flatMap(item=>[item.start,item.end])])]
   .filter(point=>point>=from&&point<=to).sort((a,b)=>a-b);
  const segments=[];
  for(let index=0;index<boundaries.length-1;index++){
   const start=boundaries[index],end=boundaries[index+1];
   const active=candidates.filter(item=>item.start<=start&&item.end>start);
   const byKind=(a,b)=>keys.indexOf(a.kind)-keys.indexOf(b.kind);
   active.sort((a,b)=>start<smartFrom?Number(a.source==='retro')-Number(b.source==='retro')||byKind(a,b):
    priorities[b.source]-priorities[a.source]||byKind(a,b)||a.start-b.start||a.id.localeCompare(b.id));
   const selected=active[0];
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
 root.HblWorkTimeModel={labels,totals,dayTotals,activityKind,resolve,applyExceptions,activeAt};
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
 const sum=row=>keys.reduce((result,key)=>result+row[key],0);
 let owner=null,state=null,week=null,clockOffset=0,issue='',pending=null,version=0;
 function account(){return root.hblCloudUser?.()?.id||null;}
 async function request(action,data={},range=week||calendar.monday(today())){
  const result=await root.hblCloudClient.rpc('hbl_work_time_action_v4',{
   p_action:action,p_data:data,p_from:new Date(midnight(range)).toISOString(),
   p_to:new Date(midnight(calendar.add(range,7))).toISOString()
  });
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
  const adjustments=record?.adjustments||[];
  const session=item=>({...item,kind:activityKind(item.activity),source:'manual',start:Date.parse(item.start),end:Date.parse(item.end)});
  const manual=(record?.sessions||[]).map(session).map(item=>({...item,start:Math.max(item.start,activation)}));
  if(record?.running)manual.push({...session(record.running),start:Math.max(Date.parse(record.running.start),activation),end:now+1});
  const retro=adjustments.filter(item=>item.type==='retro'&&item.id!==exclude).map(item=>({
   ...item,kind:item.activity,source:'retro',start:Date.parse(item.start),end:Date.parse(item.end)
  }));
  const policyStart=Date.parse(record?.smartFrom);
  const automatic=automaticallyScheduled(first,last).filter(item=>item.start>=activation&&
   (item.source!=='calendar'||item.start>=policyStart));
  return [...manual,...retro,...applyExceptions(automatic,adjustments)];
 }
 function getActive(){
  if(!state?.activated)return null;
  const now=serverNow(),date=dateFormat.format(new Date(now));
  return activeAt(intervals(date,date,now),now,Date.parse(state.smartFrom));
 }
 function renderClock(){
  const clock=byId('hblWorkClock');
  if(!clock)return;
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
 function render(){
  const starts=byId('hblWorkStarts'),running=byId('hblWorkRunning'),status=byId('hblWorkStatus');
  if(!starts)return;
  const current=getActive();
  if(currentActivity?.id!==current?.id)showStarts=false;
  currentActivity=current;
  starts.hidden=!!current&&!showStarts;
  running.hidden=!current;
  const disabled=!!pending||!account()||!navigator.onLine;
  for(const button of starts.querySelectorAll('[data-work-start]'))button.disabled=disabled||!state;
  byId('hblWorkOverview').disabled=!!pending||!state?.activated;
  byId('hblWorkStop').disabled=disabled;
  byId('hblWorkRetro').disabled=disabled||!state;
  const cancel=byId('hblWorkCancel'),toggle=byId('hblWorkSwitch');
  cancel.hidden=current?.source!=='plan'||current.kind!=='lesson';
  cancel.disabled=disabled;
  toggle.hidden=!current||current.source==='manual';
  toggle.disabled=disabled;toggle.setAttribute('aria-expanded',String(showStarts));
  const hero=starts.closest('.hero');
  if(hero){
   if(current)hero.dataset.workActivity=current.kind;
   else delete hero.dataset.workActivity;
  }

  if(current){
   const activity=byId('hblWorkActivity'),kind=current.kind;
   activity.dataset.activity=kind;
   if(activity.textContent!==labels[kind])activity.textContent=labels[kind];
   const detail=current.course||current.title||'';
   const source=byId('hblWorkSource'),label=(current.source==='manual'?'Manuell':'Automatisch')+(detail?' · '+detail:'');
   if(source.textContent!==label)source.textContent=label;
  }
  root.hblSetDashboardWorkMode?.(current?.kind||'');
  status.textContent=issue||(!navigator.onLine?'Offline · Zeitstand zuletzt abgeglichen.':pending?'Arbeitszeit wird gespeichert …':'');
  const dialogStatus=byId('hblWorkDialog')?.querySelector('[data-overview-status]');
  if(dialogStatus)dialogStatus.textContent=status.textContent;
  renderClock();
 }
 async function load(){
  const user=account();
  if(owner!==user){
   owner=user;state=null;issue='';week=null;version++;
   byId('hblWorkDialog')?.close();render();
  }
  if(!user||!root.hblCloudClient||document.documentElement.dataset.access!=='ready'||pending||!navigator.onLine)return;
  const attempt=++version,range=week||calendar.monday(today());
  try{
   const data=await request('read',{},range);
   if(attempt!==version||account()!==user)return;
   accept(data);render();renderOverview();
  }catch(error){if(attempt===version){issue=error.message;render();}}
 }
 function change(activity=null){
  if(activity)return mutate('start',{id:crypto.randomUUID(),activity});
  const current=getActive();
  if(!current)return;
  if(current.source==='manual')return mutate('stop',{id:current.id});
  return adjust('stop_auto',current);
 }
 function adjust(action,item){
  return mutate(action,{id:item.id,activity:item.kind,
   start:new Date(item.start).toISOString(),end:new Date(item.end).toISOString()});
 }
 function mutate(action,data,range){
  if(pending||!state||!account()||!navigator.onLine)return;
  const user=account(),requestedWeek=range||week||calendar.monday(today());
  issue='';
  version++;
  pending=(async()=>{
   try{
    const result=await request(action,data,requestedWeek);
    if(account()!==user)return false;
    accept(result);return true;
   }catch(error){if(account()===user)issue=error.message;return false;}
   finally{pending=null;render();if(week&&week!==requestedWeek)void load();else renderOverview();}
  })();
  render();
  return pending;
 }
 function renderOverview(){
  const dialog=byId('hblWorkDialog');
  if(!dialog?.open||!state?.activated||!week)return;
  const end=calendar.add(week,6),now=serverNow();
  dialog.querySelector('[data-week-label]').textContent=dayLabel.format(midnight(week))+' – '+dayLabel.format(midnight(end));
  dialog.querySelector('[data-next]').disabled=end>=today();
  dialog.querySelector('[data-prev]').disabled=false;
  const recorded=intervals(week,end,now);
  const rows=Array.from({length:7},(_,index)=>{
   const date=calendar.add(week,index);
   const parts=resolve(recorded,midnight(date),Math.min(now,midnight(calendar.add(date,1))),Date.parse(state.smartFrom));
   return {date,...totals(parts,midnight(date),now)};
  });
  const aggregate=Object.fromEntries(keys.map(key=>[key,rows.reduce((result,row)=>result+row[key],0)]));
  const total=sum(aggregate),peak=Math.max(...rows.map(sum));
  const top=rows.filter(row=>sum(row)===peak).map(row=>dayLabel.format(midnight(row.date)));
  const summary=dialog.querySelector('[data-totals]');
  summary.replaceChildren(node('strong','Gesamt '+(total?duration(total):'0 min')));
  for(const key of keys){
   const fraction=total?Math.round(aggregate[key]*100/total):0;
   const badge=node('span',labels[key]+' · '+(aggregate[key]?duration(aggregate[key]):'0 min')+' · '+fraction+' %');
   badge.dataset.activity=key;summary.append(badge);
  }
  dialog.querySelector('[data-peak]').textContent=peak?'Meiste Arbeitszeit · '+top.join(', ')+' · '+duration(peak):'Für diese Woche ist noch keine Arbeitszeit erfasst.';
  dialog.querySelector('thead tr').replaceChildren(...['Tag',...keys.map(key=>labels[key]),'Gesamt'].map(label=>{
   const heading=node('th',label);heading.scope='col';return heading;
  }));
  const body=dialog.querySelector('tbody');
  body.replaceChildren(...rows.map(row=>{
   const tr=document.createElement('tr'),heading=node('th',dayLabel.format(midnight(row.date)));
   heading.scope='row';
   tr.append(heading,...keys.map(key=>node('td',duration(row[key]))),node('td',duration(sum(row))));
   return tr;
  }));
  renderAdjustments(dialog,midnight(week),midnight(calendar.add(end,1)));
 }
 function formatInstant(value){
  const instant=new Date(value);
  return dayLabel.format(instant)+' · '+wallClock.format(instant);
 }
 function renderAdjustments(dialog,from,to){
  const list=dialog.querySelector('[data-work-adjustments]');
  if(!list)return;
  const records=(state.adjustments||[]).filter(item=>Date.parse(item.start)<to&&Date.parse(item.end)>=from);
  list.replaceChildren(...records.map(item=>{
   const row=node('div',''),description=node('span',formatInstant(item.start)+' · '+labels[item.activity]+
    (item.type==='stop'?' · Gestoppt':item.type==='cancel'?' · Ausgefallen':' · Nachtrag bis '+wallClock.format(new Date(item.end))));
   const action=node('button',item.type==='retro'?'Bearbeiten':'Rückgängig');
   action.type='button';
   action.onclick=()=>item.type==='retro'?openRetro(item):void mutate('undo_auto',{id:item.id,revision:item.revision});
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
 function openRetro(entry=null){
  const ui=dialogForm(entry?'Nachtrag bearbeiten':'Arbeitszeit nachtragen');
  const initial=entry?new Date(entry.start):new Date(serverNow());
  const activity=ui.field('Aktivität','',entry?.activity||'lesson',keys.map(key=>[key,labels[key]]));
  const date=ui.field('Datum','date',dateFormat.format(initial));date.name='date';date.required=true;date.max=today();
  const block=ui.field('Unterrichtsblock','','',[['','Uhrzeiten frei eingeben'],...(root.hblWorkBlocks?.()||[]).map(b=>[b.n,String(b.n)+'. Block · '+b.start+'–'+b.end])]);
  const start=ui.field('Beginn','time',entry?wallClock.format(initial):'');
  const end=ui.field('Ende','time',entry?wallClock.format(new Date(entry.end)):'');
  start.name='start';end.name='end';start.required=end.required=true;
  const note=ui.field('Notiz (optional)','text',entry?.note||'');note.name='note';note.maxLength=500;
  const toggleCourse=()=>{block.parentElement.hidden=activity.value!=='lesson';};
  activity.onchange=toggleCourse;toggleCourse();
  block.onchange=()=>{
   const selected=root.hblWorkBlocks?.().find(item=>String(item.n)===block.value);
   if(selected){start.value=selected.start;end.value=selected.end;}
  };
  for(const input of [start,end])input.oninput=()=>{block.value='';};
  const {submit,actions}=ui.show('Speichern');
  const fixedId=entry?.id||'retro|'+crypto.randomUUID();
  if(entry){
   const remove=node('button','Löschen');remove.type='button';
   remove.onclick=async()=>{
    if(!confirm('Diesen Arbeitszeitnachtrag löschen?'))return;
    remove.disabled=true;
    if(await mutate('delete_retro',{id:entry.id,revision:entry.revision}))ui.dialog.close();
    else{ui.status.textContent=issue||'Bitte zuerst synchronisieren.';remove.disabled=false;}
   };
   actions.append(remove);
  }
  ui.form.onsubmit=async event=>{
   event.preventDefault();
   if(submit.disabled)return;
   const draft={date:date.value,start:start.value,end:end.value,activity:activity.value,note:note.value};
   if(!calendar.validDate(draft.date)||!draft.start||!draft.end){ui.status.textContent='Bitte Datum, Beginn und Ende eingeben.';return;}
   const from=calendar.berlinInstant(draft.date,draft.start),to=calendar.berlinInstant(draft.date,draft.end);
   if(!(from<to)||to>serverNow()||
    wallClock.format(new Date(from))!==draft.start||wallClock.format(new Date(to))!==draft.end){
    ui.status.textContent='Wähle einen gültigen, bereits abgeschlossenen Zeitraum am selben Tag.';return;
   }
   submit.disabled=true;
   try{
    const snapshotRev=root.hblWorkSnapshotRevision?.(),calendarRev=root.HblCalendar?.workRevision?.();
    if(snapshotRev==null||calendarRev==null)throw Error('Bitte Stundenplan und Kalender zuerst synchronisieren.');
    const range=calendar.monday(draft.date),record=await request('read',{},range);
    if(account()!==owner||!ui.dialog.open)return;
    if([date.value,start.value,end.value,activity.value,note.value].join('|')!==Object.values(draft).join('|'))
     throw Error('Die Eingaben wurden geändert. Bitte erneut prüfen.');
    automaticCache.clear();
    const parts=resolve(intervals(draft.date,draft.date,Date.parse(record.now),fixedId,record),from,to,Date.parse(record.smartFrom));
    const used=parts.reduce((total,part)=>total+part.end-part.start,0);
    if(used>=to-from)throw Error('Dieser Zeitraum ist bereits vollständig erfasst. Bitte ändere den Zeitraum.');
    if(used&&!confirm('Bereits erfasst: '+parts.map(part=>labels[part.kind]).filter((label,index,list)=>list.indexOf(label)===index).join(', ')+
     ' ('+duration(used)+'). Der Nachtrag ergänzt nur '+duration(to-from-used)+'. So speichern?'))return;
    if(await mutate('save_retro',{id:fixedId,revision:entry?.revision||null,start:new Date(from).toISOString(),end:new Date(to).toISOString(),
     activity:draft.activity,note:draft.note,
     snapshot_revision:snapshotRev,calendar_revision:calendarRev,overlap_confirmed:!!used},range))ui.dialog.close();
    else ui.status.textContent=issue||'Bitte zuerst synchronisieren.';
   }catch(error){ui.status.textContent=error.message;}
   finally{submit.disabled=false;}
  };
 }
 function shift(delta){
  week=calendar.add(week,delta*7);
  const dialog=byId('hblWorkDialog');
  dialog.querySelector('[data-prev]').disabled=true;
  dialog.querySelector('[data-next]').disabled=true;
  dialog.querySelector('[data-week-label]').textContent='Woche wird geladen …';
  byId('hblWorkDialog').querySelector('[data-totals]').replaceChildren();
  byId('hblWorkDialog').querySelector('[data-peak]').textContent='';
  byId('hblWorkDialog').querySelector('tbody').replaceChildren();
  void load();
 }
 function mount(){
  const stop=byId('hblWorkStop');
  if(!stop||stop.onclick)return;
  stop.onclick=()=>change();
  for(const button of byId('hblWorkStarts').querySelectorAll('[data-work-start]'))
   button.onclick=()=>change(button.dataset.workStart);
  byId('hblWorkRetro').onclick=()=>openRetro();
  byId('hblWorkSwitch').onclick=()=>{showStarts=!showStarts;render();};
  byId('hblWorkCancel').onclick=()=>{
   const current=getActive();
   if(current?.kind==='lesson'&&current.source==='plan'&&confirm('Diesen Unterrichtsblock als ausgefallen markieren?'))void adjust('cancel_auto',current);
  };
  byId('hblWorkOverview').onclick=()=>{
   if(!state?.activated)return;
   week=calendar.monday(today());
   byId('hblWorkDialog').showModal();shift(0);
  };
  const dialog=byId('hblWorkDialog');
  dialog.querySelector('[data-prev]').onclick=()=>shift(-1);
  dialog.querySelector('[data-next]').onclick=()=>shift(1);
  dialog.onclose=()=>{week=null;void load();};
  render();
 }
 root.hblWorkBeforeLogout=async()=>{
  if(pending)await pending;
  if(!account())return;
  const current=await request('read');
  if(current.running){accept(await request('stop',{id:current.running.id}));render();}
 };
 root.addEventListener('hbl-cloud-status',()=>{mount();void load();});
 root.addEventListener('hbl-route-changed',()=>{mount();render();});
 for(const event of ['hbl-calendar-sources-changed','hbl-work-calendar-changed','hbl-work-plan-changed'])
  root.addEventListener(event,()=>{automaticCache.clear();render();renderOverview();});
 root.addEventListener('online',()=>{render();void load();});
 root.addEventListener('offline',render);
 document.addEventListener('visibilitychange',()=>{if(!document.hidden)void load();});
 setInterval(()=>{if(!document.hidden){
  if(getActive()?.id!==currentActivity?.id)render();
  else{renderClock();root.hblSetDashboardWorkMode?.(currentActivity?.kind||'');}
 }},1000);
 setInterval(()=>{if(!document.hidden)void load();},15000);
})(typeof window==='undefined'?globalThis:window);
