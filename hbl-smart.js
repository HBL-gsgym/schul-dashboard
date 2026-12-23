/* View choice is temporary. Only the time tracker decides what is counted. */
(()=>{
 const by=id=>document.getElementById(id);
 const dateKey=new Intl.DateTimeFormat('sv-SE',{timeZone:'Europe/Berlin'});
 const account=()=>window.hblCloudUser?.()?.id;
 let owner,override='',selection='',instance='',last,wrapUp,context,stamp,now;
 const courses=()=>PARTICIPATION_COURSES.filter(c=>!c.archived&&!prepDone.__coursesV1?.courses?.[c.id]?.archived);
 function slot(day,block){
  const date=new Date(day+'T12:00:00');
  return prepDone.__timetableV1?.slots?.[date.getDay()+'-'+block]?.[weekCycle(date)];
 }
 function prepare(c){
  // Read only the current planning horizon. Never mark the block complete.
  let due='';
  const today=dateKey.format(now);
  for(let i=0;i<42&&!due;i++){
   const day=HblCalendarModel.add(today,i);
   for(const b of dayBlocks(new Date(day+'T12:00:00'))){
    const entry=b.entries.length===1&&slot(day,b.n);
    if(entry&&HblCourseIds.id(entry)===c.id&&HblCalendarModel.berlinInstant(day,b.start)>now){
     due=day;break;
    }
   }
  }
  HblActions.prepareLesson({title:'Unterricht vorbereiten · '+c.short,date:due});
 }
 function shortcuts(){
  if(!context||prepDone.__smartHintsV1?.lesson===false||!enabled()||owner!==account())return [];
  const c=courses().find(c=>c.id===context.course);
  if(!c)return [];
  return [
   {label:'Kursnotiz · '+c.short,feature:'mitarbeit',icon:'notebook',run:()=>openCourseNote(c.id)},
   {label:'Mitarbeit · '+c.short,feature:'mitarbeit',icon:'mitarbeit',run:()=>hblNavigate('?mitarbeit='+encodeURIComponent(c.id))},
   {label:'Vorbereitung · '+c.short,feature:'wochenplanung',icon:'preparation',run:()=>prepare(c)}
  ];
 }
 const enabled=()=>!hblIsBasic()&&prepDone.__smartHintsV1?.enabled!==false;
 function picker(select){
  if(!select.options.length){
   select.add(new Option('Automatisch',''));
   select.add(new Option('Allgemein','general'));
   for(const [key,title] of Object.entries(HblWorkTimeModel.labels))select.add(new Option(title,key));
   select.onchange=()=>{
    if(!enabled()||owner!==account())return;
    override=select.value;
    wrapUp=null;
    select.closest('dialog')?.close();
    refresh();
   };
  }
  select.value=override;
 }
 function mount(host){
  host.innerHTML=`   <div data-lesson hidden>
    <div class="smart-line"><strong></strong><select aria-label="Kurs für diese Ansicht"></select><span data-left></span></div>
    <p></p><div class="smart-line" data-tools></div><small data-next hidden></small>
   </div>`;
  host.querySelector('[data-lesson] select').onchange=e=>{
   selection=e.target.value;
   if(wrapUp)wrapUp.course=selection;
   refresh();
  };
  stamp=null;
 }
 function refresh(){
  if(last)hblSetDashboardWorkMode(last.mode,last.item,now);
 }
 function draw(host){
  if(!host.firstChild)mount(host);
  const box=host.querySelector('[data-lesson]');
  box.hidden=!context;
  if(box.hidden){stamp=null;return;}
  const choices=courses(),c=choices.find(c=>c.id===context.course);
  const minutes=context.end?Math.ceil((context.end-now)/60000):0;
  const left=box.querySelector('[data-left]');
  const time=minutes>0?'Noch '+minutes+' Min.':'';
  if(time!==left.textContent)left.textContent=time;
  const note=c&&prepDone.__coursesV1?.courses?.[c.id]?.note;
  const key=JSON.stringify([instance,context.course,context.finished,minutes>0&&minutes<=10,note,choices.map(c=>[c.id,c.short])]);
  if(key===stamp)return;
  stamp=key;
  const choose=box.querySelector('select');
  choose.replaceChildren(new Option('Ohne Kurs',''),...choices.map(c=>new Option(c.short,c.id)));
  choose.value=c?.id||'';
  const next=box.querySelector('[data-next]');
  next.hidden=true;
  if(context.end){
   const day=dateKey.format(context.end);
   const block=hblWorkSchedule(day).filter(b=>b.kind==='lesson'&&HblCalendarModel.berlinInstant(day,b.start)>=context.end)
    .sort((a,b)=>a.start.localeCompare(b.start))[0];
   if(block){
    const room=block.block&&slot(day,block.block)?.room;
    next.textContent=['Nächster Block laut Plan',block.start,block.course,room&&'Raum '+room].filter(Boolean).join(' · ');
    next.hidden=false;
   }
  }
  const finish=context.finished||minutes>0&&minutes<=10;
  box.querySelector('strong').textContent=finish?'Unterrichtsabschluss':'Unterricht';
  const p=box.querySelector('p');p.hidden=!note;p.textContent=note||'';
  const tools=box.querySelector('[data-tools]');
  tools.replaceChildren();
  function button(title,fn){
   const b=document.createElement('button');b.type='button';b.textContent=title;
   b.onclick=()=>fn(b);tools.append(b);
  }
  if(c){
   if(!context.finished){
    button('Sitzplan',()=>hblNavigate('?kurs='+encodeURIComponent(c.id)));
    button('Mitarbeit',()=>hblNavigate('?mitarbeit='+encodeURIComponent(c.id)));
   }
   button(finish?'Kursnotiz ergänzen':'Kursnotiz',b=>openCourseNote(c.id,b));
   button('Vorbereitung',()=>prepare(c));
  }
  if(context.finished)button('Schließen',()=>{wrapUp=null;refresh();});
 }
 function update(mode,item,time){
  const host=by('hblSmart');
  const user=account();
  now=time;
  const choice=by('hblSmartChoice');
  if(choice)choice.hidden=!user||!enabled()||hblWorkTrackingMode()==='simple';
  if(user!==owner||!user||!enabled()){
   owner=user;override=instance=selection='';last=wrapUp=context=null;
   if(host&&(!host.hidden||host.firstChild)){host.hidden=true;host.replaceChildren();}
   if(!user||!enabled())return '';
  }
  if(choice&&!choice.hidden&&!choice.closest('dialog').open)picker(choice.querySelector('select'));
  last={mode,item};
  const effective=override==='general'?'':override||mode;
  if(workLayoutBusy())return effective;
  const lesson=item?.kind==='lesson'&&item.activity!=='simple'?item:null;
  const id=lesson?.id||'';
  if(instance!==id){
   wrapUp=!item&&!override&&context?.end&&time>=context.end?{...context,finished:true}:null;
   instance=id;selection=null;
  }
  if(item||override||(wrapUp&&time>=wrapUp.end+600000))wrapUp=null;
  if(effective==='lesson'){
   context={course:selection??lesson?.courseId??'',end:lesson?.source==='plan'?lesson.end:null};
  }else context=wrapUp;
  if(host){
   host.hidden=!context||prepDone.__smartHintsV1?.lesson===false||!!new URLSearchParams(location.search).get('mini');
   if(!host.hidden)draw(host);
   else if(!context&&stamp!==null&&host.firstChild){
    host.querySelector('[data-lesson]').hidden=true;
    host.querySelector('p').textContent='';
    host.querySelector('[data-tools]').replaceChildren();
    stamp=null;
   }
  }
  return effective;
 }
 window.addEventListener('hbl-work-plan-changed',()=>{stamp=null;});
 window.HblSmart={update,shortcuts,picker,enabled};
})();
