// Mini tile gestures and shared presentation for native HBL dialogs.
(()=>{
 const by=id=>document.getElementById(id);
 const phone=()=>document.documentElement.dataset.platform==='app'&&
  matchMedia('(max-width: 600px), (max-height: 500px) and (max-width: 970px)').matches;
 const ready=()=>document.documentElement.dataset.access==='ready';
 const hapticsAvailable=()=>document.documentElement.dataset.platform==='app'&&typeof navigator.vibrate==='function';
 function pulse(ms=12){
  if(!hapticsAvailable()||!ready()||document.hidden||prepDone.__workspace?.haptics===false)return;
  try{navigator.vibrate(ms);}catch{/* optional device capability */}
 }
 // Keep native modal focus and validation. Adjust to the visible area above the keyboard.
 let frame;
 function fit(){
  cancelAnimationFrame(frame);
  frame=requestAnimationFrame(()=>{
   const v=window.visualViewport;
   for(const d of document.querySelectorAll('dialog.hbl-sheet[open],.hbl-plan-overlay:not([hidden]) .hbl-plan-dialog,.hbl-cloud-overlay:not([hidden]) .hbl-cloud-dialog')){
    const bottom=phone()&&v?Math.max(0,innerHeight-v.height-v.offsetTop):0;
    d.style.setProperty('--sheet-inset',bottom+'px');
    d.style.setProperty('--sheet-space',(v?.height||innerHeight)+'px');
    const f=document.activeElement;
    if(phone()&&d.contains(f)&&f.matches('input,textarea,select')){
     const a=f.getBoundingClientRect(),b=d.getBoundingClientRect();
     if(a.bottom>b.bottom-12)d.scrollTop+=a.bottom-b.bottom+16;
     else if(a.top<b.top+32)d.scrollTop+=a.top-b.top-36;
    }
   }
  });
 }
 window.visualViewport?.addEventListener('resize',fit);
 window.visualViewport?.addEventListener('scroll',fit);
 const sheets='dialog:is(.hbl-actions,.personal-calendar-dialog,.mein-hbl,.grade-dialog,.seat-pdf-dialog,.pcourse-note-dialog,.class-plan-editor,#hblWorkMenu)';
 function sheet(d){
  if(!d||d.classList.contains('hbl-sheet'))return;
  d.classList.add('hbl-sheet');
  const handle=document.createElement('span');
  handle.className='sheet-handle';handle.setAttribute('aria-hidden','true');d.prepend(handle);
  let drag,dirty=false;
  d.addEventListener('input',()=>{dirty=true;});
  d.addEventListener('close',()=>{dirty=false;reset();});
  function reset(){drag=null;d.style.removeProperty('--pull');}
  handle.onpointerdown=e=>{
   if(!e.isPrimary||e.button!==0)return;
   drag={id:e.pointerId,y:e.clientY};handle.setPointerCapture(e.pointerId);
  };
  handle.onpointermove=e=>{
   if(e.pointerId===drag?.id)d.style.setProperty('--pull',Math.max(0,e.clientY-drag.y)+'px');
  };
  handle.onlostpointercapture=handle.onpointercancel=reset;
  handle.onpointerup=e=>{
   if(e.pointerId!==drag?.id)return;
   const close=e.clientY-drag.y>=64;reset();
   if(!close||!d.open||dirty&&!confirm('Eingaben verwerfen und schließen?'))return;
   if(d.requestClose)d.requestClose();
   else if(d.dispatchEvent(new Event('cancel',{cancelable:true})))d.close();
  };
 }
 // showModal focuses a descendant even when the dialog is created dynamically.
 document.addEventListener('focusin',e=>{sheet(e.target.closest(sheets));if(e.target.closest('.hbl-sheet,.hbl-plan-dialog,.hbl-cloud-dialog'))fit();});
 function modal(title){
  const d=document.createElement('dialog'),heading=document.createElement('h2');
  d.className='hbl-actions';heading.textContent=title;d.setAttribute('aria-label',title);
  d.append(heading);document.body.append(d);
  d.addEventListener('close',()=>d.remove(),{once:true});
  return d;
 }
 function action(d,label,fn){
  const button=document.createElement('button');button.type='button';button.textContent=label;
  button.onclick=()=>{d.closest('dialog').close();if(ready())fn?.();};d.append(button);return button;
 }
 // Borrow the existing form for the dialog and put the same node back on close.
 function formDialog(form,title,task=false,prepare){
  if(!form||form.closest('dialog')||!ready())return;
  const d=modal(title),slot=document.createComment('HBL form');
  form.before(slot);d.append(form);prepare?.();
  if(!task)action(d,'Abbrechen');
  const restore=()=>{
   if(!d.contains(form))return;
   if(task&&!form.hidden&&!form.querySelector('#taskText').value&&!form.querySelector('#taskDetails').value&&!editingTaskId)toggleTaskForm(false);
   if(slot.parentNode)slot.replaceWith(form);else form.remove();
  };
  d.addEventListener('close',restore,{once:true,capture:true});
  d.addEventListener('submit',()=>queueMicrotask(()=>{
   if(task?form.hidden:!form.querySelector('input').value){restore();d.close();}
  }));
  d.addEventListener('click',()=>{if(task&&form.hidden){restore();d.close();}});
  d.showModal();
 }
 // The dashboard may be cached or not yet mounted on a direct link.
 function dashboardForm(selector){
  return document.querySelector(selector)||hblViewCache.get('home')?.querySelector(selector);
 }
 function fromMarkup(markup){
  const template=document.createElement('template');template.innerHTML=markup;
  return template.content.firstElementChild;
 }
 function task(type,seed){
  const form=dashboardForm('#taskForm')||fromMarkup(hblTaskMarkup);
  const title=form.hidden?(type==='correction'?'Neue Korrektur':'Neue Aufgabe'):form.querySelector('#taskFormHeading').textContent;
  formDialog(form,title,true,()=>{
   if(!form.hidden)return;
   toggleTaskForm(true);by('taskType').value=type;updateTaskForm();
   if(seed){
    by('taskText').value=seed.title;
    by('taskDue').value=seed.date;
    return;
   }
   const c=prepDone.__coursesV1?.courses?.[coursePageId];
   if(c&&!c.archived&&hblCurrentView==='course'){
    const name=c.subject+' · '+c.group;
    if([...by('taskCourse').options].some(o=>o.value===name))by('taskCourse').value=name;
   }
  });
 }
 function taskMenu(item){
  if(!ready()||document.querySelector('dialog[open]'))return;
  const d=modal(item.title);
  d.classList.add('task-menu');
  const current=JSON.stringify(item),owner=window.hblCloudUser?.()?.id;
  function change(kind,due){
   if(!ready()||!owner||owner!==window.hblCloudUser?.()?.id)return;
   if(!serverReady||!getTasks().includes(item)||JSON.stringify(item)!==current){
    const stale=modal('Aufgabe nicht mehr aktuell');
    action(stale,'Schließen');stale.showModal();return;
   }
   taskChange(item,kind,due);
  }
  if(editingTaskId===item.id){
   action(d,'Bearbeitung fortsetzen',()=>task());
  }else{
   const group=document.createElement('fieldset');
   const legend=document.createElement('legend');legend.textContent='Fälligkeit verschieben';
   group.append(legend);
   const now=new Date();
   for(const [label,day] of [['Heute',now],['Morgen',dayOffset(now,1)],['Nächste Woche',dayOffset(startOfWeek(new Date()),7)]]){
    const date=taskDateString(day);
    const b=action(group,label,()=>change('move',date));
    b.title=taskDateLabel(date);b.disabled=date===item.due;
   }
   const input=document.createElement('input');input.type='date';input.required=true;
   input.setAttribute('aria-label','Neues Fälligkeitsdatum');input.value=item.due;
   group.append(input);
   const move=action(group,'Verschieben',()=>change('move',input.value));
   input.oninput=()=>{move.disabled=!input.validity.valid||input.value===item.due;};
   input.oninput();
   d.append(group);
   action(d,'Duplizieren',()=>change('duplicate'));
   action(d,'Löschen',()=>{
    const confirm=modal(item.type==='correction'?'Korrektur löschen?':'Aufgabe löschen?');
    confirm.classList.add('task-menu');
    const text=document.createElement('p');text.textContent=item.title;confirm.append(text);
    action(confirm,'Abbrechen');
    action(confirm,'Löschen',()=>change('delete')).className='task-delete';
    confirm.showModal();
   }).className='task-delete';
  }
  action(d,'Abbrechen');d.showModal();
 }
 function createMenu(){
  if(!ready()||!window.hblCloudUser?.()?.id||document.querySelector('dialog[open]'))return;
  const d=modal('Neu erstellen');
  d.classList.add('create-menu');
  function option(icon,label,fn,enabled=true){
   const b=action(d,label,fn);
   b.dataset.create={aufgaben:'aufgaben',feedback:'aufgaben',kalender:'termine',notebook:'notizen',subjects:'notizen'}[icon];
   b.prepend(hblNavIcon(icon));b.disabled=!enabled;
  }
  for(const item of window.HblSmart?.shortcuts()||[]){
   const b=action(d,item.label,item.run);
   b.dataset.create=item.feature;
   b.prepend(hblNavIcon(item.icon));
  }
  const draft=dashboardForm('#taskForm');
  if(draft&&!draft.hidden)option('aufgaben','Eingabe fortsetzen',()=>task());
  else{
   option('aufgaben','Aufgabe',()=>task('other'));
   if(taskCourses().length)option('feedback','Korrektur',()=>task('correction'));
  }
  const calendar=HblCalendar.canCreate();
  option('kalender',calendar?'Termin':'Termin · Synchronisierung abwarten',()=>HblCalendar.quickAdd(),calendar);
  if(hblFeatureEnabled('notes')){
   const notes=HblNotes.canCreate();
   option('notebook',notes?'Schnellnotiz':'Notizen werden geladen …',()=>{
    if(!HblNotes.canCreate())return;
    const form=dashboardForm('form[data-quick]')||fromMarkup(hblQuickNoteMarkup);
    HblNotes.bindQuick(form);formDialog(form,'Schnellnotiz');
   },notes);
   if(!hblIsBasic())option('subjects','Protokoll',()=>HblNotes.newProtocol(),notes);
  }
  action(d,'Abbrechen');d.showModal();
 }
 function edit(value){
  const grid=by('hblMiniGrid');if(!grid)return;
  if(hblPointerDrag?.board===grid)hblPointerEnd({pointerId:hblPointerDrag.id},true);
  grid.toggleAttribute('data-arrange',value);
  by('hblArrange').hidden=!value;
  for(const grip of grid.querySelectorAll('.mini-grip'))grip.hidden=!value;
  if(value)by('hblArrange').querySelector('button').focus({preventScroll:true});
 }
 function menu(id,title,button){
  if(!ready()||!button.isConnected||!button.offsetWidth||document.querySelector('dialog[open]'))return;
  const d=modal(title);
  if(id==='aufgaben'){
   if(!by('taskForm').hidden)action(d,'Eingabe fortsetzen',()=>task());
   else{
    action(d,'Aufgabe erstellen',()=>task('other'));
    action(d,'Korrektur hinzufügen',()=>task('correction'));
   }
   action(d,'Erledigte anzeigen',()=>{
    HblMini.open(id);const done=document.querySelector('.hbl-tasks-done');done.open=true;
    const older=by('olderTasksWrap');if(!older.hidden)older.open=true;
    requestAnimationFrame(()=>done.scrollIntoView({block:'center'}));
   });
  }
  if(id==='termine')action(d,'Termin erstellen',()=>HblCalendar.quickAdd());
  if(id==='notizen'){
   if(!document.querySelector('[data-quick] button').disabled)action(d,'Schnellnotiz erstellen',()=>formDialog(document.querySelector('[data-quick]'),'Schnellnotiz'));
   action(d,'Notizen durchsuchen',()=>document.querySelector('.hbl-notes [data-book]').click());
   if(!hblIsBasic()&&!document.querySelector('.hbl-notes [data-protocol]').disabled)action(d,'Protokoll erstellen',()=>document.querySelector('.hbl-notes [data-protocol]').click());
  }
  if(id==='arbeitszeit'){
   if(hblWorkTrackingMode()==='simple'){
    const toggle=by('hblWorkSimpleToggle');
    const checked=toggle.getAttribute('aria-checked');
    if(!toggle.disabled)action(d,checked==='true'?'Arbeit stoppen':'Arbeit starten',()=>{
     if(toggle.getAttribute('aria-checked')===checked&&hblWorkTrackingMode()==='simple')toggle.click();
     else alert('Die Arbeitszeit hat sich inzwischen geändert. Bitte den aktuellen Stand prüfen.');
    });
   }else{
    const running=!by('hblWorkRunning').hidden;
    const choose=by(running?'hblWorkOptions':'hblWorkChoose');
    if(!choose.disabled)action(d,running?'Laufende Tätigkeit':'Arbeit starten',()=>choose.click());
    if(!by('hblWorkRetro').disabled)action(d,'Zeit nachtragen',()=>by('hblWorkRetro').click());
   }
  }
  action(d,title+' öffnen',()=>HblMini.open(id,false));
  action(d,'Kacheln anordnen',()=>edit(true));
  action(d,'Abbrechen');
  d.showModal();
 }
 let hold;
 function cancel(){clearTimeout(hold?.timer);hold?.tile.removeAttribute('data-pressed');hold=null;}
 function bind(button,id,title,grid){
  let consumed=false;
  const editing=()=>grid.hasAttribute('data-arrange');
  function show(){
   cancel();if(editing())return;
   consumed=true;pulse(18);menu(id,title,button);
  }
  button.setAttribute('aria-keyshortcuts','Shift+F10');
  button.title=title+' · Für weitere Aktionen gedrückt halten';
  button.onpointerdown=e=>{
   cancel();consumed=false;
   if(!e.isPrimary||e.button!==0||editing())return;
   const tile=button.parentElement;tile.setAttribute('data-pressed','');
   hold={tile,id:e.pointerId,x:e.clientX,y:e.clientY,timer:setTimeout(show,520)};
  };
  button.oncontextmenu=e=>{e.preventDefault();if(!consumed&&(hold||e.pointerType!=='touch'))show();};
  button.onkeydown=e=>{
   consumed=false;
   if(e.key==='ContextMenu'||e.shiftKey&&e.key==='F10'){e.preventDefault();show();}
  };
  button.onclick=e=>{
   if(consumed&&e.detail){consumed=false;return;}
   if(editing()){button.parentNode.querySelector('.mini-grip').focus();return;}
   HblMini.open(id);
  };
 }
 document.addEventListener('pointermove',e=>{
  if(hold&&(e.pointerId!==hold.id||Math.hypot(e.clientX-hold.x,e.clientY-hold.y)>9))cancel();
 },{passive:true,capture:true});
 window.addEventListener('blur',cancel);
 for(const type of ['pointerup','pointercancel','scroll','hbl-route-changed'])window.addEventListener(type,cancel,true);
 window.addEventListener('hbl-route-changed',()=>{edit(false);document.querySelectorAll('dialog.hbl-actions[open]').forEach(d=>d.close());});
 document.addEventListener('keydown',e=>{if(e.key==='Escape'&&!document.querySelector('dialog[open]'))edit(false);});
 window.addEventListener('hbl-cloud-status',()=>{
  if(ready())return;
  cancel();edit(false);document.querySelectorAll('dialog.hbl-actions[open]').forEach(d=>d.close());
 });
 function orient(id){
  if(!phone()||!ready()||!['stundenplan','aufgaben','unterricht'].includes(id))return;
  const tile=document.querySelector('.mini-selected');
  if(!tile||tile!==hblTileById(id)||document.querySelector('dialog[open]'))return;
  let target;
  if(id==='aufgaben'){
   const due=[...tile.querySelectorAll('.taskentry[data-due]')].filter(el=>el.dataset.due);
   target=due.sort((a,b)=>a.dataset.due.localeCompare(b.dataset.due))[0];
  }else{
   const now=new Date(),minute=now.getHours()*60+now.getMinutes();
   const block=dayBlocks(now).find(b=>b.e>minute);
   if(!block)return;
   target=id==='stundenplan'?tile.querySelectorAll('.hbl-slot-cell')[(block.n-1)*5+now.getDay()-1]:
    tile.querySelector('#todayLessons .lessonrow');
  }
  if(!target?.offsetWidth)return;
  const r=target.getBoundingClientRect();
  if(r.top<60||r.bottom>innerHeight-12||r.left<0||r.right>innerWidth)
   target.scrollIntoView({block:'center',inline:'nearest',behavior:'instant'});
 }
 // Animate only the incoming content. Navigation, focus and scroll restoration stay synchronous.
 const reduced=matchMedia('(prefers-reduced-motion: reduce)');
 const app=()=>ready()&&document.documentElement.dataset.platform==='app';
 let motion,notice,expiry;
 function stopMotion(){motion?.cancel();motion=null;}
 reduced.addEventListener('change',stopMotion);
 window.addEventListener('hbl-route-changed',({detail})=>{
  stopMotion();
  if(!detail||!app()||reduced.matches)return;
  const home=detail.view==='home'&&!detail.id;
  const target=detail.view==='home'?document.querySelector(home?'#hblMiniGrid:not([hidden])':'.mini-detail>.mini-selected'):
   document.querySelector('#hblAppRoot>main');
  if(!target?.animate)return;
  motion=target.animate([
   {opacity:.78,translate:home?'0 -4px':'0 6px'},
   {opacity:1,translate:'0 0'}
  ],{duration:165,easing:'cubic-bezier(.2,.7,.25,1)'});
 });
 function clearNotice(){
  clearTimeout(expiry);
  if(notice){notice.textContent='';notice.hidden=true;}
 }
 function notify(message){
  if(!message||!app()||document.hidden)return;
  if(!notice){
   notice=document.createElement('div');notice.id='hblActionNotice';
   notice.setAttribute('role','status');notice.setAttribute('aria-atomic','true');
   document.body.append(notice);
  }
  clearTimeout(expiry);
  notice.hidden=false;
  notice.textContent=message;
  expiry=setTimeout(clearNotice,2200);
 }
 window.addEventListener('hbl-cloud-status',()=>{if(!ready())clearNotice();});
 document.addEventListener('visibilitychange',()=>{if(document.hidden)clearNotice();});
 // One short-lived action. Only a confirmed write can publish its inverse.
 let serial=0,shown=0,activeUndo;
 const undoUser=()=>ready()&&window.hblCloudUser?.()?.id;
 function dismissUndo(){
  if(!activeUndo)return;
  clearTimeout(activeUndo.timer);
  activeUndo.host?.removeEventListener('close',activeUndo.move);
  activeUndo.bar.remove();activeUndo=null;
 }
 function prepareUndo(){
  const user=undoUser(),order=++serial;
  return (label,reverse)=>{
   if(!user||user!==undoUser()||order<=shown)return;
   shown=order;dismissUndo();clearNotice();
   const bar=document.createElement('div'),message=document.createElement('span');
   bar.id='hblUndo';bar.setAttribute('role','status');bar.setAttribute('aria-live','polite');
   const button=document.createElement('button');button.type='button';button.textContent='Rückgängig';
   const close=document.createElement('button');close.type='button';close.textContent='×';
   close.setAttribute('aria-label','Hinweis schließen');
   const expires=Date.now()+15000;
   const state={bar,user,expires};
   activeUndo=state;
   close.onclick=dismissUndo;
   button.onclick=async()=>{
    if(activeUndo!==state||button.disabled)return;
    if(user!==undoUser()||Date.now()>=expires){dismissUndo();return;}
    clearTimeout(state.timer);button.disabled=true;button.textContent='Speichert …';
    let result;
    try{result=await reverse()?'Rückgängig gemacht':'Eintrag inzwischen geändert. Bitte prüfen.';}
    catch{result='Änderung nicht bestätigt. Bitte Synchronisation prüfen.';}
    if(activeUndo!==state||user!==undoUser())return;
    message.textContent=result;button.remove();
    state.timer=setTimeout(dismissUndo,4500);
   };
   bar.append(message,button,close);
   state.host=document.querySelector('#hblNotebook[open]');
   state.move=()=>{if(activeUndo===state)document.body.append(bar);};
   state.host?.addEventListener('close',state.move,{once:true});
   (state.host||document.body).append(bar);
   message.textContent=label;
   state.timer=setTimeout(dismissUndo,15000);
  };
 }
 function checkUndo(){
  if(!undoUser())shown=serial;
  if(activeUndo&&(activeUndo.user!==undoUser()||Date.now()>=activeUndo.expires))dismissUndo();
 }
 new MutationObserver(checkUndo).observe(document.documentElement,{attributes:true,attributeFilter:['data-access']});
 window.addEventListener('hbl-cloud-status',checkUndo);
 document.addEventListener('visibilitychange',checkUndo);
 function prepareLesson(seed){
  const draft=dashboardForm('#taskForm');
  if(draft&&!draft.hidden){
   notify('Bitte zuerst die offene Aufgabe über „+ Neu“ abschließen.');
   return;
  }
  task('other',seed);
 }
 window.HblActions={prepareLesson,taskMenu,prepareUndo,createMenu,notify,orient,pulse,hapticsAvailable,bind,edit,phone,formDialog};
})();
