// One local, stroke-based icon set for all HBL navigation surfaces.
(()=>{
 const paths={
  home:'M2 2h9v9H2zM13 2h9v9h-9zM2 13h9v9H2zM13 13h9v9h-9z',
  unterricht:'M21.5 12a9.5 9.5 0 1 1-19 0 9.5 9.5 0 1 1 19 0 M12 6.5V12l4 2.5',
  aufgaben:'M1.5 6l4 4 5-7M1.5 16l4 4 5-7M14 7h8M14 17h8',
  mitarbeit:'M0 9 12 3 24 9 12 15Z M5 14 12 17 19 14V18Q12 23 5 18Z M21 12h1.5v6H21Z',
  stundenplan:'M4 3.5h16a1.5 1.5 0 0 1 1.5 1.5v14a1.5 1.5 0 0 1-1.5 1.5H4A1.5 1.5 0 0 1 2.5 19V5A1.5 1.5 0 0 1 4 3.5Z M3 9h18M9 4v16M15 4v16M3 14.7h6M15 14.7h6',
  kalender:'M5 5h14a2 2 0 0 1 2 2v12a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V7a2 2 0 0 1 2-2Z M7.5 2v5M16.5 2v5M3 10h18M8 14h.1M12 14h.1M16 14h.1M8 17.5h.1M12 17.5h.1',
  chat:'M21.5 11c0 4.6-4.1 8-9.5 8a12 12 0 0 1-3.5-.5L3 21l1.4-5C3.2 14.6 2.5 13 2.5 11c0-4.5 4-8 9.5-8s9.5 3.5 9.5 8Z M8 11h.1M12 11h.1M16 11h.1',
  account:'M16 7a4 4 0 1 1-8 0 4 4 0 0 1 8 0 M4 21a8 7 0 0 1 16 0Z',
  settings:'M19.57 10.11 21.88 10.44 21.88 13.56 19.57 13.89 18.69 16.02 20.09 17.88 17.88 20.09 16.02 18.69 13.89 19.57 13.56 21.88 10.44 21.88 10.11 19.57 7.98 18.69 6.12 20.09 3.91 17.88 5.31 16.02 4.43 13.89 2.12 13.56 2.12 10.44 4.43 10.11 5.31 7.98 3.91 6.12 6.12 3.91 7.98 5.31 10.11 4.43 10.44 2.12 13.56 2.12 13.89 4.43 16.02 5.31 17.88 3.91 20.09 6.12 18.69 7.98Z M15.5 12a3.5 3.5 0 1 1-7 0 3.5 3.5 0 1 1 7 0',
  fold:'M17 6l-6 6 6 6M6 4v16',
  overview:'M3 3h7v10H3zM14 3h7v5h-7zM3 17h7v4H3zM14 12h7v9h-7z',
  rate:'M4 15 16 3a2 2 0 0 1 3 0l2 2a2 2 0 0 1 0 3L9 20l-6 1zM14 5l5 5',
  grades:'M12 2l3 6.5 7 .9-5.2 5 .9 7-5.7-3.3-6 3.3 1-7-5-5 7-.9Z',
  import:'M12 3v12M7 10l5 5 5-5M3 15v4a2 2 0 0 0 2 2h14a2 2 0 0 0 2-2v-4',
  grip:'M9 5h.1M15 5h.1M9 12h.1M15 12h.1M9 19h.1M15 19h.1',
  synced:'M3.5 12.5 9 18 20.5 6',
  pending:'M21 4v6h-6M3 20v-6h6M4 9a8.5 8.5 0 0 1 16-1l1 2M20 15a8.5 8.5 0 0 1-16 1l-1-2',
  error:'M12 3 1.8 21h20.4ZM12 9v5M12 17.5h.1'
 };
 window.hblNavIcon=key=>{
  const svg=document.createElementNS('http://www.w3.org/2000/svg','svg');
  const path=document.createElementNS(svg.namespaceURI,'path');
  for(const [name,value] of Object.entries({viewBox:'0 0 24 24',width:20,height:20,fill:'none',stroke:'currentColor',
   'stroke-width':key==='grip'?3.4:1.9,'stroke-linecap':'round','stroke-linejoin':'round',
   'aria-hidden':'true',focusable:'false','data-nav-icon':key}))svg.setAttribute(name,value);
  if(key==='home'||key==='mitarbeit'){
   svg.setAttribute('fill','currentColor');
   svg.setAttribute('stroke','none');
  }
  path.setAttribute('d',paths[key]);svg.append(path);return svg;
 };
})();
