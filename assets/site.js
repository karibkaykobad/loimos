/* Loimos – gemensam logik: meny, sidfot, data, bokningslagring och bokningsflöde.
   Exempeldata räcker enligt uppgiften: bokningar sparas i webbläsaren (localStorage) så att /admin kan visa dem. */
const L = (() => {
if(!document.querySelector('link[rel=icon]')){try{const src=document.currentScript&&document.currentScript.src;const l=document.createElement('link');l.rel='icon';l.type='image/png';l.href=new URL('../img/favicon-32.png',src||location.href).href;document.head.appendChild(l);const a=document.createElement('link');a.rel='apple-touch-icon';a.href=new URL('../img/icon-192.png',src||location.href).href;document.head.appendChild(a);}catch(e){}}
const body = document.body;
const base = body.dataset.base || '';
const page = body.dataset.page || 'start';
/* Sidfotens motiv: samma hav och samma plats på alla sidor, men varje sida har sitt eget motiv.
   Saknas sidans egen bild används sälen tills vidare. */
const MOTIFS = {aktiviteter:'h-brygga',start:'d-sal', bastu:'h-brygga', upplevelser:'d-spov', camping:'h-talt', event:'h-orn-dyk', hela:'h-farja'};
const READY = new Set(['d-sal','d-spov','h-brygga','h-talt','h-orn-dyk','h-farja']);
const motif = (()=>{const k=MOTIFS[page]||'d-sal';const use=READY.has(k)?k:'d-sal';return {k:use,src:'img/'+use+'.webp'};})();
const root = document.documentElement;
const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const url = p => base + p;
const kr = n => n.toLocaleString('sv-SE') + ' kr';

/* ---------- datum ---------- */

const parse = s => { const [y,m,d] = s.split('-').map(Number); return new Date(y, m-1, d); };
const iso = d => `${d.getFullYear()}-${String(d.getMonth()+1).padStart(2,'0')}-${String(d.getDate()).padStart(2,'0')}`;
const fmt = (s, o = {weekday:'long', day:'numeric', month:'long', year:'numeric'}) => { const t = new Intl.DateTimeFormat('sv-SE', o).format(parse(s)); return t.charAt(0).toUpperCase() + t.slice(1); };
const fmtShort = s => fmt(s, {weekday:'short', day:'numeric', month:'short'});
const addDays = (s, n) => { const d = parse(s); d.setDate(d.getDate()+n); return iso(d); };
const today = iso(new Date());

/* ---------- gemensam månadskalender (Hela Loimos och camping) ---------- */
const MON=['januari','februari','mars','april','maj','juni','juli','augusti','september','oktober','november','december'];
function calendar(o){ // o: {busy:Set, min:'YYYY-MM-DD', max, start:'datum', len:'dagar', month:'cm', what:'dag'}
 const range=st=>st[o.start]?Array.from({length:o.len?st[o.len]:1},(_,i)=>addDays(st[o.start],i)):[];
 const isBusy=(ds,st)=>typeof o.busy==='function'?o.busy(ds,st):o.busy.has(ds);
 const html=st=>{
  const [y,m]=st[o.month].split('-').map(Number);const off=(new Date(y,m-1,1).getDay()+6)%7;const n=new Date(y,m,0).getDate();
  const sel=new Set(range(st));const minM=o.min.slice(0,7),maxM=o.max.slice(0,7);
  let cells='';for(let i=0;i<off;i++)cells+='<span></span>';
  for(let d=1;d<=n;d++){const ds=iso(new Date(y,m-1,d));const busy=isBusy(ds,st),out=ds<o.min||ds>o.max||(o.only&&!o.only.has(ds));const on=sel.has(ds),start=ds===st[o.start],clash=on&&busy;const mk=(!busy&&!out&&o.mark)?o.mark(ds,st):null;
   const lab=fmt(ds)+(busy?', '+(o.busyWord||'upptagen'):out?', går inte att välja':'')+(mk&&mk.label?', '+mk.label:'')+(start?(o.len?', vald första '+o.what:', vald'):on?', ingår i er period':'');
   cells+=`<button type="button" class="cd${busy?' busy':''}${on?' on':''}${start?' start':''}${clash?' clash':''}${mk&&mk.cls?' '+mk.cls:''}" data-d="${ds}" aria-label="${lab}" aria-pressed="${start}"${busy||out?' disabled':''}>${d}</button>`;}
  return `<div class="cal" role="group" aria-labelledby="calH"><div class="calhead"><button type="button" class="calnav" id="calPrev"${st[o.month]>minM?'':' disabled'} aria-label="Föregående månad"><span aria-hidden="true">‹</span></button><b id="calH" aria-live="polite">${MON[m-1][0].toUpperCase()+MON[m-1].slice(1)} ${y}</b><button type="button" class="calnav" id="calNext"${st[o.month]<maxM?'':' disabled'} aria-label="Nästa månad"><span aria-hidden="true">›</span></button></div>
  <div class="calgrid"><span class="dn">mån</span><span class="dn">tis</span><span class="dn">ons</span><span class="dn">tor</span><span class="dn">fre</span><span class="dn">lör</span><span class="dn">sön</span>${cells}</div>
  ${o.key||`<p class="calkey"><span><i class="k on"></i>Er period</span><span><i class="k busy"></i>Upptaget</span><span><i class="k free"></i>Ledigt</span></p>`}</div>`;};
 const bind=(el,st,re)=>{
  el.querySelectorAll('.cd[data-d]').forEach(b=>b.onclick=()=>{st[o.start]=b.dataset.d;re();setTimeout(()=>el.querySelector(`.cd[data-d="${st[o.start]}"]`)?.focus(),0);});
  const mv=k=>{const [y,m]=st[o.month].split('-').map(Number);const d=new Date(y,m-1+k,1);st[o.month]=`${d.getFullYear()}-${String(d.getMonth()+1).padStart(2,'0')}`;re();setTimeout(()=>{const b=el.querySelector(k<0?'#calPrev':'#calNext');(b&&!b.disabled?b:el.querySelector(k<0?'#calNext':'#calPrev'))?.focus();},0);};
  el.querySelector('#calPrev').onclick=()=>mv(-1);el.querySelector('#calNext').onclick=()=>mv(1);};
 const clash=st=>range(st).some(d=>isBusy(d,st));
 return {html,bind,range,clash};
}

/* ---------- innehåll ---------- */
const NAVIMG = {aktiviteter:'p-sot.webp',bastu:'b-bastu.webp',upplevelser:'p-reset.webp',camping:'b-camping.webp',event:'b-event.webp',hela:'b-hela.webp'};
const NAVSUB = {bastu:'Vedeldad bastu · från 250 kr',upplevelser:'Färdiga dagar på Holmön',camping:'Tält eller lägenhet',event:'Dans, musik och våfflor',hela:'Bröllop, kickoff, retreat'};
const NAVSUBS = {upplevelser:[['Paket','upplevelser/index.html#paket'],['Aktiviteter','aktiviteter/index.html'],['Utan bokning','upplevelser/index.html#mer']],hela:[['Bröllop och fest','hela-loimos/index.html#planera'],['Företag','hela-loimos/index.html#foretag'],['Lokalerna','hela-loimos/index.html#lokaler']]};
const BOOK = [
 ['bastu','Bastu','2 h med kallbad','från 250 kr','bastu/index.html#boka','direkt'],
 ['paket','Paket','Färdiga dagar på utvalda datum','från 420 kr','upplevelser/index.html#paket','direkt'],
 ['akt','Aktivitet','Cykel, SUP, kajak, boule','från 100 kr','aktiviteter/index.html#boka','direkt'],
 ['bo','Boende','Tältplats eller lägenheten','från 150 kr','camping/index.html#boka','direkt'],
 ['fest','Bröllop och fest','Hyr hela gården','offert','hela-loimos/index.html#planera','forfragan'],
 ['ftg','Företag','Kickoff, konferens, lyxpaket','offert','hela-loimos/index.html#foretag','forfragan']];
const NAV = [['bastu','Bastu','bastu/index.html'],['upplevelser','Upplevelser','upplevelser/index.html'],['camping','Boende','camping/index.html'],['event','Event','event/index.html'],['hela','Hela Loimos','hela-loimos/index.html']];

const PLACES = [
 {n:1,t:'Färjan & hamnen',x:7.5,y:84,d:'Gratis färja från Norrfjärden, ca 45 minuter. Från hamnen är det 500 meter – följ stranden och skogsstigen till bron.',s:'Här börjar de flesta',img:'h-farja',cap:'Tecknad: färjan över Kvarken'},
 {n:2,t:'Parkeringen',x:51.8,y:68.5,d:'Kommer du med bil? Parkera här och följ stigen över bron upp till bastuträdgården.',s:'För dig med bil',img:'f-bron',cap:'Foto: bron och vägen mot parkeringen'},
 {n:3,t:'Stranden & havet',x:6.4,y:46,d:'Sandstranden nedanför gården, där bäcken rinner ut i havet. Ta ett dopp mellan bastupassen.',s:'Havsdopp året runt',img:'f-solnedgang',cap:'Foto: solnedgång från klipporna på Holmön'},
 {n:4,t:'Campingen i skogen',x:21.5,y:79.5,d:'Tältplats bland granarna med eldstad och en liten stuga.',s:'150 kr per person och dygn',c:'Välj datum',h:'camping/index.html',img:'b-camping',cap:'Tecknad: tältplatsen i skogen'},
 {n:5,t:'Gläntan',x:30.6,y:70.5,d:'En meditationsplats i skogen, med trädäck och kuddar mitt bland granarna.',s:'Stillhet och yoga ute',img:'p-reset',cap:'Så blir det: Gläntan'},
 {n:6,t:'Skogsträdgården',x:28.6,y:51,d:'Fruktträd och hagtorn vid bäcken – och en golfgreen till.',s:'Vid bäcken'},
 {n:7,t:'Yogastudion & uteserveringen',x:53.4,y:37.5,d:'Ljus yogastudio i Logens södra del, och ett trädäck med uteservering mot bäcken.',s:'Ingår när ni hyr hela Loimos',c:'Läs om lokalerna',h:'hela-loimos/index.html',img:'f-yoga',cap:'Foto: yogaklass i studion'},
 {n:8,t:'Logen – chill bar',x:51.4,y:13.6,d:'Baren i Logens åttakantiga gavel, med utsikt åt alla håll. Lägenheter och kök ligger i mittdelen.',s:'Fest, kickoff, bröllop',c:'Skicka intresseanmälan',h:'hela-loimos/index.html',img:'f-panget',cap:'Foto: Kafé Panget och trädäcket idag'},
 {n:9,t:'Uteköket',x:61.5,y:11.6,d:'Grill, pizzaugn och långbord för mat över öppen eld.',s:'Ingår i flera paket',c:'Se upplevelser',h:'upplevelser/index.html'},
 {n:10,t:'Paviljongen & scenen',x:62.2,y:27,d:'Dansbanan där många på ön har glada minnen – nu med scen för musik och dans.',s:'Dans och livemusik',c:'Se event',h:'event/index.html',img:'f-dansbanan',cap:'Foto: dansbanan en sommardag'},
 {n:11,t:'Gårdshuset & orangeriet',x:69.7,y:41.5,d:'Det gamla huset blir gårdshus med ett orangeri längs framsidan. Här håller vi på att bygga.',s:'Byggs om',soon:1,img:'f-logen',cap:'Foto: gårdshusen idag – här byggs det om'},
 {n:12,t:'Odlingen & lekplatsen',x:90.6,y:53.5,d:'Odlingslotter, hallonbuskar och en lekplats med gungor, rutschkana och sandlåda.',s:'För stora och små'},
 {n:13,t:'Bastun',x:74.2,y:21.8,d:'Vedeldad bastu mitt i bastuträdgården, med eldplats och vilplatser runt omkring.',s:'Öppnar augusti 2027',c:'Välj tid',h:'bastu/index.html#boka',soon:1,img:'b-bastu',cap:'Så blir det: bastun och kallbaden'},
 {n:14,t:'Kallbadet',x:76.8,y:10.2,d:'Tre kallbad på ett trädäck, alldeles intill bastun.',s:'Öppnar augusti 2027',c:'Boka bastu',h:'bastu/index.html#boka',soon:1,img:'b-bastu',cap:'Så blir det: kallbaden vid bastun'},
 {n:15,t:'Tjärnen & vilplatsen',x:87.6,y:18.4,d:'En lugn tjärn med brygga, och en stenring under ett träd där man svalkar sig efter bastun.',s:'I bastuträdgården',soon:1},
 {n:16,t:'SUP & badstigen',x:15.6,y:13.5,d:'Paddla SUP längs stranden. Badstigen går längs staketet och vidare upp i skogen.',s:'Vid stranden'},
 {n:17,t:'Sanden – tält & golf',x:31.6,y:17.4,d:'Tältplats på sanden, eldstad och en liten golfgreen med havsutsikt.',s:'Tältplats och kortgolf',c:'Välj datum',h:'camping/index.html',img:'b-camping',cap:'Tecknad: tält och eldstad'},
 {n:18,t:'Mot Berguddens fyr',x:95.2,y:86,d:'En vandring längs kusten till Berguddens fyr – perfekt innan eller efter bastun.',s:'Vandring',img:'f-fyr',cap:'Foto: Berguddens fyr'}];

const PACKAGES = [
 {id:'reset',name:'Reset',img:'img/p-reset.webp',alt:'Tecknad bild: fyra personer i filtar sitter på kuddar på ett runt trädäck i en solig glänta bland granar, en ledare står framför dem, cyklar lutar mot en gran och bastun skymtar i bakgrunden.',short:'Ett dygn av återhämtning: bastu, focusing somatics, vandring och vegetarisk middag.',incl:['Övernattning på Prästgården','Focusing somatics, gruppklass','Bastu och välkomstbubbel','Picknickväska för lunchvandring','Vegetarisk middag','Karta över vandringsleder och cykel'],price:2400,unit:'person',max:12,dates:['2027-09-18','2027-10-02','2027-11-06']},
 {id:'sot',name:'Söt tand',img:'img/p-sot.webp',alt:'Tecknad bild: kanelbullar, bärpaj och saft på ett bord vid ett rött staket, tre cyklar med korgar och två cyklister på grusvägen mot havet.',short:'Smaka Holmön: fyra smakstopp på cykel och middag över öppen eld innan färjan hem.',incl:['Båtmuseet med hemrökt sik','Fyra smakstopp runt ön','Picknickkorg med kaffe och kaka','Cykel och vandringskarta','Middag över öppen eld på Loimos','Utökat paket: lägg till bastubad och övernattning – priset beror på boende'],price:580,unit:'person',variants:[['utan','Bara dagen',580],['bastu','Dagen + bastubad',830],['talt','+ bastu och tältplats över natten',980],['rum','+ bastu och rum i lägenheten',1205]],max:16,dates:['2027-06-05','2027-07-03','2027-08-07']},
 {id:'kalas',name:'Kalaset mitt på dan',img:'img/p-kalas.webp',alt:'Tecknad bild: vänner vid ett långbord med pizza framför logen, uteköket med vedugn till höger.',short:'Guidad tur, bastu, pizza och lunchbeat – hemma igen innan kvällen.',incl:['Kaffe och smörgås vid ankomst','Guidad tur om arkitektur, natur och öns historia','Bastubad','Pizza från vedugnen','Lunchbeat med dj'],price:420,unit:'person',variants:[['utan','Utan ölprovning',420],['med','Med öl- eller ginprovning',820]],max:30,dates:['2027-08-21','2027-09-04','2027-09-25']},
 {id:'getaway',name:'Romantisk getaway',img:'img/p-getaway.webp',alt:'Tecknad bild: ett par i en filt på bryggan vid tjärnen, den röda bastun med lysande fönster, eldplatsen, tre kallbad vid staketet och norrsken på himlen.',short:'Lämna mobilen på färjan. Uppvärmd bastu, kallbad, mysigt boende och middag på Novas Hamnkrog.',incl:['Morgonrockar och tofflor','Övernattning','Enskild bastu','Picknickkorg och cyklar','Flaska bubbel','Middag på Novas Hamnkrog'],price:4250,unit:'par',max:1,dates:['2027-09-17','2027-10-15','2027-11-12']}];

const EVENTS = [
 {d:'2027-01-30',t:'Skotervåffelcafé',tid:'12–16',var:'Gårdshuset',pris:'Fri entré',txt:'Åk skoter över isen och värm dig med våfflor och kaffe.'},
 {d:'2027-02-26',t:'Pizza & bärs',tid:'18–22',var:'Uteköket',pris:'195 kr',txt:'Pizza från vedugnen och öl från Västerbotten.'},
 {d:'2027-03-20',t:'Dans i logen',tid:'19–24',var:'Logen',pris:'150 kr',txt:'Livemusik och dans i den gamla logen – precis som förr.'},
 {d:'2027-06-12',t:'Bouleturnering',tid:'13–17',var:'Bouleplanen',pris:'100 kr/lag',txt:'Lag om två. Pris till vinnarna och korv från grillen.'},
 {d:'2027-07-03',t:'Musik på sanden',tid:'15–23',var:'Stranden',pris:'250 kr',txt:'Minifestival på stranden med lokala band och mat över öppen eld.'},
 {d:'2027-08-14',t:'Bastun öppnar',tid:'16–22',var:'Bastuträdgården',pris:'Fri entré',txt:'Vi tänder bastun för första gången. Kom och prova!'}];

/* ---------- lagring (demo) ---------- */
const KEY = 'loimos-bokningar-v1';
const SEED = [
 {id:'LOI-2046',typ:'aktivitet',vad:'Kajaktur',datum:'2027-08-15',tid:'9–12',antal:4,pris:1800,namn:'Lisa Wiklund',epost:'lisa@exempel.se',tel:'070-232 32 32',medd:'',status:'Bekräftad',skapad:'2026-12-09 10:10'},
 {id:'LOI-2047',typ:'camping',vad:'Hela lägenheten',datum:'2027-08-12',tid:'3 nätter',antal:5,pris:6750,namn:'Familjen Strand',epost:'strand@exempel.se',tel:'070-343 43 43',medd:'Två barn.',status:'Bekräftad',skapad:'2026-12-09 11:30'},
 {id:'LOI-2040',typ:'bastu',vad:'Gemensam bastu',datum:'2027-08-16',tid:'18–20',antal:4,pris:1000,namn:'Karin Holm',epost:'karin@exempel.se',tel:'070-444 12 12',medd:'',status:'Bekräftad',skapad:'2026-12-05 14:20'},
 {id:'LOI-2041',typ:'bastu',vad:'Gemensam bastu',datum:'2027-08-14',tid:'20–22',antal:5,pris:1250,namn:'Petter Ek',epost:'petter@exempel.se',tel:'070-321 54 76',medd:'',status:'Bekräftad',skapad:'2026-12-05 16:02'},
 {id:'LOI-2042',typ:'paket',vad:'Paket: Reset',datum:'2027-08-17',tid:'1 dygn',antal:2,pris:4800,namn:'Elin Sandberg',epost:'elin@exempel.se',tel:'073-121 21 21',medd:'Vegetariskt, tack.',status:'Bekräftad',skapad:'2026-12-06 08:44'},
 {id:'LOI-2043',typ:'camping',vad:'Tältplats',datum:'2027-08-18',tid:'3 nätter',antal:2,pris:900,namn:'Oskar Lund',epost:'oskar@exempel.se',tel:'070-765 43 21',medd:'',status:'Bekräftad',skapad:'2026-12-06 12:10'},
 {id:'LOI-2044',typ:'bastu',vad:'Hela bastun',datum:'2027-08-19',tid:'20–22',antal:8,pris:1200,namn:'Team Norrsken AB',epost:'hej@norrsken-ab.se',tel:'090-55 66 77',medd:'Kickoffkväll.',status:'Bekräftad',skapad:'2026-12-06 15:33'},
 {id:'LOI-2045',typ:'forfragan',vad:'Hela Loimos – kickoff',datum:'2027-08-27',tid:'2 dagar',antal:24,pris:null,namn:'Västerbotten Design',epost:'info@vbdesign.se',tel:'090-77 88 99',medd:'Workshop dag 1, bastu och middag på kvällen.',status:'Ny förfrågan',skapad:'2026-12-08 13:40',extra:{Övernattning:'Ja, ca 20 personer',Mat:'Middag i Logen',Aktiviteter:'Bastu, Yoga'}},
 {id:'LOI-2048',typ:'bastu',vad:'Hela bastun',datum:'2027-08-14',tid:'18–20',antal:6,pris:1200,namn:'Anna Lindqvist',epost:'anna@exempel.se',tel:'070-123 45 67',medd:'Vi vill gärna hyra 6 handdukar.',status:'Bekräftad',skapad:'2026-12-07 18:42'},
 {id:'LOI-2049',typ:'bastu',vad:'Gemensam bastu',datum:'2027-08-14',tid:'16–18',antal:2,pris:500,namn:'Johan Berg',epost:'johan@exempel.se',tel:'070-222 33 44',medd:'',status:'Bekräftad',skapad:'2026-12-07 19:05'},
 {id:'LOI-2050',typ:'camping',vad:'Tältplats',datum:'2027-08-13',tid:'2 nätter',antal:3,pris:900,namn:'Sara Nilsson',epost:'sara@exempel.se',tel:'073-555 66 77',medd:'Vi kommer med cykel.',status:'Bekräftad',skapad:'2026-12-07 20:11'},
 {id:'LOI-2051',typ:'paket',vad:'Paket: Kalaset mitt på dan (med ölprovning)',datum:'2027-08-21',tid:'Heldag',antal:8,pris:6560,namn:'Umeå Bokcirkel',epost:'bokcirkel@exempel.se',tel:'090-12 34 56',medd:'',status:'Bekräftad',skapad:'2026-12-08 09:30'},
 {id:'LOI-2052',typ:'bastu',vad:'Gemensam bastu',datum:'2027-08-15',tid:'16–18',antal:1,pris:250,namn:'Lina Öberg',epost:'lina@exempel.se',tel:'070-987 65 43',medd:'',status:'Avbokad',skapad:'2026-12-08 10:02'},
 {id:'LOI-2053',typ:'forfragan',vad:'Hela Loimos – bröllop',datum:'2027-09-10',tid:'3 dagar',antal:80,pris:null,namn:'Maja och Erik',epost:'maja@exempel.se',tel:'070-111 22 33',medd:'Vi drömmer om vigsel på stranden och middag i logen.',status:'Ny förfrågan',skapad:'2026-12-08 11:15',extra:{Övernattning:'Ja, ca 40 personer',Mat:'Catering – vilda kocken',Aktiviteter:'Bastu, Dans, Naturvandring'}}];
const store = {
 all(){ try{ const v = JSON.parse(localStorage.getItem(KEY)); if (Array.isArray(v)) return v; }catch(e){} return SEED.map(o => ({...o})); },
 save(l){ try{ localStorage.setItem(KEY, JSON.stringify(l)); }catch(e){} },
 add(b){ const l = this.all(); l.push(b); this.save(l); },
 update(id, ch){ const l = this.all(); const b = l.find(x => x.id === id); if (b) Object.assign(b, ch); this.save(l); return b; },
 reset(){ try{ localStorage.removeItem(KEY); }catch(e){} },
 nextId(){ const n = Math.max(2047, ...this.all().map(b => +String(b.id).split('-')[1] || 0)); return 'LOI-' + (n+1); }
};
const stamp = () => { const d = new Date(); return iso(d) + ' ' + String(d.getHours()).padStart(2,'0') + ':' + String(d.getMinutes()).padStart(2,'0'); };

/* ---------- bastuns lediga tider (exempel) ---------- */
const SLOTS = ['16–18','18–20','20–22'];
function bastuDay(ds){
 const fullDays = ['2027-08-13','2027-08-28'];
 const bs = store.all().filter(b => b.typ==='bastu' && b.datum===ds && b.status!=='Avbokad');
 const pat = [0,3,0,6,2,0,8,0,4];                                   // fasta exempeltal: redan bokade platser
 return SLOTS.map((tid,i) => {
  if (fullDays.includes(ds)) return {tid, kvar:0};
  const mine = bs.filter(b => b.tid===tid);
  if (mine.some(b => b.vad==='Hela bastun')) return {tid, kvar:0};
  const taken = pat[(parse(ds).getDate() + i*3) % 9] + mine.reduce((a,b)=>a+b.antal,0);
  return {tid, kvar:Math.max(0, 10-taken)};
 });
}


/* ---------- mobil: åtgärdsrad i tumzonen ---------- */
function bottomBar(){
 if (page==='admin') return;
 const CTA = {start:['Boka bastu','bastu/index.html#boka','Pass på 2 h · från 250 kr'],bastu:['Välj tid','#boka','Från 250 kr per person'],upplevelser:['Välj paket','#boka','Från 420 kr per person'],camping:['Boka tältplats','#boka','150 kr per person och dygn'],event:['Hyr hela Loimos','hela-loimos/index.html#boka','För ert eget event'],hela:['Skicka intresseanmälan','#boka','Svar inom 48 timmar']}[page];
 if (!CTA) return;
 const href = CTA[1].startsWith('#') ? CTA[1] : url(CTA[1]);
 const el = document.createElement('div'); el.className='mbar2'; el.setAttribute('aria-hidden','true');
 el.innerHTML = `<span class="mb-t"><b>${CTA[2]}</b></span><a class="btn" href="${href}" tabindex="-1">${CTA[0]} →</a>`;
 document.body.appendChild(el);
 const target = document.getElementById('boka'), foots = [...document.querySelectorAll('.shore, footer.foot')];
 let hideTarget=false; const seen=new Set(); let hideFoot=false;
 const upd = () => { const f=document.querySelector('.shore'); const nearFoot=f&&f.getBoundingClientRect().top<innerHeight*0.85; const show = scrollY > innerHeight*0.6 && !hideTarget && !nearFoot; el.classList.toggle('on', show); };
 const io = new IntersectionObserver(es => { es.forEach(e => { if (e.target===target) hideTarget=e.isIntersecting; else { e.isIntersecting?seen.add(e.target):seen.delete(e.target); hideFoot=seen.size>0; } }); upd(); }, {rootMargin:'0px 0px -20% 0px'});
 if (target) io.observe(target); foots.forEach(f=>io.observe(f));
 addEventListener('scroll', upd, {passive:true}); upd();
}

/* ---------- bokningsväljare (samma på alla sidor) ---------- */
function bookHub(pre){
 const g=(m,h)=>`<div class="bh-g"><p class="bh-t">${h}</p><ul>${BOOK.filter(x=>x[5]===m).map(([k,t,d,p,h2])=>`<li><a href="${url(h2)}" class="bh-i"><span class="bh-n">${t}</span><span class="bh-d">${d}</span><span class="bh-p">${p}</span></a></li>`).join('')}</ul></div>`;
 return `<div class="bh">${g('direkt','Boka direkt – välj dag och tid')}${g('forfragan','Skicka förfrågan – vi återkommer med offert')}</div>`;
}
/* ---------- meny + sidfot ---------- */
const SMALL=new Set(['karta','p-reset','p-sot','p-kalas','p-getaway','b-bastu','b-bastu-inne','b-camping','b-hela','b-event','f-panget','f-dansbanan','d-spov','d-ronn','d-sal','d-orn','h-brygga','h-talt','h-orn-dyk','h-farja','f-yoga','f-uteservering','f-bron','f-fyr','f-solnedgang','f-snaxvagn','f-logen']);
function lazyImgs(){document.querySelectorAll('img').forEach(i=>{
 if(!i.closest('.hero,.stage,.scene')&&!i.hasAttribute('loading')){i.loading='lazy';i.decoding='async';}
 const m=(i.getAttribute('src')||'').match(/^(.*img\/)([a-z0-9-]+)\.webp$/);
 if(m&&SMALL.has(m[2])&&!i.srcset){const small=m[2].startsWith('d-')||m[2].startsWith('h-')?420:800;i.srcset=`${m[1]}${m[2]}-s.webp ${small}w, ${m[1]}${m[2]}.webp 1400w`;i.sizes=i.closest('.nav')?'64px':`(max-width:700px) 60vw, ${Math.max(160,Math.round(i.getBoundingClientRect().width||600))}px`;}
});}
function chrome(){
 const nav = document.getElementById('nav');
 if (nav) {
  nav.outerHTML = `<nav class="nav" id="topnav" aria-label="Huvudmeny">
   <a class="logo" href="${url('index.html')}" aria-label="Loimos – till startsidan"><img class="mark" src="${url('img/logo-mark.webp')}" alt="" width="44" height="44"><span class="lw"><span class="ln">Loimos</span><span class="ls">Bastuträdgård · Holmön</span></span></a>
   <ul id="navlist">${NAV.map(([k,t,h]) => { const subs=NAVSUBS[k]; const cur=k===page||(k==='upplevelser'&&page==='aktiviteter');
     return `<li class="${subs?'has':''}"><a href="${url(h)}"${cur?' aria-current="page"':''}><img class="nthumb" src="${url('img/'+NAVIMG[k])}" alt="" loading="lazy"><span class="nt">${t}</span><span class="nsub">${NAVSUB[k]}</span></a>${subs?`<ul class="sub" aria-label="${t}">${subs.map(([st,sh])=>`<li><a href="${url(sh)}"${(st==='Aktiviteter'&&page==='aktiviteter')?' aria-current="page"':''}>${st}</a></li>`).join('')}</ul>`:''}</li>`;}).join('')}<li class="nfoot"><a href="${url('index.html#hit')}"><span>Gratis färja från Norrfjärden, ca 45 min</span><b>Så hittar du hit →</b></a></li></ul>
   <div class="navR"><button class="menuBtn" id="menuBtn" aria-expanded="false" aria-controls="navlist">Meny</button><button type="button" class="btn" id="bokBtn" aria-expanded="false" aria-controls="bokPanel">Boka <span aria-hidden="true">▾</span></button></div>
   <div class="bokpanel" id="bokPanel" hidden><p class="bp-h">Vad vill du boka?</p>${bookHub('bp')}</div></nav>`;
  const t = document.getElementById('topnav'), b = document.getElementById('menuBtn');
  b.addEventListener('click', () => { const o = t.classList.toggle('open'); b.setAttribute('aria-expanded', o); b.textContent = o ? 'Stäng' : 'Meny'; document.documentElement.classList.toggle('navlock', o); if(o) t.querySelector('#navlist a')?.focus(); });
  addEventListener('keydown', e => { if (e.key==='Escape' && t.classList.contains('open')) b.click(); });
  const bb=document.getElementById('bokBtn'),bp=document.getElementById('bokPanel');
  const bpSet=o=>{bp.hidden=!o;bb.setAttribute('aria-expanded',o);if(o)bp.querySelector('a')?.focus();};
  bb.addEventListener('click',e=>{e.stopPropagation();if(t.classList.contains('open'))b.click();bpSet(bp.hidden);});
  document.addEventListener('click',e=>{if(!bp.hidden&&!bp.contains(e.target))bpSet(false);});
  addEventListener('keydown',e=>{if(e.key==='Escape'&&!bp.hidden){bpSet(false);bb.focus();}});
  bottomBar();
 }
 const ft = document.getElementById('foot');
 if (ft) ft.outerHTML = `<div class="shore" aria-hidden="true">
<img class="sealimg m-${motif.k}" src="${url(motif.src)}" alt="">
<div class="rise"><img src="${url('img/wordmark.webp')}" alt="" loading="lazy" decoding="async"></div>
<svg class="sea" viewBox="0 0 1440 90" preserveAspectRatio="none">
<defs><clipPath id="sc1"><path d="M0 90V34c60-16 120-16 180 0s120 16 180 0 120-16 180 0 120 16 180 0 120-16 180 0 120 16 180 0 120-16 180 0 120 16 180 0v56z"/></clipPath><clipPath id="sc2"><path d="M0 90V54c45-12 90-12 135 0s90 12 135 0 90-12 135 0 90 12 135 0 90-12 135 0 90 12 135 0 90-12 135 0 90 12 135 0 90-12 135 0 90 12 135 0 90-12 135 0v36z"/></clipPath></defs>
<path d="M0 90V34c60-16 120-16 180 0s120 16 180 0 120-16 180 0 120 16 180 0 120-16 180 0 120 16 180 0 120-16 180 0 120 16 180 0v56z" fill="#3F877C"/>
<g clip-path="url(#sc1)"><g fill="none" stroke="#0E4A43" stroke-width="1.1" stroke-linecap="round" opacity=".55" vector-effect="non-scaling-stroke"><path d="M340 32.7q19 -0.8 39 0"/><path d="M96 40.4q33 -1.4 66 0"/><path d="M1102 35.8q23 -0.9 46 0"/><path d="M249 32.8q15 -1.5 29 0"/><path d="M1194 51.0q30 -0.8 60 0"/><path d="M446 46.3q28 -1.5 56 0"/><path d="M1267 32.3q25 -1.3 50 0"/><path d="M729 34.6q21 -0.7 43 0"/><path d="M1346 52.5q23 -0.9 46 0"/><path d="M1309 44.9q32 -1.4 64 0"/><path d="M732 40.8q25 -1.0 49 0"/><path d="M232 37.9q30 -0.6 60 0"/><path d="M67 46.3q16 -1.1 33 0"/><path d="M679 38.9q35 -0.8 70 0"/><path d="M594 35.3q25 -0.9 51 0"/><path d="M512 49.4q17 -1.2 35 0"/><path d="M1302 32.6q11 -0.8 21 0"/><path d="M1102 46.0q15 -0.9 30 0"/><path d="M256 41.9q10 -1.3 20 0"/><path d="M1290 54.8q28 -1.6 56 0"/><path d="M26 37.5q34 -1.4 68 0"/><path d="M591 54.5q25 -1.4 50 0"/><path d="M423 35.0q21 -0.7 41 0"/><path d="M550 55.0q18 -0.6 35 0"/><path d="M65 34.4q29 -1.0 59 0"/><path d="M418 32.5q35 -1.0 69 0"/><path d="M299 31.5q10 -0.8 21 0"/><path d="M975 33.9q10 -1.1 20 0"/><path d="M359 55.9q12 -1.1 24 0"/><path d="M1114 40.6q35 -1.1 69 0"/><path d="M348 40.7q10 -1.0 20 0"/><path d="M358 53.1q31 -1.1 61 0"/><path d="M46 36.6q15 -0.8 31 0"/><path d="M333 52.6q13 -0.7 25 0"/><path d="M1336 44.7q35 -1.0 70 0"/><path d="M1297 47.0q30 -1.3 59 0"/><path d="M712 32.4q14 -1.5 29 0"/><path d="M1296 54.0q18 -1.3 36 0"/><path d="M1151 46.7q30 -1.1 60 0"/><path d="M943 47.8q16 -1.5 32 0"/><path d="M1377 31.9q34 -1.6 68 0"/><path d="M962 31.2q32 -0.7 65 0"/><path d="M1395 47.3q11 -0.8 21 0"/><path d="M915 44.8q28 -1.5 57 0"/><path d="M315 30.1q33 -0.6 66 0"/><path d="M1262 33.0q30 -1.4 60 0"/><path d="M1264 44.3q32 -0.8 64 0"/><path d="M967 38.6q32 -1.4 64 0"/><path d="M679 43.7q10 -0.6 19 0"/><path d="M856 42.7q31 -1.2 63 0"/><path d="M200 39.4q29 -1.1 58 0"/><path d="M15 51.8q31 -0.7 61 0"/><path d="M782 39.9q29 -0.9 59 0"/><path d="M337 42.7q34 -0.7 68 0"/><path d="M165 46.1q32 -1.1 64 0"/><path d="M625 52.3q29 -0.7 58 0"/><path d="M1269 35.1q17 -1.4 34 0"/><path d="M608 50.8q13 -1.5 27 0"/><path d="M254 33.9q22 -0.9 44 0"/><path d="M780 53.5q27 -0.6 55 0"/><path d="M449 44.2q22 -1.3 43 0"/><path d="M697 32.0q15 -1.4 31 0"/><path d="M514 49.9q35 -1.2 69 0"/><path d="M974 45.8q17 -1.5 34 0"/><path d="M673 53.7q17 -1.5 34 0"/><path d="M1133 45.9q20 -0.7 41 0"/><path d="M1110 39.4q26 -0.7 52 0"/><path d="M119 33.7q30 -0.8 60 0"/><path d="M1299 39.7q24 -1.0 48 0"/><path d="M894 32.4q19 -1.5 39 0"/><path d="M259 47.0q17 -0.9 35 0"/><path d="M33 30.5q34 -1.4 67 0"/><path d="M1154 51.0q34 -0.8 68 0"/><path d="M841 42.9q24 -1.5 48 0"/><path d="M1095 55.2q12 -1.3 24 0"/><path d="M973 49.4q25 -1.4 50 0"/><path d="M436 54.1q20 -1.2 39 0"/><path d="M1291 48.3q17 -0.8 34 0"/><path d="M470 46.3q35 -1.5 70 0"/><path d="M576 40.4q30 -0.9 61 0"/><path d="M593 30.3q14 -1.1 28 0"/><path d="M998 46.0q18 -1.6 37 0"/><path d="M897 34.1q11 -1.6 22 0"/><path d="M1422 53.9q25 -0.9 49 0"/><path d="M132 36.7q15 -1.5 30 0"/><path d="M1285 50.2q13 -0.8 26 0"/><path d="M431 54.6q13 -1.4 26 0"/><path d="M980 44.2q34 -0.9 68 0"/><path d="M755 34.1q12 -0.6 23 0"/><path d="M456 33.2q11 -1.6 21 0"/><path d="M416 53.1q27 -1.3 55 0"/><path d="M943 54.8q32 -1.3 64 0"/><path d="M806 48.0q28 -1.2 56 0"/><path d="M724 34.0q31 -1.1 62 0"/><path d="M98 34.4q32 -0.9 63 0"/><path d="M564 47.7q31 -0.9 63 0"/><path d="M557 41.0q10 -1.5 19 0"/><path d="M27 55.0q13 -0.8 26 0"/><path d="M1222 51.4q15 -1.2 30 0"/><path d="M686 48.7q14 -1.4 28 0"/><path d="M1435 48.4q33 -1.5 66 0"/><path d="M546 52.0q31 -1.2 61 0"/><path d="M154 46.1q33 -0.9 65 0"/><path d="M931 53.3q25 -0.6 49 0"/><path d="M910 36.6q31 -1.3 63 0"/><path d="M443 53.3q25 -0.9 51 0"/><path d="M1201 53.2q32 -1.5 64 0"/><path d="M948 48.2q25 -1.1 49 0"/><path d="M1422 39.2q11 -1.3 22 0"/><path d="M717 44.2q25 -0.8 49 0"/><path d="M289 31.9q29 -1.5 59 0"/><path d="M1003 33.0q34 -1.4 69 0"/><path d="M733 30.0q31 -1.2 62 0"/><path d="M896 30.5q28 -0.6 56 0"/><path d="M688 33.8q18 -1.5 37 0"/><path d="M1078 51.2q17 -1.0 34 0"/><path d="M871 30.9q20 -1.6 39 0"/><path d="M1086 52.4q17 -1.3 34 0"/><path d="M1136 48.3q20 -0.8 41 0"/><path d="M26 53.1q33 -0.9 66 0"/><path d="M1088 40.6q25 -1.4 51 0"/><path d="M463 46.1q16 -1.1 31 0"/><path d="M43 36.9q16 -1.5 33 0"/><path d="M191 49.7q11 -1.6 23 0"/><path d="M239 32.4q15 -1.5 29 0"/><path d="M963 53.2q22 -0.7 44 0"/><path d="M490 41.8q35 -0.8 69 0"/><path d="M352 51.9q12 -1.6 24 0"/><path d="M427 44.7q26 -1.5 52 0"/><path d="M109 52.0q14 -1.3 27 0"/><path d="M39 49.9q14 -0.8 27 0"/><path d="M50 38.4q18 -1.6 35 0"/><path d="M874 39.5q35 -0.8 69 0"/><path d="M310 54.9q34 -1.3 67 0"/><path d="M1409 31.5q32 -1.3 65 0"/><path d="M962 51.9q12 -0.8 23 0"/><path d="M198 42.4q23 -1.1 46 0"/><path d="M522 49.3q31 -1.4 62 0"/><path d="M55 34.0q15 -0.8 29 0"/><path d="M826 35.1q25 -0.9 50 0"/><path d="M524 48.4q34 -0.8 67 0"/><path d="M501 55.5q15 -0.6 29 0"/><path d="M275 51.5q28 -1.5 56 0"/><path d="M716 31.1q17 -1.3 34 0"/><path d="M566 33.6q19 -1.1 38 0"/><path d="M513 41.6q13 -0.6 25 0"/><path d="M1129 49.0q20 -0.7 40 0"/><path d="M426 44.5q32 -1.1 65 0"/><path d="M1402 43.7q14 -1.2 27 0"/><path d="M864 45.6q28 -0.6 56 0"/></g><g fill="none" stroke="#CFE6DC" stroke-width="1.2" stroke-linecap="round" opacity=".55" vector-effect="non-scaling-stroke"><path d="M629 47.6q7 -0.6 13 0"/><path d="M263 36.3q10 -0.9 20 0"/><path d="M914 33.7q9 -1.3 18 0"/><path d="M784 51.1q16 -0.9 32 0"/><path d="M483 41.8q12 -1.0 23 0"/><path d="M1242 34.3q11 -0.7 21 0"/><path d="M1272 43.1q17 -0.7 34 0"/><path d="M1024 43.1q6 -1.4 11 0"/><path d="M1259 31.8q16 -1.4 33 0"/><path d="M871 42.0q8 -0.7 16 0"/><path d="M685 49.1q8 -1.1 15 0"/><path d="M407 45.2q17 -1.5 33 0"/><path d="M414 39.2q5 -1.1 10 0"/><path d="M1229 48.6q6 -1.0 12 0"/><path d="M115 39.3q16 -0.9 32 0"/><path d="M1218 51.0q15 -0.8 30 0"/><path d="M1322 50.3q17 -0.6 34 0"/><path d="M5 36.4q11 -1.0 22 0"/><path d="M133 44.1q13 -1.2 26 0"/><path d="M735 42.1q13 -0.7 27 0"/><path d="M628 33.0q6 -1.4 12 0"/><path d="M467 37.5q8 -1.2 17 0"/><path d="M170 44.1q6 -1.6 12 0"/><path d="M226 46.9q12 -1.0 23 0"/><path d="M438 37.9q14 -1.1 28 0"/><path d="M772 35.4q12 -0.8 25 0"/><path d="M695 44.3q12 -1.2 23 0"/><path d="M821 34.3q16 -1.3 33 0"/><path d="M1045 51.0q10 -0.9 21 0"/><path d="M438 37.0q9 -0.9 17 0"/><path d="M301 40.6q9 -1.0 17 0"/><path d="M956 36.9q15 -1.4 31 0"/><path d="M473 48.4q7 -0.7 14 0"/><path d="M1433 30.7q5 -1.5 10 0"/><path d="M4 44.4q12 -0.8 23 0"/><path d="M354 51.3q10 -0.8 19 0"/><path d="M636 46.1q8 -0.7 17 0"/><path d="M1139 32.1q6 -0.6 11 0"/><path d="M1431 39.6q14 -1.2 28 0"/><path d="M1404 37.5q9 -1.3 18 0"/></g></g>
<path d="M0 34c60-16 120-16 180 0s120 16 180 0 120-16 180 0 120 16 180 0 120-16 180 0 120 16 180 0 120-16 180 0 120 16 180 0" fill="none" stroke="#0B3B35" stroke-width="2.2" vector-effect="non-scaling-stroke"/>
<path d="M0 90V54c45-12 90-12 135 0s90 12 135 0 90-12 135 0 90 12 135 0 90-12 135 0 90 12 135 0 90-12 135 0 90 12 135 0 90-12 135 0 90 12 135 0 90-12 135 0v36z" fill="#155249"/>
<g clip-path="url(#sc2)"><g fill="none" stroke="#062E29" stroke-width="1.2" stroke-linecap="round" opacity=".6" vector-effect="non-scaling-stroke"><path d="M1 61.5q33 -1.2 66 0"/><path d="M705 76.4q24 -1.3 47 0"/><path d="M565 54.2q22 -0.8 44 0"/><path d="M39 59.4q15 -1.1 29 0"/><path d="M1062 71.7q37 -0.9 73 0"/><path d="M964 75.1q22 -1.5 45 0"/><path d="M148 75.9q37 -1.6 73 0"/><path d="M1196 70.5q24 -1.3 47 0"/><path d="M1265 67.0q29 -1.5 58 0"/><path d="M410 60.7q12 -1.5 24 0"/><path d="M906 69.5q18 -0.8 36 0"/><path d="M689 74.8q21 -1.0 43 0"/><path d="M602 74.0q15 -1.5 29 0"/><path d="M17 70.2q33 -1.1 66 0"/><path d="M1068 59.3q15 -1.0 30 0"/><path d="M382 70.6q27 -1.3 55 0"/><path d="M1405 72.1q34 -1.6 68 0"/><path d="M1337 71.3q21 -1.1 42 0"/><path d="M1088 72.5q37 -1.3 74 0"/><path d="M963 58.6q29 -0.8 58 0"/><path d="M932 56.6q12 -1.6 23 0"/><path d="M1253 59.9q12 -1.4 25 0"/><path d="M1111 56.0q35 -1.4 69 0"/><path d="M827 59.1q13 -0.7 25 0"/><path d="M635 70.8q30 -0.8 59 0"/><path d="M1149 53.6q29 -0.8 58 0"/><path d="M8 57.0q34 -0.8 68 0"/><path d="M20 64.5q21 -1.2 42 0"/><path d="M831 70.4q38 -0.9 75 0"/><path d="M914 55.1q18 -0.7 37 0"/><path d="M1241 60.8q32 -1.5 63 0"/><path d="M554 57.4q18 -1.1 36 0"/><path d="M558 53.8q36 -1.2 71 0"/><path d="M1256 74.0q32 -1.4 64 0"/><path d="M1014 63.1q35 -1.5 69 0"/><path d="M155 55.8q16 -1.1 32 0"/><path d="M1245 65.7q36 -1.0 72 0"/><path d="M814 58.4q30 -0.9 59 0"/><path d="M11 62.4q27 -1.5 55 0"/><path d="M412 76.1q35 -0.8 69 0"/><path d="M1121 76.3q39 -1.3 78 0"/><path d="M562 66.1q30 -1.2 60 0"/><path d="M272 75.0q27 -0.7 53 0"/><path d="M441 54.1q24 -0.7 49 0"/><path d="M763 59.2q35 -1.4 70 0"/><path d="M270 73.1q28 -0.9 56 0"/><path d="M1312 52.2q23 -1.2 45 0"/><path d="M234 64.8q37 -0.9 73 0"/><path d="M1020 56.9q39 -1.6 79 0"/><path d="M238 71.9q21 -0.6 41 0"/><path d="M304 70.9q24 -1.1 49 0"/><path d="M184 56.5q22 -1.1 43 0"/><path d="M1181 63.7q21 -1.5 41 0"/><path d="M994 71.7q34 -1.1 69 0"/><path d="M375 54.9q30 -1.3 60 0"/><path d="M1299 75.9q26 -1.1 51 0"/><path d="M1389 54.2q22 -1.1 44 0"/><path d="M866 67.9q16 -1.1 31 0"/><path d="M253 62.0q16 -0.9 32 0"/><path d="M903 62.4q16 -1.1 32 0"/><path d="M965 59.8q19 -1.0 38 0"/><path d="M1002 52.9q31 -0.7 61 0"/><path d="M1281 57.0q35 -0.6 70 0"/><path d="M710 58.7q34 -1.4 67 0"/><path d="M183 53.3q32 -1.0 64 0"/><path d="M537 61.1q22 -1.2 43 0"/><path d="M559 55.4q25 -1.6 49 0"/><path d="M1104 70.7q38 -1.0 76 0"/><path d="M522 72.6q14 -1.4 28 0"/><path d="M213 68.2q26 -1.4 52 0"/><path d="M91 69.5q35 -0.6 70 0"/><path d="M984 59.3q33 -1.6 65 0"/><path d="M4 62.6q25 -1.6 51 0"/><path d="M1331 52.7q15 -1.0 30 0"/><path d="M1158 72.5q27 -1.5 54 0"/><path d="M1181 74.8q29 -0.9 59 0"/><path d="M1058 70.6q38 -0.8 76 0"/><path d="M32 60.9q18 -1.0 37 0"/><path d="M86 67.9q23 -0.9 47 0"/><path d="M146 66.9q14 -1.5 28 0"/><path d="M399 75.3q15 -1.0 29 0"/><path d="M1121 65.6q24 -1.5 48 0"/><path d="M236 74.1q26 -0.9 52 0"/><path d="M504 59.2q29 -1.0 59 0"/><path d="M746 68.9q36 -1.3 72 0"/><path d="M426 69.3q31 -1.5 62 0"/><path d="M556 65.8q33 -0.9 66 0"/><path d="M470 68.1q22 -1.4 44 0"/><path d="M500 57.7q29 -1.2 57 0"/><path d="M1426 76.5q23 -1.0 46 0"/><path d="M939 65.1q28 -1.0 56 0"/><path d="M1238 75.2q34 -1.3 68 0"/><path d="M1278 58.6q38 -0.8 77 0"/><path d="M146 64.9q16 -0.9 31 0"/><path d="M872 55.9q23 -1.0 45 0"/><path d="M1358 54.0q26 -1.1 52 0"/><path d="M233 61.0q22 -1.0 43 0"/><path d="M802 66.5q25 -1.0 49 0"/><path d="M877 64.6q15 -1.3 29 0"/><path d="M589 74.2q15 -1.1 30 0"/><path d="M432 68.4q35 -1.2 69 0"/><path d="M823 76.2q18 -1.6 35 0"/><path d="M632 68.5q15 -0.6 30 0"/><path d="M229 66.1q18 -1.4 36 0"/><path d="M223 69.2q37 -1.3 74 0"/><path d="M1329 73.4q36 -0.6 72 0"/><path d="M735 59.8q24 -1.3 47 0"/><path d="M1053 57.3q16 -0.7 32 0"/><path d="M1065 73.4q14 -0.7 27 0"/><path d="M198 77.7q13 -1.2 26 0"/><path d="M1262 56.4q31 -0.9 62 0"/><path d="M923 64.2q15 -1.5 31 0"/><path d="M720 77.5q28 -1.6 57 0"/><path d="M943 53.5q11 -1.6 22 0"/><path d="M959 72.6q35 -1.0 71 0"/><path d="M1016 68.8q13 -1.1 25 0"/><path d="M1339 66.5q34 -0.7 68 0"/><path d="M598 65.2q27 -1.4 54 0"/><path d="M706 66.7q26 -1.3 52 0"/><path d="M835 62.3q19 -1.5 39 0"/><path d="M510 70.5q19 -1.6 38 0"/><path d="M311 62.9q22 -1.5 43 0"/><path d="M1054 58.8q18 -1.3 36 0"/><path d="M643 56.7q14 -1.3 29 0"/><path d="M952 73.0q13 -1.1 26 0"/><path d="M208 66.8q18 -0.8 35 0"/><path d="M808 56.3q34 -0.8 68 0"/><path d="M384 71.6q19 -0.9 37 0"/><path d="M1128 66.6q34 -1.5 69 0"/><path d="M1387 54.2q22 -1.1 45 0"/><path d="M413 74.6q22 -1.5 45 0"/><path d="M101 63.5q29 -1.4 58 0"/><path d="M695 75.4q20 -1.0 39 0"/><path d="M277 56.9q25 -1.3 50 0"/><path d="M277 64.7q24 -1.6 47 0"/><path d="M710 73.0q18 -1.5 36 0"/><path d="M34 55.9q29 -1.1 59 0"/><path d="M759 68.2q21 -1.3 42 0"/><path d="M571 67.2q32 -0.9 63 0"/><path d="M1096 73.4q40 -0.7 79 0"/><path d="M614 56.3q16 -1.1 32 0"/><path d="M1120 55.3q34 -1.4 68 0"/><path d="M1393 71.7q17 -1.3 34 0"/><path d="M827 59.1q34 -0.9 68 0"/><path d="M1210 74.9q23 -0.7 45 0"/><path d="M1175 56.1q14 -1.5 29 0"/><path d="M341 58.8q22 -1.3 45 0"/><path d="M281 60.2q13 -0.9 26 0"/><path d="M1075 68.6q28 -1.5 57 0"/><path d="M44 59.3q29 -1.0 59 0"/><path d="M1407 57.8q39 -1.3 78 0"/><path d="M975 76.5q24 -0.9 47 0"/><path d="M628 71.1q35 -1.2 70 0"/><path d="M1140 69.3q34 -0.7 67 0"/><path d="M1195 65.9q20 -0.7 41 0"/><path d="M873 57.7q21 -1.1 43 0"/><path d="M301 58.0q13 -0.9 26 0"/><path d="M1192 58.4q19 -0.7 37 0"/><path d="M874 71.3q16 -1.4 33 0"/><path d="M15 55.0q14 -1.4 27 0"/><path d="M119 71.0q17 -0.9 34 0"/><path d="M144 73.1q22 -1.5 44 0"/><path d="M999 66.6q24 -1.2 49 0"/><path d="M835 77.2q17 -0.8 35 0"/><path d="M1438 69.9q29 -1.1 59 0"/><path d="M19 57.8q34 -0.9 69 0"/><path d="M871 64.7q16 -0.7 32 0"/><path d="M95 70.5q18 -1.1 36 0"/><path d="M831 71.8q16 -1.0 31 0"/><path d="M1088 69.3q25 -1.2 50 0"/></g><g fill="none" stroke="#6FAE9F" stroke-width="1.1" stroke-linecap="round" opacity=".55" vector-effect="non-scaling-stroke"><path d="M1133 73.3q13 -0.7 27 0"/><path d="M187 68.6q16 -1.0 31 0"/><path d="M1004 58.8q12 -1.0 23 0"/><path d="M1079 75.2q10 -0.7 20 0"/><path d="M532 73.1q20 -0.7 40 0"/><path d="M484 64.5q19 -1.2 37 0"/><path d="M616 75.4q16 -1.5 33 0"/><path d="M1166 75.6q16 -1.4 31 0"/><path d="M726 68.9q19 -1.5 38 0"/><path d="M1297 68.9q13 -1.0 26 0"/><path d="M564 75.0q15 -1.4 31 0"/><path d="M960 56.2q12 -0.9 25 0"/><path d="M1394 69.1q11 -1.1 22 0"/><path d="M1285 65.6q16 -1.0 32 0"/><path d="M614 70.9q9 -1.3 18 0"/><path d="M1211 75.9q13 -1.2 27 0"/><path d="M1431 71.5q18 -1.1 36 0"/><path d="M191 72.2q7 -1.3 15 0"/><path d="M420 71.8q15 -1.1 30 0"/><path d="M690 60.6q20 -1.2 40 0"/><path d="M1382 56.6q6 -0.8 13 0"/><path d="M460 75.7q8 -1.1 16 0"/><path d="M1233 60.7q10 -0.8 20 0"/><path d="M78 66.8q14 -0.8 28 0"/><path d="M808 65.0q16 -0.8 31 0"/><path d="M327 73.3q16 -1.4 31 0"/><path d="M495 66.8q11 -1.3 23 0"/><path d="M1377 64.7q12 -1.3 25 0"/><path d="M714 62.1q6 -1.4 13 0"/><path d="M734 72.7q11 -1.5 22 0"/><path d="M1162 59.1q17 -0.6 34 0"/><path d="M928 71.2q16 -0.9 32 0"/><path d="M507 58.0q19 -1.2 37 0"/><path d="M1126 64.8q12 -1.5 24 0"/><path d="M1348 70.3q15 -1.5 30 0"/><path d="M465 61.0q17 -1.3 34 0"/><path d="M1101 69.7q12 -0.7 23 0"/><path d="M1114 73.1q13 -0.9 27 0"/><path d="M1218 58.2q9 -1.2 17 0"/><path d="M690 70.7q6 -1.5 12 0"/><path d="M404 65.0q6 -1.0 13 0"/><path d="M729 74.8q9 -0.7 17 0"/><path d="M1246 74.3q13 -1.1 26 0"/><path d="M1268 64.1q12 -1.0 25 0"/><path d="M349 60.0q11 -0.7 22 0"/><path d="M667 71.2q18 -0.7 36 0"/><path d="M524 73.1q19 -0.9 39 0"/><path d="M256 72.5q10 -1.3 20 0"/><path d="M1332 59.5q10 -1.2 20 0"/><path d="M122 65.1q14 -1.0 28 0"/><path d="M1067 68.7q14 -1.4 28 0"/><path d="M206 57.9q10 -0.8 20 0"/><path d="M1293 72.7q19 -1.0 37 0"/><path d="M1225 74.6q17 -1.4 34 0"/><path d="M987 54.3q11 -0.9 21 0"/><path d="M763 66.4q19 -0.9 38 0"/><path d="M1406 57.3q17 -0.9 34 0"/><path d="M810 67.6q7 -1.2 13 0"/><path d="M950 59.7q7 -1.2 15 0"/><path d="M375 57.9q9 -1.2 19 0"/></g></g>
<path d="M0 54c45-12 90-12 135 0s90 12 135 0 90-12 135 0 90 12 135 0 90-12 135 0 90 12 135 0 90-12 135 0 90 12 135 0 90-12 135 0 90 12 135 0 90-12 135 0" fill="none" stroke="#062E29" stroke-width="2.2" vector-effect="non-scaling-stroke"/>
<path d="M0 90V76c40-9 80-9 120 0s80 9 120 0 80-9 120 0 80 9 120 0 80-9 120 0 80 9 120 0 80-9 120 0 80 9 120 0 80-9 120 0 80 9 120 0 80-9 120 0 80 9 120 0v14z" fill="#E7DCC8"/>
<path d="M0 76c40-9 80-9 120 0s80 9 120 0 80-9 120 0 80 9 120 0 80-9 120 0 80 9 120 0 80-9 120 0 80 9 120 0 80-9 120 0 80 9 120 0 80-9 120 0 80 9 120 0" fill="none" stroke="#2A2420" stroke-width="2.2" vector-effect="non-scaling-stroke"/>
</svg>
<svg class="refl" viewBox="0 0 120 60" preserveAspectRatio="none" aria-hidden="true"><g fill="none" stroke-linecap="round" vector-effect="non-scaling-stroke">
<path d="M30 6h60M22 14h76M36 22h48M28 30h64M44 38h32M38 46h44M52 54h16" stroke="#F2A33A" stroke-width="2.6" opacity=".95"/>
<path d="M40 10h40M34 26h52M48 42h24" stroke="#FFD98A" stroke-width="1.4"/></g></svg>
</div><footer class="foot foot-sea"><div class="row">
   <div><h2>Vi ses vid elden.</h2><p style="margin-top:12px">Loimos Bastuträdgård · Holmön, Umeå kommun</p></div>
   <div><p class="t">Hit</p><p>Gratis färja från Norrfjärden, ca 45 min. Ställs färjan in flyttar vi er bokning utan kostnad.</p></div>
   <div><p class="t">Boka</p><ul>${NAV.map(([k,t,h]) => `<li><a href="${url(h)}">${t}</a></li>`).join('')}</ul></div>
   <div><p class="t">Mer</p><ul><li><a href="${url('aktiviteter/index.html')}">Aktiviteter</a></li><li><a href="${url('index.html#hit')}">Hitta hit</a></li><li><a href="${url('index.html#garden')}">Karta över gården</a></li><li><a href="${url('index.html#om')}">Om Loimos</a></li><li><a href="${url('admin/index.html')}">Admin (demo)</a></li><li><button class="link" id="motionBtn" style="padding:0;min-height:32px" aria-pressed="false">Pausa rörelse</button></li></ul></div>
  </div><p class="demo" style="margin-top:28px">Skolprojekt · exempeldata, priser och datum är påhittade.</p></footer>`;
 riseLogo();
}

/* ---------- rörelse av/på (sparas) ---------- */
const listeners = [];
const motion = {
 still: matchMedia('(prefers-reduced-motion: reduce)').matches,
 set(v){ this.still = v; root.classList.toggle('still', v); try{ localStorage.setItem('loimos-still', v?'1':'0'); }catch(e){}
  document.querySelectorAll('[data-motion]').forEach(b => { b.setAttribute('aria-pressed', v); const t = b.querySelector('[data-mt]') || b; t.textContent = v ? 'Starta rörelse' : 'Pausa rörelse'; });
  listeners.forEach(f => f(v)); },
 on(f){ listeners.push(f); }
};
try{ if (localStorage.getItem('loimos-still')==='1') motion.still = true; }catch(e){}

/* loggan stiger upp ur havet när man scrollar ner mot sidfoten */
function riseLogo(){
 const sh=document.querySelector('.shore'),r=sh&&sh.querySelector('.rise');if(!r)return;
 let on=false,raf=0;
 const upd=()=>{raf=0;const b=sh.getBoundingClientRect();const p=Math.min(1,Math.max(0,(innerHeight-b.top)/(b.height+innerHeight*0.15)));
  const k=motion.still?1:1-Math.pow(1-p,3);sh.style.setProperty('--rise',k.toFixed(3));};
 const req=()=>{if(on&&!raf)raf=requestAnimationFrame(upd);};
 new IntersectionObserver(es=>{on=es[0].isIntersecting;req();},{rootMargin:'200px 0px'}).observe(sh);
 addEventListener('scroll',req,{passive:true});addEventListener('resize',req);motion.on(()=>{on=true;req();});upd();
}
function subnav(){document.querySelectorAll('.subnav').forEach(n=>{const ls=[...n.querySelectorAll('a[href^="#"]')];const map=new Map(ls.map(a=>[document.querySelector(a.getAttribute('href')),a]).filter(x=>x[0]));
 const io=new IntersectionObserver(es=>es.forEach(e=>{if(e.isIntersecting){ls.forEach(a=>a.removeAttribute('aria-current'));const a=map.get(e.target);a.setAttribute('aria-current','true');const sc=a.closest('.subnav');if(sc&&sc.scrollWidth>sc.clientWidth){const l=a.offsetLeft-sc.offsetLeft,r=l+a.offsetWidth;if(l<sc.scrollLeft||r>sc.scrollLeft+sc.clientWidth)sc.scrollTo({left:Math.max(0,l-16)});}}}),{rootMargin:'-40% 0px -55% 0px'});map.forEach((a,t)=>io.observe(t));});}
function reveal(){
 const els = document.querySelectorAll('.rv');
 if (!('IntersectionObserver' in window)) { els.forEach(e => e.classList.add('in')); return; }
 const io = new IntersectionObserver(es => es.forEach(e => { if (e.isIntersecting){ e.target.classList.add('in'); io.unobserve(e.target); } }), {threshold:.15});
 els.forEach(e => io.observe(e));
}

/* ---------- bokningsflöde: samma 4 steg för alla bokningar ---------- */

/* ---------- efter bokning: kalenderfil och mejl ---------- */
function icsTimes(b){
 const d=b.datum.replace(/-/g,'');const m=String(b.tid||'').match(/(\d{1,2})\s*[–-]\s*(\d{1,2})/);
 if(m) return {s:`DTSTART;TZID=Europe/Stockholm:${d}T${m[1].padStart(2,'0')}0000`,e:`DTEND;TZID=Europe/Stockholm:${d}T${m[2].padStart(2,'0')}0000`};
 const n=parseInt(b.tid)||1; const end=addDays(b.datum,n).replace(/-/g,'');
 return {s:`DTSTART;VALUE=DATE:${d}`,e:`DTEND;VALUE=DATE:${end}`};
}
function downloadICS(b){
 const t=icsTimes(b);const esc2=x=>String(x).replace(/[,;\\]/g,m=>'\\'+m).replace(/\n/g,'\\n');
 const body=['BEGIN:VCALENDAR','VERSION:2.0','PRODID:-//Loimos//Bokning//SV','CALSCALE:GREGORIAN','BEGIN:VEVENT',`UID:${b.id}@loimos`,`DTSTAMP:${new Date().toISOString().replace(/[-:]/g,'').slice(0,15)}Z`,t.s,t.e,
  `SUMMARY:${esc2('Loimos – '+b.vad)}`,`LOCATION:${esc2('Loimos Bastuträdgård, Holmön')}`,
  `DESCRIPTION:${esc2(`Bokningsnummer ${b.id}. ${b.antal} personer.\nGratis färja från Norrfjärden (ca 45 min). Följ stranden 500 m och skogsstigen till bron vid Logen.`)}`,
  'BEGIN:VALARM','TRIGGER:-P1D','ACTION:DISPLAY','DESCRIPTION:Imorgon: Loimos','END:VALARM','END:VEVENT','END:VCALENDAR'].join('\r\n');
 const a=document.createElement('a');a.href=URL.createObjectURL(new Blob([body],{type:'text/calendar'}));a.download=`loimos-${b.id}.ics`;document.body.appendChild(a);a.click();setTimeout(()=>{URL.revokeObjectURL(a.href);a.remove();},500);
}
function mailHTML(b,st,cfg){
 const req=b.status==='Ny förfrågan';
 return `<div class="mail" role="region" aria-label="Förhandsvisning av bekräftelsemejlet">
  <div class="mhead"><div><small>Från</small>Loimos Bastuträdgård &lt;hej@loimos.se&gt;</div><div><small>Till</small>${esc(b.epost)}</div><div><small>Ämne</small>${req?'Vi har fått er förfrågan':'Bokningsbekräftelse'} – ${esc(b.id)}</div></div>
  <div class="mbody"><img src="${url('img/logo-mark.webp')}" alt="" width="56" height="56">
   <p>Hej ${esc((b.namn||'').split(' ')[0])}!</p>
   <p>${req?'Tack för er intresseanmälan. Vi läser den noga och återkommer inom 48 timmar med ett förslag och pris.':'Tack för er bokning – vi ser fram emot att ses på Holmön.'}</p>
   <table>${cfg.review(st).map(r=>`<tr><th>${esc(r[0])}</th><td>${esc(r[1])}</td></tr>`).join('')}${b.pris?`<tr><th>Att betala på plats</th><td>${kr(b.pris)}</td></tr>`:''}${b.medd?`<tr><th>Ditt meddelande</th><td>”${esc(b.medd)}”</td></tr>`:''}</table>
   ${b.medd?`<p>Vi har läst ditt meddelande${req?' och tar med det i vårt förslag.':'. Behöver vi stämma av något hör vi av oss innan ni kommer.'}</p>`:''}
   <p>${req?'Ingenting är bokat än.':'Avboka kostnadsfritt fram till 24 timmar innan. Ställs färjan in flyttar vi er bokning utan kostnad.'}</p>
   <p class="sig">Varma hälsningar,<br>Jennie på Loimos</p></div></div>`;
}
function Flow(el, cfg){
 const st = Object.assign({step:0, namn:'', epost:'', tel:'', medd:''}, cfg.initial || {});
 const labels = [cfg.stepLabel || 'Välj', 'Dina uppgifter', 'Granska', cfg.doneLabel || 'Klart'];
 let errs = {}, sending = false, fail = null, restored = false, tries = 0;
 /* utkast: valen finns kvar om man lämnar sidan och kommer tillbaka (sparas bara i den här fliken) */
 const DKEY = 'loimos-utkast:' + location.pathname.replace(/index\.html$/,'') + ':' + (el.id || 'flow');
 const snap = o => { const c = Object.assign({}, o); delete c.booking; return JSON.stringify(c); };
 const START = snap(st);
 const fresh = !location.search && ['', '#boka', '#main', '#top'].includes(location.hash);
 if (fresh) { try { const d = JSON.parse(sessionStorage.getItem(DKEY) || 'null');
   if (d && Date.now() - d.t < 12*3600e3) { Object.assign(st, d.st); restored = true;
    if (st.step > 2) st.step = 0;
    if (st.step > 0 && cfg.validate && Object.keys(cfg.validate(st)).length) st.step = 0; } } catch(_) {} }
 const saveDraft = () => { try { if (st.step < 3 && snap(Object.assign({}, st, {step:0})) !== snap(Object.assign(JSON.parse(START), {step:0}))) sessionStorage.setItem(DKEY, JSON.stringify({t: Date.now(), st: JSON.parse(snap(st))})); else sessionStorage.removeItem(DKEY); } catch(_) {} };
 const demo = (new URLSearchParams(location.search).get('demo') || (()=>{ try { return sessionStorage.getItem('loimos-demo') || ''; } catch(_) { return ''; } })());
 function go(n){ st.step = n; errs = {}; fail = null; restored = false; render(); const h = el.querySelector('.fmain h2, .done h2, h2'); if (h){ if (!h.hasAttribute('tabindex')) h.setAttribute('tabindex','-1'); el.scrollIntoView({behavior: motion.still?'auto':'smooth', block:'start'}); h.focus({preventScroll:true}); } }
 function summary(){
  const rows = cfg.summary(st).filter(Boolean);
  const tot = cfg.total ? cfg.total(st) : null;
  return `<aside class="sum" aria-label="Din ${cfg.noun || 'bokning'}"><h3>Din ${cfg.noun || 'bokning'}</h3>
   ${rows.length ? rows.map(r => `<div class="row">${esc(r[0])}${r[1]?`<small>${esc(r[1])}</small>`:''}</div>`).join('') : `<p class="empty">Inget valt än.</p>`}
   ${st.step>=1 && st.namn ? `<div class="row">${esc(st.namn)}<small>${esc(st.epost)}${st.tel?' · '+esc(st.tel):''}</small></div>`:''}
   ${tot!=null ? `<div class="tot"><span class="demo">${esc(cfg.totalLabel || 'Att betala på plats')}</span><span class="price">${kr(tot)}</span></div>`:''}
   ${cfg.sumNote ? `<p class="hint">${esc(cfg.sumNote)}</p>`:''}</aside>`;
 }
 function stepper(){ return `<ol class="steps" aria-label="Steg">${labels.map((l,i) => `<li class="${i===st.step?'on':i<st.step?'done':''}"${i===st.step?' aria-current="step"':''}><span class="d">${i<st.step?'✓':i+1}</span><span class="lbl">${l}</span></li>`).join('')}</ol>`; }
 const field = (k, lab, type='text', ac='', req=true) => `<div class="field"><label for="f-${k}">${lab}${req?'':' <span class="demo">(valfritt)</span>'}</label>
   ${type==='textarea' ? `<textarea id="f-${k}" name="${k}" aria-describedby="e-${k}">${esc(st[k])}</textarea>` : `<input id="f-${k}" name="${k}" type="${type}" autocomplete="${ac}" value="${esc(st[k])}" aria-describedby="e-${k}"${errs[k]?' aria-invalid="true"':''}>`}
   <p class="err" id="e-${k}">${esc(errs[k]||'')}</p></div>`;
 const banner = () => restored && st.step < 3 ? `<div class="draft" role="status"><span><b>Dina val finns kvar.</b> Vi sparade det du valde senast.</span><button type="button" class="link" id="draftReset">Börja om</button></div>` : '';
 function body(){
  if (st.step===0) return `${banner()}<h2 tabindex="-1">${cfg.title}</h2>${cfg.intro?`<p class="lead">${cfg.intro}</p>`:''}<div id="choose"></div>
   <p class="err" id="e-step" role="alert">${esc(errs._||'')}</p>
   <div class="actions"><button class="btn" id="next">${cfg.nextLabel || 'Fortsätt till dina uppgifter'} →</button></div>`;
  if (st.step===1) return `${banner()}<button class="link" id="back">← ${cfg.backLabel || 'Ändra val'}</button><h2 tabindex="-1">Dina uppgifter</h2>
   <form id="det" novalidate>${field('namn','Namn','text','name')}<div class="two">${field('epost','E-post','email','email')}${field('tel','Telefon','tel','tel')}</div>${field('medd', cfg.messageLabel || 'Meddelande, t.ex. allergier','textarea','',false)}
   <div class="actions"><button class="btn" type="submit">Granska ${cfg.noun || 'bokningen'} →</button></div></form>`;
  if (st.step===2) { const rows = cfg.review(st).concat([['Kontakt', `${st.namn} · ${st.epost} · ${st.tel}`, 1]]); if (st.medd) rows.push(['Meddelande', st.medd, 1]);
   return `${banner()}<button class="link" id="back"${sending?' disabled':''}>← Ändra uppgifter</button><h2 tabindex="-1">Granska och ${cfg.confirmVerb || 'bekräfta'}</h2>
   <div class="review">${rows.map(r => `<div class="r"><div><small>${esc(r[0])}</small>${esc(r[1])}</div><button class="link" data-go="${r[2]}" aria-label="Ändra ${esc(r[0]).toLowerCase()}">Ändra</button></div>`).join('')}
   ${cfg.total ? `<div class="r"><div><small>${esc(cfg.totalLabel || 'Att betala på plats')}</small></div><span class="price">${kr(cfg.total(st))}</span></div>`:''}</div>
   <div class="info"><b>Bra att veta</b><p>${cfg.info}</p></div>
   ${fail ? `<div class="ferr" id="ferr" role="alert" tabindex="-1"><b>${esc(fail.title)}</b><p>${esc(fail.text)}</p><div class="actions">${fail.kind==='fullt' ? `<button type="button" class="btn" id="failPick">${esc(fail.action)}</button>` : `<button type="button" class="btn" id="failRetry">Försök igen</button>`}</div></div>` : ''}
   <div class="actions"${fail?' hidden':''}><button class="btn${sending?' busy':''}" id="confirm"${sending?' aria-disabled="true"':''}>${sending ? `<span class="spin" aria-hidden="true"></span>Skickar…` : (cfg.confirmLabel || 'Bekräfta bokning')}</button><span class="hint" role="status">${sending ? `Skickar ${cfg.noun ? 'din '+cfg.noun : 'din bokning'}. Stäng inte sidan.` : 'Ingen betalning nu.'}</span></div>`; }
  const b = st.booking;
  return `<div class="done"><div class="ok" aria-hidden="true">✓${[...Array(8)].map((_,i)=>`<i style="--x:${Math.round(Math.cos(i/8*6.28)*60)}px;--y:${Math.round(Math.sin(i/8*6.28)*60-20)}px;animation-delay:${i*40}ms"></i>`).join('')}</div>
   <h2 tabindex="-1">${esc(cfg.doneTitle(st))}</h2>
   <p class="lead" style="margin-top:12px">Vi har skickat en bekräftelse till ${esc(st.epost)}. Nummer: <b>${esc(b.id)}</b></p>
   <div class="review">${cfg.review(st).concat(st.medd?[['Ditt meddelande', st.medd]]:[]).map(r => `<div class="r"><div><small>${esc(r[0])}</small>${esc(r[1])}</div></div>`).join('')}</div>
   <div class="actions" style="margin-top:20px">${b.status==='Ny förfrågan'?'':`<button type="button" class="btn" id="ics">＋ Lägg till i kalendern</button>`}<button type="button" class="btn ghost" id="mailBtn" aria-expanded="false" aria-controls="mailPv">Visa bekräftelsemejlet</button></div>
   <div class="mailpv" id="mailPv" hidden>${mailHTML(b,st,cfg)}</div>
   ${cfg.doneNext ? `<h3 style="margin-top:32px">Inför besöket</h3><ul>${cfg.doneNext.map(x=>`<li>${esc(x)}</li>`).join('')}</ul>`:''}
   <div class="route"><h3>Hitta hit</h3><ol><li><b>Färjan</b><span>Gratis från Norrfjärden, ca 45 min</span></li><li><b>500 m längs stranden</b><span>Från hamnen norrut</span></li><li><b>Skogsstigen och bron</b><span>Förbi Gläntan, över bron vid Logen</span></li><li><b>Framme</b><span>Med bil? Parkera vid skogen</span></li></ol><a class="link" href="${url('index.html#plats-1')}">Se vägen på kartan →</a></div>
   <div class="actions"><a class="btn ghost" href="${url('index.html')}">Till startsidan</a><a class="link" href="${url('admin/index.html')}#${esc(b.id)}">Se ${cfg.noun || 'bokningen'} i admin (demo)</a></div></div>`;
 }
 function render(){
  const fid = document.activeElement && document.activeElement.id;
  if (st.step < 3) saveDraft();
  el.dataset.step = st.step;
  el.innerHTML = stepper() + (st.step<3 ? `<div class="fgrid"><div class="fmain">${body()}</div>${summary()}</div>` : body());
  if (st.step===0){ cfg.choose(el.querySelector('#choose'), st, () => { if (Object.keys(errs).length) errs = cfg.validate ? cfg.validate(st) : {}; render(); }, errs);
   el.querySelector('#next').onclick = () => { errs = cfg.validate ? cfg.validate(st) : {}; if (Object.keys(errs).length){ render(); const f = el.querySelector('[aria-invalid=true]') || el.querySelector('#e-step'); if (f && f.focus) f.focus(); } else go(1); }; }
  if (st.step===1){ el.querySelector('#back').onclick = () => go(0);
   const f = el.querySelector('#det');
   f.oninput = e => { st[e.target.name] = e.target.value; saveDraft(); };
   f.onsubmit = e => { e.preventDefault(); errs = {};
    if (!st.namn.trim()) errs.namn = 'Skriv ditt namn.';
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(st.epost.trim())) errs.epost = st.epost.trim() ? 'E-postadressen ser inte komplett ut, t.ex. anna@exempel.se' : 'Skriv din e-postadress så att vi kan skicka bekräftelsen.';
    if (st.tel.replace(/\D/g,'').length < 7) errs.tel = 'Skriv ett telefonnummer, t.ex. 070-123 45 67.';
    if (Object.keys(errs).length){ render(); el.querySelector('[aria-invalid=true]').focus(); } else go(2); }; }
  if (st.step===2){ el.querySelector('#back').onclick = () => go(1);
   el.querySelectorAll('[data-go]').forEach(b => b.onclick = () => go(+b.dataset.go));
   const cb = el.querySelector('#confirm');
   cb.onclick = () => { if (sending) return; sending = true; fail = null; tries++; render(); el.querySelector('#confirm')?.focus();
    setTimeout(() => { sending = false;
     const offline = navigator.onLine === false || (demo === 'natfel' && tries === 1);
     const taken = (demo === 'fullt' && tries === 1) ? 'demo' : (cfg.recheck ? cfg.recheck(st) : '');
     if (offline) fail = {kind:'nat', title:'Vi kunde inte skicka just nu', text:'Det verkar vara problem med uppkopplingen. Inget har bokats och dina val och uppgifter finns kvar. Försök igen om en stund.'};
     else if (taken) fail = {kind:'fullt', title:cfg.takenTitle || 'Tiden hann bli fullbokad', text:(taken !== 'demo' && typeof taken === 'string' ? taken + ' ' : '') + 'Någon annan bokade samma '+(cfg.takenWord||'tid')+' medan du fyllde i. Inget har bokats. Dina uppgifter finns kvar, så du behöver bara välja '+(cfg.takenNew||'en ny tid')+'.', action: cfg.takenAction || 'Välj en annan tid'};
     if (fail) { render(); el.querySelector('#ferr')?.focus(); return; }
     const b = Object.assign({id: store.nextId(), namn:st.namn, epost:st.epost, tel:st.tel, medd:st.medd, skapad: stamp(), status: cfg.status || 'Bekräftad'}, cfg.toBooking(st)); store.add(b); st.booking = b; restored = false; try { sessionStorage.removeItem(DKEY); } catch(_) {} go(3);
    }, motion.still ? 500 : 1300); };
   el.querySelector('#failRetry')?.addEventListener('click', () => cb.click());
   el.querySelector('#failPick')?.addEventListener('click', () => { if (cfg.onTaken) cfg.onTaken(st); else if ('tid' in st) st.tid = ''; else if ('datum' in st) st.datum = ''; go(0); }); }
  if (st.step===3){ const ib=el.querySelector('#ics'); if(ib) ib.onclick=()=>downloadICS(st.booking);
   const mb=el.querySelector('#mailBtn'),pv=el.querySelector('#mailPv'); mb.onclick=()=>{const o=pv.hidden;pv.hidden=!o;mb.setAttribute('aria-expanded',o);mb.textContent=o?'Dölj bekräftelsemejlet':'Visa bekräftelsemejlet';}; }
  const dr = el.querySelector('#draftReset'); if (dr) dr.onclick = () => { Object.assign(st, JSON.parse(START), {step:0}); restored = false; try { sessionStorage.removeItem(DKEY); } catch(_) {} go(0); };
  if (fid){ const n = document.getElementById(fid); if (n && el.contains(n)) n.focus({preventScroll:true}); }
 }
 render();
 return {state: st, render, go};
}

/* ---------- små byggstenar ---------- */
const counter = (id, val, min, max, label) => `<div class="counter" role="group" aria-label="${label}"><button type="button" id="${id}-m" aria-label="Färre"${val<=min?' disabled':''}>−</button><output id="${id}" aria-live="polite">${val}</output><button type="button" id="${id}-p" aria-label="Fler"${val>=max?' disabled':''}>+</button></div>`;
function bindCounter(scope, id, get, set, min, max, cb){ scope.querySelector('#'+id+'-m').onclick = () => { if (get()>min){ set(get()-1); cb(); } }; scope.querySelector('#'+id+'-p').onclick = () => { if (get()<max){ set(get()+1); cb(); } }; }


/* ---------- ankarhopp: landa rätt även när sidan växer eller hashen tappas ---------- */
function jumps(){
 const KEY='loimos-hopp', norm=p=>p.replace(/index\.html$/,'').replace(/\/?$/,'/'), last=p=>norm(p).split('/').filter(Boolean).pop()||'';
 const target=id=>{if(!id||/^plats-/.test(id))return null;const t=document.getElementById(id);if(t)return t;try{return document.querySelector('[data-alias~="'+CSS.escape(id)+'"]');}catch(_){return null;}};
 const land=(id,smooth)=>{const t=target(id);if(!t)return false;
  t.scrollIntoView({behavior:smooth&&!motion.still?'smooth':'auto',block:'start'});
  if(!t.matches('a,button,input,select,textarea,[tabindex]'))t.setAttribute('tabindex','-1');
  t.focus({preventScroll:true});return true;};
 let id='';try{id=decodeURIComponent(location.hash.slice(1));}catch(_){}
 try{const s=JSON.parse(sessionStorage.getItem(KEY)||'null');sessionStorage.removeItem(KEY);
  if(!id&&s&&Date.now()-s.t<20000&&s.p===last(location.pathname)){id=s.h;history.replaceState(null,'','#'+id);}}catch(_){}
 if(target(id)){
  let user=false;const stop=()=>{user=true;};['wheel','touchstart','keydown','pointerdown'].forEach(ev=>addEventListener(ev,stop,{once:true,passive:true}));
  const again=()=>{if(!user)land(id,false);};
  if('scrollRestoration' in history)history.scrollRestoration='manual';
  again();requestAnimationFrame(again);setTimeout(again,300);setTimeout(again,900);
  addEventListener('load',()=>{again();setTimeout(again,400);});
  if(document.fonts)document.fonts.ready.then(again);
 }
 document.addEventListener('click',e=>{
  if(e.defaultPrevented||e.button||e.metaKey||e.ctrlKey||e.shiftKey||e.altKey)return;
  const a=e.target.closest('a[href*="#"]');if(!a||a.target==='_blank')return;
  let u;try{u=new URL(a.href,location.href);}catch(_){return;}
  const h=decodeURIComponent(u.hash.slice(1));if(!h||/^plats-/.test(h))return;
  if(u.origin===location.origin&&norm(u.pathname)===norm(location.pathname)){
   if(!target(h))return;e.preventDefault();
   const t=document.getElementById('topnav'),mb=document.getElementById('menuBtn'),wasOpen=!!(t&&t.classList.contains('open')&&mb);if(wasOpen)mb.click();
   const bp=document.getElementById('bokPanel'),bb=document.getElementById('bokBtn');if(bp&&!bp.hidden){bp.hidden=true;bb&&bb.setAttribute('aria-expanded','false');}
   a.blur();if(location.hash!=='#'+h)history.pushState(null,'','#'+h);if(wasOpen)requestAnimationFrame(()=>requestAnimationFrame(()=>land(h,false)));else land(h,true);
  }else{try{sessionStorage.setItem(KEY,JSON.stringify({p:last(u.pathname),h,t:Date.now()}));}catch(_){}}
 });
}

function init(){ chrome(); lazyImgs(); setTimeout(lazyImgs,0); addEventListener("load",lazyImgs); motion.set(motion.still);
 document.addEventListener('click', e => { const b = e.target.closest('[data-motion]'); if (b) motion.set(!motion.still); });
 const mb = document.getElementById('motionBtn'); if (mb){ mb.setAttribute('data-motion',''); motion.set(motion.still); }
 reveal(); subnav(); jumps(); }
init();
return {bookHub, esc, url, kr, parse, iso, fmt, fmtShort, addDays, today, calendar, PLACES, PACKAGES, EVENTS, store, bastuDay, SLOTS, Flow, counter, bindCounter, motion, base};
})();
