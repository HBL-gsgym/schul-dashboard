// HBL Guide · all article text and stable targets stay on this device.
(()=>{
 const $=s=>document.querySelector(s);
 const tile=id=>'#hblMiniGrid > [data-mini="'+id+'"] .mini-open,#dashboardBoard > [data-tile="'+id+'"]';
 const settings='.mein-hbl[open] [data-design],#workspaceNav [data-action=settings],#hblMiniNav [data-mini-action=settings],#hblMobileNav button:last-child';
 // Title, search terms, target, instructions, frequent question, answer.
 const articles={
 home:['Erste Schritte','start dashboard navigation einführung zurück','#hblGreeting,#workspaceNav [data-action=home]',
 ['Öffne eine Kachel, um mit der zugehörigen Funktion zu arbeiten.','Über „Dashboard“ kommst du aus einer anderen Ansicht zurück. Das Fragezeichen zeigt dir die passende Hilfe.'],
 'Wo finde ich die Tour wieder?','Öffne Mein HBL → Hilfe-Center und wähle „Einstiegstour starten“.'],
 suche:['Websuche','internet suchen',tile('suche'),
 ['Öffne die Websuche.','Verwende nur öffentliche Suchbegriffe. Gib keine Namen oder Noten ein.'],
 'Ist das die Hilfesuche?','Die Suche im Hilfe-Center funktioniert lokal. Die Websuche öffnet einen externen Dienst.'],
 faecher:['Fächer','fach material',tile('faecher'),
 ['Öffne die Fächerübersicht.','Wähle ein Fach für den zugehörigen Bereich.'],
 'Wo verwalte ich Noten?','Noten gehören zum jeweiligen Kurs. Öffne dazu Kurse.'],
 layout:['Dashboard anpassen','mini kachel größe anordnen verschieben experte','.mein-hbl[open] [data-tiles],#hblMiniGrid .mini-open,.tile-grip',
 ['Öffne Mein HBL und wähle „Dashboard anpassen“.','Für Mini-Kacheln nutze „Kacheln anordnen“. Klassische Kacheln verschiebst du am Griff und vergrößerst sie unten rechts.'],
 'Warum fehlen Kacheln?','Im Basismodus stehen nur ausgewählte Funktionen bereit. Prüfe deine Extras oder den Expertenmodus.'],
 stundenplan:['Stundenplan','plan unterricht aufsichten vertretung klasse a/b',tile('stundenplan'),
 ['Öffne den Stundenplan und prüfe Woche und Klasse.','Wechsle zum Bearbeiten, wähle den Block und trage Fach, Klasse und Raum ein. Prüfe vor dem Speichern die A/B-Woche.'],
 'Wieso fehlt ein Block?','Prüfe, ob du den persönlichen Plan oder einen Klassenplan betrachtest.'],
 arbeitszeit:['Arbeitszeit','timer stopp nachtragen statistik korrektur vergessen arbeitszeiterfassung','#hblWorkChoose,#hblWorkSimpleToggle,#hblWorkOptions,[data-work-retro],'+tile('arbeitszeit'),
 ['Wähle „Arbeit starten“. Im detaillierten Modus wählst du die Tätigkeit. Beende sie mit „Stopp“ oder dem An/Aus-Schalter.','Öffne „Meine Arbeitszeit“ über die Übersicht oder die Kachel. Wähle Tag, Woche, Monat oder Schuljahr.','Mit „Nachtragen“ ergänzt du fehlende Zeiten. Öffne vorhandene Einträge zur Korrektur. Prüfe Überschneidungen vor dem Speichern.'],
 'Was passiert bei Inaktivität?','Nach 30 Minuten ohne Aktivität erinnert HBL dich. Ohne Bestätigung endet die manuelle Zeit nach 35 Minuten. Geplante Zeiten werden separat berücksichtigt.'],
 aufgaben:['Aufgaben und Korrekturen','deadline frist fällig erledigen hausaufgabe',tile('aufgaben'),
 ['Öffne Aufgaben und wähle die Art der Aufgabe.','Trage Inhalt und Deadline ein und tippe auf „Hinzufügen“. Markiere abgeschlossene Aufgaben als erledigt.'],
 'Wo ändere ich eine Deadline?','Ändere das Datum in der Aufgabenverwaltung. Der Kalender übernimmt es.'],
 termine:['Persönlicher Kalender','termin serie wiederholen erinnern monat woche tag','.personal-calendar-toolbar,'+tile('termine')+',#workspaceNav [data-action=kalender]',
 ['Wähle das Datum und „+ Termin“. Gib Titel, Beginn und Ende an.','Für Serien legst du die Wiederholung fest. Prüfe beim Bearbeiten, ob du nur den Termin oder die Serie änderst.'],
 'Wo ist der heutige Tag?','Mit „Heute“ springst du zum aktuellen Datum zurück.'],
 mitarbeit:['Kurse und Sitzplan','schüler noten leistungsprofil mitarbeit tische bewertung klasse','#hblCourseTabs,.hbl-course-tabs,'+tile('mitarbeit'),
 ['Öffne Kurse und wähle einen Kurs. In der Übersicht findest du Schülerliste und Sitzplan.','Ordne die Plätze im Sitzplan zu. Über „Mitarbeit“ erfasst du Beiträge, über „Noten“ die Leistungen.'],
 'Wie wechsle ich den Kurs?','Wähle oben den gewünschten Kurs. Kontrolliere vor einer Bewertung den Kursnamen und die Person.'],
 chat:['Chat','nachrichten gruppe lehrerzimmer direktnachricht','#hblChatThreads,'+tile('chat')+',#workspaceNav [data-action=chat]',
 ['Öffne den Chat und wähle das Lehrerzimmer oder ein Gespräch.','Prüfe die Empfänger, schreibe die Nachricht und sende sie ab.'],
 'Wie aktiviere ich Hinweise?','Öffne Mein HBL → Benachrichtigungen und prüfe die Einstellungen für dieses Gerät.'],
 push:['Benachrichtigungen','push ruhezeit nachrichten erinnerung','.mein-hbl[open] [data-notifications],'+settings,
 ['Öffne Mein HBL → Benachrichtigungen.','Erlaube Benachrichtigungen auf dem Gerät. Prüfe die gewünschten Kategorien, Wochentage und Uhrzeiten.'],
 'Warum kommt keine Meldung?','Prüfe zusätzlich die Mitteilungsrechte des Browsers oder der installierten App im Betriebssystem.'],
 konto:['Profil und Einstellungen','mein hbl design modus passwort dunkel benutzer',settings,
 ['Öffne Mein HBL. Unter „Mein Konto“ findest du dein Profil.','Unter „Design“ wählst du die Darstellung. Im Browser kannst du die Desktop-Navigation positionieren.'],
 'Was ändert der Arbeitsmodus?','Basis reduziert die Auswahl. Experte bietet die umfangreicheren Funktionen und eigenen Layouts.'],
 sync:['Synchronisierung','cloud konflikt offline speichern sicherung','.mein-hbl[open] [data-sync],#hblSyncIndicator',
 ['Prüfe den Synchronisierungsstatus. Bei einem Konflikt unterbrich die Bearbeitung auf weiteren Geräten.','Sichere lokale Änderungen unter „Daten & Synchronisierung“, bevor du neu lädst.'],
 'Ist offline alles abgeglichen?','Erst eine bestätigte Synchronisierung bedeutet, dass der Server die Änderungen übernommen hat.'],
 notizen:['Notizen und Protokolle','stift schreiben pdf abstimmung',tile('notizen')+',.hbl-notes',
 ['Öffne das Notizbuch und wähle ein Format oder „Protokoll“.','Ergänze Text oder Handschrift. Bei Protokollen kannst du Tagesordnungspunkte und Beschlüsse festhalten.'],
 'Wie erzeuge ich eine PDF?','Nutze beim Protokoll die Druckansicht und wähle „Als PDF speichern“ auf deinem Gerät.'],
 notenschluessel:['Notenschlüssel','prozent punkte sek notenschluessel',tile('notenschluessel'),
 ['Wähle Sek I oder Sek II.','Gib die maximalen Punkte ein. Lies die genauen Untergrenzen direkt in der Tabelle ab.'],
 'Werden Noten eingetragen?','Der Rechner verändert keine Kursnoten.'],
 links:['Meine Links','musik materialien webseite',tile('links'),
 ['Öffne eine Kategorie. Musik findest du im eigenen Reiter.','Wähle „Links bearbeiten“, um Einträge hinzuzufügen oder zu entfernen.'],
 'Wie öffne ich mehrere Links?','Wähle „Alle dieser Kategorie öffnen“. Der Browser kann mehrere Fenster blockieren.'],
 kalender:['Schuljahreskalender','ferien schuljahr feiertage',tile('kalender'),
 ['Öffne die Jahresansicht und scrolle im Kalender zur gewünschten Woche.','Tippe auf ein Datum, um den persönlichen Kalender zu öffnen.'],
 'Wo erstelle ich Termine?','Im persönlichen Kalender über „+ Termin“.'],
 unterricht:['Heute und Ausblick','lektion tagesplan',tile('unterricht'),
 ['Prüfe die heutigen Unterrichtsblöcke.','Vergleiche bei Abweichungen die Woche mit deinem persönlichen Stundenplan.'],
 'Wo bearbeite ich den Plan?','Öffne den Stundenplan und wechsle zum Bearbeiten.'],
 vorbereitung:['Vorbereitung','nächste woche unterricht planen',tile('vorbereitung-diese')+','+tile('vorbereitung-naechste'),
 ['Wähle diese oder nächste Woche.','Markiere die vorbereiteten Stunden in der passenden Woche.'],
 'Woher stammen die Einträge?','HBL nutzt deinen persönlichen Stundenplan.'],
 schule:['Schulzugehörigkeit','beitritt fachgruppe gremien antrag','#hblSchoolPage h1,.mein-hbl [data-account]',
 ['Öffne in Mein HBL deine Schulzugehörigkeit.','Prüfe deine Zuordnungen und beantrage fehlende Mitgliedschaften.'],
 'Bin ich sofort Mitglied?','Ein Antrag gewährt erst nach Bestätigung Zugang.'],
 admin:['Administration','einladen lehrkräfte anträge verwaltung','#hblSchoolPage h1,.mein-hbl [data-guide-admin],'+settings,
 ['Öffne Mein HBL → Administration.','Prüfe die Berechtigungen und ordne Lehrkräfte nur den vorgesehenen Gruppen zu.'],
 'Gibt es damit Leitungsrechte?','Schulverwaltung und Schulleitung haben getrennte Rechte.']
 };
 // When the module is open, point at the actual controls for each step.
 const controls={
  stundenplan:['#hblPlanSelect','.hbl-plan-heading button'],
  arbeitszeit:['#hblWorkChoose,#hblWorkSimpleToggle,#hblWorkOptions','[data-work-mode],#hblWorkOverview','[data-work-retro],#hblWorkRetro'],
  mitarbeit:['#hblCourseTabs','.hbl-course-tabs'],
  aufgaben:['.taskadd','#taskDue,#taskSubmit'],
  chat:['#hblChatThreads','#hblChatInput'],
  termine:['.personal-calendar-toolbar input','.personal-calendar-toolbar'],
  notenschluessel:['[data-grade-level]','[data-grade-maximum]'],
  links:['#hblLinksRoot [data-cat]','#hblLinksEdit']
 };
 const intro=['home','stundenplan','arbeitszeit','aufgaben','termine','mitarbeit','chat','push','konto','admin'];
 const account=()=>document.documentElement.dataset.access==='ready'&&window.hblCloudUser?.()?.id;
 const allowed=id=>Object.hasOwn(articles,id)&&(id!=='admin'||window.HblSchool?.canAdmin?.()||window.hblCanManageUsers?.())&&
  (!['notizen','notenschluessel','vorbereitung'].includes(id)||window.hblFeatureEnabled?.(({notizen:'notes',notenschluessel:'gradeKey',vorbereitung:'preparation'})[id]));
 const key=()=> 'hbl-guide-1:'+account();
 const local=()=>{try{return JSON.parse(localStorage.getItem(key()))}catch{return null}};
 const progress=()=>prepDone.__guideV1?.done?prepDone.__guideV1:local()||prepDone.__guideV1;
 function remember(value,commit=false){
  if(!account()||account()!==owner)return;
  try{localStorage.setItem(key(),JSON.stringify(value))}catch{}
  if(commit&&JSON.stringify(prepDone.__guideV1)!==JSON.stringify(value)){
   prepDone.__guideV1=value;savePrepFile().catch(()=>{});
  }
 }
 const panel=document.createElement('dialog');
 panel.id='hblGuide';panel.setAttribute('aria-labelledby','guideTitle');
 document.body.append(panel);
 let owner,opener,tour,frame,previousScroll,watch;
 const node=(name,text)=>{const el=document.createElement(name);el.textContent=text;return el};
 function button(label,fn,primary=false){
  const b=node('button',label);b.type='button';b.onclick=fn;
  if(primary)b.className='guide-primary';return b;
 }
 function header(title){
  const h=node('h2',title);h.id='guideTitle';h.tabIndex=-1;
  const row=node('div','');row.className='guide-head';row.append(h,button('Schließen',close));
  panel.replaceChildren(row);panel.scrollTop=0;h.focus({preventScroll:true});
 }
 function close(){
  if(!panel.open)return;
  if(tour?.intro&&account()===owner&&!progress()?.done)remember({step:tour.id},true);
  tour=null;cancelAnimationFrame(frame);watch?.disconnect();
  window.removeEventListener('resize',place);
  panel.close();panel.style.removeProperty('top');panel.classList.remove('guided');panel.replaceChildren();
  opener?.focus({preventScroll:true});
  if(previousScroll){window.scrollTo({...previousScroll,behavior:'instant'});previousScroll=null}
  sync();
 }
 panel.oncancel=e=>{e.preventDefault();close()};
 const norm=s=>s.toLowerCase().replaceAll('ß','ss').normalize('NFD').replace(/[\u0300-\u036f]/g,'');
 function center(){
  header('Hilfe-Center');
  const q=node('input','');q.type='search';q.placeholder='Suche, z. B. „Timer“';q.setAttribute('aria-label','Hilfe durchsuchen');
  const results=node('div','');results.className='guide-results';
  const status=node('small','');status.setAttribute('role','status');
  panel.append(q,button('Einstiegstour starten',()=>start(),true));
  const saved=progress()?.step;
  if(saved&&intro.includes(saved)&&allowed(saved))panel.append(button('Fortsetzen',()=>start(null,saved)));
  panel.append(status,results);
  function search(){
   const term=norm(q.value.trim());
   const entries=Object.keys(articles).filter(allowed);
   const words=id=>norm([articles[id][0],articles[id][1],...articles[id][3],articles[id][4]].join(' '));
   let ids=entries.filter(id=>term.split(/\s+/).every(t=>words(id).includes(t)));
   status.textContent=term?ids.length+' Treffer':'';
   if(!ids.length){
    ids=entries.filter(id=>words(id).split(/\s+/).some(w=>w.startsWith(term.slice(0,4))||
     (term.length>=4&&Math.abs(w.length-term.length)<=1&&[...term].some((_,i)=>{
      const cut=s=>s.slice(0,i)+s.slice(i+1);
      return cut(w)===cut(term)||cut(w)===term||cut(term)===w;
     }))));
    status.textContent=ids.length?'Meintest du vielleicht …':'Keine Treffer. Versuche „Kurse“, „Zeit“ oder „Termin“.';
   }
   results.replaceChildren();
   for(const [group,topics] of [
    ['Erste Schritte',['home','layout','konto','sync']],
    ['Unterricht und Planung',['unterricht','stundenplan','mitarbeit','notenschluessel','vorbereitung','aufgaben','termine','kalender']],
    ['Arbeitsplatz',['arbeitszeit','notizen','links','faecher','suche']],
    ['Zusammenarbeit',['chat','push','schule','admin']]
   ]){
    const hits=topics.filter(id=>ids.includes(id));if(!hits.length)continue;
    results.append(node('h3',group));
    for(const id of hits)results.append(button(articles[id][0]+' ›',()=>article(id)));
   }
  }
  q.oninput=search;search();
 }
 function article(id){
  if(!allowed(id))return center();
  const [title,,target,steps,question,answer]=articles[id];
  header(title);
  const list=node('ol','');for(const line of steps)list.append(node('li',line));
  panel.append(list,node('h3',question),node('p',answer),
   button('Interaktive Einführung starten',()=>start(id==='home'?null:id),true),button('Hilfe-Center',center));
 }
 function target(id){
  if(!allowed(id))return;
  const modal=opener?.closest('dialog[open],#hblChatOverlay:not([hidden])');
  const specific=tour&&!tour.intro&&controls[id]?.[tour.index];
  for(const selector of ((specific?specific+',':'')+articles[id][2]).split(',')){
   const el=[...document.querySelectorAll(selector)].find(e=>e.getClientRects().length);
   if(el&&(!modal||modal.contains(el))&&el.getClientRects().length&&!el.closest('[hidden],[inert],[aria-hidden=true]')&&getComputedStyle(el).visibility==='visible')return el;
  }
 }
 function place(){
  cancelAnimationFrame(frame);
  frame=requestAnimationFrame(()=>{
   if(!tour||!panel.open)return;
   const el=target(tour.id),mark=panel.querySelector('.guide-mark');
   mark.hidden=true;panel.style.removeProperty('top');
   if(!el)return;
   const rect=el.getBoundingClientRect(),h=innerHeight,w=innerWidth;
   const y=rect.top+rect.height/2<h/2?h-panel.offsetHeight-10:10;
   panel.style.top=Math.max(8,y)+'px';
   const left=Math.max(4,rect.left-3),top=Math.max(4,rect.top-3);
   const width=Math.min(w-4,rect.right+3)-left,height=Math.min(h-4,rect.bottom+3)-top;
   if(width<1||height<1)return;
   Object.assign(mark.style,{left:left+'px',top:top+'px',width:width+'px',height:height+'px'});
   mark.hidden=false;
  });
 }
 function start(id=null,resume){
  // The settings home contains no draft fields. Release its modal layer for a dashboard tour.
  const menu=opener?.closest('dialog.mein-hbl[open]');
  if(menu&&$('#hblGreeting')?.getClientRects().length&&(!id||!target(id))){
   opener=$('.hero-headline [data-help]');menu.close();
  }
  const ids=id?articles[id][3].map(()=>id):intro.filter(k=>target(k));
  if(!ids.length)return article(id||'konto');
  tour={intro:!id,ids,index:Math.max(0,ids.indexOf(resume))};
  previousScroll={left:scrollX,top:scrollY};
  window.addEventListener('resize',place);
  panel.classList.add('guided');step(0);
 }
 function step(delta){
  if(!tour||owner!==account())return close();
  const t=tour;
  t.index+=delta;
  while(t.ids[t.index]&&(!allowed(t.ids[t.index])||t.intro&&!target(t.ids[t.index])))t.index+=delta<0?-1:1;
  if(t.index<0)return close();
  if(t.index>=t.ids.length){
   if(t.intro)remember({done:true},true);
   tour=null;return close();
  }
  t.id=t.ids[t.index];
  const [title,,,lines]=articles[t.id];
  if(t.intro&&!progress()?.done)remember({step:t.id});
  const el=target(t.id);
  if(el)el.scrollIntoView({block:'center',inline:'nearest',behavior:'instant'});
  header(title);
  const mark=node('div','');mark.className='guide-mark';mark.setAttribute('aria-hidden','true');
  const actions=node('div','');actions.className='guide-actions';
  if(t.index)actions.append(button('Zurück',()=>step(-1)));
  if(t.index<t.ids.length-1)actions.append(button('Überspringen',()=>step(1)));
  actions.append(button(t.index===t.ids.length-1?'Fertig':'Weiter',()=>step(1),true));
  panel.querySelector('.guide-head button').textContent='Beenden';
  panel.append(mark,node('small','Schritt '+(t.index+1)+' von '+t.ids.length),node('p',t.intro?lines.join(' '):lines[t.index]),actions);
  place();
 }
 function open(id,trigger){
  if(!account()||panel.open)return;
  owner=account();opener=trigger;panel.showModal();
  if(id==='tour')start();else if(id==='center')center();else article(id);
  watch=new MutationObserver(()=>{if(!opener.isConnected||owner!==account())close()});
  watch.observe(document.documentElement,{attributes:true,attributeFilter:['data-access']});
 }
 function sync(){
  if(panel.open&&owner!==account())close();
  const invite=$('#hblGuideInvite');
  if(invite)invite.hidden=!account()||!!progress()||!!hblCurrentRoute?.id;
 }
 document.addEventListener('click',e=>{
  const trigger=e.target.closest?.('[data-help]');
  if(!trigger||!account())return;
  e.preventDefault();e.stopPropagation();
  let id=trigger.dataset.help;
  if(id==='later'){owner=account();remember({dismissed:true},true);sync();return}
  if(id==='current')id=hblCurrentRoute?.id||'home';
  if(id.startsWith('vorbereitung-'))id='vorbereitung';
  open(id,trigger);
 },true);
 window.addEventListener('hbl-cloud-status',sync);
 window.addEventListener('hbl-route-changed',()=>{if(panel.open)close();sync()});
 window.addEventListener('hbl-admin-rights-changed',()=>{if(panel.open)close()});
 sync();
})();
