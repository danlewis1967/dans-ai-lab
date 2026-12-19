function tidyList(text){return text.split("\n").map(l=>l.replace(/\t+| \| |\|/g," / ").trim().replace(/^(peg\s*)?\d{1,2}\s*([.):\-]\s*|\/\s*|\s+)/i,"").replace(/^\/\s*|\s*\/$/g,"").trim()).filter(l=>l&&!/^(peg|predator|prey|target)s?(\s*\/\s*(predator|prey|target)s?)*$/i.test(l)).map(l=>l.split("/").map(x=>/^(none|n\/a)?$/i.test(x.trim())?"-":x.trim()).join(" / ")).join("\n")}
/* a "club pack" is the block Claude prepares after researching a club's website */
function readPack(text){const i=text.indexOf("{"),j=text.lastIndexOf("}");if(i<0||j<i)return null;
 try{const c=JSON.parse(text.slice(i,j+1)).club;if(!c||typeof c.name!=="string"||!c.name.trim())return null;const str=(v,n)=>typeof v==="string"?v.slice(0,n):"";
  return{name:str(c.name,80).trim(),web:httpOk(c.web)?str(c.web,300):"",notes:str(c.notes,1500),
   links:(Array.isArray(c.links)?c.links:[]).filter(l=>Array.isArray(l)&&httpOk(l[1])).slice(0,15).map(l=>[str(l[0],60)||"Link",str(l[1],300)]),
   courses:(Array.isArray(c.courses)?c.courses:[]).slice(0,10).map(x=>({name:str(x&&x.name,80)||"Course",lines:str(x&&x.lines,4000).trim()})).filter(x=>{const n=parseCourse(x.lines).length;return n>0&&n<=60})}}catch(e){return null}}
const request=u=>"Please read this archery club's website"+(u?": "+u:" (I will give you the web address)")+"\n\nFind the club's name, its address and visitor details, and the list of targets on its course (the predator and prey for each peg, if it has them). Use only what is on the website. If you cannot find the target list, say so instead of guessing.\n\nReply with ONE block in exactly this format, with nothing after it:\n{\"club\":{\"name\":\"\",\"web\":\"\",\"notes\":\"\",\"links\":[[\"Page name\",\"https://\"]],\"courses\":[{\"name\":\"\",\"lines\":\"Predator / Prey\\nPredator / Prey\"}]}}\n\nIn \"lines\" write one peg per line as Predator / Prey. Use - where a peg has no predator or no prey. Put fees, parking, visitor rules and opening days in \"notes\".";
let addState={club:"new"};
function addScreen(){const a=addState,old=a.club!=="new"&&club(a.club);
 paint(`<button id="back">◀ BACK</button><h2>Which club?</h2><div class="stack"><button data-p="new" class="${a.club==="new"?"on":""}">＋ A new club</button>${clubs.list.map(c=>`<button data-p="${c.id}" class="${a.club===c.id?"on":""}">${esc(c.name)}</button>`).join("")}</div>
 ${old?`<button class="primary" id="manual" style="margin-top:12px">ADD A COURSE TO THIS CLUB ▶</button>`:`
 <h2>Club web address</h2><input type="url" id="au" placeholder="https://" value="${esc(a.web)}">
 <h2>How do you want to add it?</h2>
 <div class="card"><b>Way A: let an AI assistant read the website</b><br>1. Type the club's web address above.<br>2. Tap <b>Copy the request</b>.<br>3. Paste it into any AI chat that can read web pages (Claude, ChatGPT or Gemini).<br>4. Copy its whole reply and paste it into the box below.</div>
 <button id="req" style="margin-top:8px">📄 COPY THE REQUEST</button><textarea id="rq" readonly hidden style="min-height:110px;margin-top:8px"></textarea>
 <div class="card" style="margin-top:12px"><b>Way B: copy it yourself</b><br>Open the club's web page, find the list of targets, and paste it below. One peg per line.</div>
 <button id="open" style="margin-top:8px">🌐 OPEN THE WEB PAGE</button>
 <div class="card" style="margin-top:12px"><b>Where to find the details</b><br>• On the club website, look for pages called <b>Course</b>, <b>Our shooting ground</b>, <b>Targets</b>, <b>Find us</b>, <b>Fees</b> or <b>Visitors</b>.<br>• No list online? Ask the club secretary or range captain for the course sheet, or copy it from the board at the first peg.<br>• Photograph the course map on the day. You can add it later with <b>Add map</b>.<br>• Write each peg as <b>Predator / Prey</b>. Use a dash when there is only one, like <b>- / Elk</b>.<br>• Keep the address, parking, fees and visitor rules for the club's notes.</div>
 <div class="card" style="margin-top:12px"><b>Example of what to paste</b><div style="white-space:pre-line;margin-top:6px">Fox / Rabbit
Bobcat / Turkey
- / Elk
Raccoon / -</div><small>Tip: tap <b>Try it with sample data</b> on Home to see a finished example club.</small></div>
 <h2>Club name (for way B)</h2><input type="text" id="an" value="${esc(a.name)}">
 <h2>Paste here</h2><textarea id="ap" placeholder="The AI's reply, or the target list">${esc(a.text)}</textarea>
 <button class="primary" id="proc" style="margin-top:12px">CHECK WHAT I PASTED ▶</button>`}`);
 const keep=()=>{if($("#au"))Object.assign(a,{web:$("#au").value.trim(),name:$("#an").value,text:$("#ap").value})};
 const url2=()=>{let u=(a.web||"").trim();return u&&!httpOk(u)?"https://"+u:u};
 tap("#back",()=>{mode="home";render()});tap("[data-p]",b=>{keep();a.club=b.dataset.p;render()});
 tap("#manual",()=>{mode="clubs";cv={id:a.club,form:"course"};render()});
 tap("#req",async b=>{keep();const t=request(url2());try{await navigator.clipboard.writeText(t);b.textContent="✓ COPIED"}catch(e){const f=$("#rq");f.hidden=false;f.value=t;f.focus();f.select();b.textContent="Press and hold the box to copy"}});
 const o=$("#open");if(o)o.onclick=()=>{keep();const u=url2();if(!u)return warn("Type the web address first.");const l=document.createElement("a");l.href=u;l.target="_blank";l.rel="noopener";document.body.appendChild(l);l.click();l.remove()};
 tap("#proc",()=>{keep();const text=(a.text||"").trim();if(!text)return warn("Paste something into the box first.");let pack=readPack(text);
  if(!pack){if(text.startsWith("{")||text.startsWith("```"))return warn("That club pack could not be read. Copy the whole reply and try again.");
   if(!(a.name||"").trim())return warn("Give the club a name.");const lines=tidyList(text),n=parseCourse(lines).length;if(!n||n>60)return warn("I found "+n+" targets. A course needs 1 to 60.");
   pack={name:a.name.trim(),web:url2(),notes:"",links:[],courses:[{name:a.name.trim()+" course",lines}]}}
  warn("");a.pack=pack;mode="review";render()})}
function reviewScreen(){const p=addState.pack;
 paint(`<button id="back">◀ BACK</button><h2>Check before saving</h2><div class="card"><b>${esc(p.name)}</b><br>${esc(p.web)}<br>${esc(p.notes)}<br>${p.links.length} link${p.links.length===1?"":"s"}</div>
 ${p.courses.map((x,k)=>`<h2>${esc(x.name)} (${parseCourse(x.lines).length} targets)</h2><textarea data-l="${k}">${esc(x.lines)}</textarea>`).join("")||'<div class="note">No course list in this pack. You can add one later.</div>'}
 <p style="font-size:15px">Compare with the club's page. Pairs are written <b>Predator / Prey</b>.</p>
 <div class="stack"><button class="primary" id="sa">SAVE AS AWAY CLUB</button><button id="sh">SAVE AS MY HOME CLUB</button></div>`);
 app.querySelectorAll("[data-l]").forEach(e=>e.oninput=()=>p.courses[+e.dataset.l].lines=e.value);
 tap("#back",()=>{mode="add";render()});
 const keep=async isHome=>{if(p.courses.some(x=>{const n=parseCourse(x.lines).length;return!n||n>60}))return warn("Each course needs 1 to 60 targets.");
  let c=clubs.list.find(c=>c.name.toLowerCase()===p.name.toLowerCase());const t=Date.now();
  if(!c){c={id:"c"+t,name:p.name,web:p.web,notes:p.notes,links:p.links,courses:[]};clubs.list.push(c)}else{if(p.web)c.web=p.web;if(p.notes)c.notes=p.notes;if(p.links.length)c.links=p.links}
  p.courses.forEach((x,k)=>c.courses.push({id:"x"+t+"-"+k,name:x.name,lines:x.lines.trim()}));
  if(isHome)setHome(c.id);form=null;addState={club:"new"};log("CLUB","imported, "+p.courses.length+" course(s)");warn("");await saveClubs();mode="clubs";cv={id:c.id};render()};
 tap("#sa",()=>keep(false));tap("#sh",()=>keep(true))}
function setHome(id){clubs.def=id;form=null;try{const p=JSON.parse(localStorage.getItem("asc-profile")||"{}");p.clubId=id;localStorage.setItem("asc-profile",JSON.stringify(p))}catch(e){}}

/* ---------- look and feel ---------- */
const THEMES=[["blaze","Sunlight","White, black and hi-vis orange. Strongest in bright light."],["night","Night Vision","Black with bright yellow. Easy on the eyes in dull woods."],["ocean","Ocean","Blue, with big rounded buttons."],["classic","Classic Forest","The original green and beige."]];
const theme=()=>{try{const t=localStorage.getItem("asc-theme");if(THEMES.some(x=>x[0]===t))return t}catch(e){}return"blaze"};
function applyTheme(t){if(t==="classic"&&matchMedia("(prefers-color-scheme:dark)").matches)delete document.documentElement.dataset.theme;else document.documentElement.dataset.theme=t;
 const m=document.querySelector("meta[name=theme-color]");if(m)m.content=getComputedStyle(document.documentElement).getPropertyValue("--bg").trim()||"#ffffff"}
applyTheme(theme());
function styleScreen(){paint(`<button id="back">◀ BACK</button><h2>Choose a style</h2><div class="stack">${THEMES.map(([id,n,d])=>`<div class="swatch" data-theme="${id}">${n}${theme()===id?" ✓ IN USE":""}<br><small style="font-weight:500">${d}</small><div class="mini"><span class="i">24</span><span class="k">20</span><span class="w">16</span><span class="m">0</span></div><button class="primary" data-th="${id}">USE ${n.toUpperCase()}</button></div>`).join("")}</div>`);
 tap("#back",()=>{mode="home";render()});tap("[data-th]",b=>{try{localStorage.setItem("asc-theme",b.dataset.th)}catch(e){warn("This phone would not remember the style.")}applyTheme(b.dataset.th);log("STYLE",b.dataset.th);mode="home";render()})}

/* ---------- my profile (kept on this phone only) ---------- */
let me={name:"",age:"",sx:0,style:"Longbow",style2:"",sendTo:""},draft=null;
const myBows=()=>me.name||me.style2?[me.style,me.style2].filter(Boolean):[];
const ageGroup=a=>!a?"adult":a>=16?"adult":a>=14?"j16":a>=12?"j14":a>=9?"c12":"c9";
async function profileScreen(){draft=draft||{...me};const d=draft,pic=await get("photos","avatar");if(mode!=="profile")return;const g=ageGroup(+d.age);
 const ch=(k,v,l)=>`<button data-f="${k}" data-v="${esc(v)}" class="${String(d[k])===String(v)?"on":""}">${esc(l)}</button>`;
 paint(`<button id="back">◀ BACK</button><h2>My profile</h2>
 ${pic?`<img class="avatar big" src="${url(pic)}" alt="My picture">`:`<div class="avatar big">🏹</div>`}
 <div class="stack" style="margin-top:10px"><label class="btn file">📷 TAKE A PHOTO<input type="file" accept="image/*" capture="user" class="av"></label><label class="btn file">🖼 CHOOSE A PHOTO OR IMAGE<input type="file" accept="image/*" class="av"></label>${pic?`<button id="avdel">🗑 REMOVE PICTURE</button>`:""}</div>
 <h2>Name</h2><input type="text" id="pn" autocomplete="name" value="${esc(d.name)}">
 <h2>Age</h2><input type="number" id="pa" inputmode="numeric" min="4" max="110" value="${esc(d.age)}"><div class="note" id="pg">Age group: ${AGES[g].n}</div>
 <h2>Class</h2><div class="grid2">${AGES[g].sx.map((x,i)=>ch("sx",i,x)).join("")}</div>
 <h2>My bow style</h2><div class="grid2">${STYLES.map(x=>ch("style",x,x)).join("")}</div>
 <h2>Second bow style (if you shoot two)</h2><div class="grid2">${ch("style2","","None")}${STYLES.map(x=>ch("style2",x,x)).join("")}</div>
 <h2>Usually email results to</h2><input type="email" id="pe" placeholder="name@example.com" value="${esc(d.sendTo)}">
 <p style="font-size:15px">Your profile stays on this phone. Your home club is set on the Clubs tab.</p>
 <button class="primary" id="ps">💾 SAVE PROFILE</button>`);
 $("#pn").oninput=e=>d.name=e.target.value;$("#pe").oninput=e=>d.sendTo=e.target.value.trim();
 $("#pa").oninput=e=>{d.age=e.target.value;const g=ageGroup(+d.age);$("#pg").textContent="Age group: "+AGES[g].n;app.querySelectorAll('[data-f="sx"]').forEach((b,i)=>b.textContent=AGES[g].sx[i])};
 app.querySelectorAll("[data-f]").forEach(b=>b.onclick=()=>{d[b.dataset.f]=b.dataset.f==="sx"?+b.dataset.v:b.dataset.v;app.querySelectorAll(`[data-f="${b.dataset.f}"]`).forEach(x=>x.className=x===b?"on":"")});
 app.querySelectorAll(".av").forEach(c=>c.onchange=async()=>{const f=c.files[0];if(!f)return;const img=await shrink(f,600);if(!img)return warn("That picture could not be read.");warn("");await put("photos","avatar",img);render()});
 twice("#avdel","TAP AGAIN TO REMOVE",async()=>{await del("photos","avatar");render()});
 tap("#back",()=>{draft=null;mode="home";render()});
 tap("#ps",async()=>{const a=+d.age;if(d.age!==""&&!(a>=4&&a<=110))return warn("Please enter an age from 4 to 110, or leave it empty.");me={...d,name:d.name.trim(),style2:d.style2===d.style?"":d.style2||""};draft=null;await put("clubs","me",me);
  try{const p=JSON.parse(localStorage.getItem("asc-profile")||"{}");Object.assign(p,{name:me.name,style:me.style,sx:me.sx,age:ageGroup(+me.age),clubId:clubs.def});localStorage.setItem("asc-profile",JSON.stringify(p))}catch(e){}
  form=null;warn("");log("PROFILE","saved");mode="home";render()})}

/* ---------- paper scorecard photo ---------- */
async function paperScreen(r){const b=r.card?await get("photos",pkey(r,"card")):null;
 const pick=(label,cam,cls)=>`<label class="btn file ${cls}">${label}<input type="file" accept="image/*" ${cam?'capture="environment"':""} class="pc"></label>`;
 paint(`<h2>Paper scorecard · total ${stats(r).total}</h2>
 ${b?`<img class="preview" src="${url(b)}" alt="Paper scorecard"><h2 style="text-align:center">Can you read all of it?</h2><div class="stack"><button class="primary" id="pok">YES: KEEP IT ▶</button>${pick("📷 NO: TAKE AGAIN",true,"")}${pick("🖼 CHOOSE FROM MY PHOTOS",false,"")}<button id="pdel">🗑 DELETE THIS PICTURE</button></div>`
 :`<div class="note">If you have a paper scorecard, add a picture of it. Lay it flat, fill the screen and avoid shadows.</div><div class="stack">${pick("📷 PHOTOGRAPH PAPER CARD",true,"primary")}${pick("🖼 CHOOSE FROM MY PHOTOS",false,"")}<button id="pok">NO PAPER CARD: SKIP ▶</button></div>`}`);
 const done=()=>{delete view.paper;render()};tap("#pok",done);
 app.querySelectorAll(".pc").forEach(c=>c.onchange=async()=>{const f=c.files[0];if(!f)return;const img=await shrink(f,2400);if(!img)return warn("That file could not be read as a photo.");warn("");const ok=await put("photos",pkey(r,"card"),img);r.card=true;await save(r);log("CARD",ok?"paper card saved":"paper card NOT saved");render()});
 twice("#pdel","TAP AGAIN TO DELETE",async()=>{await del("photos",pkey(r,"card"));r.card=false;await save(r);log("CARD","paper card deleted");render()})}

/* ---------- share by email ---------- */
function message(r){const s=stats(r),c=challenge(r);return["Archery round results","","Name: "+(r.name||me.name||"-"),"Date: "+fmtDate(r.date),"Location: "+(r.host||r.place)+(r.courseName?", "+r.courseName:"")+" ("+r.place+")",
 "Club: "+(r.club||"Independent"),"Event: "+(EVENT[r.event]||"Round"),"Class: "+cls(r),"Round: "+roundName(r),"",
 "Total score: "+s.total,"Targets scored: "+s.done+" of "+r.targets.length,"Spots: "+s.spots+"   Kills: "+s.kills+"   Wounds: "+s.wounds+"   Missed: "+s.misses,
 ...(c&&c.ok?["Club Challenge adjusted score: "+c.adj]:[]),"",r.card?"A photo of the paper scorecard is included in the scorecard PDF.":"No paper scorecard photo for this round."].join("\n")}
async function mailScreen(r){const text=message(r),b=r.card?await get("photos",pkey(r,"card")):null;
 const href=to=>"mailto:"+encodeURIComponent(to).replace(/%40/g,"@").replace(/%2C/g,",")+"?subject="+encodeURIComponent("Archery results: "+((r.name||me.name)?(r.name||me.name)+" ":"")+stats(r).total+", "+fmtDate(r.date))+"&body="+encodeURIComponent(text.replace(/\n/g,"\r\n"));
 paint(`<button id="back">◀ BACK</button><h2>Email these results</h2>
 ${b?`<div class="card" style="display:flex;gap:10px;align-items:center"><img src="${url(b)}" alt="" style="width:64px;height:64px;object-fit:cover;border-radius:8px"><b>✅ Paper scorecard goes in the PDF</b></div>`:`<div class="note">No paper scorecard picture yet.</div><button id="addpc">📷 ADD PAPER SCORECARD</button>`}
 <h2>Send to</h2><input type="email" id="to" placeholder="name@example.com" value="${esc(me.sendTo)}">
 <div class="note"><b>The picture does not attach by itself.</b> Save the PDF first, then attach it to your email.</div>
 <div class="stack"><button class="primary" id="mp">1. SAVE PDF TO ATTACH</button><a class="btn primary" id="ml" target="_blank" rel="noopener" href="${esc(href(me.sendTo))}">2. ✉️ OPEN EMAIL</a>${b?`<button id="mj">💾 SAVE PAPER CARD PICTURE</button>`:""}<button id="mc">📄 COPY MESSAGE</button></div>
 <textarea id="mt" readonly style="margin-top:10px;min-height:330px;font-size:15px">${esc(text)}</textarea>`);
 $("#to").oninput=e=>$("#ml").href=href(e.target.value.trim());
 $("#ml").onclick=()=>log("MAIL","open email tapped");
 tap("#back",()=>{delete view.mail;render()});tap("#addpc",()=>{view.paper=true;render()});
 tap("#mp",x=>savePDF(r,false,x));tap("#mj",()=>offer("paper-scorecard-"+r.date+".jpg",b));
 tap("#mc",async x=>{try{await navigator.clipboard.writeText(text);x.textContent="✓ COPIED"}catch(e){const f=$("#mt");f.focus();f.select();x.textContent="Press and hold the text below to copy"}})}

/* ---------- back up and restore ---------- */
const LOCAL=["asc-theme","asc-profile","asc-official","asc-automap"];
let pendingRestore=null,restoreDone="";
async function keysOf(s){const k=new Set(mem[s].keys());if(idb)try{(await tx(s,"readonly",o=>o.getAllKeys())).forEach(x=>k.add(x))}catch(e){}return[...k]}
async function makeBackup(photos){const parts=[],add=o=>parts.push(JSON.stringify(o)+"\n");let n=0;
 add({app:"archery-scorecard",format:1,version:VERSION,made:new Date().toISOString(),photos});
 for(const s of photos?["rounds","clubs","photos"]:["rounds","clubs"])for(const k of await keysOf(s)){let v=await get(s,k);if(v==null||k==="test")continue;if(s==="rounds"&&v.sample)continue;if(s==="clubs"&&k==="all"&&v.list)v={def:(v.list.find(c=>c.id===v.def&&!c.sample)||{}).id||null,list:v.list.filter(c=>!c.sample)};
  if(s==="photos")add({s,k,type:v.type||"image/jpeg",d:(await dataURL(v)).split(",")[1]||""});else add({s,k,v});n++}
 if(!(await keysOf("clubs")).includes("all")){add({s:"clubs",k:"all",v:{def:(clubs.list.find(c=>c.id===clubs.def&&!c.sample)||{}).id||null,list:clubs.list.filter(c=>!c.sample)}});n++}
 for(const k of LOCAL){let v=null;try{v=localStorage.getItem(k)}catch(e){}if(v!=null){add({s:"local",k,v});n++}}
 add({end:true,n});return new Blob(parts,{type:"text/plain"})}
async function*fileLines(f){if(!f.stream){yield*(await f.text()).split("\n");return}
 const rd=f.stream().getReader(),dec=new TextDecoder();let hold=[];
 for(;;){const{done,value}=await rd.read();let t=done?dec.decode():dec.decode(value,{stream:true}),i;
  while((i=t.indexOf("\n"))>=0){hold.push(t.slice(0,i));yield hold.join("");hold=[];t=t.slice(i+1)}
  if(t)hold.push(t);if(done)break}
 if(hold.length)yield hold.join("")}
const idOk=x=>typeof x==="string"&&/^[\w.-]+$/.test(x),obj=x=>x&&typeof x==="object"&&!Array.isArray(x);
function entryOk(e){if(e.s==="local")return LOCAL.includes(e.k)&&typeof e.v==="string";
 if(e.s==="photos")return typeof e.k==="string"&&/^image\/[\w+.-]+$/.test(e.type)&&/^[A-Za-z0-9+\/=]*$/.test(e.d);
 if(e.s==="rounds"){const v=e.v;return obj(v)&&Number.isFinite(v.id)&&v.id===e.k&&Object.hasOwn(AGES,v.age)&&(v.sx===0||v.sx===1)&&typeof v.date==="string"&&Array.isArray(v.targets)&&v.targets.length>0&&v.targets.length<=60&&Number.isInteger(v.cur)&&v.cur>=0&&v.cur<v.targets.length&&v.targets.every(t=>obj(t)&&(t.peg==null||Number.isInteger(t.peg))&&Array.isArray(t.arrows)&&t.arrows.length<=3&&t.arrows.every(a=>["I","K","W","M"].includes(a)))}
 if(e.s==="clubs"){if(!obj(e.v))return false;if(e.k==="all")return Array.isArray(e.v.list)&&e.v.list.every(c=>obj(c)&&idOk(c.id)&&typeof c.name==="string"&&Array.isArray(c.courses)&&c.courses.every(q=>obj(q)&&idOk(q.id)&&typeof q.name==="string"&&typeof q.lines==="string"));
  return e.k==="plan"||e.k==="me"||(typeof e.k==="string"&&e.k.startsWith("marks:"))}
 return false}
/* reads the whole file once to make sure it is complete and sensible, before anything is changed */
async function checkBackup(f){let head=null,end=null,n=0;const c={rounds:0,photos:0,clubs:0};
 for await(const l of fileLines(f)){if(!l.trim())continue;const e=JSON.parse(l);
  if(!head){if(e.app!=="archery-scorecard"||e.format!==1)throw Error("not a backup");head=e;continue}
  if(e.end){end=e;continue}if(end||!entryOk(e))throw Error("bad entry");n++;
  if(e.s==="rounds")c.rounds++;if(e.s==="photos")c.photos++;if(e.k==="all"&&e.s==="clubs")c.clubs=e.v.list.length}
 if(!end||end.n!==n)throw Error("incomplete");return{head,c}}
const fromB64=(d,type)=>{const t=atob(d),a=new Uint8Array(t.length);for(let i=0;i<t.length;i++)a[i]=t.charCodeAt(i);return new Blob([a],{type})};
async function doRestore(f){let failed=0,first=true;
 for await(const l of fileLines(f)){if(!l.trim())continue;const e=JSON.parse(l);if(first){first=false;continue}if(e.end)continue;
  if(e.s==="local"){try{localStorage.setItem(e.k,e.v)}catch(x){failed++}continue}
  let v=e.s==="photos"?fromB64(e.d,e.type):e.v;
  if(e.s==="clubs"&&e.k==="all"){const m=new Map(clubs.list.map(c=>[c.id,c]));v.list.forEach(c=>m.set(c.id,c));v={def:v.list.some(c=>c.id===v.def)?v.def:clubs.def,list:[...m.values()]};clubs=v}
  if(!await put(e.s,e.k,v))failed++}
 const mm=await get("clubs","me");if(mm)me={...me,...mm};const pl=await get("clubs","plan");plan=pl&&pl.hostId?pl:null;
 round=(await allRounds()).find(x=>!x.finished)||null;form=null;planning=false;applyTheme(theme());return failed}
function backupScreen(){let last="";try{last=localStorage.getItem("asc-lastbackup")||""}catch(e){}
 const p=pendingRestore;
 if(p){paint(`<h2>Restore this backup?</h2><div class="card"><b>Made ${esc(new Date(p.head.made).toLocaleString("en-GB"))}</b><br>App ${esc(p.head.version)}<br>${p.c.rounds} round(s)<br>${p.c.photos} picture(s)${p.head.photos?"":" (scores-only backup)"}<br>${p.c.clubs} club(s)</div>
  <div class="note">Rounds, clubs and profile in the backup <b>replace</b> the same ones on this phone. Anything else on this phone stays.</div>
  <div class="stack" style="margin-top:10px"><button class="primary" id="yes">♻️ YES, RESTORE</button><button id="no">✖ CANCEL</button></div>`);
  tap("#no",()=>{pendingRestore=null;render()});
  tap("#yes",async b=>{b.textContent="RESTORING… PLEASE WAIT";b.disabled=true;try{const failed=await doRestore(p.file);pendingRestore=null;restoreDone=failed?failed+" item(s) could not be saved on this phone.":"Restore finished: "+p.c.rounds+" round(s), "+p.c.photos+" picture(s).";log("BACKUP","restored, "+failed+" failed")}
   catch(e){pendingRestore=null;restoreDone="The restore stopped part way. Try again with the same file.";log("BACKUP","restore failed "+e.message)}render()});return}
 paint(`<button id="back">◀ HOME</button><h2>Back up</h2>${restoreDone?`<div class="note">${esc(restoreDone)}</div>`:""}
 <div class="card">Last backup made: <b>${last?esc(fmtDate(last)):"never"}</b></div>
 <div class="stack" style="margin-top:8px"><button class="primary" id="all">💾 BACK UP EVERYTHING</button><button id="small">💾 SCORES AND SETTINGS ONLY (small)</button></div>
 <div class="note">Keep the file somewhere other than this phone, such as iCloud Drive or an email to yourself. It contains your profile and pictures, so don't share it.</div>
 <h2>Restore</h2><label class="btn file">♻️ CHOOSE A BACKUP FILE<input type="file" accept=".txt,text/plain" id="rf"></label>`);
 tap("#back",()=>{restoreDone="";mode="home";render()});
 const go=async(photos,b)=>{b.textContent="PREPARING… PLEASE WAIT";b.disabled=true;warn("");
  try{if(!dl)await offer("x","");else{const blob=await makeBackup(photos);await dl.save({filename:"archery-backup-"+(photos?"":"scores-")+today()+".txt",data:blob});try{localStorage.setItem("asc-lastbackup",today())}catch(e){}log("BACKUP","saved "+Math.round(blob.size/1024)+" KB");restoreDone="Backup saved."}}
  catch(e){log("BACKUP","failed "+(e&&(e.code||e.message)));if(!e||e.code!=="declined")warn("The backup was not saved ("+esc(e&&(e.code||e.message)||"error")+"). Try the small backup.")}
  if(mode==="backup")render()};
 tap("#all",b=>go(true,b));tap("#small",b=>go(false,b));
 $("#rf").onchange=async e=>{const f=e.target.files[0];if(!f)return;restoreDone="";warn("");try{pendingRestore={file:f,...await checkBackup(f)}}catch(x){log("BACKUP","file refused "+x.message);warn("That file is not a complete Archery Scorecard backup. Nothing was changed.")}render()}}

/* ---------- help and user guide ---------- */
function guide(){return[
["🚀 Getting started",["On <b>Home</b>, tap your name card to fill in <b>My profile</b>. If you shoot two bows, set a second bow style.","Tap <b>Change style</b> to pick the colours that read best outdoors.","Add your own club on the Clubs tab. New here? Tap <b>Try it with sample data</b> on Home first, to see an example club.","This app works without signal. Rounds are kept on this phone."]],
["⚙️ Planning your next round",["On Home tap <b>Set up next round</b>.","Choose where you are shooting, the course, the event, your bow style and class.","Tap <b>Save for the course</b>. When you get there, tap <b>Start this round</b>.","The ready list shows whether your course, map and photo storage are sorted."]],
["🎯 Scoring a target",["The coloured badge shows which peg to shoot from for each arrow.","Tap the result of the arrow: Inner kill, Kill, Wound or Miss. A miss moves you to the next arrow. A hit finishes the target.","<b>Big Game</b> scores: inner kill 24 (first arrow only); kill 20, 14 or 8; wound 16, 10 or 4.","<b>Woodsman</b> scores: kill 30, 20 or 10; each wound 5.","<b>Predator and prey:</b> the pair shares three arrows unless you chose otherwise when setting up.","<b>Undo</b> takes back the last tap. <b>End round</b> needs two taps."]],
["📷 Photos of your arrows",["NFAS rule: only photograph after you have finished the target, and only if everyone in your group agrees.","Tap <b>Take photo of arrow</b>, then check the impact is clearly visible. You can retake, choose from your photos, delete or skip."]],
["🗺 Course map",["Save the map picture from the club's course page (press and hold it), or take a screenshot.","Tap the peg name bar while scoring, then <b>Add map</b>.","Tap <b>Mark pegs and targets</b> and tap each spot once. After that you get a zoomed view of your peg and the next one.","The dashed line only points the way. Follow the course paths."]],
["📋 Results, editing and deleting",["The <b>Results</b> tab lists your rounds. If one is in progress it opens first; tap <b>All rounds</b> for the list.","<b>Edit</b> changes the date, place, name, event, club, style and class. <b>Change target scores</b> corrects, adds or removes a score.","<b>Delete</b> asks you to confirm and cannot be undone."]],
["🧾 Paper card, PDF and email",["When you finish, you can photograph your paper scorecard. It is added to the PDF. It may show other archers' names.","Open a round, then <b>Results sheet</b>, to save a PDF or spreadsheet file.","Tap <b>Email results</b>. Save the PDF first, then open the email and attach it yourself."]],
["🏆 Ranking",["Choose <b>Club Challenge</b> and finish all 36 targets of a Big Game round with inner kills.","Adjusted score = your score + the club's style handicap. Your average is the best six from the last 12 months.","Each bow style has its own average. Tap the style at the top to switch.","These are your own figures. The club's published list is the official one."]],
["🌳 Clubs and courses",["Add as many away clubs as you like with <b>Add a new course</b> on Home.","Either paste the list of targets, one peg per line, or copy the request, give it to an AI assistant such as Claude, ChatGPT or Gemini, and paste its reply. Club websites often list the course under Course, Our shooting ground or Targets. Otherwise ask the club secretary.","Write a pair as <b>Predator / Prey</b>."]],
["💾 Back up and restore",["On Home tap <b>Back up</b>. <b>Back up everything</b> includes pictures.","Keep the file somewhere off this phone. It contains your profile and photos.","<b>Choose a backup file</b> restores it. You see what is inside before anything changes."]],
["📱 Installing and updating",["Open the app from its icon on your home screen. It works without signal.","The installed app keeps its own saved rounds, separate from the same page opened in a Safari tab. To move them, use <b>Back up</b> and <b>Restore</b>.","The app only fetches its files once, when you first open it with signal. A new version arrives only when you open the page in Safari again with signal."]],
["🛠 If something goes wrong",["<b>Photo will not save:</b> take it with your camera app too, then add it later with <b>Choose from my photos</b>.","<b>Wrong score:</b> tap Undo or Change score, or edit the round afterwards.","<b>Anything odd:</b> tap <b>Report a problem</b>, add a note, then copy or save the log.","If the page looks stuck, close it and open it again. Scores are saved as you go."]],
]}
const installCard=()=>{if(!PWA||standalone())return"";
 const ios=/iphone|ipad|ipod/i.test(navigator.userAgent);
 return`<div class="card"><b>📲 Put it on your phone</b><div style="margin:6px 0">${installEvt?"Installs like an app and opens without signal.":ios?"Tap the <b>Share</b> button in Safari, then <b>Add to Home Screen</b>.":"Open your browser's menu and choose <b>Install app</b> or <b>Add to Home screen</b>."}</div>${installEvt?'<button class="primary" id="inst">📲 INSTALL THE APP</button>':""}</div>`};
const wireInstall=()=>tap("#inst",async()=>{if(!installEvt)return;installEvt.prompt();try{const c=await installEvt.userChoice;log("APP","install "+c.outcome)}catch(e){}installEvt=null;render()});
function helpScreen(){paint(`<h2>Help</h2>${installCard()}<button class="primary" id="ver">🐞 REPORT A PROBLEM</button><h2>User guide</h2><p style="margin:0 0 8px">Tap a heading to open it.</p>
 ${guide().map(([t,l])=>`<details class="card help"><summary>${t}</summary><ul>${l.map(x=>`<li>${x}</li>`).join("")}</ul></details>`).join("")}
 <p style="text-align:center">Archery Scorecard ${VERSION}<br><small>${VDATE}</small></p>`);
 wireInstall();tap("#ver",()=>{mode="log";render()})}

function render(){urls.forEach(URL.revokeObjectURL);urls=[];log("SCREEN",mode+(mode==="shoot"?(round?" target "+(round.cur+1)+" "+round.phase:" setup"):""));if(mode==="log")return logScreen();if(mode==="home")return home();if(mode==="help")return helpScreen();if(mode==="backup")return backupScreen();if(mode==="profile")return profileScreen();if(mode==="style")return styleScreen();if(mode==="add")return addScreen();if(mode==="review")return reviewScreen();if(mode==="shoot"&&planning)return setup();if(mode==="map")return mapScreen();if(mode==="res")return view.id?detail():list();if(mode==="rank")return ranking();if(mode==="clubs")return clubsScreen();if(!round)return setup();return round.phase==="photo"?photo():shootScreen()}
$("#mRank").onclick=()=>{mode="rank";render()};$("#mClubs").onclick=()=>{mode="clubs";cv={};render()};
$("#mHome").onclick=()=>{mode="home";planning=false;form=null;render()};
$("#mShoot").onclick=()=>{mode="shoot";if(planning){planning=false;form=null}render()};
$("#mRes").onclick=()=>{mode="res";view=round?{id:round.id,tab:"targets"}:{};render()};
$("#mHelp").onclick=()=>{mode="help";render()};
log("APP","start "+VERSION);
(async()=>{await startStorage();logStorage();warn(storageWarning());const c=await get("clubs","all");if(c&&c.list)clubs=c;const mm=await get("clubs","me");if(mm)me={...me,...mm};const pl=await get("clubs","plan");plan=pl&&pl.hostId?pl:null;const l=await allRounds();round=l.find(r=>!r.finished)||null;mode=round?"shoot":"home";render()})();
/* ---------- saving files out: the iPhone share sheet, or a normal download ---------- */
const mimeOf=n=>n.endsWith(".pdf")?"application/pdf":n.endsWith(".csv")?"text/csv":n.endsWith(".jpg")?"image/jpeg":"text/plain";
dl={save:async({filename,data})=>{const type=mimeOf(filename),blob=data instanceof Blob?data:new Blob([data],{type}),file=new File([blob],filename,{type});
  if(navigator.canShare&&navigator.canShare({files:[file]})){
   try{await navigator.share({files:[file],title:filename});return}catch(e){if(e&&e.name==="AbortError")throw{code:"declined"}}}
  const a=document.createElement("a");a.href=URL.createObjectURL(blob);a.download=filename;document.body.appendChild(a);a.click();
  setTimeout(()=>{URL.revokeObjectURL(a.href);a.remove()},4000)}};
log("APP","saving files out: share sheet or download");
/* ---------- installable web app (PWA) ---------- */
const PWA=!!document.querySelector("link[rel=manifest]");
const standalone=()=>matchMedia("(display-mode: standalone)").matches||navigator.standalone===true;
let installEvt=null;
function updateBanner(){if($("#upd"))return;const d=document.createElement("div");d.id="upd";d.className="note";
 d.innerHTML='<b>A new version is ready.</b> Finish your target first, then reload.<button id="upg" style="margin-top:8px">RELOAD NOW</button>';
 $("#warn").before(d);$("#upg").onclick=()=>location.reload()}
if(PWA){
 addEventListener("beforeinstallprompt",e=>{e.preventDefault();installEvt=e;if(mode==="home"||mode==="help")render()});
 addEventListener("appinstalled",()=>{installEvt=null;log("APP","installed to the home screen");if(mode==="home"||mode==="help")render()});
 if("serviceWorker" in navigator){const had=!!navigator.serviceWorker.controller;
  navigator.serviceWorker.addEventListener("controllerchange",()=>{if(had)updateBanner()});
  navigator.serviceWorker.register("sw.js").then(()=>log("APP","offline copy ready")).catch(e=>log("APP","offline copy failed: "+e.message))}
 try{navigator.storage&&navigator.storage.persist&&navigator.storage.persist()}catch(e){}}

