/* WN: Lern-Speicher + Stapel-Scan für Belege (wie JoumHome)
   Korrekturen am KI-Ergebnis → einstellungen/lernen → beim nächsten Bon als Regel mitgegeben. */
(function(){
const F={haendler:"b_h",kategorie:"b_k",datum:"b_d",brutto:"b_b"}, FN={haendler:"Händler",kategorie:"Kategorie",datum:"Datum",brutto:"Betrag"};
const LN=x=>String(x||"").toLowerCase().replace(/ä/g,"ae").replace(/ö/g,"oe").replace(/ü/g,"ue").replace(/ß/g,"ss").replace(/[^a-z0-9]+/g," ").trim().split(" ").slice(0,2).join(" ");
const E=s=>String(s??"").replace(/[&<>"']/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"})[c]);
const D=s=>{const[y,m,d]=String(s||"").slice(0,10).split("-");return d?`${d}.${m}.${y}`:String(s||"")};
const N=x=>{if(x==null||x==="")return null;const v=+String(x).replace(/\s/g,"").replace(/\.(?=\d{3}(\D|$))/g,"").replace(",",".");return isFinite(v)?v:null};
let L=null,B=null;
window.lernBspTxt=({kasse,haendler}={})=>{try{const b=B?.b||{};let l=null;
  if(kasse)for(const v of Object.values(b)){const x=v.filter(e=>e.k&&e.k===kasse);if(x.length){l=x;break}}
  if(!l&&haendler){const d=daten();l=b[LN(d.n?.[LN(haendler)]||haendler)]||null}
  if(!l||!l.length)return"";
  return `Geprüfte Beispiele früherer Belege aus demselben Geschäft (vom Chef korrigiert – Aufbau, Schreibweise, Kategorie und privat/betrieblich genau so übernehmen, Beträge aber vom aktuellen Foto lesen):\n${l.slice(-2).map(e=>JSON.stringify(e.j)).join("\n")}\n\n`}catch(e){return""}};
async function bspMerken(ki,d){const hk=LN(d.haendler);if(!hk||!Array.isArray(d.positionen)||!d.positionen.length)return;
  const j={haendler:d.haendler,gesamt:d.gesamt??d.brutto,positionen:d.positionen.slice(0,25).map(p=>({text:p.text,brutto:p.brutto,mwst_satz:p.satz,kategorie:p.kategorie,...(p.privat?{privat:true}:{})}))};
  const x=JSON.parse(JSON.stringify(B||{b:{}}));x.b=x.b||{};const l=(x.b[hk]||[]).concat([{k:ki.kasse||"",j}]).slice(-3);delete x.b[hk];x.b[hk]=l;
  const e=Object.entries(x.b);if(e.length>80)x.b=Object.fromEntries(e.slice(-80));B=x;try{localStorage.setItem("wn_lernbsp",JSON.stringify(x))}catch(e){}
  try{await st.db.doc("einstellungen/lernbsp").set(x)}catch(e){}}
try{B=JSON.parse(localStorage.getItem("wn_lernbsp")||"null")}catch(e){}
function daten(){if(L)return L;try{const l=JSON.parse(localStorage.getItem("wn_lernen")||"null");if(l)return l}catch(e){}return{e:[],n:{},k:{}}}
const warte=setInterval(()=>{try{if(typeof st!=="undefined"&&st&&st.db){clearInterval(warte);st.db.doc("einstellungen/lernen").onSnapshot(s=>{if(s.exists)L=s.data()},()=>{});st.db.doc("einstellungen/lernbsp").onSnapshot(s=>{if(s.exists)B=s.data()},()=>{})}}catch(e){}},700);
window.lernSnap=()=>{const o={};for(const[k,id]of Object.entries(F)){const el=document.getElementById(id);if(el)o[k]=String(el.value??"").trim()}return o};
const gleich=(k,a,b)=>k==="brutto"?Math.abs((N(a)??0)-(N(b)??0))<0.01:String(a??"").trim().toLowerCase()===String(b??"").trim().toLowerCase();
window.lernMerken=async(ki,d)=>{
  const x=JSON.parse(JSON.stringify(daten()));x.e=x.e||[];x.n=x.n||{};x.k=x.k||{};
  const t=new Date().toISOString(),neu=[];
  for(const k of Object.keys(F)){if(!(k in ki))continue;const ok=d[k];if(ok==null)continue;if(!gleich(k,ki[k],ok))neu.push({t,h:d.haendler||"",feld:k,ki:ki[k]??"",ok})}
  if(ki.haendler&&d.haendler&&!gleich("haendler",ki.haendler,d.haendler))x.n[LN(ki.haendler)]=d.haendler;
  const hk=LN(d.haendler);if(hk&&d.kategorie){const a=x.k[hk]||{n:0};x.k[hk]={name:d.haendler,kategorie:d.kategorie,n:(a.kategorie===d.kategorie?a.n:0)+1}}
  x.e=x.e.concat(neu).slice(-300);x.n=Object.fromEntries(Object.entries(x.n).slice(-150));x.k=Object.fromEntries(Object.entries(x.k).slice(-200));
  x.ok=(x.ok||0)+(neu.length?0:1);x.korr=(x.korr||0)+(neu.length?1:0);L=x;
  try{localStorage.setItem("wn_lernen",JSON.stringify(x))}catch(e){}
  try{await st.db.doc("einstellungen/lernen").set(x)}catch(e){}
  bspMerken(ki,d).catch(()=>{});
  if(neu.length&&window.toast)toast(`🧠 Gemerkt: ${neu.map(n=>FN[n.feld]).join(", ")}`);
};
window.lernVergleich=async(u,h)=>{try{const x=JSON.parse(JSON.stringify(daten()));x.vg=(x.vg||0)+(u.length?0:1);x.vu=(x.vu||0)+(u.length?1:0);x.v=(x.v||[]).concat(u.length?[{t:new Date().toISOString(),h:h||"",u}]:[]).slice(-300);L=x;try{localStorage.setItem("wn_lernen",JSON.stringify(x))}catch(e){}try{await st.db.doc("einstellungen/lernen").set(x)}catch(e){}}catch(e){}};
window.lernAnwenden=v=>{try{const x=daten(),k=LN(v&&v.haendler);if(k&&x.n?.[k])v.haendler=x.n[k]}catch(e){}};
window.lernKat=v=>{try{const r=daten().k?.[LN(v&&v.haendler)],el=document.getElementById("b_k");if(r&&r.n>=2&&el&&[...el.options].some(o=>o.value===r.kategorie))el.value=r.kategorie;if(typeof st!=="undefined"&&st.kiSnap&&el)st.kiSnap.kategorie=el.value}catch(e){}};
window.lernTxt=()=>{try{const x=daten(),t=[];
  Object.entries(x.n||{}).slice(-25).forEach(([a,b])=>t.push(`Händler „${a}“ heißt richtig „${b}“`));
  Object.values(x.k||{}).filter(r=>r.n>=2).slice(-25).forEach(r=>t.push(`Belege von „${r.name}“ = Kategorie „${r.kategorie}“`));
  (x.e||[]).filter(e=>e.feld==="brutto").slice(-5).forEach(e=>t.push(`Betrag einmal falsch gelesen: ${e.ki} statt richtig ${e.ok} – Ziffern auf Thermopapier (3/8, 1/7, 5/6, 0/9) genau prüfen, Positionen nachrechnen`));
  const nd=(x.e||[]).filter(e=>e.feld==="datum").length;if(nd)t.push(`Datum wurde ${nd}× korrigiert – steht meist oben oder unten neben der Uhrzeit`);
  return t.length?`Frühere Korrekturen (daraus lernen, genau so übernehmen): ${t.join("; ")}.\n\n`:""}catch(e){return""}};

/* ---------- Stapel ---------- */
function idb(){return new Promise((ok,no)=>{const q=indexedDB.open("wn-stapel",1);q.onupgradeneeded=()=>q.result.createObjectStore("f");q.onsuccess=()=>ok(q.result);q.onerror=()=>no(q.error)})}
async function iSet(v){const d=await idb();await new Promise(ok=>{const t=d.transaction("f","readwrite");t.objectStore("f").put(v,"stapel");t.oncomplete=ok;t.onerror=ok})}
async function iGet(){const d=await idb();return new Promise(ok=>{const q=d.transaction("f").objectStore("f").get("stapel");q.onsuccess=()=>ok(q.result);q.onerror=()=>ok(null)})}
const S={items:[],laeuft:false,geladen:false};
const TX={"test-ok":"🧪 würde gespeichert","test-pruefen":"🧪 müsstest du prüfen","test-doppelt":"🧪 schon vorhanden",warten:"⏳ wartet",lesen:"🔍 KI liest …",bereit:"👀 bitte prüfen",fehler:"⚠ nicht lesbar",gespeichert:"💾 gespeichert",doppelt:"↩ schon vorhanden",uebersprungen:"✕ übersprungen"};
const offen=()=>S.items.filter(i=>!["gespeichert","uebersprungen","doppelt"].includes(i.status)&&!i.test);
const tests=()=>S.items.filter(i=>i.test);
/* Wie JoumHome: sichere Bons speichert die App selbst (Markierung „prüfen“), nur unsichere wartet auf dich */
const hk=h=>String(h||"").toLowerCase().replace(/[^a-z0-9äöüß]/g,"").slice(0,12);
const fw=h=>String(h||"").toLowerCase().split(/[^a-z0-9äöüß]+/).filter(Boolean)[0]||"";
async function anlegen(it){
  const res=it.pre&&it.pre.res;if(!res||res.err||!res.v)return{pruefen:"nicht gelesen"};
  const r={...res.v};if(window.lernAnwenden)lernAnwenden(r);
  const rules=typeof belegRegeln==="function"?belegRegeln():{};
  const ps=(Array.isArray(r.positionen)?r.positionen:[]).filter(x=>x&&(x.text||x.brutto)).map(x=>({text:String(x.text||"Artikel").slice(0,80),brutto:r2(x.brutto),satz:Number(x.mwst_satz)||0,kategorie:KAT.includes(x.kategorie)?x.kategorie:"Sonstiges",privat:!!x.privat,unsicher:!x.privat&&!!x.unsicher,grund:x.privat?String(x.grund||"").slice(0,80):""}));
  ps.forEach(p=>{const k=rules[posKey(p.text)];if(k){p.privat=k==="p";p.unsicher=false;if(p.privat&&!p.grund)p.grund="wie beim letzten Mal"}});
  const ges=res.qr?res.qr.gesamt:num(r.gesamt);
  if((ges!=null&&ges<0)||ps.reduce((a,p)=>a+(p.brutto||0),0)<0)return{pruefen:"Gutschrift/Rückgabe (Minusbetrag) – bitte prüfen und mit Minus speichern"}; // Finanzamt: Gutschriften mindern die Ausgaben, nie automatisch
  if(!r.datum)return{pruefen:"Datum fehlt"};
  if(typeof istFest==="function"&&istFest(r.datum))return{pruefen:"Monat festgeschrieben"};
  if(ps.some(p=>p.unsicher))return{pruefen:"unsichere Position"};
  let d={datum:r.datum,haendler:r.haendler||"",notiz:r.notiz||"",ticketId:""};
  if(ps.length){const c=posCalc(ps);if(ges!=null&&Math.abs(c.gesamt-ges)>0.05)return{pruefen:"Summe passt nicht"};
    d={...d,positionen:ps.map(({unsicher,...p})=>p),brutto:c.brutto,mwst:c.mwst,mwstSatz:c.satz,kategorie:c.kategorie,privat:c.privat,gesamt:c.gesamt}}
  else if(ges!=null){d={...d,brutto:r2(ges),mwstSatz:19,mwst:mwstOf(ges,19),kategorie:"Sonstiges"}}
  else return{pruefen:"Betrag fehlt"};
  if(!d.brutto&&!d.privat)return{pruefen:"Betrag 0"};
  if(r.ticketNr){const t=list("tickets").find(x=>String(x.nr)===String(r.ticketNr).replace("#",""));if(t)d.ticketId=t._id}
  /* Schon vorhanden? Fehlt dort das Foto (von Hand eingetragen), Bon anhängen statt überspringen; anderer Betrag → „Bitte kurz prüfen“ (13.12.2026) */
  const dup=list("belege").find(b=>b.datum===d.datum&&Math.abs((+b.brutto||0)-(+d.brutto||0))<0.01&&(!d.haendler||!b.haendler||hk(b.haendler)===hk(d.haendler)));
  const hand=!dup&&list("belege").find(b=>!b.bildId&&!b.ki&&b.datum===d.datum&&b.haendler&&d.haendler&&fw(b.haendler)===fw(d.haendler));
  const ziel=dup||hand;
  if(ziel){if(ziel.bildId||it.test)return{doppelt:true};
    const ids=[];for(const b of (it.pre.imgs||[]))ids.push(await upload(b));const{_id,...r}=ziel;r.bildId=ids[0];r.bildIds=ids;r.bonFp=it.fp||"";
    if(!r.positionen&&d.positionen)Object.assign(r,{positionen:d.positionen,mwst:d.mwst,mwstSatz:d.mwstSatz});
    if(hand&&Math.abs((+hand.brutto||0)-(+d.brutto||0))>=0.01){r.abw={brutto:{alt:hand.brutto,neu:d.brutto}};r.abwQuelle="Bon"}
    await save("belege",ziel._id,r);return{id:ziel._id}}
  if(it.test&&tests().some(o=>o!==it&&o.testD&&o.testD.datum===d.datum&&Math.abs((+o.testD.brutto||0)-(+d.brutto||0))<0.01&&(!d.haendler||!o.testD.haendler||hk(o.testD.haendler)===hk(d.haendler))))return{doppelt:true};
  if(it.test)return{test:true,d};
  const ids=[];for(const b of (it.pre.imgs||[]))ids.push(await upload(b));
  Object.keys(d).forEach(k=>{if(d[k]===""||d[k]==null)delete d[k]});
  const id=await save("belege",null,{...d,bildId:ids[0],bildIds:ids,ki:true,von:st.me,erstellt:nowIso(),bonFp:it.fp||"",kiRoh:JSON.stringify(r).slice(0,8000),kiGeprueft:false,pruefen:true,ausStapel:true});
  if(d.ticketId&&typeof logT==="function")try{await logT(d.ticketId,`Beleg: ${d.haendler||d.kategorie} ${eur(d.brutto)}`)}catch(e){}
  return{id};
}
const fpOf=async f=>{ const b=await crypto.subtle.digest("SHA-256",await f.arrayBuffer()); return [...new Uint8Array(b)].slice(0,12).map(x=>x.toString(16).padStart(2,"0")).join(""); };
/* Lese-Gedächtnis (13.12.2026): ein Bon-Foto, das die KI schon gelesen hat, wird nie ein zweites Mal gelesen –
   auch nicht nach Update, Neuladen oder erneutem Hochladen. Schlüssel = Fingerabdruck der Datei. */
const LCK="joum_lesecache";
function lcGet(fp){ if(!fp) return null; try{ return (JSON.parse(localStorage.getItem(LCK)||"{}")[fp])||null; }catch(e){ return null; } }
function lcSet(fp,v){ if(!fp||!v) return; try{ const m=JSON.parse(localStorage.getItem(LCK)||"{}"); m[fp]={...v,_t:Date.now()}; const k=Object.keys(m); if(k.length>400) k.sort((a,b)=>(m[a]._t||0)-(m[b]._t||0)).slice(0,k.length-400).forEach(x=>delete m[x]); localStorage.setItem(LCK,JSON.stringify(m)); }catch(e){} }
let zT=0;function zeig(){neu();clearTimeout(zT);zT=setTimeout(()=>{try{if(st.tab==="start"&&!document.querySelector("#bd.open,.sheet.open"))render()}catch(e){}},400)}
async function sichern(){try{await iSet([...offen().map(i=>({id:i.id,file:i.file})),...tests().map(i=>({id:i.id,file:["warten","lesen"].includes(i.status)?i.file:null,test:true,status:i.status==="lesen"?"warten":i.status,testD:i.testD||null,grund:i.grund||"",fp:i.fp||""}))])}catch(e){}}
async function laden(){if(S.geladen)return;S.geladen=true;try{const l=await iGet();(l||[]).forEach(x=>{if(!x||S.items.some(i=>i.id===x.id))return;if(x.test){if(x.file||x.status!=="warten")S.items.push({id:x.id,file:x.file||null,status:x.status||"warten",test:true,testD:x.testD||null,grund:x.grund||"",fp:x.fp||"",fpAn:x.fp?1:0});return}if(x.file)S.items.push({id:x.id,file:x.file,status:"warten"})})}catch(e){}}
const eurX=x=>window.eur?eur(x):(+x||0).toFixed(2)+" €";
function eta(L){if(!L)return "";const z=S.zeiten||[];const lese=S.items.find(i=>i.status==="lesen"&&i.t0);const seit=lese?Math.round((Date.now()-lese.t0)/1000):0;const av=z.length?z.reduce((a,b)=>a+b,0)/z.length/1000:0;const mm=x=>x<60?Math.round(x)+" Sek.":Math.round(x/60)+" Min.";return `${lese?`KI liest gerade seit ${mm(seit)}`:""}${av?` · Ø ${mm(av)} je Bon · noch ca. ${mm(Math.max(av-seit,30)+av*Math.max(L-1,0))}`:""}`}
function testBox(){const T=tests();if(!T.length)return "";const z=s=>T.filter(i=>i.status===s).length,l=z("warten")+z("lesen");
  return `<div class="card" style="border:1px dashed #f59e0b"><div class="spread"><b>🧪 Probelauf: ${T.length} Bons</b><span class="row" style="gap:6px"><button class="btn sm pri" data-act="belegeKopie">📋 Für Claude kopieren</button><button class="btn sm" data-act="stapelTestLeeren">Probelauf löschen</button></span></div>
  <div class="small">${l?`${l} werden noch gelesen${eta(l)?" ("+eta(l)+")":""} · `:""}${z("test-ok")} würden automatisch gespeichert · ${z("test-pruefen")} müsstest du prüfen${z("test-doppelt")?` · ${z("test-doppelt")} schon vorhanden`:""}${z("fehler")?` · ${z("fehler")} nicht lesbar`:""}. <b>Es wird nichts gespeichert.</b></div>
  ${T.slice(0,80).map((i,n)=>{const d=i.testD;return `<div class="small" style="padding:6px 0;border-top:1px solid rgba(128,128,128,.2)"><b>Bon ${n+1}</b> · ${TX[i.status]||i.status}${d?` · ${E(d.haendler||"")} ${eurX(d.brutto)} · ${D(d.datum)} · ${E(d.kategorie||"")}${d.privat?` · − ${eurX(d.privat)} privat`:""}`:""}${i.grund&&i.status!=="test-ok"?` · ${E(i.grund)}`:""}</div>`}).join("")}</div>`}
function box(){const z=s=>S.items.filter(i=>i.status===s&&!i.test).length;
  return testBox()+`<div class="card"><div class="spread"><b>${S.items.filter(i=>!i.test).length} Bons im Stapel</b><span class="small">${z("bereit")} bereit</span></div><div class="small">${z("warten")+z("lesen")} warten auf die KI · ${z("gespeichert")} gespeichert${z("fehler")?` · ${z("fehler")} nicht lesbar`:""}</div></div>
  <div class="small" style="margin:6px 0">Sichere Bons speichert die App selbst – du schaust sie unter „Heute“ kurz durch. Nur unsichere musst du hier einzeln prüfen.</div>
  <button class="btn pri big" data-act="stapelPruefen" ${z("bereit")?"":"disabled"}>Unsichere prüfen (${z("bereit")})</button>
  ${z("warten")?`<button class="btn big" style="width:100%;margin-top:8px" data-act="stapelStop">⏹ Stapel stoppen (${z("warten")} wartende verwerfen)</button>`:""}
  ${offen().slice(0,60).map(i=>{const v=i.pre?.res?.v;return `<div class="card"><div class="spread"><b>Bon ${S.items.indexOf(i)+1}${v?.haendler?` · ${E(v.haendler)}`:""}</b><span class="small">${TX[i.status]}${i.grund&&i.status==="bereit"?` · ${E(i.grund)}`:""}</span></div>${v?`<div class="small">${v.gesamt!=null?eurX(v.gesamt):""} ${v.datum?D(v.datum):""}</div>`:""}<div class="row"><button class="btn sm" data-act="stapelSkip" data-id="${i.id}">Überspringen</button>${i.status==="bereit"||i.status==="fehler"?`<button class="btn sm" data-act="stapelEinzeln" data-id="${i.id}">Öffnen</button>`:""}</div></div>`}).join("")}`}
function neu(){document.querySelectorAll("#stapelBox,[data-stapelbox]").forEach(b=>b.innerHTML=box())}
/* Zeit-Wächter: kein Schritt darf ewig hängen (Bon 3 blieb stundenlang auf „KI liest“ – 13.12.) */
const zeitW=(p,ms,was)=>Promise.race([p,new Promise((_,n)=>setTimeout(()=>n(new Error(was)),ms))]);
async function arbeiten(){if(S.laeuft)return;S.laeuft=true;
  try{let it;while((it=S.items.find(i=>i.status==="warten"))){it.status="lesen";it.t0=Date.now();neu();
    try{it.fp=it.fp||await zeitW(fpOf(it.file),30000,"Fingerabdruck hängt")}catch(e){}
    if(it.fp&&((!it.test&&list("belege").some(b=>b.bonFp===it.fp))||S.items.some(o=>o!==it&&o.fp===it.fp&&o.fpAn&&!!o.test===!!it.test&&o.status!=="fehler"&&(it.test||["warten","lesen","bereit"].includes(o.status))))){it.status=it.test?"test-doppelt":"doppelt";it.grund="Gleiches Foto schon hochgeladen";it.pre=null;await sichern();zeig();continue}
    it.fpAn=1;
    try{let imgs=[await zeitW(compress(it.file,1600),60000,"Foto lässt sich nicht öffnen – übersprungen")];if(window.bonZuschnitt&&/jpe?g/i.test(imgs[0]?.type||"")){try{imgs=[await zeitW(window.bonZuschnitt(imgs[0]),20000,"Zuschneiden hängt")]}catch(e){}};const C=lcGet(it.fp);it.t0=Date.now();const res=C||await Promise.race([wnBelegLesen([it.file],imgs),new Promise(r=>setTimeout(()=>r({err:"KI hat 5 Minuten nicht geantwortet – übersprungen"}),300000))]);if(!C){S.zeiten=(S.zeiten||[]).concat([Date.now()-it.t0]).slice(-10)}if(!C&&res&&!res.err)lcSet(it.fp,res);it.pre={imgs,res};
      if(res?.err)it.status="fehler";
      else if(it.verwerfen){it.status="uebersprungen";it.pre=null}else{const e=await zeitW(anlegen(it),90000,"Speichern hängt – übersprungen");if(e.test){it.status="test-ok";it.testD=e.d;it.pre=null}else if(it.test&&e.pruefen){it.status="test-pruefen";it.grund=e.pruefen;it.pre=null}else if(it.test&&e.doppelt){it.status="test-doppelt";it.pre=null}else if(e.id){it.status="gespeichert";it.pre=null}else if(e.doppelt){it.status="doppelt";it.pre=null}else{it.status="bereit";it.grund=e.pruefen||""}}
    }catch(e){it.status="fehler";it.grund=(e&&e.message)||"Fehler"}await sichern();zeig()}}
  finally{S.laeuft=false}
  const z=s=>S.items.filter(i=>i.status===s&&!i.test).length;
  if(tests().length&&!tests().some(i=>["warten","lesen"].includes(i.status)))toast(`🧪 Probelauf fertig: ${tests().filter(i=>i.status==="test-ok").length} würden gespeichert, ${tests().filter(i=>i.status==="test-pruefen").length} zum Prüfen – nichts gespeichert`);
  if(S.items.some(i=>!i.test)&&!S.items.some(i=>["warten","lesen"].includes(i.status)))toast(`Belege fertig: ${z("gespeichert")} gespeichert${z("bereit")?`, ${z("bereit")} bitte prüfen`:""}${z("doppelt")?`, ${z("doppelt")} doppelt`:""}${z("fehler")?`, ${z("fehler")} nicht lesbar`:""} – siehe „Belege“`);zeig()}
/* Für „Heute“: Fortschritt + Prüfliste */
window.wnStapelAufgaben=function(att){try{
  const R=S.items.filter(i=>!i.test),z=s=>R.filter(i=>i.status===s).length,n=R.length,off=z("warten")+z("lesen");
  if(off)att.unshift({t:`Belege werden gelesen: ${n-off} von ${n}`,s:`${z("gespeichert")} gespeichert${z("bereit")?` · ${z("bereit")} unsicher`:""} · du kannst weiterarbeiten`,a:`<button class="btn sm" data-act="stapelOpen">Ansehen</button>`});
  else if(z("bereit"))att.unshift({t:`${z("bereit")} unsichere${z("bereit")>1?"":"r"} Bon${z("bereit")>1?"s":""} – bitte prüfen`,s:S.items.find(i=>i.status==="bereit")?.grund||"KI war sich nicht sicher",a:`<button class="btn sm pri" data-act="stapelPruefen">Prüfen</button>`});
  list("belege").filter(b=>b.abw&&(isChef()||b.von===st.me)).forEach(b=>{const v=b.abw.brutto;if(v)att.unshift({kat:"belege",t:`Bitte kurz prüfen: Beleg ${b.haendler||""} vom ${D(b.datum)}`,s:`Betrag: eingetragen ${eurX(v.alt)} · laut ${b.abwQuelle||"Bon"} ${eurX(v.neu)}`,a:`<button class="btn sm pri" data-act="belegAbwNeu" data-id="${E(b._id)}">Bon übernehmen</button><button class="btn sm" data-act="belegAbwAlt" data-id="${E(b._id)}">Meins behalten</button>`})});
  const pr=list("belege").filter(b=>b.pruefen&&(isChef()||b.von===st.me));
  if(pr.length)att.unshift({t:pr.length>1?`${pr.length} neue Belege kurz prüfen`:"1 neuer Beleg kurz prüfen",s:`${eurX(pr.reduce((x,b)=>x+(+b.brutto||0),0))} · automatisch gespeichert`,a:`<button class="btn sm pri" data-act="stapelOpen">Öffnen</button>`});
}catch(e){}};
function oeffne(it){if(!it){toast("Stapel fertig ✓");setTimeout(()=>WNL.stapelOpen(),400);return}
  scan("",{files:[it.file],pre:it.status==="bereit"?it.pre:null,afterSave:async()=>{it.status="gespeichert";it.pre=null;await sichern();oeffne(S.items.find(i=>i.status==="bereit"))}})}
function probeStart(files){const fs=files.slice(0,100);if(!fs.length)return;fs.forEach((f,n)=>S.items.push({id:"t"+Date.now().toString(36)+n,file:f,status:"warten",test:true}));sichern();neu();toast(`🧪 Probelauf mit ${fs.length} Bons – es wird nichts gespeichert`);arbeiten()}

/* „Teilen“ aus anderen Apps (13.12.): PDF-Rechnung/Foto in Adobe, Mail, WhatsApp … → Teilen → WN. Ein Tipp „Als WN-Beleg“, PDFs → Bild (1. Seite). */
async function pdfBild(f){if(!window.pdfjsLib){await new Promise(r=>{const s=document.createElement("script");s.src="https://cdnjs.cloudflare.com/ajax/libs/pdf.js/3.11.174/pdf.min.js";s.onload=r;s.onerror=r;document.head.appendChild(s);setTimeout(r,8000)});if(window.pdfjsLib)window.pdfjsLib.GlobalWorkerOptions.workerSrc="https://cdnjs.cloudflare.com/ajax/libs/pdf.js/3.11.174/pdf.worker.min.js"}
  if(!window.pdfjsLib)return null;try{const d=await window.pdfjsLib.getDocument({data:await f.arrayBuffer()}).promise,pg=await d.getPage(1),vp=pg.getViewport({scale:1.8}),c=document.createElement("canvas");c.width=vp.width;c.height=vp.height;await pg.render({canvasContext:c.getContext("2d"),viewport:vp}).promise;const b=await new Promise(r=>c.toBlob(r,"image/jpeg",.88));return b?new File([b],(f.name||"rechnung").replace(/\.pdf$/i,"")+".jpg",{type:"image/jpeg"}):null}catch(e){return null}}
async function teilenRein(files,immer){closeSheet();if(immer)try{localStorage.setItem("wn_teilen_immer","1")}catch(e){}
  const neuF=[];for(const f of files){if(f.type==="application/pdf"||/\.pdf$/i.test(f.name||"")){const b=await pdfBild(f);if(b)neuF.push(b);else toast("PDF konnte nicht gelesen werden: "+(f.name||""))}else neuF.push(f)}
  if(!neuF.length)return;await laden();neuF.forEach((f,n)=>S.items.push({id:Date.now().toString(36)+n+Math.random().toString(36).slice(2,5),file:f,status:"warten"}));await sichern();st.tab="belege";render();window.scrollTo(0,0);toast(`✓ ${neuF.length} Beleg${neuF.length>1?"e":""} übernommen – KI liest im Hintergrund`);arbeiten()}
function teilenFenster(g){const files=(g.files||[]).filter(f=>/^image\//.test(f.type)||f.type==="application/pdf"||/\.(pdf|jpe?g|png|heic|webp)$/i.test(f.name||""));
  if(!files.length){toast(g.fehlt?"Bitte nochmal teilen – die App war noch nicht bereit":"Keine PDF oder Foto erhalten");return}
  let immer=false;try{immer=localStorage.getItem("wn_teilen_immer")==="1"}catch(e){}
  if(immer){teilenRein(files);return}
  openSheet(`<h2>Beleg empfangen</h2><div class="small" style="margin-bottom:10px">${esc(files.length>1?files.length+" Dateien":files[0].name)}</div>
    <button class="btn pri big" id="tlWn" style="width:100%">Als WN-Beleg übernehmen</button>
    <label style="display:flex;gap:8px;align-items:center;margin-top:12px"><input type="checkbox" id="tlImmer"><span class="small">Nächstes Mal ohne Frage übernehmen</span></label>
    <div class="small" style="margin-top:10px;color:var(--mu)">Private Belege und Hausverwaltung bitte an JoumHome teilen – nicht hier (eigene Steuernummer).</div>`);
  document.getElementById("tlWn").onclick=()=>teilenRein(files,document.getElementById("tlImmer")?.checked)}
(async()=>{if(typeof window.joumGeteilt!=="function"||!/[?&]geteilt=/.test(location.search))return;
  for(let i=0;i<60;i++){if(st.user&&st.role!=="kunde")break;await new Promise(r=>setTimeout(r,250))}
  if(st.role==="kunde"){toast("Belege können nur Chef und Mitarbeiter teilen");return}
  try{const g=await window.joumGeteilt();if(g)teilenFenster(g)}catch(e){toast("Teilen fehlgeschlagen")}})();
window.__wnTeilenTest=teilenFenster;
/* Kassenbons im Stapel automatisch zuschneiden + gerade rücken (lokal, ohne KI) – wie JoumHome (13.12.) */
window.bonZuschnitt=async function(b){try{const img=await loadImg(b),q=localQuad(img);if(!q)return b;const W=img.width,H=img.height,cx=q.reduce((s,p)=>s+p[0],0)/4,cy=q.reduce((s,p)=>s+p[1],0)/4;
  return await canvasBlob(warpDoc(img,q.map(p=>[Math.max(0,Math.min(W-1,(cx+(p[0]-cx)*1.02)*W)),Math.max(0,Math.min(H-1,(cy+(p[1]-cy)*1.02)*H))])))}catch(e){return b}};
/* Probelauf direkt von der Belege-Seite (13.12.2026) */
document.addEventListener("change",async e=>{if(e.target&&e.target.id==="belViele"){const fs=[...e.target.files].slice(0,200);e.target.value="";if(!fs.length)return;await laden();fs.forEach((f,n)=>S.items.push({id:Date.now().toString(36)+n+Math.random().toString(36).slice(2,5),file:f,status:"warten"}));await sichern();toast(`${fs.length} Bons – KI liest im Hintergrund …`);render();arbeiten()}});
document.addEventListener("change",e=>{if(e.target&&e.target.id==="belTest"){const fs=[...e.target.files];e.target.value="";if(!fs.length)return;laden().then(()=>{probeStart(fs);WNL.stapelOpen()})}});
window.WNL={
  stapelOpen:async()=>{await laden();closeSheet();st.tab="belege";render();window.scrollTo(0,0);if(S.items.some(i=>i.status==="warten"))arbeiten()},
  box:()=>S.items.length?box():"",

  belegeKopie:()=>{const T=tests(),pr=list("belege").filter(b=>b.pruefen&&(isChef()||b.von===st.me)),St=S.items.filter(i=>!i.test);
    const txt="WN-Belege "+new Date().toLocaleString("de-DE")+"\n\nZum Prüfen ("+pr.length+"):\n"+pr.map((b,n)=>`${n+1}: ${b.haendler||"?"} | ${(+b.brutto||0).toFixed(2)} | ${b.datum} | ${b.kategorie||""}${b.privat?` | privat ${(+b.privat).toFixed(2)}`:""}${(b.positionen||[]).length?` | ${b.positionen.length} Pos.`:""}`).join("\n")
      +(T.length?"\n\nProbelauf ("+T.length+"):\n"+T.map((i,n)=>{const d=i.testD;return `Bon ${n+1}: ${i.status}${d?` | ${d.haendler||"?"} | ${(+d.brutto||0).toFixed(2)} | ${d.datum} | ${d.kategorie||""}${d.privat?` | privat ${(+d.privat).toFixed(2)}`:""}`:""}${i.grund?` | ${i.grund}`:""}`}).join("\n"):"")
      +(St.length?"\n\nStapel: "+St.map(i=>i.status+(i.grund?"("+i.grund+")":"")).join(", "):"");
    try{navigator.clipboard.writeText(txt);toast("Kopiert – im Claude-Chat einfügen")}catch(e){prompt("Kopieren:",txt)}},
  stapelTestKopie:()=>{const T=tests(),txt="WN-Probelauf "+new Date().toLocaleString("de-DE")+" · "+T.length+" Bons\n"+T.map((i,n)=>{const d=i.testD;return `Bon ${n+1}: ${i.status}${d?` | ${d.haendler||"?"} | ${(+d.brutto||0).toFixed(2)} | ${d.datum} | ${d.kategorie||""}${d.privat?` | privat ${(+d.privat).toFixed(2)}`:""}`:""}${i.grund?` | ${i.grund}`:""}`}).join("\n");
    try{navigator.clipboard.writeText(txt);toast("Kopiert – im Claude-Chat einfügen")}catch(e){prompt("Kopieren:",txt)}},
  stapelStop:async()=>{const n=S.items.filter(i=>i.status==="warten"&&!i.test).length;S.items.forEach(i=>{if(i.status==="warten"&&!i.test)i.status="uebersprungen"});await sichern();neu();toast(n+" wartende Bons verworfen")},
  belegAbwNeu:async d=>{const b=st.data.belege[d.id];if(!b)return;const{_id,abw,abwQuelle,...r}=b;if(abw?.brutto){r.brutto=abw.brutto.neu;if(r.mwstSatz!=null&&typeof mwstOf==="function")r.mwst=mwstOf(r.brutto,r.mwstSatz)}await save("belege",d.id,r);toast("Übernommen");render()},
  belegAbwAlt:async d=>{const b=st.data.belege[d.id];if(!b)return;const{_id,abw,abwQuelle,...r}=b;await save("belege",d.id,r);toast("Deine Werte bleiben");render()},
  stapelTestLeeren:()=>{S.items=S.items.filter(i=>!i.test||i.status==="lesen");sichern();neu();toast("Probelauf gelöscht")},
  stapelPruefen:()=>oeffne(S.items.find(i=>i.status==="bereit")),
  stapelPruefliste:()=>{const pr=list("belege").filter(b=>b.pruefen&&(isChef()||b.von===st.me)).sort((a,b)=>String(b.datum||"").localeCompare(String(a.datum||"")));
    if(!pr.length){closeSheet();toast("Alles geprüft ✓");render();return}
    openSheet(`<div class="spread"><h2>Belege prüfen (${pr.length})</h2><button class="btn sm" data-act="close">Schließen</button></div>
    <div class="small">Von der KI automatisch gespeichert. Stimmt alles? „✓ Passt“. Sonst „Ändern“ – die Korrektur merkt sich die KI.</div>
    <div class="row" style="margin:8px 0"><button class="btn sm" data-act="stapelAllePassen">Alle übernehmen</button><button class="btn sm" data-act="stapelAlleWeg">Alle löschen (waren nur zum Test)</button></div>
    ${pr.slice(0,80).map(b=>`<div class="card"><div class="spread"><b>${E(b.haendler||b.kategorie||"Beleg")}</b><b>${eurX(b.brutto)}</b></div><div class="small">${b.datum?D(b.datum):""} · ${E(b.kategorie||"")}${b.privat?` · − ${eurX(b.privat)} privat`:""}${b.ticketId?" · Auftrag zugeordnet":""}</div><div class="row" style="margin-top:6px"><button class="btn sm pri" data-act="stapelPasst" data-id="${E(b._id)}">✓ Passt</button><button class="btn sm" data-act="stapelAendern" data-id="${E(b._id)}">Ändern</button></div></div>`).join("")}`)},
  stapelPasst:async d=>{const b=st.data.belege[d.id];if(!b)return;const{_id,...r}=b;delete r.pruefen;r.kiGeprueft=true;await save("belege",d.id,r);setTimeout(()=>WNL.stapelPruefliste(),150)},
  belegeReset:()=>{if(!isChef())return;const B=list("belege"),n=S.items.filter(i=>!["gespeichert","uebersprungen","doppelt"].includes(i.status)).length;
    openSheet(`<div class="spread"><h2>Alles zurücksetzen</h2><button class="btn sm" data-act="close">Abbrechen</button></div>
    <div class="card" style="border:1px solid #ef4444"><b>Das wird gelöscht:</b><div class="small" style="margin-top:4px">• alle <b>${B.length} Belege</b> in WN<br>• der Stapel (${n} Bons, die noch warten)<br>Der Lern-Speicher der KI bleibt. Rückgängig geht nicht.</div></div>
    <label class="small" for="rsIn" style="display:block;margin:10px 0 4px">Zum Bestätigen <b>LÖSCHEN</b> eintippen:</label>
    <input id="rsIn" autocomplete="off" autocapitalize="characters" placeholder="LÖSCHEN" style="width:100%">
    <button class="btn big" style="margin-top:10px;background:#ef4444;border-color:#ef4444;color:#fff" data-act="belegeResetJa">🗑 Jetzt alles löschen</button>`);
    setTimeout(()=>document.getElementById("rsIn")?.focus(),150)},
  belegeResetJa:async()=>{if(!isChef())return;const v=String(document.getElementById("rsIn")?.value||"").trim().toUpperCase().replace("OE","Ö");if(v!=="LÖSCHEN"&&v!=="LOSCHEN"){toast("Bitte LÖSCHEN eintippen");return}
    const B=list("belege");S.items.forEach(i=>i.verwerfen=1);S.items=[];await sichern();let n=0;for(const b of B){try{await st.db.collection("belege").doc(b._id).delete();n++}catch(e){}}
    toast(`${n} Belege gelöscht, Stapel gestoppt`);closeSheet();render()},
  stapelAlleWeg:async(d,el)=>{const pr=list("belege").filter(b=>b.pruefen&&b.ausStapel&&(isChef()||b.von===st.me));if(!pr.length)return;
    if(!confirm(`${pr.length} automatisch gespeicherte, noch nicht geprüfte Belege löschen? Geprüfte Belege bleiben.`))return;
    for(const b of pr){try{await st.db.collection("belege").doc(b._id).delete()}catch(e){}}toast(`${pr.length} Test-Belege gelöscht`);closeSheet();render()},
  stapelPrKopie:()=>{const pr=list("belege").filter(b=>b.pruefen&&(isChef()||b.von===st.me));const txt="WN-Belege zum Prüfen · "+pr.length+"\n"+pr.map((b,n)=>`${n+1}: ${b.haendler||"?"} | ${(+b.brutto||0).toFixed(2)} | ${b.datum} | ${b.kategorie||""}${b.privat?` | privat ${(+b.privat).toFixed(2)}`:""}${(b.positionen||[]).length?` | ${b.positionen.length} Pos.`:""}`).join("\n")+"\n\nStapel: "+S.items.filter(i=>!i.test).map(i=>i.status+(i.grund?"("+i.grund+")":"")).join(", ");
    try{navigator.clipboard.writeText(txt);toast("Kopiert – im Claude-Chat einfügen")}catch(e){prompt("Kopieren:",txt)}},
  stapelAllePassen:async()=>{const pr=list("belege").filter(b=>b.pruefen&&(isChef()||b.von===st.me));for(const b of pr){const{_id,...r}=b;delete r.pruefen;r.kiGeprueft=true;await save("belege",b._id,r)}toast(`${pr.length} Belege übernommen ✓`);closeSheet();render()},
  stapelAendern:d=>{closeSheet();setTimeout(()=>{editBeleg(d.id);const b=st.data.belege[d.id];if(b&&b.pruefen){const{_id,...r}=b;delete r.pruefen;save("belege",d.id,r).catch(()=>{})}},250)},
  stapelEinzeln:d=>oeffne(S.items.find(i=>i.id===d.id)),
  stapelSkip:async d=>{const it=S.items.find(i=>i.id===d.id);if(it){it.status="uebersprungen";it.pre=null;await sichern();neu()}},
  lernOpen:()=>{const x=daten(),e=(x.e||[]).slice().reverse(),r=Object.values(x.k||{}).sort((a,b)=>b.n-a.n),q=(x.ok||0)+(x.korr||0);
    openSheet(`<div class="spread"><h2>Lern-Speicher</h2><button class="btn sm" data-act="close">Schließen</button></div>
    <div class="small">Die KI lernt nicht von selbst – jede Korrektur wird hier gemerkt und beim nächsten Bon mitgegeben. Alles bleibt auf deinem Server.</div>
    ${q?`<div class="card"><div class="spread"><b>Trefferquote</b><b>${Math.round((x.ok||0)/q*100)} %</b></div><div class="small">${x.ok||0} ohne Korrektur · ${x.korr||0} mit Korrektur</div></div>`:""}
    ${(()=>{const ich=window.__wnIch||{},an=localStorage.getItem("joum_pruefen")==="1",geht=ich.claude&&ich.claudeSchluessel,n=(x.vg||0)+(x.vu||0);return `<div class="card"><div class="spread"><b>Prüf-Modus: Claude liest mit</b>${geht?`<button class="btn sm ${an?"pri":""}" data-act="pruefToggle">${an?"An":"Aus"}</button>`:`<span class="small">wartet auf Schlüssel</span>`}</div><div class="small">${geht?"Jeder Beleg wird gleichzeitig von der eigenen KI und von Claude gelesen. Die App zeigt sofort die Unterschiede (ca. 1–2 Cent pro Beleg).":"Wird aktiv, sobald der Claude-Schlüssel auf dem Lenovo eingetragen ist."}${n?`<br>Bisher: ${x.vg||0} gleich · ${x.vu||0} mit Unterschieden`:""}</div></div>`})()}
    ${(()=>{const t=Object.values(st.data.belege||{}).filter(b=>b.kiGeprueft&&b.bildId).length,z=300;return `<div class="card"><div class="spread"><b>Trainings-Beispiele</b><b>${t} / ${z}</b></div><div class="small">Jeder geprüfte Beleg (Foto + richtiges Ergebnis) wird gesammelt. Ab ca. ${z} kann die eigene KI damit nachtrainiert werden.</div><div style="height:6px;border-radius:3px;background:rgba(128,128,128,.25);margin-top:8px"><div style="height:6px;border-radius:3px;background:var(--wnAkz,#2563eb);width:${Math.min(100,t/z*100)}%"></div></div></div>`})()}
    ${r.length?`<h3>Händler-Regeln</h3>${r.slice(0,30).map(h=>`<div class="card"><div class="spread"><b>${E(h.name)}</b><span class="small">${E(h.kategorie)}</span></div><div class="small">${h.n}× so gespeichert</div></div>`).join("")}`:""}
    <h3>Letzte Korrekturen</h3>${e.length?e.slice(0,40).map(k=>`<div class="card"><div class="spread"><b>${E(k.h||"–")}</b><span class="small">${FN[k.feld]||k.feld}</span></div><div class="small">KI: ${E(k.ki)} → richtig: ${E(k.ok)} · ${D(k.t)}</div></div>`).join(""):`<div class="small">Noch keine Korrekturen.</div>`}
    <div class="row" style="margin-top:12px"><button class="btn pri" data-act="lernExport">Liste exportieren (für Claude)</button>${e.length||r.length?`<button class="btn" data-act="lernLeeren">Leeren</button>`:""}</div>`)},
  pruefToggle:()=>{try{localStorage.setItem("joum_pruefen",localStorage.getItem("joum_pruefen")==="1"?"0":"1")}catch(e){}toast(localStorage.getItem("joum_pruefen")==="1"?"Prüf-Modus an – Claude liest jeden Beleg mit":"Prüf-Modus aus");WNL.lernOpen()},
  lernExport:()=>{const x=daten(),q=v=>`"${String(v??"").replace(/"/g,'""')}"`;
    const csv="﻿Zeit;Händler;Feld;KI las;Richtig\n"+(x.e||[]).map(k=>[k.t,k.h,FN[k.feld]||k.feld,k.ki,k.ok].map(q).join(";")).join("\n")+"\n\nPrüf-Modus: Zeit;Händler;Feld;Lenovo;Claude\n"+(x.v||[]).flatMap(v=>v.u.map(y=>[v.t,v.h,y.feld,y.lokal,y.claude].map(q).join(";"))).join("\n")+"\n\nHändler;Kategorie;Anzahl\n"+Object.values(x.k||{}).map(h=>[h.name,h.kategorie,h.n].map(q).join(";")).join("\n");
    const a=document.createElement("a");a.href=URL.createObjectURL(new Blob([csv],{type:"text/csv"}));a.download=`WN-KI-Lernliste_${new Date().toISOString().slice(0,10)}.csv`;document.body.appendChild(a);a.click();setTimeout(()=>a.remove(),500)},
  lernLeeren:async()=>{if(!confirm("Lern-Speicher wirklich leeren?"))return;L={e:[],n:{},k:{}};try{localStorage.removeItem("wn_lernen");await st.db.doc("einstellungen/lernen").set(L)}catch(e){}toast("Lern-Speicher geleert");WNL.lernOpen()}
};
setTimeout(async()=>{try{await laden();if(S.items.length){toast(`${S.items.length} Bons im Stapel – KI liest weiter`);arbeiten()}}catch(e){}},5000);
/* Anzeige „KI liest gerade seit …“ alle 15 Sek. auffrischen (innerhalb des Moduls, sonst kennt es S nicht – Fehler 13.12.) */
setInterval(function(){try{if(S.items.some(function(i){return i.status==="lesen"}))neu()}catch(e){}},15000);
})();
