/* Reporting on recorded work intervals in Europe/Berlin. */
((root)=>{
 'use strict';
 const calendar=root.HblCalendarModel, work=root.HblWorkTimeModel;
 const kinds=Object.keys(work.labels);
 const midnight=date=>calendar.berlinInstant(date,'00:00');
 const civil=new Intl.DateTimeFormat('sv-SE',{timeZone:'Europe/Berlin',year:'numeric',month:'2-digit',day:'2-digit'});
 const dateOf=value=>civil.format(value);
 const dateLabel=(date,options)=>new Intl.DateTimeFormat('de-DE',{timeZone:'UTC',...options}).format(new Date(date+'T12:00:00Z'));
 const isoWeek=date=>{
  const thursday=calendar.add(calendar.monday(date),3),year=thursday.slice(0,4);
  return 1+calendar.distance(calendar.monday(year+'-01-04'),calendar.monday(date))/7;
 };
 function period(mode,date,years){
  if(mode==='day')return {first:date,until:calendar.add(date,1),label:dateLabel(date,{dateStyle:'full'})};
  if(mode==='week'){
   const first=calendar.monday(date),last=calendar.add(first,6);
   return {first,until:calendar.add(last,1),label:'KW '+isoWeek(first)+' · '+dateLabel(first,{dateStyle:'short'})+' – '+dateLabel(last,{dateStyle:'short'})};
  }
  if(mode==='month'){
   const first=date.slice(0,7)+'-01';
   return {first,until:calendar.shiftMonth(first,1),label:dateLabel(first,{month:'long',year:'numeric'})};
  }
  const school=[...years].reverse().find(item=>date>=item.start)||years[0];
  return {first:school.start,until:calendar.add(school.end,1),label:'Schuljahr '+school.label};
 }
 function shift(mode,date,amount,years){
  if(mode==='year'){
   const {first}=period(mode,date,years),index=years.findIndex(item=>item.start===first);
   return years[index+amount]?.start||date;
  }
  return mode==='month'?calendar.shiftMonth(date,amount):calendar.add(date,amount*(mode==='week'?7:1));
 }
 const blank=()=>Object.fromEntries(kinds.map(kind=>[kind,0]));
 const makeRow=date=>({date,total:0,kinds:blank()});
 function group(rows,key){
  const groups=new Map();
  for(const row of rows){
   const date=key(row.date);
   if(!groups.has(date))groups.set(date,makeRow(date));
   const bucket=groups.get(date);
   bucket.total+=row.total;
   for(const kind of kinds)bucket.kinds[kind]+=row.kinds[kind];
  }
  return [...groups.values()];
 }
 function measures(rows){
  const sorted=rows.filter(row=>row.total>0).sort((a,b)=>a.total-b.total);
  const n=sorted.length;
  if(!n)return {count:0};
  return {count:n,min:sorted[0],max:sorted.at(-1),average:sorted.reduce((sum,row)=>sum+row.total,0)/n,
   median:(sorted[Math.floor((n-1)/2)].total+sorted[Math.floor(n/2)].total)/2};
 }
 function analyze(record,first,until,now=Date.parse(record.now)){
  const from=midnight(first),to=Math.min(midnight(until),now);
  const original=work.recordedIntervals(record,now);
  const segments=work.resolve(original,from,to,Date.parse(record.smartFrom));
  const map=new Map();
  for(let day=first;day<until&&midnight(day)<to;day=calendar.add(day,1))map.set(day,makeRow(day));
  for(const part of segments){
   for(let left=part.start;left<part.end;){
    const day=dateOf(left),right=Math.min(part.end,midnight(calendar.add(day,1)));
    const row=map.get(day),elapsed=right-left;
    row.total+=elapsed;
    row.kinds[part.kind]+=elapsed;
    left=right;
   }
  }
  const days=[...map.values()],weeks=group(days,calendar.monday),months=group(days,day=>day.slice(0,7)+'-01');
  const aggregate=group(days,()=>first)[0]||makeRow(first);
  return {segments,entries:original.filter(item=>item.start<to&&item.end>from).sort((a,b)=>a.start-b.start),
   days,weeks,months,aggregate,dayMeasures:measures(days),weekMeasures:measures(weeks),monthMeasures:measures(months),
   provisional:to<midnight(until),complete:record.complete};
 }
 root.HblWorkStatistics={period,shift,analyze,isoWeek};
 if(typeof document==='undefined')return;
 const history=root.HblWorkHistory,years=root.HblSchoolCalendar.SCHOOL_YEARS;
 const modes={day:'Tag',week:'Woche',month:'Monat',year:'Schuljahr'};
 const clock=new Intl.DateTimeFormat('de-DE',{timeZone:'Europe/Berlin',hour:'2-digit',minute:'2-digit',hourCycle:'h23'});
 const shortDate=date=>dateLabel(date,{day:'2-digit',month:'2-digit'});
 const monthName=date=>dateLabel(date,{month:'short'});
 const duration=history.duration;
 const percent=value=>new Intl.NumberFormat('de-DE',{style:'percent',maximumFractionDigits:1}).format(value);
 const create=(tag,content='',cls='')=>{
  const result=document.createElement(tag);result.textContent=content;result.className=cls;return result;
 };
 let host,mode='week',date,request=0,loadedKey='',loadedRecord=null,lastAnalysis,filter='';
 const el=key=>host.querySelector('[data-work-'+key+']');
 function button(label,action){
  const control=create('button',label);control.type='button';control.onclick=action;return control;
 }
 function section(parent,title,cls=''){
  const card=create('section','','card '+cls);
  card.append(create('h2',title));parent.append(card);
  return card;
 }
 function metrics(report,comparison){
  const {aggregate,dayMeasures:days,weekMeasures:weeks,monthMeasures:months}=report;
  const {total,kinds:ms}=aggregate;
  const panel=section(el('report'),'Kennzahlen');
  if(!total){panel.append(create('p','Keine Arbeitszeit für diesen Zeitraum erfasst.'));return;}
  const values=[['Gesamtdauer',duration(total)]];
  const include=(name,row,format)=>{if(row)values.push([name,format(row)]);};
  if(mode==='day'){
   values.push(['Erste Tätigkeit',clock.format(report.segments[0].start)],['Letztes erfasstes Ende',clock.format(report.segments.at(-1).end)]);
  }else{
   values.push(['Erfasste Arbeitstage',String(days.count)],['Ø pro erfasstem Tag',duration(days.average)],
    ['Median pro erfasstem Tag',duration(days.median)]);
   include('Längster erfasster Tag',days.max,row=>shortDate(row.date)+' · '+duration(row.total));
   include('Kürzester erfasster Tag',days.min,row=>shortDate(row.date)+' · '+duration(row.total));
  }
  if(mode==='month'||mode==='year'){
   values.push(['Ø pro erfasster Woche',duration(weeks.average)],['Median pro erfasster Woche',duration(weeks.median)]);
   include('Arbeitsreichste erfasste Woche',weeks.max,row=>'KW '+isoWeek(row.date)+' · '+duration(row.total));
   include('Kürzeste erfasste Woche',weeks.min,row=>'KW '+isoWeek(row.date)+' · '+duration(row.total));
  }
  if(mode==='year')include('Arbeitsreichster Monat',months.max,row=>monthName(row.date)+' · '+duration(row.total));
  values.push(['Unterrichtsanteil',percent(ms.lesson/total)],['Außerunterrichtliche Arbeit',duration(total-ms.lesson)+' · '+percent((total-ms.lesson)/total)]);
  if(ms.lesson)values.push(['Vorbereitung je Stunde Unterricht',ms.preparation?duration(3600000*ms.preparation/ms.lesson):'0 min'],
   ['Korrektur je Stunde Unterricht',ms.grading?duration(3600000*ms.grading/ms.lesson):'0 min']);
  if(comparison?.aggregate.total){
   const base=comparison.aggregate.total,difference=total-base;
   values.push([mode==='week'?'Zur Vorwoche':'Zum Vormonat',
    (difference?(difference>0?'+':'−')+duration(Math.abs(difference)):'Unverändert')+(comparison.complete&&report.complete?'':' · lückenhaft')]);
  }
  const list=create('dl','','hbl-work-metrics');
  for(const [name,value] of values){
   const entry=create('div');entry.append(create('dt',name),create('dd',value));list.append(entry);
  }
  panel.append(list);
 }
 function distribution(parent,report){
  const panel=section(parent,'Arbeitszeit nach Tätigkeit');
  const {total,kinds:ms}=report.aggregate;
  if(!total){panel.append(create('p','Keine erfassten Tätigkeiten.'));return;}
  let offset=0;
  const segments=[];
  const stops=Object.entries(ms).filter(([,n])=>n>0).map(([kind,n])=>{
   const begin=offset;offset+=n/total*100;segments.push({kind,end:offset});
   return 'var(--hbl-work-'+kind+') '+begin+'% '+offset+'%';
  });
  const diagram=create('div','','hbl-work-pie');diagram.setAttribute('aria-hidden','true');
  diagram.style.background='conic-gradient('+stops.join(', ')+')';
  const legend=create('div','','hbl-work-legend');
  const selected=create('p','','hbl-work-chart-detail');selected.setAttribute('aria-live','polite');
  const draw=()=>{
   for(const item of legend.children)item.setAttribute('aria-pressed',String(item.dataset.activity===filter));
   selected.textContent=filter?work.labels[filter]+' · '+duration(ms[filter])+' · '+percent(ms[filter]/total):'Alle Tätigkeiten · '+duration(total);
  };
  const select=kind=>{filter=filter===kind?'':kind;draw();drawTrend(report);};
  diagram.onclick=event=>{
   const box=diagram.getBoundingClientRect();
   const angle=Math.atan2(event.clientX-box.left-box.width/2,box.top+box.height/2-event.clientY);
   const fraction=(angle/(2*Math.PI)+1)%1*100;
   const segment=segments.find(item=>fraction<item.end);
   if(segment)select(segment.kind);
  };
  for(const kind of kinds){
   if(!ms[kind])continue;
   const item=button(work.labels[kind]+' · '+duration(ms[kind])+' · '+percent(ms[kind]/total),()=>select(kind));
   item.dataset.activity=kind;legend.append(item);
  }
  draw();
  const body=create('div','','hbl-work-share');
  body.append(diagram,legend);panel.append(body,selected);
 }
 function bucketLabel(row){
  if(mode==='year')return monthName(row.date);
  if(mode==='month')return 'KW '+isoWeek(row.date);
  return shortDate(row.date);
 }
 function drawTrend(report){
  const panel=host.querySelector('.hbl-work-trend');
  if(!panel)return;
  panel.replaceChildren(create('h2','Verlauf und Vergleich'));
  const rows=mode==='week'?report.days:mode==='month'?report.weeks:report.months;
  const amount=row=>filter?row.kinds[filter]:row.total;
  const maximum=Math.max(3600000,Math.ceil(Math.max(0,...rows.map(amount))/3600000)*3600000);
  const plot=create('div','','hbl-work-plot');
  const line=create('div','','hbl-work-line'),bars=create('div','','hbl-work-bars');
  const axis=create('div',Math.round(maximum/3600000)+' h','hbl-work-axis');
  const detail=create('p',filter?work.labels[filter]:'Arbeitszeit je Zeitraum auswählen.','hbl-work-chart-detail');
  detail.setAttribute('aria-live','polite');
  const style=(element,name,value)=>element.style.setProperty(name,String(value));
  let previous=null;
  rows.forEach((row,index)=>{
   const label=bucketLabel(row),value=amount(row);
   const reading=row.total?(value?duration(value):'0 min'):'Keine Aufzeichnung';
   const position=(index+.5)/rows.length*100,y=value/maximum*100;
   if(row.total){
    const dot=button('',()=>{detail.textContent=label+' · '+reading;});
    dot.setAttribute('aria-label',label+' · '+reading);
    style(dot,'--plot-x',position+'%');style(dot,'--plot-y',y+'%');line.append(dot);
    if(previous){
     // A thin rotated rule connecting two measured points without bridging missing buckets.
     const edge=create('i'),start=100-previous.y,end=100-y;
     edge.style.clipPath='polygon('+previous.x+'% '+start+'%, '+position+'% '+end+'%, '+
      position+'% calc('+end+'% + 2px), '+previous.x+'% calc('+start+'% + 2px))';
     line.prepend(edge);
    }
    previous={x:position,y};
   }else previous=null;
   const bar=button('',()=>{detail.textContent=label+' · '+reading;});
   bar.setAttribute('aria-label',label+' · '+reading);bar.title=reading;
   const fill=create('span','','hbl-work-bar');fill.style.height=y+'%';fill.dataset.missing=String(!row.total);
   if(filter)fill.dataset.activity=filter;
   const track=create('span','','hbl-work-bar-track');track.append(fill);
   bar.append(track,create('small',label));bars.append(bar);
  });
  bars.style.gridTemplateColumns='repeat('+Math.max(1,rows.length)+', minmax(0,1fr))';
  plot.append(line,bars);
  const values=create('details');values.append(create('summary','Zahlenwerte'));
  const list=create('ul');
  for(const row of rows)list.append(create('li',bucketLabel(row)+' · '+(row.total?(amount(row)?duration(amount(row)):'0 min'):'Keine Aufzeichnung')));
  values.append(list);
  if(rows.some(row=>row.total))panel.append(axis,plot,detail,values);
  else panel.append(create('p','Keine Arbeitszeit für diesen Zeitraum erfasst.'));
 }
 function timeline(parent,report){
  const panel=section(parent,'Tagesverlauf'),list=create('ol','','hbl-work-timeline');
  let previous=null;
  for(const item of report.segments){
   if(previous!==null&&item.start>previous)list.append(create('li',clock.format(previous)+' – '+clock.format(item.start)+' · Nicht erfasst'));
   const part=create('li',clock.format(item.start)+' – '+clock.format(item.end)+' · '+work.labels[item.kind]+' · '+duration(item.end-item.start));
   part.dataset.activity=item.kind;list.append(part);previous=item.end;
  }
  panel.append(list.children.length?list:create('p','Keine aufgezeichneten Tätigkeiten.'));
 }
 function entries(parent,record,report,range){
  const panel=section(parent,'Arbeitszeiteinträge'),list=create('ul','','hbl-work-entries');
  const sources={manual:'Manuell',retro:'Nachgetragen',plan:'Automatisch · Stundenplan/Aufsicht',calendar:'Automatisch · Kalender'};
  const counted=new Map(),adjusted=new Set((record.adjustments||[]).map(item=>item.id));
  for(const part of report.segments)counted.set(part.id,(counted.get(part.id)||0)+part.end-part.start);
  const more=button('Weitere Einträge anzeigen',()=>appendRows());
  let shown=0;
  function appendRows(){
   for(const item of report.entries.slice(shown,shown+40)){
    const end=Math.min(item.end,Date.parse(record.now));
    const endTime=(dateOf(item.start)!==dateOf(end)?shortDate(dateOf(end))+' ':'')+clock.format(end);
    const row=create('li'),title=create('strong',(item.edited?'✎ ':'')+(simpleMode()?'Arbeitszeit':work.labels[item.kind]));if(!simpleMode())title.dataset.activity=item.kind;
    const shownDuration=end-item.start,used=counted.get(item.id)||0;
    const detail=create('span',shortDate(dateOf(item.start))+' · '+clock.format(item.start)+' – '+endTime+' · '+duration(shownDuration));
    const annotation=used<shownDuration?' · '+(used?duration(used):'0 min')+' in der Auswertung':'';
    row.append(title,detail,create('small',(simpleMode()?'':sources[item.source])+(item.idleStop?' · Wegen Inaktivität beendet':'')+(item.course?' · '+item.course:'')+(item.id===record.running?.id?' · Läuft':'')+annotation+(item.note?' · '+item.note:'')));
    if(item.id!==record.running?.id&&item.end<=Date.parse(record.now)&&item.end>item.start){
     const edit=button('Bearbeiten',()=>history.openRetro(item));edit.disabled=!navigator.onLine;row.append(edit);
    }
    if(!simpleMode()&&!item.edited&&item.source==='plan'&&item.kind==='lesson'&&!adjusted.has(item.id)&&item.end<=Date.parse(record.now)){
     const cancel=button('Als ausgefallen markieren',()=>history.cancelLesson(item));
     cancel.disabled=!navigator.onLine;row.append(cancel);
    }
    list.append(row);
   }
   shown=list.children.length;
   more.hidden=shown>=report.entries.length;
  }
  appendRows();
  if(shown)panel.append(list,more);
  else panel.append(create('p','Keine Einträge im ausgewählten Zeitraum.'));
  const corrections=create('div','','hbl-work-adjustments');corrections.dataset.workAdjustments='';
  panel.append(corrections);
  history.renderAdjustments(panel,record,midnight(range.first),midnight(range.until));
  if(corrections.children.length)panel.insertBefore(create('h3','Nachträge und Korrekturen'),corrections);
 }
 const simpleMode=()=>root.hblWorkTrackingMode?.()==='simple';
 function paint(record,comparison,range){
  const report=analyze(record,range.first,range.until);
  lastAnalysis=report;
  const status=[];
  if(report.provisional)status.push('Laufender Zeitraum · Werte sind vorläufig.');
  if(!report.complete)status.push('Automatische Aufzeichnungen für diesen Zeitraum sind unvollständig. Gespeicherte Zeiten werden angezeigt.');
  const error=history.error();if(error)status.push(error);
  el('status').textContent=status.join(' ');
  const content=el('report');
  content.replaceChildren();
  if(simpleMode()){
   const panel=section(content,'Gesamtdauer');
   panel.append(create('p',report.aggregate.total?duration(report.aggregate.total):'Keine Arbeitszeit für diesen Zeitraum erfasst.'));
   const details=create('details');details.append(create('summary','Zeiten prüfen und bearbeiten'));content.append(details);
   entries(details,record,report,range);
   return;
  }
  if(filter&&!report.aggregate.kinds[filter])filter='';
  metrics(report,comparison);
  const charts=create('div','','hbl-work-charts');
  distribution(charts,report);
  if(mode==='day')timeline(charts,report);
  else section(charts,'Verlauf und Vergleich','hbl-work-trend');
  content.append(charts);
  if(mode!=='day')drawTrend(report);
  entries(content,record,report,range);
 }
 function rangeControls(){
  const today=calendar.berlinToday(),range=period(mode,date,years);
  el('range').textContent=range.label;
  el('date').value=date;el('date').max=today;
  el('date').parentElement.hidden=mode==='year';
  el('next').disabled=shift(mode,date,1,years)===date||period(mode,today,years).first<=range.first;
  el('previous').disabled=shift(mode,date,-1,years)===date;
  el('retro').hidden=simpleMode();
  el('retro').disabled=!history.ready()||!navigator.onLine;
  for(const tab of host.querySelectorAll('[data-work-mode]'))tab.setAttribute('aria-pressed',String(tab.dataset.workMode===mode));
  return range;
 }
 async function refresh(force=false){
  if(!host?.isConnected)return;
  const account=history.account(),range=rangeControls();
  const key=[account,mode,range.first,simpleMode()].join('|');
  if(!account||!navigator.onLine){
   request++;
   if(loadedKey!==key){el('report').replaceChildren();el('status').textContent='Arbeitszeit ist nach der Anmeldung online verfügbar.';}
   else el('status').textContent='Offline · zuletzt geladener Stand.';
   return;
  }
  if(loadedKey===key&&!force)return;
  const attempt=++request;
  if(loadedKey!==key){el('status').textContent='Arbeitszeit wird geladen …';el('report').replaceChildren();}
  const prevDate=shift(mode,date,-1,years),previous=period(mode,prevDate,years);
  try{
   const [record,comparison]=await Promise.all([
    history.history(range.first,range.until),
    (!simpleMode()&&(mode==='week'||mode==='month'))?history.history(previous.first,previous.until).then(data=>analyze(data,previous.first,previous.until)).catch(()=>null):null
   ]);
   if(attempt!==request||account!==history.account()||!host.isConnected)return;
   loadedKey=key;loadedRecord=record;
   paint(record,comparison,range);
  }catch(error){if(attempt===request&&host.isConnected)el('status').textContent=error.message;}
 }
 function mount(){
  if(!date)date=calendar.berlinToday();
  root.hblSetView('work-time','<main id="hblWorkPage" class="hbl-work-page"></main>');
  document.title='Meine Arbeitszeit · Schul-Dashboard HBL';
  const nextHost=document.getElementById('hblWorkPage');
  if(host!==nextHost||!host.firstChild){
   host=nextHost;
   host.innerHTML='<header class="card"><a class="hbl-page-return" href="./">‹ Dashboard</a><h1>Meine Arbeitszeit <button type="button" class="guide-trigger" data-help="arbeitszeit" aria-label="Hilfe öffnen">?</button></h1><div class="hbl-work-periods" role="group" aria-label="Auswertungszeitraum"></div><div class="hbl-work-periods"><button type="button" data-work-previous aria-label="Vorheriger Zeitraum">‹</button><strong data-work-range></strong><button type="button" data-work-next aria-label="Nächster Zeitraum">›</button><button type="button" data-work-today>Heute</button><label>Datum <input type="date" data-work-date></label><button type="button" data-work-retro>Nachtragen</button></div><p data-work-status role="status"></p></header><div data-work-report></div>';
   const controls=host.querySelector('.hbl-work-periods');
   for(const [key,label] of Object.entries(modes)){
    const tab=button(label,()=>{mode=key;void refresh();});tab.dataset.workMode=key;controls.append(tab);
   }
   for(const [key,step] of [['previous',-1],['next',1]])el(key).onclick=()=>{
    date=[shift(mode,date,step,years),calendar.berlinToday()].sort()[0];void refresh();
   };
   el('today').onclick=()=>{date=calendar.berlinToday();void refresh();};
   el('date').onchange=()=>{
    const chosen=el('date').value;
    if(calendar.validDate(chosen)&&chosen<=calendar.berlinToday()){date=chosen;void refresh();}
   };
   el('retro').onclick=()=>history.openRetro(null,date);
  }
  void refresh(true);
 }
 root.HblWorkTimePage={mount};
 for(const event of ['hbl-work-history-changed','hbl-work-mode-changed','hbl-cloud-status','online','offline'])
  root.addEventListener(event,()=>{
   if(loadedKey&&!loadedKey.startsWith(history.account()+'|')){
    loadedKey='';loadedRecord=null;lastAnalysis=null;el('report').replaceChildren();
   }
   void refresh(true);
  });
 setInterval(()=>{
  if(!document.hidden&&host?.isConnected&&navigator.onLine&&
    (lastAnalysis?.provisional||loadedRecord?.running||!loadedRecord))void refresh(true);
 },30000);
})(typeof window==='undefined'?globalThis:window);
