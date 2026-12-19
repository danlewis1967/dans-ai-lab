
const VERSION="v4.3 alpha “Open”", VDATE="19 December 2026";
window.getY=()=>window.scrollY;
window.setY=y=>window.scrollTo(0,y);

/* ---------- test log (kept on this phone, sent nowhere) ---------- */
let LOG=[];try{LOG=JSON.parse(localStorage.getItem("asc-log")||"[]");if(!Array.isArray(LOG))LOG=[]}catch(e){LOG=[]}
function log(kind,msg){const d=new Date(),p=(n,w=2)=>String(n).padStart(w,"0");
 LOG.push(p(d.getDate())+"/"+p(d.getMonth()+1)+" "+p(d.getHours())+":"+p(d.getMinutes())+":"+p(d.getSeconds())+" "+kind+" "+String(msg).slice(0,300));
 if(LOG.length>500)LOG=LOG.slice(-500);try{localStorage.setItem("asc-log",JSON.stringify(LOG))}catch(e){}}
addEventListener("error",e=>log("ERROR",(e.message||"unknown")+" (line "+e.lineno+")"));
addEventListener("unhandledrejection",e=>log("ERROR",(e.reason&&(e.reason.name+": "+e.reason.message))||e.reason));
document.addEventListener("visibilitychange",()=>log("APP",document.visibilityState==="visible"?"back on screen":"left screen"));
document.addEventListener("click",e=>{const b=e.target.closest&&e.target.closest("button,label.btn,a.btn");if(b&&e.target.tagName!=="INPUT")log("TAP",b.hasAttribute("data-private")?"(personal button)":b.textContent.replace(/\s+/g," ").trim().slice(0,60))},true);
const STYLES=["American Flatbow","Barebow","Bowhunter","Compound Limited","Crossbow","Freestyle","Hunting Tackle","Longbow","Primitive","Thumb Draw","Traditional Bowhunter","Traditional Crossbow","Unlimited"];
const AGES={adult:{n:"Adult (16+)",pegs:["Red","White","Blue"],sx:["Gents","Ladies"]},
j16:{n:"Junior 14–15",pegs:["White","Blue","Blue"],sx:["Junior Boys","Junior Girls"]},
j14:{n:"Junior 12–13",pegs:["Blue","Yellow","Yellow"],sx:["Junior Boys","Junior Girls"]},
c12:{n:"Cub 9–11",pegs:["Yellow","Yellow","Yellow"],sx:["Cub Boys","Cub Girls"]},
c9:{n:"Cub under 9",pegs:["Orange","Orange","Orange"],sx:["Cub Boys","Cub Girls"]}};
const PEG={Red:["#c81e1e","#fff"],White:["#fff","#111"],Blue:["#1d4ed8","#fff"],Yellow:["#facc15","#111"],Orange:["#f97316","#111"]};
const LABEL={I:"Inner kill",K:"Kill",W:"Wound",M:"Miss"};

/* ---------- Example club (made up, shown only with the sample data) ---------- */
const EX_COURSE="Fox / Rabbit\nBobcat / Turkey\nCoyote / Squirrel\nBear / Deer\nCougar / Boar\nWolf / Goat\n- / Elk\nLynx / Hare\nBison / Pheasant\nMoose / Duck\nRaccoon / -\nBadger / -\nHyena / Antelope\n- / Grazing Deer\nJaguar / Rooster\nPanther / Piglet\nJackal / Sheep\nFox / Skunk\nWolverine / Beaver\nLion / Zebra";
const EX_NOTES="A made-up club to show you how a finished club looks. Delete it when you add your own. In a real club's notes, put the address, parking, fees, opening days and visitor rules.";
const exClub=()=>({id:"example",name:"Example Archers",web:"",notes:EX_NOTES,courses:[{id:"example-course",name:"Example trail",lines:EX_COURSE}]});
const seed=()=>({def:null,list:[]});   /* a fresh install holds no data at all */
let clubs=seed();
const saveClubs=()=>put("clubs","all",clubs);
const club=id=>clubs.list.find(c=>c.id===id);
function parseCourse(lines){const out=[];lines.split("\n").map(x=>x.trim()).filter(Boolean).forEach((l,i)=>{const p=i+1,a=l.split("/").map(x=>x.trim()),real=x=>x&&x!=="-";
 if(a.length<2)out.push({peg:p,name:l});
 else if(real(a[0])&&real(a[1]))out.push({peg:p,name:a[0],role:"Predator"},{peg:p,name:a[1],role:"Prey"});
 else if(real(a[0])||real(a[1]))out.push({peg:p,name:real(a[0])?a[0]:a[1]})});return out}

/* Club Challenge: 36-target style handicaps [Gents, Ladies]. These figures are one club's published table. */
const HC={"American Flatbow":[233,331],"Barebow":[185,274],"Bowhunter":[171,252],"Compound Limited":[130,193],"Freestyle":[167,239],"Hunting Tackle":[226,287],"Longbow":[294,354],"Primitive":[349,405],"Thumb Draw":[230,328],"Traditional Bowhunter":[195,280],"Unlimited":[48,93],"Crossbow":[48,93]};
const division=v=>v>=795?"Premier":v>=730?"Division 1":v>=650?"Division 2":"Division 3";
function challenge(r){ if(r.event!=="challenge")return null; const s=stats(r),h=r.age==="adult"&&HC[r.style]?HC[r.style][r.sx]:null;
 const why=h==null?"No published handicap for this style or age group.":r.type!=="biggame"||!r.inner?"Needs Big Game with inner kills.":r.targets.length!==36?"Needs a 36-target round.":s.done<36?"Counts once all 36 targets are scored.":"";
 return{h,ok:!why,why,raw:s.total,adj:h==null?null:s.total+h}}

/* ---------- scoring ---------- */
function pts(r,a,n){ if(a==="M")return 0;
 if(r.type==="woodsman") return a==="W"?5:[30,20,10][n];
 if(a==="I") return 24; if(a==="K") return [20,14,8][n]; return [16,10,4][n]; }
const tScore=(r,t)=>t.arrows.reduce((s,a,n)=>s+pts(r,a,n),0);
const isPrey=(r,i)=>r.pairs&&r.type==="biggame"&&r.targets[i].role==="Prey"&&i>0&&r.targets[i-1].role==="Predator"&&r.targets[i-1].peg===r.targets[i].peg;
const maxArrows=(r,i)=>isPrey(r,i)?Math.min(2,3-r.targets[i-1].arrows.length):3;
function complete(r,i,arrows=r.targets[i].arrows){ if(arrows.length>=maxArrows(r,i))return true; const l=arrows[arrows.length-1];
 if(!l)return false; return r.type==="woodsman"?(l==="K"):l!=="M"; }
function stats(r){ const s={total:0,spots:0,kills:0,wounds:0,misses:0,done:0,photos:0};
 r.targets.forEach(t=>{ if(!t.done)return; s.done++; s.total+=tScore(r,t); if(t.photo)s.photos++;
  t.arrows.forEach(a=>{if(a==="I")s.spots++; if(a==="K")s.kills++; if(a==="W")s.wounds++;});
  if(t.arrows.every(a=>a==="M"))s.misses++; /* includes prey with no arrows left */ }); return s; }
function describe(r,t){ if(r.type==="woodsman"){const c=t.arrows.filter(a=>a!=="M").length;return c+" for "+tScore(r,t);}
 if(!t.arrows.length)return"No arrows left"; const i=t.arrows.findIndex(a=>a!=="M"); return i<0?"Missed":LABEL[t.arrows[i]]+", arrow "+(i+1); }

/* ---------- storage (this phone only) ---------- */
let idb=null,dbWhy="",photoWhy=""; const mem={rounds:new Map(),photos:new Map(),clubs:new Map()};
function openDB(){return new Promise(res=>{try{const q=indexedDB.open("archery-scorecard",2);
 q.onupgradeneeded=()=>{["rounds","photos","clubs"].forEach(n=>{if(!q.result.objectStoreNames.contains(n))q.result.createObjectStore(n)})};
 q.onsuccess=()=>{q.result.onversionchange=()=>q.result.close();res(q.result)};
 q.onerror=()=>{dbWhy=q.error?q.error.name:"error";res(null)};q.onblocked=()=>{dbWhy="another copy of the app is open; close it and reopen";res(null)};
 setTimeout(()=>{dbWhy=dbWhy||"no answer from the browser";res(null)},4000)}catch(e){dbWhy=e.name;res(null)}})}
function tx(store,mode,fn){return new Promise((res,rej)=>{const t=idb.transaction(store,mode),q=fn(t.objectStore(store));t.oncomplete=()=>res(q.result);t.onerror=t.onabort=()=>rej(t.error||q.error)})}
function warn(m){if(m)log("WARNING",m.replace(/<[^>]*>/g,""));document.getElementById("warn").innerHTML=m?'<div class="note err">'+m+'</div>':""}
/* photos are stored as raw bytes: some phone browsers refuse to store picture objects */
const pack=async(s,v)=>s==="photos"?{buf:await v.arrayBuffer(),type:v.type||"image/jpeg"}:v;
const unpack=v=>v&&v.buf?new Blob([v.buf],{type:v.type}):v;
/* if the database is blocked, scores and clubs still go into the browser's small store */
function backup(s){if(s==="photos")return false;try{localStorage.setItem("asc-b-"+s,JSON.stringify([...mem[s]]));return true}catch(e){return false}}
function restore(s){try{return new Map(JSON.parse(localStorage.getItem("asc-b-"+s)||"[]"))}catch(e){return new Map()}}
async function put(s,k,v){return putRaw(s,k,v)}
async function putRaw(s,k,v){mem[s].set(k,v);let why=dbWhy||"unavailable";
 if(idb)try{const p=await pack(s,v);await tx(s,"readwrite",o=>o.put(p,k));return true}catch(e){why=e&&e.name||"error";log("STORE","save to "+s+" failed: "+why+" "+(e&&e.message||""))}
 if(backup(s)){log("STORE",s+" kept in backup store ("+why+")");return true}
 warn(s==="photos"?"This photo could NOT be saved on this phone (blocked: "+esc(why)+"). It will be lost when you close the app. Take it with your camera app as well.":"Could not save on this phone (blocked: "+esc(why)+"). Keep your paper card.");return false}
async function get(s,k){if(mem[s].has(k))return mem[s].get(k);if(idb)try{return unpack(await tx(s,"readonly",o=>o.get(k)))}catch(e){}}
async function del(s,k){await delRaw(s,k)}
async function delRaw(s,k){mem[s].delete(k);if(idb)try{await tx(s,"readwrite",o=>o.delete(k))}catch(e){}backup(s)}
async function startStorage(){idb=await openDB();
 if(!idb){mem.rounds=restore("rounds");mem.clubs=restore("clubs");photoWhy=dbWhy;return}
 try{await tx("photos","readwrite",o=>o.put({buf:new ArrayBuffer(2048),type:"test"},"test"));await tx("photos","readwrite",o=>o.delete("test"))}catch(e){photoWhy=e&&e.name||"error"}
 for(const s of ["rounds","clubs"])for(const [k,v] of restore(s)){try{await tx(s,"readwrite",o=>o.put(v,k));localStorage.removeItem("asc-b-"+s)}catch(e){}}}
const logStorage=()=>log("STORE","database "+(idb?"working":"BLOCKED "+dbWhy)+", photos "+(photoWhy?"BLOCKED "+photoWhy:"working")+", backup "+(smallStore()?"working":"BLOCKED"));
const storageWarning=()=>photoWhy?"PHOTOS CANNOT BE KEPT in this view (blocked: "+esc(photoWhy)+"). Open the app in Safari, or take photos with your camera app.":"";
function smallStore(){try{localStorage.setItem("asc-t","1");localStorage.removeItem("asc-t");return true}catch(e){return false}}
const phoneCheck=()=>`<h2>Phone check</h2><div class="card">Photo storage: <b>${photoWhy?"BLOCKED ("+esc(photoWhy)+")":"working"}</b><br>Score database: <b>${idb?"working":"BLOCKED ("+esc(dbWhy)+")"}</b><br>Backup score store: <b>${smallStore()?"working":"BLOCKED"}</b><br>Saving files out: <b>${dl?"offered":"not available in this view"}</b><br><small>${VERSION} · ${VDATE}</small></div>`;
async function allRounds(){let l=[...mem.rounds.values()];if(idb)try{l=await tx("rounds","readonly",o=>o.getAll())}catch(e){}return l.sort((a,b)=>b.id-a.id)}
const save=r=>put("rounds",r.id,r);

/* ---------- helpers ---------- */
const $=s=>document.querySelector(s), app=$("#app");
const esc=s=>String(s??"").replace(/[&<>"']/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]));
let mode="shoot",round=null,view={},shownAt=0,urls=[];
function url(b){const u=URL.createObjectURL(b);urls.push(u);return u}
function paint(html){app.innerHTML=html;shownAt=Date.now();
 [["mHome","home"],["mShoot","shoot"],["mRes","res"],["mRank","rank"],["mClubs","clubs"],["mHelp","help"]].forEach(([i,m])=>$("#"+i).className=mode===m||(m==="help"&&mode==="log")?"on":"");setY(0)}
function tap(sel,fn){app.querySelectorAll(sel).forEach(b=>b.onclick=()=>{ if(Date.now()-shownAt<350)return; /* stops cold-finger double taps */
 try{navigator.vibrate&&navigator.vibrate(40)}catch(e){} fn(b)})}
function twice(sel,label,fn){app.querySelectorAll(sel).forEach(b=>{let armed=0;b.onclick=()=>{if(armed){fn()}else{armed=1;const o=b.innerHTML;b.textContent=label;b.classList.add("err");setTimeout(()=>{armed=0;b.innerHTML=o;b.classList.remove("err")},3500)}}})}
const fmtDate=d=>{const x=new Date(d+"T12:00");return isNaN(x)?d:x.toLocaleDateString("en-GB",{day:"numeric",month:"long",year:"numeric"})};
const today=()=>{const d=new Date();return d.getFullYear()+"-"+String(d.getMonth()+1).padStart(2,"0")+"-"+String(d.getDate()).padStart(2,"0")};
const tname=t=>t.name?"Peg "+t.peg+" · "+(t.role?t.role+": ":"")+t.name:"";
const pegBadge=p=>`<span class="peg" style="background:${PEG[p][0]};color:${PEG[p][1]}">${p.toUpperCase()} PEG</span>`;


/* ---------- try it with sample data first ---------- */
const DEMO_NO="asc-demo-no";
let demo={has:false,offer:false};
async function refreshDemo(){
 const all=await allRounds(),has=all.some(r=>r.sample)||clubs.list.some(c=>c.sample);
 let no=false;try{no=!!localStorage.getItem(DEMO_NO)}catch(e){}
 demo={has,offer:!has&&!no&&!all.length&&!clubs.list.length}}
function demoCard(){
 if(demo.has)return`<div class="card" style="border:3px solid #e0b100;background:#fff8e1;margin-top:10px"><b>You are looking at sample data</b><p style="margin:6px 0 10px;font-size:15px">The Example Archers club entry is made up, and the round by <b>Sample Archer</b> is made up. Have a look round: open the round in Results, see the scores, try the PDF. When you have seen enough, erase it and start with your own. Anything you add yourself is kept.</p><button id="demoErase">ERASE THE SAMPLE DATA</button></div>`;
 if(demo.offer)return`<div class="card" style="border:3px solid #e0b100;background:#fff8e1;margin-top:10px"><b>New here? Try it with sample data first</b><p style="margin:6px 0 10px;font-size:15px">Load a made-up example club (Example Archers) and one made-up finished round of 36 targets, so you can see how scoring, results, the PDF scorecard and rankings look before you put any of your own scores in. It is the quickest way to find out if this app suits you before you add it to your Home Screen. One tap erases it all again. Nothing is sent anywhere.</p><button class="primary" id="demoTry">TRY WITH SAMPLE DATA</button><button id="demoNo" style="margin-top:8px">NO THANKS, START BLANK</button></div>`;
 return""}
function demoBind(){
 tap("#demoNo",()=>{try{localStorage.setItem(DEMO_NO,"1")}catch(e){}demo.offer=false;render()});
 tap("#demoTry",loadDemo);
 twice("#demoErase","TAP AGAIN TO ERASE THE SAMPLE DATA",eraseDemo)}
async function loadDemo(){
 if(!clubs.list.some(c=>c.id==="example"))clubs.list.push(Object.assign(exClub(),{sample:true}));
 clubs.def="example";await saveClubs();
 const d=new Date(Date.now()-3*864e5),date=d.getFullYear()+"-"+String(d.getMonth()+1).padStart(2,"0")+"-"+String(d.getDate()).padStart(2,"0");
 const course=exClub().courses[0],meta=parseCourse(course.lines);
 const r={name:"Sample Archer",style:"Longbow",age:"adult",sx:0,type:"biggame",inner:true,n:36,place:"Field",event:"practice",pairs:true,hostText:"",clubId:"example",hostId:"example",courseId:"example-course",date,
  id:d.getTime(),sample:true,host:"Example Archers",club:"Example Archers",courseName:course.name,cur:0,phase:"score",finished:true,
  targets:meta.map(m=>({...m,arrows:[],done:false,photo:false}))};
 let seedv=7;const rnd=()=>(seedv=(seedv*1103515245+12345)&0x7fffffff)/0x7fffffff;
 r.targets.forEach((t,i)=>{
  const arrows=[];
  while(!complete(r,i,arrows)){
   const x=rnd(),first=arrows.length===0;
   arrows.push(first&&x<0.12?"I":x<0.5?"K":x<0.75?"W":"M")}
  t.arrows=arrows;t.done=true});
 await save(r);round=null;await refreshDemo();mode="home";render()}
async function eraseDemo(){
 for(const r of await allRounds())if(r.sample)await del("rounds",r.id);
 clubs.list=clubs.list.filter(c=>!c.sample);
 if(!club(clubs.def))clubs.def=(clubs.list[0]||{}).id||null;
 await saveClubs();
 try{const p=JSON.parse(localStorage.getItem("asc-profile")||"{}");if(p.clubId&&!club(p.clubId)){delete p.clubId;localStorage.setItem("asc-profile",JSON.stringify(p))}}catch(e){}
 form=null;round=null;view={};await refreshDemo();mode="home";render()}

/* ---------- setup ---------- */
let form=null,planning=false,plan=null;
const savePlan=async p=>{plan=p;await put("clubs","plan",p||{})};
const courseOf=f=>club(f.hostId)?.courses.find(c=>c.id===f.courseId);
async function startRound(f){const host=club(f.hostId),course=courseOf(f),list=course?parseCourse(course.lines):null;
 const meta=list&&list.length?list:Array.from({length:f.n},()=>({}));
 round={...f,id:Date.now(),host:host?host.name:f.hostText,club:club(f.clubId)?.name||"",courseName:list?course.name:"",cur:0,phase:"score",finished:false,
  targets:meta.map(m=>({...m,arrows:[],done:false,photo:false}))};
 form=null;planning=false;mode="shoot";try{navigator.storage&&navigator.storage.persist&&navigator.storage.persist()}catch(e){}await save(round);render()}
function defaults(){let f={name:"",style:"Longbow",age:"adult",sx:0,type:"biggame",inner:true,n:36,place:"Field",event:"practice",pairs:true,hostText:""};
 try{Object.assign(f,JSON.parse(localStorage.getItem("asc-profile")||"{}"))}catch(e){}
 if(f.clubId!=="none"&&!club(f.clubId))f.clubId=clubs.def||"none";
 if(f.clubId==null)f.clubId=clubs.def||"none";f.hostId=club(clubs.def)?clubs.def:"other";f.courseId=(club(f.hostId)?.courses[0]||{}).id||"none";f.date=today();return f}
function setup(){form=form||defaults();const f=form;
 const ch=(k,v,l)=>`<button data-k="${k}" data-v="${esc(v)}" class="${String(f[k])===String(v)?"on":""}">${esc(l)}</button>`;
 const host=club(f.hostId),course=host&&host.courses.find(c=>c.id===f.courseId),list=course?parseCourse(course.lines):null,hasPairs=list&&list.some(t=>t.role);
 paint(`<div class="card" style="text-align:center;margin-bottom:8px"><b style="font-size:21px">Archery Scorecard</b><br>Version ${VERSION.slice(1)}<br><small>${VDATE}</small></div>${demoCard()}<button class="primary" id="start">${planning?"💾 SAVE FOR THE COURSE":"START ROUND ▶"}</button>
 <p style="text-align:center;margin:6px 0">${planning?"Set up your next round, then save it.":"Check the choices below, then start."}</p>
 <h2>Shooting at</h2><div class="stack">${clubs.list.map(c=>ch("hostId",c.id,c.name)).join("")}${ch("hostId","other","Somewhere else")}</div>
 ${f.hostId==="other"?`<h2>Place or shoot name</h2><input type="text" id="hostText" value="${esc(f.hostText)}">`:""}
 ${host?`<h2>Course</h2><div class="stack">${host.courses.map(c=>ch("courseId",c.id,c.name+" ("+parseCourse(c.lines).length+" targets)")).join("")}${ch("courseId","none","No saved course")}</div>`:""}
 ${host?`<button class="mapbtn" style="margin-top:10px">🗺 COURSE MAP</button>`:""}
 ${hasPairs&&f.type==="biggame"?`<h2>Predator / Prey pegs</h2><div class="stack">${ch("pairs",true,"Pair shares 3 arrows (NFAS)")}${ch("pairs",false,"3 arrows at each animal")}</div>`:""}
 ${list?"":`<h2>Number of targets</h2><div class="step"><button data-n="-1" aria-label="fewer">−</button><b>${f.n}</b><button data-n="1" aria-label="more">+</button></div>
 <div class="grid2" style="margin-top:8px">${[20,28,36,40].map(n=>ch("n",n,n)).join("")}</div>`}
 <h2>Event</h2><div class="stack">${ch("event","practice","Practice")}${ch("event","challenge","Club Challenge")}${ch("event","open","Open Shoot")}</div>
 <h2>${planning?"Planned date":"Date"}</h2><input type="date" id="date" value="${esc(f.date)}">
 <h2>Archer name</h2><input type="text" id="name" autocomplete="name" value="${esc(f.name)}">
 <h2>Your club</h2><div class="stack">${clubs.list.map(c=>ch("clubId",c.id,c.name)).join("")}${ch("clubId","none","Independent")}</div>
 <h2>Where</h2><div class="grid2">${ch("place","Field","🌲 Field")}${ch("place","Range","🎯 Range")}</div>
 <h2>Round</h2><div class="grid2">${ch("type","biggame","Big Game")}${ch("type","woodsman","Woodsman")}</div>
 ${f.type==="biggame"?`<h2>Inner kills used?</h2><div class="grid2">${ch("inner",true,"Yes")}${ch("inner",false,"No")}</div>`:""}
 <h2>Shooting style</h2>${myBows().length>1?`<p style="margin:0 0 6px;font-size:15px">★ marks your bows. Check the right one is picked.</p>`:""}<div class="grid2">${[...myBows(),...STYLES.filter(x=>!myBows().includes(x))].map(s=>ch("style",s,(myBows().includes(s)?"★ ":"")+s)).join("")}</div>
 <h2>Age group</h2><div class="grid2">${Object.entries(AGES).map(([k,a])=>ch("age",k,a.n)).join("")}</div>
 <h2>Class</h2><div class="grid2">${AGES[f.age].sx.map((s,i)=>ch("sx",i,s)).join("")}</div>`);
 ["name","hostText","date"].forEach(i=>{const e=$("#"+i);if(e)e.oninput=()=>f[i]=e.value});
 const redraw=()=>{const y=getY();setup();shownAt=0;setY(y)};
 app.querySelectorAll("[data-k]").forEach(b=>b.onclick=()=>{const k=b.dataset.k,v=b.dataset.v;f[k]=(k==="inner"||k==="pairs")?v==="true":(k==="n"||k==="sx")?+v:v;
  if(k==="hostId")f.courseId=(club(v)?.courses[0]||{}).id||"none";redraw()});
 app.querySelectorAll("[data-n]").forEach(b=>b.onclick=()=>{f.n=Math.min(60,Math.max(1,f.n+ +b.dataset.n));redraw()});
 demoBind();tap(".mapbtn",()=>openMap(f.hostId,f.courseId));
 app.insertAdjacentHTML("beforeend",`<button class="primary" id="start2" style="margin-top:16px">${planning?"💾 SAVE FOR THE COURSE":"START ROUND ▶"}</button>`);
 tap("#start,#start2",async()=>{try{localStorage.setItem("asc-profile",JSON.stringify(f))}catch(e){}
  if(planning){await savePlan({...f});log("PLAN","saved");form=null;planning=false;mode="home";return render()}
  await startRound(f)})}

/* ---------- shooting ---------- */
const AND=false; /* iPhone web app only: no Android app shell */
function scoring(){const r=round,t=r.targets[r.cur],n=t.arrows.length,s=stats(r),pegs=AGES[r.age].pegs;
 const max=maxArrows(r,r.cur),prey=isPrey(r,r.cur);
 const choices=r.type==="woodsman"?["K","W","M"]:(r.inner&&n===0?["I","K","W","M"]:["K","W","M"]);
 const check=r.cur>0&&r.cur%5===0&&n===0?`<div class="note">✅ ${r.cur} targets done. Check scores with your group now: <b>${s.total}</b></div>`:"";
 paint(`<div class="head"><b>TARGET ${r.cur+1} <small>of ${r.targets.length}</small></b><b>Total ${s.total}</b></div>${check}
 <button class="mapbtn mapline">🗺 ${t.name?esc(tname(t)):"COURSE MAP"}</button>${prey&&n===0?`<div style="text-align:center;font-size:16px">Prey: ${max} arrow${max>1?"s":""}, start at the first peg</div>`:""}
 <div class="window live">${pegBadge(pegs[n])}<span style="font-size:22px;font-weight:800;margin-left:12px">Arrow ${n+1} of ${max}</span>
 <div class="big" aria-live="polite">${tScore(r,t)}</div>
 <div class="dots">${[0,1,2].slice(0,max).map(i=>`<span class="${i===n?"cur":""}">${t.arrows[i]?LABEL[t.arrows[i]]+" "+pts(r,t.arrows[i],i):"Arrow "+(i+1)}</span>`).join("")}</div></div>
 <div class="stack score">${choices.map(a=>`<button class="${a.toLowerCase()}" data-a="${a}"><span>${LABEL[a].toUpperCase()}</span><b>${pts(r,a,n)}</b></button>`).join("")}</div>
 <div class="foot"><button id="undo" ${n===0&&r.cur===0?"disabled":""}>↩ UNDO</button><button id="end">🏁 END ROUND</button></div>`);
 tap(".mapbtn",()=>openMap(r.hostId,r.courseId,t.peg));
 tap("[data-a]",async b=>{t.arrows.push(b.dataset.a);if(complete(r,r.cur))r.phase="photo";await save(r);render()});
 tap("#undo",async()=>{if(t.arrows.length)t.arrows.pop();else{r.cur--;while(r.cur>0&&!r.targets[r.cur].arrows.length){r.targets[r.cur].done=false;r.cur--}r.targets[r.cur].done=false;r.phase="photo"}await save(r);render()});
 twice("#end","TAP AGAIN TO END",()=>finish(r))}
async function finish(r){r.finished=true;await save(r);round=null;mode="res";view={id:r.id,tab:"targets",paper:!r.card};render()}

function shrink(file,max=1600){return new Promise((res)=>{const u=URL.createObjectURL(file),im=new Image();
 im.onload=()=>{const k=Math.min(1,max/Math.max(im.width,im.height)),c=document.createElement("canvas");c.width=im.width*k;c.height=im.height*k;
  const g=c.getContext("2d");g.fillStyle="#fff";g.fillRect(0,0,c.width,c.height);g.drawImage(im,0,0,c.width,c.height);URL.revokeObjectURL(u);c.toBlob(b=>res(b||file),"image/jpeg",.82)};
 im.onerror=()=>{URL.revokeObjectURL(u);res(null)};im.src=u})}
const pkey=(r,i)=>r.id+":"+i;
const camInput=(label,cls)=>`<label class="btn file ${cls}">${label}<input type="file" accept="image/*" capture="environment" class="cam"></label>`;
const pickInput=()=>`<label class="btn file">🖼 CHOOSE FROM MY PHOTOS<input type="file" accept="image/*" class="cam"></label>`;
function onCam(r,i,then){app.querySelectorAll(".cam").forEach(c=>c.onchange=async()=>{const f=c.files[0];if(!f){log("PHOTO","no file chosen");return}log("PHOTO","received "+(f.type||"unknown type")+", "+Math.round(f.size/1024)+" KB, target "+(i+1));const b=await shrink(f);log("PHOTO",b?"resized to "+Math.round(b.size/1024)+" KB":"could not read picture");
 if(!b){warn("That file could not be read as a photo. Please try again.");return}warn("");const ok=await put("photos",pkey(r,i),b);log("PHOTO",ok?"saved":"NOT saved");r.targets[i].photo=true;await save(r);then()})}

async function photo(){const r=round,i=r.cur,t=r.targets[i],b=t.photo?await get("photos",pkey(r,i)):null,last=i===r.targets.length-1;
 const next=last?"FINISH ROUND 🏁":"NEXT TARGET ▶";
 paint(`<div class="head"><b>TARGET ${i+1} <small>of ${r.targets.length}</small></b><b>Total ${stats(r).total+(t.done?0:tScore(r,t))}</b></div>
 <div class="window"><div class="big">${tScore(r,t)}</div><div style="font-weight:800;font-size:22px">${describe(r,t)} ✓ recorded</div><div>${esc(tname(t))}</div></div>
 ${b?`<img class="preview" src="${url(b)}" alt="Photo of target ${i+1}">
   <h2 style="text-align:center">Is the arrow impact clearly visible?</h2>
   <div class="stack"><button class="primary" id="go">YES: SAVE &amp; ${next}</button>${camInput("📷 NO: RETAKE","")}${pickInput()}${delBtn}</div>`
  :`<div class="note"><b>NFAS photo rule:</b> only photograph after you have finished this target, and only if <b>everyone in your group agrees</b>.</div>
   <div class="stack">${camInput("📷 TAKE PHOTO OF ARROW","primary")}<p style="margin:0;text-align:center">Get close enough to show where the arrow hit.</p>${pickInput()}
   <button id="skip">NO PHOTO: ${next}</button></div>`}
 <div class="foot three"><button id="fix">✏️ CHANGE SCORE</button><button class="mapbtn">🗺 MAP</button><button id="end">🏁 END ROUND</button></div>`);
 tap(".mapbtn",()=>openMap(r.hostId,r.courseId,t.peg));
 onCam(r,i,render);onDelete(r,i,render);
 const advance=async()=>{t.done=true;let j=i+1;
  while(j<r.targets.length&&maxArrows(r,j)<=0){r.targets[j].arrows=[];r.targets[j].done=true;j++} /* prey with no arrows left */
  if(j>=r.targets.length)return finish(r);r.cur=j;const nx=r.targets[j];r.phase=nx.done||complete(r,j)?"photo":"score";await save(r);render()};
 tap("#go",advance);tap("#skip",advance);
 tap("#fix",async()=>{t.arrows.pop();t.done=false;r.phase="score";await save(r);render()});
 twice("#end","TAP AGAIN TO END",()=>{t.done=true;finish(r)})}

/* deleting needs two taps, so a cold finger cannot lose a photo */
const delBtn=`<button class="delphoto">🗑 DELETE PHOTO</button>`;
function onDelete(r,i,then){twice(".delphoto","TAP AGAIN TO DELETE PHOTO",async()=>{await del("photos",pkey(r,i));r.targets[i].photo=false;await save(r);log("PHOTO","deleted, target "+(i+1));then()})}

/* ---------- results ---------- */
async function list(){const l=await allRounds();if(mode!=="res")return;
 paint(`<h2>Your rounds</h2><div class="stack" style="gap:18px">${l.length?l.map(r=>{const s=stats(r);return`<div class="stack" style="gap:6px"><button class="rnd" data-id="${r.id}"><div>${esc(r.host||r.place+" round")}<small>${esc(fmtDate(r.date))} · ${esc(r.style)} · ${s.done}/${r.targets.length} targets${r.finished?"":" · in progress"}</small></div><b style="font-size:34px">${s.total}</b></button><div class="grid2"><button data-ed="${r.id}">✏️ EDIT</button><button data-rm="${r.id}">🗑 DELETE</button></div></div>`}).join(""):"<p>No rounds yet. Tap SHOOT to start one.</p>"}</div>`);
 tap("[data-id]",b=>{view={id:+b.dataset.id,tab:"targets"};render()});
 tap("[data-ed]",b=>{view={id:+b.dataset.ed,tab:"targets",edit:true,fromList:true};render()});
 tap("[data-rm]",b=>{view={id:+b.dataset.rm,tab:"targets",ask:true,fromList:true};render()})}

/* ---------- edit or delete a past round ---------- */
/* if the round being changed is the one still being shot, keep the shooting screen in step */
function sync(r){if(round&&round.id===r.id){r.phase=complete(r,r.cur)?"photo":"score";round=r}}
function leave(key){delete view[key];delete view.draft;if(view.fromList)view={};render()}
async function removeRound(r){for(let i=0;i<r.targets.length;i++)await del("photos",pkey(r,i));await del("photos",pkey(r,"card"));await del("rounds",r.id);if(round&&round.id===r.id)round=null;log("ROUND","deleted");view={};render()}
function askDelete(r){const s=stats(r);
 paint(`<h2>Delete this round?</h2><div class="window"><b style="font-size:22px">${esc(r.host||r.place+" round")}</b><div>${esc(fmtDate(r.date))} · ${s.done}/${r.targets.length} targets</div><div class="big">${s.total}</div></div>
 <div class="note">This removes the scores, target photos and paper scorecard picture from this phone. <b>It cannot be undone.</b></div>
 <div class="stack" style="margin-top:12px"><button class="primary" id="keep">◀ NO, KEEP IT</button><button id="pdf">🖨 SAVE A PDF COPY FIRST</button><button id="yes" style="margin-top:16px;background:var(--bad);border-color:var(--bad);color:#fff">🗑 YES, DELETE FOR GOOD</button></div>`);
 tap("#keep",()=>leave("ask"));tap("#pdf",b=>savePDF(r,true,b));tap("#yes",()=>removeRound(r))}
function editRound(r){const d=view.draft=view.draft||{date:r.date,name:r.name||"",host:r.host||"",event:r.event||"practice",club:r.club||"",place:r.place,style:r.style,age:r.age,sx:r.sx};
 const ch=(k,v,l)=>`<button data-k="${k}" data-v="${esc(v)}" class="${String(d[k])===String(v)?"on":""}">${esc(l)}</button>`;
 const names=clubs.list.map(c=>c.name);if(d.club&&!names.includes(d.club))names.push(d.club);if(r.club&&!names.includes(r.club))names.push(r.club);
 paint(`<button id="back">◀ CANCEL</button><h2>Edit round · total ${stats(r).total}</h2>
 <div class="stack"><button class="primary" id="sv">💾 SAVE CHANGES</button><button id="sc">🎯 CHANGE TARGET SCORES</button></div>
 <h2>Date</h2><input type="date" id="date" value="${esc(d.date)}">
 <h2>Place or shoot name</h2><input type="text" id="host" value="${esc(d.host)}">
 <h2>Archer name</h2><input type="text" id="name" value="${esc(d.name)}">
 <h2>Event</h2><div class="stack">${ch("event","practice","Practice")}${ch("event","challenge","Club Challenge")}${ch("event","open","Open Shoot")}</div>
 <h2>Your club</h2><div class="stack">${names.map(n=>ch("club",n,n)).join("")}${ch("club","","Independent")}</div>
 <h2>Where</h2><div class="grid2">${ch("place","Field","🌲 Field")}${ch("place","Range","🎯 Range")}</div>
 <h2>Shooting style</h2><div class="grid2">${STYLES.map(x=>ch("style",x,x)).join("")}</div>
 <h2>Age group</h2><div class="grid2">${Object.entries(AGES).map(([k,a])=>ch("age",k,a.n)).join("")}</div>
 <h2>Class</h2><div class="grid2">${AGES[d.age].sx.map((x,i)=>ch("sx",i,x)).join("")}</div>
 <p style="font-size:15px">Big Game or Woodsman cannot be changed afterwards, because the arrows score differently.</p>
 <div class="stack"><button class="primary" id="sv2">💾 SAVE CHANGES</button><button id="del">🗑 DELETE ROUND</button></div>`);
 ["date","host","name"].forEach(i=>$("#"+i).oninput=e=>d[i]=e.target.value);
 app.querySelectorAll("[data-k]").forEach(b=>b.onclick=()=>{const k=b.dataset.k;d[k]=k==="sx"?+b.dataset.v:b.dataset.v;app.querySelectorAll(`[data-k="${k}"]`).forEach(x=>x.className=x===b?"on":"");
  if(k==="age")app.querySelectorAll('[data-k="sx"]').forEach((x,i)=>x.textContent=AGES[d.age].sx[i])});
 const keep=async()=>{if(!d.date){warn("Please choose a date.");return false}Object.assign(r,d,{host:d.host.trim(),name:d.name.trim()});warn("");await save(r);sync(r);log("ROUND","details edited");return true};
 tap("#back",()=>leave("edit"));
 tap("#sv,#sv2",async()=>{if(await keep())leave("edit")});
 tap("#sc",async()=>{if(!await keep())return;delete view.edit;delete view.draft;delete view.fromList;view.scores=true;render()});
 tap("#del",()=>{delete view.edit;delete view.draft;view.ask=true;render()})}
function scoreList(r){paint(`<button class="primary" id="back">✔ DONE</button><h2>Change scores · total ${stats(r).total}</h2><p style="margin:0 0 8px">Tap a target. Each change is saved straight away.</p>
 <div class="stack">${r.targets.map((t,i)=>`<button class="rnd" data-t="${i}"><div>Target ${i+1}${t.name?" · "+esc(t.name):""}<small>${t.done?esc(describe(r,t)):"not scored"}</small></div><b style="font-size:30px">${t.done?tScore(r,t):"–"}</b></button>`).join("")}</div>`);
 tap("#back",()=>{delete view.scores;render()});tap("[data-t]",b=>{view.t=+b.dataset.t;render()})}
const cls=r=>r.style+" – "+AGES[r.age].sx[r.sx]+(r.age==="adult"?"":" ("+AGES[r.age].n+")");
const EVENT={practice:"Practice",challenge:"Club Challenge",open:"Open Shoot"};
const title=r=>(r.host||"Club name")+" – "+(EVENT[r.event]||(r.place==="Range"?"Practice":"Open Shoot"))+" – "+fmtDate(r.date);
function line(r){const s=stats(r);return (r.name||"Archer")+", "+(r.club||"Independent")+" "+s.total+(s.spots?" "+s.spots+(s.spots===1?" spot":" spots"):"")}
const sheetText=r=>title(r)+"\n\n"+cls(r)+"\n"+line(r);
function table(r){let run=0;return`<table><tr><th>Target</th><th>1st</th><th>2nd</th><th>3rd</th><th>Score</th><th>Total</th></tr>${r.targets.map((t,i)=>{if(!t.done)return"";const v=tScore(r,t);run+=v;return`<tr${t.photo?` data-t="${i}" style="cursor:pointer;background:#e8f2ea"`:""}><td>${t.photo?"📷 ":""}${i+1}${t.name?"<br><small>"+esc(t.name)+"</small>":""}</td>${[0,1,2].map(n=>`<td>${t.arrows[n]?t.arrows[n]+" "+pts(r,t.arrows[n],n):""}</td>`).join("")}<td><b>${v}</b></td><td>${run}</td></tr>`}).join("")}</table>`}
function csv(r){const q=v=>{let s=String(v);if(/^[=+\-@]/.test(s))s="'"+s;return'"'+s.replace(/"/g,'""')+'"'};let run=0;
 const rows=[["Shoot",title(r)],["Archer",r.name],["Club",r.club||"Independent"],["Class",cls(r)],["Round",r.type==="woodsman"?"Woodsman":"Big Game"],[],["Target","Peg","Animal","Arrow 1","Arrow 2","Arrow 3","Score","Running total"]];
 r.targets.forEach((t,i)=>{if(!t.done)return;run+=tScore(r,t);rows.push([i+1,t.peg||"",t.name||"",...[0,1,2].map(n=>t.arrows[n]?LABEL[t.arrows[n]]:""),tScore(r,t),run])});
 const s=stats(r);rows.push([],["Total",s.total],["Spots (inner kills)",s.spots],["Kills",s.kills],["Wounds",s.wounds],["Targets missed",s.misses]);
 return"﻿"+rows.map(x=>x.map(q).join(",")).join("\r\n")}
const dataURL=b=>new Promise(res=>{const f=new FileReader();f.onload=()=>res(f.result);f.readAsDataURL(b)});
/* ---------- printable score card / PDF ---------- */
const plain=v=>String(v??"").replace(/[‐-―]/g,"-").replace(/[‘’]/g,"'").replace(/[“”]/g,'"').replace(/[^\x20-\x7E\xA0-\xFF]/g,"?");
const roundName=r=>(r.type==="woodsman"?"Woodsman":"Big Game"+(r.inner?" (inner kills)":""));
const cell=(r,t,n)=>t.arrows[n]?LABEL[t.arrows[n]].replace("Inner kill","Inner")+" "+pts(r,t.arrows[n],n):"";
function cardRows(r){let run=0;return r.targets.map((t,i)=>{const v=tScore(r,t);if(t.done)run+=v;
 return[String(i+1),t.name?"P"+t.peg+" "+t.name:"",...[0,1,2].map(n=>t.done?cell(r,t,n):""),t.done?String(v):"",t.done?String(run):""]})}
function summary(r){const s=stats(r),c=challenge(r);return["Total "+s.total+"     Targets scored "+s.done+" of "+r.targets.length,
 "Spots "+s.spots+"     Kills "+s.kills+"     Wounds "+s.wounds+"     Targets missed "+s.misses,
 ...(c&&c.h!=null?["Club Challenge: "+c.raw+" + style handicap "+c.h+" = adjusted "+c.adj+(c.ok?"":" (does not count: "+c.why+")")]:[])]}
