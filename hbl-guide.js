// HBL Guide · all article text and stable targets stay on this device.
(()=>{
 const $=s=>document.querySelector(s);
 const tile=id=>'#hblMiniGrid > [data-mini="'+id+'"] .mini-open,#dashboardBoard > [data-tile="'+id+'"]';
 const settings='.mein-hbl[open] [data-design],#workspaceNav [data-action=settings],#hblMiniNav [data-mini-action=settings],#hblMobileNav button:last-child';
 // Title, search terms, target, instructions, frequent question, answer.
 const workflows={
  planweg:['Wo taucht mein Unterricht automatisch auf?','verknüpfungen stundenplan klassenplan klassenstundenplan A/B kurs anlegen automatisch',[
   '„Heute und Ausblick“ und die Wochenplanung nutzen deinen persönlichen Plan. Im Basismodus kannst du die Vorbereitung als Extra einschalten. Im Kalender wird der Block mit „Stundenplan anzeigen“ sichtbar.',
   'Unterricht und geplante Aufsichten fließen automatisch in die Arbeitszeit ein. Du brauchst dafür keinen zweiten Kalendertermin.'
  ],'Was ist mit dem Klassenstundenplan?','Er zeigt dir auch den Unterricht deiner Klasse bei anderen Lehrkräften. Er erzeugt keine eigenen Kurse oder Arbeitszeiten für dich. Wechsle vor Änderungen zum richtigen Plan.'],
  importweg:['Wie übernehme ich eine Klassenliste aus Excel?','schülerimport schülerliste leerzeile klassenbuchnummer nachtragen sitzplan',[
   'Öffne Kurse → gewünschter Kurs → Übersicht → Schülerliste → Klassenliste importieren.',
   'Kopiere eine Spalte mit einer Person pro Zeile. Bei festen Klassen zählen Leerzeilen für die Klassenbuchnummer mit. Prüfe die Reihenfolge vor der Übernahme.',
   'Wähle „Klassenliste übernehmen“ für die Liste oder „Nur Namen hinzufügen“ zum Ergänzen. Prüfe danach die Nummern.',
   'Ordne die Personen im Sitzplan ihren Plätzen zu. Wenn du später über einen Platz bewertest, erscheint der Beitrag bei der zugeordneten Person unter „Mitarbeit“.'
  ],'Was mache ich bei einer Lücke?','Ergänze die fehlende Person über „+ Person hinzufügen“. Prüfe die Klassenbuchnummer, bevor du Bewertungen einträgst.'],
  notenweg:['Wann zählt Mitarbeit für die Gesamtnote?','noten gewichtung notenkategorie mitarbeitsnote sitzplan bestätigen',[
   'Erfasse Beiträge im Sitzplan oder unter „Mitarbeit“. Ein einzelnes Plus ist noch keine Note.',
   'Prüfe und bestätige die Mitarbeitsnote im Bereich „Mitarbeit“. Dort kannst du sie auch korrigieren.',
   'Prüfe unter „Noten → Mitarbeit (automatisch)“ die Notenkategorie. Ist sie aktiv, zählt die verknüpfte Note darin wie ein weiterer gleichwertiger Nachweis. Trage sie nicht noch einmal ein.'
  ],'Warum ändert sich die Gesamtnote nicht?','Ohne Zuordnung oder bei einer inaktiven Kategorie wird die Mitarbeit nicht eingerechnet. Die Gewichtung der Kategorie bleibt durch die Zuordnung unverändert.'],
  fristweg:['Wo ändere ich Unterricht und Fristen im Kalender?','deadline korrektur aufgaben anzeigen stundenplan anzeigen termin fehlt verknüpfung',[
   'Aktiviere im persönlichen Kalender „Stundenplan anzeigen“ und „Aufgaben anzeigen“.',
   'Eine Korrektur ist statt Freitag erst Montag fällig? Ändere die Frist unter „Aufgaben“. Der Kalender übernimmt das neue Datum. Aufgaben ohne Datum erscheinen dort nicht.',
   'Ändere Unterrichtsblöcke in „Mein Stundenplan“. Die Schalter im Kalender blenden die Einträge nur ein oder aus.'
  ],'Muss ich zusätzlich einen Termin erstellen?','Nein. Lege nur eigene Termine wie eine Besprechung mit „+ Termin“ an.'],
  zeitweg:['Wie zählt eine Konferenz als Arbeitszeit?','kalender arbeitsaktivität automatisch fortbildung ganztägig serie wiederholung arbeitszeit',[
   'Öffne im persönlichen Kalender „+ Termin“. Gib zum Beispiel 14:00 bis 15:30 Uhr ein und wähle unter „Arbeitsaktivität“ die passende Tätigkeit.',
   'Der Titel „Konferenz“ oder die Farbe allein startet keine Erfassung. Ganztägige Termine starten ebenfalls keine Zeiterfassung.',
   'Bei einer Wiederholung prüfe, ob die Änderung nur für diesen Termin oder für die Serie gelten soll.',
   'Prüfe den Tag in „Meine Arbeitszeit“. Im einfachen Modus siehst du die gesamte Zeit, im detaillierten Modus die Tätigkeiten. Überschneidungen zählen nur einmal.'
  ],'Der Termin endet früher. Was tun?','Tippe auf „Stopp“. Die bis dahin erfasste Zeit bleibt erhalten. Der Stopp betrifft nur diesen Termin.'],
  ansichtweg:['Wie wechsle ich die Ansicht ohne Zeit zu starten?','arbeitsansicht dashboard kacheln einfach detailliert expertenmodus',[
   'Aktiviere im Expertenmodus unter „Mein HBL“ die intelligenten Arbeitsansichten.',
   'Bei einfacher Zeiterfassung wählst du die Arbeitsansicht in „Mein HBL“. Bei detaillierter Erfassung öffnest du die Auswahl über „Arbeit starten“ oder die laufende Tätigkeit.',
   'Wähle die Ansicht, zum Beispiel „Vorbereitung“. Die Kacheln wechseln. Ein laufender Zeitzähler bleibt unverändert.'
  ],'Bleibt meine Anordnung erhalten?','Jede Arbeitsansicht hat eine eigene Kachelanordnung. Prüfe vor dem Anpassen, welche Ansicht gerade ausgewählt ist.']
 };
 const articles={
 muster:['Musterstundenplan ausprobieren','demo beispiel musterarbeitsplatz kurs automatisch verknüpfungen schülerliste sitzplan noten vorbereitung kalender arbeitszeit','','', '', ''],
 home:['Erste Schritte','start dashboard navigation einführung zurück erste schritte','#hblGreeting,#workspaceNav [data-action=home]',
 ['Öffne eine Kachel, um mit der zugehörigen Funktion zu arbeiten.','Über „Dashboard“ kommst du aus einer anderen Ansicht zurück. Das Fragezeichen zeigt dir die passende Hilfe.'],
 'Wo finde ich die Tour wieder?','Öffne Mein HBL → Hilfe-Center → Erste Schritte. Dort kannst du die Einstiegstour starten oder fortsetzen.'],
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
 ['Wenn du in „Mein Stundenplan“ einen neuen Kurs einträgst, erscheint er automatisch unter „Kurse“.','Wähle „Bearbeiten“, trage Fach, Klasse und Raum ein und prüfe die A/B-Woche. Für weitere Blöcke wählst du den vorhandenen Kurs.'],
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
 sync:['Synchronisierung','cloud konflikt offline speichern sicherung','.mein-hbl[open] [data-sync],#hblSyncNotice',
 ['Prüfe den Synchronisierungsstatus. Bei einem Konflikt unterbrich die Bearbeitung auf weiteren Geräten.','Tippe auf die Sync-Anzeige und lies die Meldung. Suche den Fehlercode im Hilfe-Center.','Bei einem Konflikt wähle auf dem Gerät mit den noch nicht übertragenen Änderungen unter „Mein HBL → Daten & Synchronisierung“ zuerst „Lokale Sicherung herunterladen“. Lade erst danach neu.'],
 'Ist offline alles abgeglichen?','Erst eine bestätigte Synchronisierung bedeutet, dass der Server die Änderungen übernommen hat.'],
 notizen:['Notizen und Protokolle','stift schreiben pdf abstimmung',tile('notizen')+',.hbl-notes',
 ['Öffne das Notizbuch und wähle ein Format oder „Protokoll“.','Nutze „Stift“ für handschriftliche Notizen. Mit „Speichern“ sicherst du deine Eingabe.','Für ein Protokoll ergänze den Kopf und füge bei Bedarf TOP, Beschluss, Abstimmung oder Handschrift hinzu. Eine Aufgabe mit Frist im Protokoll bleibt dort. Trage persönliche Fristen zusätzlich unter „Aufgaben“ ein, damit sie im Kalender erscheinen.'],
 'Wie erzeuge ich eine PDF?','Wähle im Protokoll „Drucken / PDF“ und dann „Als PDF speichern“ auf deinem Gerät.'],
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
 vorbereitung:['Wochenplanung','vorbereitung nächste woche unterricht planen',tile('wochenplanung'),
 ['Wähle diese oder nächste Woche.','Markiere die vorbereiteten Stunden in der passenden Woche.'],
 'Woher stammen die Einträge?','HBL nutzt deinen persönlichen Stundenplan. Ein Häkchen bedeutet „vorbereitet“. Der Unterricht bleibt im Plan und wird dadurch nicht als gehalten gewertet.'],
 schule:['Schulzugehörigkeit','beitritt fachgruppe gremien antrag','#hblSchoolPage h1,.mein-hbl [data-account]',
 ['Öffne in Mein HBL deine Schulzugehörigkeit.','Prüfe deine Zuordnungen und beantrage fehlende Mitgliedschaften.'],
 'Bin ich sofort Mitglied?','Ein Antrag gewährt erst nach Bestätigung Zugang.'],
 admin:['Administration','einladen lehrkräfte anträge verwaltung','#hblSchoolPage h1,.mein-hbl [data-guide-admin],'+settings,
 ['Öffne Mein HBL → Administration → Lehrkräfte.','Wähle „Neu einladen“ für neue Konten. Gib den einmaligen Link ungeöffnet weiter.','Über „Konto übernehmen“ kannst du bereits freigegebene Konten suchen und der Schule zuweisen.'],
 'Gibt es damit Leitungsrechte?','Schulverwaltung und Schulleitung haben getrennte Rechte.']
 };
 for(const [id,[title,terms,steps,question,answer]] of Object.entries(workflows)){
  articles[id]=[title,terms,'',steps,question,answer];
 }
 // A question belongs to its module. Search and shortcuts jump to that same section.
 const sections={stundenplan:['planweg'],mitarbeit:['importweg','notenweg'],termine:['fristweg'],arbeitszeit:['zeitweg'],layout:['ansichtweg']};
 const parent=Object.fromEntries(Object.entries(sections).flatMap(([id,keys])=>keys.map(key=>[key,id])));
 const related={
  stundenplan:['importweg'],unterricht:['stundenplan'],vorbereitung:['stundenplan'],
  notenschluessel:['notenweg'],aufgaben:['fristweg'],termine:['zeitweg'],
  arbeitszeit:['ansichtweg'],notizen:['aufgaben'],kalender:['termine']
 };
 const categories=[
  ['Erste Schritte','help',['muster','home']],
  ['Unterricht & Planung','kalender',['stundenplan','unterricht','vorbereitung','aufgaben','termine','kalender']],
  ['Kurse & Bewertung','mitarbeit',['mitarbeit','importweg','notenweg','notenschluessel']],
  ['Arbeitszeit','unterricht',['arbeitszeit','zeitweg']],
  ['Persönlicher Arbeitsplatz','notebook',['layout','ansichtweg','notizen','links','faecher','suche']],
  ['Konto & Hilfe','settings',['konto','sync','chat','push','schule','admin']]
 ];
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
 // A fresh in-memory exercise on every launch. Never pass a personal snapshot here.
 function practice(){
  const lesson={subject:'Mathematik',group:'9a',room:'204'};
  const names=['Alex','Sam','Kim'];
  const slots={'1-1':{A:lesson,B:lesson}};
  const catalog=HblCourses.reconcile(null,slots);
  const course=Object.values(catalog.courses)[0];
  const title=course.subject+' '+course.group;
  const results=[];
  let pos=0;
  const steps=[
   ['Stundenplan','Wähle im persönlichen Stundenplan „Bearbeiten“ und einen freien Block. Trage hier Mathematik 9a für beide Wochen ein.',
    'Montag · 1. Block · Raum 204',['Mathematik 9a eintragen'],()=>title+' · A und B. Unter „Kurse“ ist jetzt automatisch ein Kurs vorhanden.'],
   ['Kurse','Für den nächsten Block wählst du den vorhandenen Kurs aus. So bleiben Schülerliste, Sitzplan und Noten zusammen.',
    'Mittwoch · 2. Block',[title],()=>{
     const updated=HblCourses.reconcile(catalog,{...slots,'3-2':{A:lesson,B:lesson}});
     return '2 Blöcke · '+Object.keys(updated.courses).length+' Kurs · '+title;
    }],
   ['Schülerliste','Öffne im Kurs die Übersicht und dort „Klassenliste importieren“. Kopiere eine Person pro Zeile. Wir verwenden drei erfundene Namen.',
    names.join('  ·  '),['Musterliste übernehmen'],()=>names.map((n,i)=>(i+1)+'. '+n).join('   ')+' · Die Liste gehört zum Kurs.'],
   ['Sitzplan','Wähle eine Person aus der Klassenliste für den Platz am Fenster. Die Zuordnung gilt für den Kurs.',
    'Tafel ↑   ·   Platz am Fenster',names,name=>name+' sitzt am Fenster. Über diesen Platz kannst du die Mitarbeit bewerten.'],
   ['Mitarbeit','Tippe im Sitzplan auf den Platz und bewerte die Mitarbeit. Die Bewertung ist anschließend in der Mitarbeitstabelle sichtbar.',
    ()=>title+' · '+(results[3]?.choice||names[0])+' · Montag',['++','+','0','−','−−'],v=>'Mitarbeit erfasst · '+v+' für diesen Termin. Das ist keine Klassenarbeitsnote.'],
   ['Noten','Öffne im selben Kurs „Noten“. Trage die Klassenarbeit in einer eigenen Spalte ein.',
    ()=>(results[3]?.choice||names[0])+' · Klassenarbeit 1',['1','2','3','4','5','6'],v=>'Note '+v+' · Der Eintrag bleibt getrennt von der Mitarbeit.'],
   ['Vorbereitung','Aus den geplanten Stunden entstehen die Wochenvorbereitungen. Im Basismodus kannst du die Vorbereitung als Extra einschalten.',
    'Montag und Mittwoch · '+title,['Montag abhaken'],()=> 'Montag vorbereitet · Mittwoch noch offen. Beide Unterrichtsblöcke bleiben im Plan.'],
   ['Kalender','Im persönlichen Kalender blendest du Stundenplan und Aufgaben ein. Die Daten bearbeitest du weiterhin in ihren jeweiligen Bereichen.',
    'Aufgabe · Klassenarbeit korrigieren · fällig Freitag',['Beides einblenden'],()=> 'Mo + Mi · '+title+'   /   Fr · Korrektur fällig. Du brauchst keine zusätzlichen Termine.'],
   ['Arbeitszeit','Geplanter Unterricht und Aufsichten werden automatisch berücksichtigt. Im einfachen Modus siehst du die gesamte Arbeitszeit.',
    'Beispiel · Unterricht 08:15–09:45',['Zeit auswerten'],()=> '90 Minuten Unterricht. Überlappende Zeiten zählen nur einmal. Die Demo startet keinen Timer.'],
   ['Dashboard','Unter Mein HBL → Dashboard anpassen bestimmst du, welche Kacheln du siehst. Probiere einen Schwerpunkt aus.',
    'Welche Kachel soll im Beispiel zuerst stehen?',['Kurse','Aufgaben','Stundenplan'],v=>'An erster Stelle steht „'+v+'“. Dein eigenes Layout bleibt unverändert.']
  ];
  function draw(){
   if(pos===steps.length){
    header('Bereit für deinen Arbeitsplatz?');
    panel.append(node('p','Alle Beispiele bleiben hier. Beginne in „Mein Stundenplan“ mit einem Unterrichtsblock. Wähle bei weiteren Stunden denselben Kurs.'),
     button('Meinen Stundenplan einrichten',openPlan,true),button('Noch einmal',()=>practice()),button('Hilfe-Center',center));
    return;
   }
   const [label,explain,example,choices,feedback]=steps[pos];
   header(label);
   const info=node('small','Musterarbeitsplatz · '+(pos+1)+' von '+steps.length+' · Keine Speicherung');
   const box=node('section','');box.className='guide-example';
   const output=node('p','');output.setAttribute('role','status');
   const controls=node('div','');controls.className='guide-actions';
   const next=button(pos===steps.length-1?'Abschluss':'Weiter',()=>{pos++;draw()},true);
   if(pos)controls.append(button('Zurück',()=>{pos--;draw()}));
   controls.append(button('Überspringen',()=>{pos++;draw()}),next);
   const buttons=choices.map(choice=>button(choice,()=>{
    if(pos===3&&results[pos]?.choice!==choice){delete results[4];delete results[5]}
    results[pos]={choice,message:feedback(choice)};paint();
   }));
   const plan=node('table','');
   if(pos<2||pos===6||pos===7){
    plan.className='guide-plan';plan.setAttribute('aria-label','Musterstundenplan · A und B');
    box.append(plan);
   }
   function paint(){
    if(plan.parentNode){
     plan.replaceChildren();
     const monday=pos>0||results[0],wednesday=pos>1||results[1];
     const rows=[['Block','Mo','Di','Mi','Do','Fr'],
      ['1',monday?'Ma 9a':'＋','–','–','–','–'],
      ['2','–','–',wednesday?'Ma 9a':'＋','–','–']];
     if(pos===7&&results[7])rows.push(['Frist','–','–','–','–','Korr.']);
     rows.forEach((row,i)=>{
      const tr=plan.insertRow();
      row.forEach((value,j)=>{
       const cell=node(i&&j?'td':'th',value);
       if(value==='Ma 9a'||value==='Korr.')cell.className='guide-filled';
       tr.append(cell);
      });
     });
    }
    output.textContent=results[pos]?.message||'';
    next.disabled=!results[pos];
    buttons.forEach((b,i)=>b.setAttribute('aria-pressed',String(choices[i]===results[pos]?.choice)));
   }
   box.append(node('strong',typeof example==='function'?example():example),...buttons,output);
   panel.append(info,node('p',explain),box,controls);
   paint();
  }
  draw();
 }
 function openPlan(){
  const menu=opener?.closest('dialog.mein-hbl');
  close();menu?.close();
  hblNavigate('./');
  requestAnimationFrame(()=>{
   const plan=hblTileById('stundenplan');
   if(!plan||plan.hidden){window.openMeinHbl();return}
   if(window.HblMini?.open('stundenplan',false))return;
   if(plan.classList.contains('tile-collapsed'))hblSetTileFold(plan,false,false);
   plan.scrollIntoView({block:'start',behavior:'instant'});
  });
 }
 function center(){
  if(panel.open)close();
  if(!$('#hblGuidePage'))hblNavigate('?hilfe');
 }
 function mount(){
  const page=$('#hblGuidePage');
  if(!page)return;
  page.replaceChildren();
  if(!account())return;
  document.title='Hilfe-Center · Schul-Dashboard HBL';
  const head=node('div',''),back=node('a','‹ Dashboard');
  back.href='./';back.className='hbl-page-return';
  head.className='guide-page-head';head.append(back,node('h1','Hilfe-Center'));
  const hints=['Tour und Musterstundenplan','Stundenplan, Aufgaben und Kalender','Sitzplan, Mitarbeit und Noten','Erfassung und Auswertung','Dashboard und Werkzeuge','Profil, Chat und Synchronisierung'];
  function launch(resume){
   hblNavigate('./');
   open('tour',$('.hero-headline [data-help]')||$('#hblAppRoot'),resume);
  }
  const q=node('input','');q.type='search';q.placeholder='Suche, z. B. „Timer“';q.setAttribute('aria-label','Hilfe durchsuchen');
  const results=node('div','');results.className='guide-results';
  const status=node('small','');status.setAttribute('role','status');
  page.append(head,q,status,results);
  function topic(id){
   const b=button(({home:'Im Dashboard zurechtfinden',arbeitszeit:'Zeiten erfassen, auswerten und korrigieren'}[id]||articles[id][0])+' ›',()=>open(id,b));
   b.dataset.topic=id;return b;
  }
  function tourButtons(container){
   const saved=progress()?.step;
   if(saved&&intro.includes(saved)&&allowed(saved))container.append(button('Fortsetzen',()=>launch(saved),true));
   container.append(button('Einstiegstour starten',()=>launch(),!saved));
  }
  function directory(){
   results.classList.add('guide-grid');
   for(const [index,[label,icon,keys]] of categories.entries()){
    const group=node('details',''),summary=node('summary',label);
    group.name='hbl-guide-topics';
    const badge=node('span','');badge.className='mini-badge';badge.append(hblNavIcon(icon));
    summary.replaceChildren(badge,node('strong',label),node('small',hints[index]));
    group.append(summary);
    group.ontoggle=()=>{
     if(group.open&&group.isConnected)summary.scrollIntoView({block:'nearest'});
    };
    if(keys.includes('home'))tourButtons(group);
    for(const id of keys.filter(allowed))group.append(topic(id));
    results.append(group);
   }
  }
  function search(){
   const term=norm(q.value.trim());
   results.classList.remove('guide-grid');results.replaceChildren();status.textContent='';
   if(!term)return directory();
   const entries=Object.keys(articles).filter(allowed);
   const words=id=>norm([articles[id][0],articles[id][1],...articles[id][3],articles[id][4],articles[id][5],id==='sync'?Object.keys(window.HblSyncInfo?.codes||{}).join(' '):''].join(' '));
   let ids=entries.filter(id=>term.split(/\s+/).every(t=>words(id).includes(t)));
   const approximate=!ids.length;
   if(!ids.length){
    ids=entries.filter(id=>words(id).split(/\s+/).some(w=>w.startsWith(term.slice(0,4))||
     (term.length>=4&&Math.abs(w.length-term.length)<=1&&[...term].some((_,i)=>{
      const cut=s=>s.slice(0,i)+s.slice(i+1);
      return cut(w)===cut(term)||cut(w)===term||cut(term)===w;
     }))));
    status.textContent=ids.length?'Meintest du vielleicht …':'Keine Treffer. Versuche „Kurse“, „Zeit“ oder „Termin“.';
   }
   if(['tour','einstiegstour','einstiegstour starten','fortsetzen'].includes(term))tourButtons(results);
   const score=id=>norm(articles[id][0])===term?3:norm(articles[id][0]).includes(term)?2:id==='muster'?0:1;
   ids.sort((a,b)=>score(b)-score(a));
   const hits=new Set(ids.map(id=>parent[id]||id));
   if(!approximate)status.textContent=hits.size+' Treffer';
   if(!ids.length&&results.children.length)status.textContent='';
   for(const id of hits)results.append(topic(ids.find(key=>(parent[key]||key)===id)));
  }
  q.oninput=search;search();
 }
 function article(id){
  if(id==='muster')return practice();
  const jump=parent[id]?id:null;
  if(jump)id=parent[jump];
  if(!allowed(id))return center();
  const [title,,target,steps,question,answer]=articles[id];
  header(title);
  const list=node('ol','');for(const line of steps)list.append(node('li',line));
  if(id==='home')panel.append(button('Musterstundenplan ausprobieren',()=>practice()));
  if(id==='sync'){
   panel.append(list,node('h3','Fehlercodes'));
   const glossary=node('dl','');
   for(const [code,[name,tip]] of Object.entries(window.HblSyncInfo?.codes||{})){
    glossary.append(node('dt',code+' · '+name),node('dd',tip));
   }
   panel.append(glossary);
  }
  panel.append(...(id==='sync'?[]:[list]),node('h3',question),node('p',answer));
  panel.append(button('Interaktive Einführung starten',()=>start(id==='home'?null:id),true));
  let destination;
  for(const key of sections[id]||[]){
   const [heading,,lines,faq,reply]=workflows[key];
   const block=node('section',''),h=node('h3',heading);
   block.className='guide-connection';block.dataset.connection=key;
   const points=node(key==='planweg'?'ul':'ol','');
   for(const line of lines)points.append(node('li',line));
   block.append(h,points,node('strong',faq),node('p',reply));
   panel.append(block);
   if(key===jump)destination=h;
  }
  const links=(related[id]||[]).filter(allowed);
  if(links.length){
   const next=node('div','');next.className='guide-results';
   next.append(node('h3','Passt dazu'));
   for(const key of links)next.append(button(articles[key][0]+' ›',()=>article(key)));
   panel.append(next);
  }
  panel.append(button('Hilfe-Center',center));
  if(destination){
   destination.tabIndex=-1;destination.focus({preventScroll:true});
   panel.scrollTop+=destination.getBoundingClientRect().top-panel.getBoundingClientRect().top-18;
  }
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
  if($('#hblGuidePage')){
   close();hblNavigate('./');
   open(id?'module':'tour',$('.hero-headline [data-help]')||$('#hblAppRoot'),resume,id);
   return;
  }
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
 function open(id,trigger,resume,moduleId){
  if(!account()||panel.open)return;
  owner=account();opener=trigger;panel.showModal();
  if(id==='muster')practice();else if(id==='tour'||id==='module')start(moduleId||null,resume);else article(id);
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
  if(id==='center'){trigger.closest('dialog[open]')?.close();center();return;}
  if(id==='later'){owner=account();remember({dismissed:true},true);sync();return}
  if(id==='current')id=hblCurrentRoute?.id||'home';
  if(id==='wochenplanung')id='vorbereitung';
  open(id,trigger);
 },true);
 window.HblGuide={mount};
 mount();
 window.addEventListener('hbl-cloud-status',()=>{sync();mount()});
 window.addEventListener('hbl-route-changed',()=>{if(panel.open)close();sync()});
 window.addEventListener('hbl-admin-rights-changed',()=>{if(panel.open)close();mount()});
 sync();
})();
