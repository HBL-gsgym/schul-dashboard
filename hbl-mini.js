// Compact launchers share the dashboard's models, navigation and drag engine.
(()=>{
 const by=id=>document.getElementById(id);
 const profile=()=>document.documentElement.dataset.platform==='app'?'app':'desktop';
 const preference=()=>prepDone.__workspace?.mini?.[profile()]??(profile()==='app');
 const specs=[
  ['mitarbeit','Kurse','mitarbeit'],['termine','Kalender','kalender'],
  ['aufgaben','Aufgaben','aufgaben'],['chat','Chat','account'],
  ['stundenplan','Stundenplan','stundenplan'],['unterricht','Heute & Ausblick','sun'],
  ['wochenplanung','Wochenplanung','preparation'],
  ['notizen','Notizen','notebook'],['links','Meine Links','links'],
  ['notenschluessel','Notenschlüssel','scale'],['arbeitszeit','Arbeitszeit','unterricht'],
  ['kalender','Schuljahr','kalender'],['faecher','Fächer','subjects'],['suche','Websuche','search']
 ];
 const extra=new Set(['termine','chat','arbeitszeit']);
 const key=()=>[profile(),hblIsBasic()?'basic':hblWorkLayoutMode||'expert'].join('-');
 const txt=(el,value)=>{if(el.textContent!==value)el.textContent=value;};
 function lesson(){
  const now=new Date(),minutes=now.getHours()*60+now.getMinutes();
  const block=dayBlocks(now).find(b=>b.s<=minutes&&minutes<b.e);
  if(!block||block.entries.length!==1)return;
  const entry=prepDone.__timetableV1?.slots?.[now.getDay()+'-'+block.n]?.[weekCycle(now)];
  const id=entry&&HblCourseIds.id(entry);
  if(!id||!PARTICIPATION_COURSES.some(c=>c.id===id))return;
  return {id,label:block.entries[0].filter(Boolean).join(' · ')};
 }
 function open(id,smart=true){
  if(!preference())return false;
  if(id==='chat'){const b=by('hblChatToggle');if(b&&!b.hidden)b.click();return true;}
  if(id==='termine')return hblNavigate('?kalender');
  if(id==='arbeitszeit')return hblNavigate('?arbeitszeit');
  const current=id==='mitarbeit'&&smart&&lesson();
  if(current)return hblNavigate('?kurs='+encodeURIComponent(current.id));
  return hblNavigate('?mini='+encodeURIComponent(id));
 }
 function save(grid){
  if(!serverReady)return;
  const order=Array.from(grid.children,n=>n.dataset.mini);
  prepDone.__miniOrdersV1={...prepDone.__miniOrdersV1,[key()]:order};
  savePrepFile().catch(()=>{});
 }
 function build(board){
  const grid=document.createElement('div');grid.id='hblMiniGrid';
  const back=document.createElement('button');back.type='button';back.id='hblMiniBack';back.textContent='‹  Dashboard';
  back.onclick=()=>history.state?.miniFromHome?history.back():hblNavigate('./');
  const toolbar=document.createElement('div');toolbar.id='hblArrange';toolbar.hidden=true;
  toolbar.append('Am Griff verschieben');
  const done=document.createElement('button');done.type='button';done.textContent='Fertig';done.onclick=()=>HblActions.edit(false);
  toolbar.append(done);board.before(toolbar,grid,back);
  back.insertAdjacentHTML('afterend','<button type="button" class="guide-trigger" data-help="current" aria-label="Hilfe öffnen">?</button>');
  for(const [id,title,icon] of specs){
   const el=document.createElement('div');el.dataset.mini=id;
   const button=document.createElement('button'),grip=document.createElement('button');
   button.type=grip.type='button';button.className='mini-open';grip.className='mini-grip';
   const badge=document.createElement('span');badge.className='mini-badge';
   if(['mitarbeit','termine','aufgaben','chat'].includes(id))badge.classList.add('mini-logo');
   else badge.append(hblNavIcon(icon));
   const name=document.createElement('b');name.textContent=title;
   button.append(badge,name,document.createElement('small'));grip.hidden=true;HblActions.bind(button,id,title,grid);
   grip.append(hblNavIcon('grip'));grip.setAttribute('aria-label',title+' verschieben');
   grip.onpointerdown=e=>hblPointerDown(e,el,grip,grid);
   grip.onkeydown=e=>{
    const dir={ArrowUp:-1,ArrowLeft:-1,ArrowDown:1,ArrowRight:1}[e.key];if(!dir||hblPointerDrag)return;
    e.preventDefault();const tiles=[...grid.children].filter(t=>!t.hidden),to=tiles[tiles.indexOf(el)+dir];
    if(to){dir>0?to.after(el):to.before(el);grip.focus();save(grid);}
   };
   el.append(button,grip);grid.append(el);
  }
  grid.onpointermove=hblPointerMove;grid.onpointerup=e=>hblPointerEnd(e);
  grid.onpointercancel=grid.onlostpointercapture=e=>hblPointerEnd(e,true);
  board.addEventListener('change',refresh);
  const observer=new MutationObserver(refresh);
  observer.observe(board,{subtree:true,childList:true,characterData:true,attributes:true,attributeFilter:['hidden']});
  board.addEventListener('input',refresh);
  return grid;
 }
 function summary(){
  const tasks=getTasks().filter(t=>t&&!t.done&&t.title),today=taskDateString(new Date());
  const late=tasks.filter(t=>t.due&&t.due<today).length;
  const current=lesson(),count=unreadCount();
  const prep=id=>by(id).querySelectorAll('.prepitem').length+' offen';
  const describe=node=>node&&Array.from(node.childNodes,part=>part.textContent.trim()).filter(Boolean).join(' · ');
  const next=describe(document.querySelector('#todayLessons .lessonrow:not(.current) .lessonmain'));
  const grade=document.querySelector('[data-grade-level]'),points=document.querySelector('[data-grade-maximum]')?.value;
  const n=document.querySelector('.hbl-notes [data-recent] button');
  const links=Number(by('hblLinksRoot')?.dataset.count||0)+document.querySelectorAll('#hblMusicLinks a').length;
  return {late,count,values:{
   mitarbeit:current?'Jetzt · '+current.label:document.querySelectorAll('.pcourse-action').length+' Kurse',
   termine:window.HblCalendar?.preview()||'Kalender öffnen',
   chat:count?count+' ungelesen':'Zum Chat',
   aufgaben:tasks.length+' offen'+(late?' · '+late+' überfällig':''),
   stundenplan:next?'Nächster Block · '+next:'Wochenplan öffnen',
   unterricht:describe(document.querySelector('#todayLessons .lessonmain'))||'Keine Blöcke',
   wochenplanung:'Diese Woche '+prep('currentWeekPrep')+' · Nächste Woche '+prep('nextWeekPrep'),
   notizen:n?'Zuletzt · '+n.firstChild.textContent:'Notiz erstellen',
   links:links?links+' Links':'Sammlung öffnen',
   notenschluessel:(grade?.selectedOptions[0]?.textContent||'')+(points?' · '+points.replace('.',',')+' Punkte':''),
   arbeitszeit:window.hblMiniWork?.()||'Übersicht öffnen',kalender:'Ferien und Schultage',faecher:'Materialien',suche:'Im Web suchen'
  }};
 }
 // Keep one live control group and one sync indicator across cached views.
 let nav;
 function park(){
  if(by('hblMiniGrid')?.hasAttribute('data-arrange'))HblActions.edit(false);
  if(nav?.isConnected&&by('hblAppRoot')?.contains(nav))by('hblAppRoot').before(nav);
 }
 function unreadCount(){
  const chat=by('hblChatToggle'),badge=by('hblChatBadge');
  return document.documentElement.dataset.access==='ready'&&chat&&!chat.hidden&&badge&&!badge.hidden?badge.textContent.trim():'';
 }
 function markChat(button,count){
  if(!button)return;
  if(count)button.dataset.unread=count;else delete button.dataset.unread;
  const label=count?'Chat · '+count+(count==='1'?' ungelesene Nachricht':' ungelesene Nachrichten'):'Chat';
  button.setAttribute('aria-label',label);button.title=label;
 }
 function navigation(){
  const count=unreadCount();
  markChat(document.querySelector('#workspaceNav [data-action=chat]'),count);
  // Keep the compact work controls unchanged. Only unread chat needs a shortcut here.
  const headline=document.querySelector('.hero-headline');
  let alert=by('hblUnreadChat');
  if(headline&&!alert&&count&&profile()==='app'&&preference()){
   alert=document.createElement('button');alert.id='hblUnreadChat';alert.type='button';
   alert.append(hblNavIcon('chat'));alert.onclick=()=>open('chat');
   headline.append(alert);
  }
  if(alert){alert.hidden=!count||profile()!=='app'||!preference();markChat(alert,count);}
  const root=document.documentElement,host=by('hblAppRoot');
  const enabled=profile()==='app'&&preference()&&root.dataset.access==='ready'&&!!host;
  root.toggleAttribute('data-mini-nav',enabled);
  if(!enabled){if(nav)nav.hidden=true;return;}
  if(!nav){
   nav=document.createElement('nav');nav.id='hblMiniNav';nav.setAttribute('aria-label','App-Navigation');
   const add=(icon,label,action)=>{
    const b=document.createElement('button');b.type='button';b.title=label;b.setAttribute('aria-label',label);
    b.dataset.miniAction=icon;b.append(hblNavIcon(icon));b.onclick=action;nav.append(b);return b;
   };
   add('home','Dashboard',()=>{
    if(history.state?.miniFromHome)history.back();else hblNavigate('./');
   }).append('Dashboard');
   add('plus','Neu erstellen',()=>window.HblActions.createMenu());
   add('search','Suche',()=>window.HblSearch.open());
   add('chat','Chat',()=>open('chat'));
   add('settings','Mein HBL',()=>openMeinHbl());
  }
  nav.hidden=false;
  const intro=host.querySelector('#hblWorkControls');
  const home=!!intro&&!by('dashboardBoard')?.classList.contains('mini-detail');
  const parent=home?intro:host;
  if(nav.parentElement!==parent){if(home)parent.insertBefore(nav,by('hblWorkStatus'));else parent.prepend(nav);}
  nav.querySelector('[data-mini-action=home]').hidden=home;
  const chat=by('hblChatToggle');
  const shortcut=nav.querySelector('[data-mini-action=chat]');
  shortcut.hidden=home||!chat||chat.hidden;
  markChat(shortcut,count);
 }
 function sync(){
  const board=by('dashboardBoard');if(!board){navigation();return;}if(hblPointerDrag)return;
  const grid=by('hblMiniGrid')||build(board);
  const active=preference(),id=new URLSearchParams(location.search).get('mini');
  const target=active&&id&&hblTileById(['vorbereitung-diese','vorbereitung-naechste'].includes(id)?'wochenplanung':id);
  const detail=target&&!target.hidden?target:null;
  if(!active||detail)HblActions.edit(false);
  grid.hidden=!active||!!detail;by('hblMiniBack').hidden=!detail;
  board.classList.toggle('mini-away',active&&!detail);
  board.classList.toggle('mini-detail',!!detail);
  for(const tile of board.children)tile.classList.toggle('mini-selected',tile===detail);
  navigation();
  if(grid.hidden||document.documentElement.dataset.access!=='ready')return;
  const entries=new Map(Array.from(grid.children,t=>[t.dataset.mini,t]));
  const saved=prepDone.__miniOrdersV1?.[key()];
  const order=new Set([...(Array.isArray(saved)?saved:[]).map(id=>['vorbereitung-diese','vorbereitung-naechste'].includes(id)?'wochenplanung':id),...specs.map(s=>s[0])]);
  const {late,count,values}=summary();
  let i=0;
  for(const name of order){
   const tile=entries.get(name);if(!tile)continue;
   if(grid.children[i]!==tile)grid.insertBefore(tile,grid.children[i]);i++;
   const chat=by('hblChatToggle');
   tile.hidden=name==='chat'?(!chat||chat.hidden):!extra.has(name)&&hblTileById(name)?.hidden;
   tile.classList.toggle('mini-late',name==='aufgaben'&&late>0);
   tile.classList.toggle('mini-new',name==='chat'&&!!count);
   txt(tile.querySelector('small'),values[name]);
  }
 }
 let frame;
 function refresh(){if(!frame)frame=requestAnimationFrame(()=>{frame=0;sync();});}
 window.HblMini={lesson,park,open,save,sync,refresh,observeChat,preference,choose(value){
  hblWorkspace.change({mini:{...prepDone.__workspace?.mini,[profile()]:value}});sync();
 }};
 for(const event of ['hbl-route-changed','hbl-cloud-status','hbl-work-calendar-changed','hbl-work-mode-changed','pageshow','resize'])window.addEventListener(event,refresh);
 const state=new MutationObserver(refresh);
 state.observe(document.documentElement,{attributes:true,attributeFilter:['data-platform','data-access']});
 function observeChat(){
  const chat=by('hblChatToggle');
  if(chat)state.observe(chat,{childList:true,subtree:true,characterData:true,attributes:true,attributeFilter:['hidden']});
 }
 observeChat();window.addEventListener('hbl-cloud-status',observeChat);
 refresh();
})();
