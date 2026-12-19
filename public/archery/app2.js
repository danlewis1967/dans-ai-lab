async function makePDF(r,withPhotos){const d=new window.jspdf.jsPDF({unit:"mm",format:"a4"});
 const text=(v,x,y,size,bold,opt)=>{d.setFont("helvetica",bold?"bold":"normal");d.setFontSize(size);d.text(plain(v),x,y,opt)};
 const cols=[["No.",10],["Peg and animal",50],["1st arrow",27],["2nd arrow",27],["3rd arrow",27],["Score",19],["Total",22]];
 const fit=(v,w)=>{let t=plain(v);d.setFontSize(8.5);while(t&&d.getTextWidth(t)>w-2)t=t.slice(0,-1);return t};
 const row=(vals,y,h,bold)=>{let x=14;vals.forEach((v,k)=>{const w=cols[k][1];d.rect(x,y,w,h);text(fit(v,w),k===1?x+1:x+w/2,y+h/2+1.2,8.5,bold||k>4,k===1?undefined:{align:"center"});x+=w})};
 text(title(r),14,15,13,true);
 text("Archer: "+(r.name||"____________________")+"     Club: "+(r.club||"Independent"),14,22,10);
 text("Class: "+cls(r)+"     Round: "+roundName(r)+(r.courseName?"     Course: "+r.courseName:""),14,27,9);
 let y=31;d.setLineWidth(.2);row(cols.map(c=>c[0]),y,6,true);y+=6;
 for(const v of cardRows(r)){if(y>270){d.addPage();y=14;row(cols.map(c=>c[0]),y,6,true);y+=6}row(v,y,5.6);y+=5.6}
 if(y>250){d.addPage();y=14}
 y+=6;summary(r).forEach((l,k)=>{text(l,14,y,k?9.5:12,!k);y+=5.5});
 y+=6;text("Archer: ______________   Scorer: ______________   Shoot organiser: ______________   Date: ________",14,y,9);
 text("Personal record made with Archery Scorecard "+VERSION,14,291,7);
 let count=0;if(withPhotos)for(let i=0;i<r.targets.length;i++){const t=r.targets[i];if(!t.done||!t.photo)continue;const b=await get("photos",pkey(r,i));if(!b)continue;
  const k=count%6;if(!k)d.addPage();const x=14+(k%2)*93,py=14+Math.floor(k/2)*92,u=await dataURL(b),p=d.getImageProperties(u),sc=Math.min(89/p.width,80/p.height);
  d.addImage(u,"JPEG",x,py,p.width*sc,p.height*sc);text(fit("Target "+(i+1)+(t.name?" "+t.name:"")+": "+describe(r,t)+" ("+tScore(r,t)+")",89),x,py+85,8.5);count++}
 if(r.card){const b=await get("photos",pkey(r,"card"));if(b){d.addPage();text("Paper scorecard - "+title(r),14,14,11,true);const u=await dataURL(b),p=d.getImageProperties(u),sc=Math.min(182/p.width,262/p.height);d.addImage(u,"JPEG",14,20,p.width*sc,p.height*sc)}else log("PDF","paper card picture missing")}
 log("PDF","made, "+d.getNumberOfPages()+" pages, "+count+" photos");return d.output("blob")}
async function savePDF(r,withPhotos,btn){if(!window.jspdf){log("PDF","maker did not load");return warn("The PDF maker did not load. Close the app and open it again, or use VIEW CARD and take a screenshot.")}
 const old=btn.innerHTML;btn.textContent="MAKING PDF…";btn.disabled=true;
 try{const blob=await makePDF(r,withPhotos);await offer(fname(r)+(withPhotos?"-with-photos":"")+".pdf",blob)}
 catch(e){log("PDF","failed "+e.name+": "+e.message);warn("The PDF could not be made. Use VIEW CARD and take a screenshot, and send me the log.")}
 btn.innerHTML=old;btn.disabled=false}
function cardView(r){paint(`<button id="back">◀ BACK</button><div class="sheet" style="margin-top:10px;padding:8px"><b>${esc(title(r))}</b><br>${esc(r.name||"Archer")} · ${esc(r.club||"Independent")}<br>${esc(cls(r))} · ${esc(roundName(r))}
 <table style="font-size:11px;margin:8px 0"><tr><th>No.</th><th>Animal</th><th>1st</th><th>2nd</th><th>3rd</th><th>Score</th><th>Total</th></tr>${cardRows(r).map(v=>`<tr>${v.map(x=>`<td style="padding:2px">${esc(x)}</td>`).join("")}</tr>`).join("")}</table>${summary(r).map(esc).join("<br>")}</div>`);
 tap("#back",()=>{delete view.card;render()})}

let dl=null;
async function offer(name,data){if(!dl){warn("Saving files is not available in this view. Try opening the page in your phone's web browser.");return}
 try{await dl.save({filename:name,data});log("FILE","saved out "+name)}catch(e){log("FILE","save out failed "+name+": "+(e&&e.code));if(e&&e.code!=="declined")warn("The file was not saved ("+esc(e.code||"error")+"). Try again, or open the page in your phone's web browser.")}}
const fname=r=>"scorecard-"+r.date;

async function detail(){const r=await get("rounds",view.id);if(!r){view={};return list()}const s=stats(r);
 if(view.paper)return paperScreen(r);if(view.mail)return mailScreen(r);
 if(view.t!=null)return one(r,view.t);
 if(view.ask)return askDelete(r);if(view.edit)return editRound(r);if(view.scores)return scoreList(r);
 if(view.card)return cardView(r);
 let body="";
 if(view.tab==="targets"){let rows="";for(let i=0;i<r.targets.length;i++){const t=r.targets[i];if(!t.done)continue;const b=t.photo?await get("photos",pkey(r,i)):null;
   rows+=`<button class="row" data-t="${i}">${b?`<img src="${url(b)}" alt="">`:`<span class="nop">no photo</span>`}<span>Target ${i+1}${t.name?" · "+esc(t.name):""}<small>${describe(r,t)}</small></span><span class="pts">${tScore(r,t)}</span></button>`}
  body=`<div class="stack">${rows||"<p>No targets completed yet.</p>"}</div>`}
 else body=`${chCard(r)}<div class="sheet"><b>${esc(title(r))}</b><p style="margin:12px 0 4px"><b>${esc(cls(r))}</b></p>${esc(line(r))}</div>
  <p style="font-size:15px">Laid out like open-shoot results published on nfas.net. Highest score is listed first in each class.</p>
  <button id="copy">📄 COPY RESULT</button><h2>Score card</h2><p style="font-size:15px;margin:0 0 6px">Tap a 📷 row to see, replace or delete its photo.</p><div class="scroll">${table(r)}</div>
  <div class="stack" style="margin-top:12px"><button id="csv">💾 SAVE SCORES (spreadsheet)</button><button id="pdf" class="primary">🖨 SCORECARD PDF</button><button id="pdfp">🖼 PDF WITH PHOTOS</button><button id="vc">👁 VIEW CARD ON SCREEN</button><div class="note">To print: save the PDF, open it on your phone, tap <b>Share</b>, then <b>Print</b>.</div></div>`;
 paint(`<button id="back">◀ ALL ROUNDS</button><h2>${esc(r.host||r.place+" round")} · ${esc(fmtDate(r.date))}</h2>
 <div class="tiles">${[["Score",s.total],["Spots",s.spots],["Kills",s.kills],["Wounds",s.wounds],["Missed",s.misses],["Per target",s.done?(s.total/s.done).toFixed(1):"0"]].map(([a,b])=>`<div class="tile"><b>${b}</b><span>${a}</span></div>`).join("")}</div>
 ${r.finished&&s.done>=r.targets.length?"":`<button class="primary" id="resume" style="margin-top:10px">▶ RESUME ROUND</button>`}
 <div class="stack" style="margin-top:10px"><button id="ed">✏️ EDIT ROUND</button><button id="paper">🧾 PAPER SCORECARD ${r.card?"✅":"(add picture)"}</button><button id="mail">✉️ EMAIL RESULTS</button></div>
 <div class="grid2" style="margin:12px 0"><button data-tab="targets" class="${view.tab==="targets"?"on":""}">Targets &amp; photos</button><button data-tab="sheet" class="${view.tab==="sheet"?"on":""}">Results sheet</button></div>${body}
 <button id="del" style="margin-top:16px">🗑 DELETE ROUND</button>`);
 tap("#ed",()=>{view.edit=true;render()});
 tap("#paper",()=>{view.paper=true;render()});tap("#mail",()=>{view.mail=true;render()});
 tap("#back",()=>{view={};render()});tap("[data-tab]",b=>{view.tab=b.dataset.tab;render()});
 tap("[data-t]",b=>{view.t=+b.dataset.t;render()});
 tap("#resume",async()=>{r.finished=false;const i=r.targets.findIndex(t=>!t.done);if(i>=0)r.cur=i;r.phase=complete(r,r.cur)?"photo":"score";await save(r);round=r;mode="shoot";render()});
 tap("#copy",async b=>{try{await navigator.clipboard.writeText(sheetText(r));b.textContent="✓ COPIED"}catch(e){b.textContent="Press and hold the text above to copy"}});
 tap("#csv",()=>offer(fname(r)+".csv",csv(r)));
 tap("#pdf",b=>savePDF(r,false,b));tap("#pdfp",b=>savePDF(r,true,b));tap("#vc",()=>{view.card=true;render()});
 tap("#del",()=>{view.ask=true;render()})}

async function one(r,i){const t=r.targets[i],b=t.photo?await get("photos",pkey(r,i)):null;
 paint(`<button id="back">◀ BACK</button><div class="window"><b style="font-size:24px">Target ${i+1}</b><div>${esc(tname(t))}</div><div class="big">${tScore(r,t)}</div>${describe(r,t)}</div>
 ${b?`<img class="preview" src="${url(b)}" alt="Photo of target ${i+1}">`:`<div class="note">No photo saved for this target.</div>`}
 <div class="stack" style="margin-top:10px">${b?`<button id="dlp" class="primary">💾 SAVE PHOTO TO PHONE</button>`:""}${camInput(b?"📷 REPLACE PHOTO":"📷 ADD PHOTO","")}${pickInput()}${b?delBtn:""}<button id="edit">✏️ ${t.done?"CORRECT THIS SCORE":"ADD A SCORE"}</button>${t.done?`<button id="unscore">✖ REMOVE THIS SCORE</button>`:""}</div>`);
 twice("#unscore","TAP AGAIN TO REMOVE SCORE",async()=>{t.arrows=[];t.done=false;const j=i+1;if(j<r.targets.length&&isPrey(r,j)){const p=r.targets[j];p.arrows=p.arrows.slice(0,maxArrows(r,j));if(p.done&&(!p.arrows.length||!complete(r,j))){p.arrows=[];p.done=false}}await save(r);sync(r);log("ROUND","score removed");render()});
 tap("#back",()=>{delete view.t;render()});onCam(r,i,()=>{if(round&&round.id===r.id)round=r;render()});
 onDelete(r,i,()=>{if(round&&round.id===r.id)round=r;render()});
 tap("#dlp",()=>offer("target-"+(i+1)+"-"+tScore(r,t)+"pts-"+r.date+".jpg",b));
 tap("#edit",()=>maxArrows(r,i)>0?edit(r,i,[]):warn("The predator used all three arrows, so there is no prey score to correct."))}
function edit(r,i,arrows){const n=arrows.length,c=r.type==="woodsman"?["K","W","M"]:(r.inner&&n===0?["I","K","W","M"]:["K","W","M"]);
 paint(`<button id="back">◀ CANCEL</button><div class="window"><b style="font-size:24px">Correct target ${i+1}</b><div>${esc(tname(r.targets[i]))}</div><div style="margin-top:8px">${pegBadge(AGES[r.age].pegs[n])}</div><b>Arrow ${n+1} of ${maxArrows(r,i)}</b><div class="big">${tScore(r,{arrows})}</div></div>
 <div class="stack score">${c.map(a=>`<button class="${a.toLowerCase()}" data-a="${a}"><span>${LABEL[a].toUpperCase()}</span><b>${pts(r,a,n)}</b></button>`).join("")}</div>`);
 tap("#back",render);tap("[data-a]",async x=>{const a=[...arrows,x.dataset.a];if(!complete(r,i,a))return edit(r,i,a);r.targets[i].arrows=a;r.targets[i].done=true;
  /* correcting a predator can change how many arrows the prey had */
  let redo=false;const j=i+1;if(j<r.targets.length&&isPrey(r,j)){const p=r.targets[j];p.arrows=p.arrows.slice(0,Math.max(0,maxArrows(r,j)));if(p.done&&!complete(r,j))redo=true;}
  await save(r);sync(r);if(redo){view.t=j;warn("Now check the prey score on the same peg.");return edit(r,j,[])}warn("");render()})}

/* ---------- Club Challenge ---------- */
function chCard(r){const c=challenge(r);if(!c)return"";return`<div class="card" style="margin-bottom:10px"><b>Club Challenge</b><br>${c.h==null?"":`Score ${c.raw} + style handicap ${c.h} = <b>adjusted ${c.adj}</b><br>`}${c.ok?"Counts towards your handicap average.":esc(c.why)}</div>`}
/* each bow style has its own handicap, so each gets its own average */
let rankStyle="";
function officials(){let v="";try{v=localStorage.getItem("asc-official")||""}catch(e){}if(!v)return{};try{const o=JSON.parse(v);if(o&&typeof o==="object")return o}catch(e){}return{[me.style]:v}}
async function ranking(){const since=new Date();since.setFullYear(since.getFullYear()-1);
 const every=(await allRounds()).filter(r=>r.event==="challenge"),usable=every.map(r=>({r,c:challenge(r)})).filter(x=>x.c.ok&&new Date(x.r.date+"T12:00")>=since);
 const styles=[...new Set([...myBows(),...usable.map(x=>x.r.style)])];
 const style=styles.includes(rankStyle)?rankStyle:styles[0]||me.style;
 const good=usable.filter(x=>x.r.style===style).sort((a,b)=>b.c.adj-a.c.adj);
 const best=good.slice(0,6),avg=best.length?Math.min(864,Math.round(best.reduce((s,x)=>s+x.c.adj,0)/best.length)):null;
 const official=officials()[style]||"";
 paint(`<h2>Club Challenge</h2>${styles.length>1?`<div class="grid2" style="margin-bottom:8px">${styles.map(x=>`<button data-rs="${esc(x)}" class="${x===style?"on":""}">${esc(x)}</button>`).join("")}</div>`:""}
 <div class="window"><b>${esc(style)}: ${best.length>=6?"handicap average":"provisional average"}</b><div class="big">${avg??"–"}</div><b style="font-size:24px">${avg==null?"No counting rounds yet":division(avg)}</b><div>${best.length} of best 6 rounds, last 12 months</div></div>
 <p style="font-size:15px">Worked out from rounds on this phone only. The club's published list is the official one.</p>
 <h2>Official ${esc(style)} average (type it in)</h2><input type="number" inputmode="numeric" id="off" min="0" max="864" value="${esc(official)}"><div class="note" id="offd"></div>
 <h2>Your counting rounds</h2><div class="stack">${good.map((x,k)=>`<button class="rnd" data-id="${x.r.id}"><div>${k<6?"★ ":""}${esc(fmtDate(x.r.date))}<small>${x.c.raw} + ${x.c.h} · ${esc(x.r.style)}</small></div><b style="font-size:30px">${x.c.adj}</b></button>`).join("")||"<p>Choose “Club Challenge” when you start a 36-target round.</p>"}</div>
 <h2>Divisions</h2><div class="card">Premier: 795 and above<br>Division 1: 730 to 794<br>Division 2: 650 to 729<br>Division 3: below 650</div>
 <h2>Style handicaps (36 targets)</h2><p style="font-size:15px">These figures come from one club's published table. Check your own club's handicaps before you rely on them.</p><table><tr><th>Style</th><th>Gents</th><th>Ladies</th></tr>${Object.entries(HC).map(([k,v])=>`<tr><td>${k}</td><td>${v[0]}</td><td>${v[1]}</td></tr>`).join("")}</table>`);
 const o=$("#off"),show=()=>{const v=+o.value;$("#offd").textContent=o.value&&v>=0?"That is "+division(Math.min(864,v)):"Enter your figure from the club list to see your division."};show();
 o.oninput=()=>{try{localStorage.setItem("asc-official",JSON.stringify({...officials(),[style]:o.value}))}catch(e){}show()};
 tap("[data-rs]",x=>{rankStyle=x.dataset.rs;render()});
 tap("[data-id]",b=>{mode="res";view={id:+b.dataset.id,tab:"sheet"};render()})}

/* ---------- Clubs and courses ---------- */
let cv={};
function clubsScreen(){const c=cv.id&&club(cv.id);
 if(cv.form==="club")return clubForm(c);if(cv.form==="course")return courseForm(c,c.courses.find(x=>x.id===cv.course));
 if(!c){const item=c=>`<button class="rnd" data-c="${c.id}"><div>${esc(c.name)}<small>${c.courses.length} course${c.courses.length===1?"":"s"}</small></div><b>▶</b></button>`;
  paint(`<h2>🏠 Home club</h2>${club(clubs.def)?item(club(clubs.def)):'<div class="card">No home club yet. Add your club below, then open it and tap MAKE THIS MY HOME CLUB.</div>'}<h2>🚗 Away clubs</h2><div class="stack">${awayClubs().map(item).join("")||'<div class="card">None yet.</div>'}<button class="primary" id="add">＋ ADD A CLUB OR COURSE</button></div>`);
  app.insertAdjacentHTML("beforeend",phoneCheck());
  tap("[data-c]",b=>{cv={id:b.dataset.c};render()});tap("#add",()=>{mode="add";addState={club:"new"};render()});return}
 const web=/^https?:\/\//i.test(c.web||"");
 paint(`<button id="back">◀ ALL CLUBS</button><h2>${esc(c.name)}</h2>${c.notes?`<div class="card">${esc(c.notes)}</div>`:""}
 <h2>Courses</h2><div class="stack">${c.courses.map(x=>`<button class="rnd" data-x="${x.id}"><div>${esc(x.name)}<small>${parseCourse(x.lines).length} targets · tap to view or edit</small></div><b>✏️</b></button>`).join("")}<button id="addc">＋ ADD A COURSE</button>
 <button id="def" class="${clubs.def===c.id?"on":""}">${clubs.def===c.id?"🏠 THIS IS YOUR HOME CLUB":"MAKE THIS MY HOME CLUB (now: away)"}</button><button id="ed">✏️ EDIT CLUB</button>
 ${(web?`<a class="btn" href="${esc(c.web)}" target="_blank" rel="noopener">Club website</a>`:"")+(c.links||[]).filter(l=>httpOk(l[1])).map(([n,u])=>`<a class="btn" href="${esc(u)}" target="_blank" rel="noopener">${esc(n)}</a>`).join("")}
 <button id="rm">🗑 DELETE CLUB</button></div>`);
 tap("#back",()=>{cv={};render()});tap("[data-x]",b=>{cv={id:c.id,form:"course",course:b.dataset.x};render()});
 tap("#addc",()=>{cv={id:c.id,form:"course"};render()});tap("#ed",()=>{cv={id:c.id,form:"club"};render()});
 tap("#def",async()=>{setHome(c.id);await saveClubs();render()});
 twice("#rm","TAP AGAIN TO DELETE",async()=>{clubs.list=clubs.list.filter(x=>x!==c);if(clubs.def===c.id)clubs.def=(clubs.list[0]||{}).id||null;form=null;cv={};await saveClubs();render()})}
function clubForm(c){paint(`<button id="back">◀ CANCEL</button><h2>Club name</h2><input type="text" id="cn" value="${esc(c?.name)}">
 <h2>Website</h2><input type="url" id="cw" placeholder="https://" value="${esc(c?.web)}"><h2>Notes</h2><textarea id="co">${esc(c?.notes)}</textarea><button class="primary" id="ok" style="margin-top:12px">SAVE CLUB</button>`);
 tap("#back",()=>{cv=c?{id:c.id}:{};render()});
 tap("#ok",async()=>{const name=$("#cn").value.trim();if(!name)return warn("Please give the club a name.");let web=$("#cw").value.trim();if(web&&!/^https?:\/\//i.test(web))web="https://"+web;
  if(!c){c={id:"c"+Date.now(),courses:[]};clubs.list.push(c)}Object.assign(c,{name,web,notes:$("#co").value.trim()});form=null;cv={id:c.id};warn("");await saveClubs();render()})}
function courseForm(c,x){paint(`<button id="back">◀ CANCEL</button><h2>Course name</h2><input type="text" id="xn" value="${esc(x?.name)}">
 <h2>Quick fill: number of targets</h2><input type="number" inputmode="numeric" id="xq" min="1" max="60" placeholder="e.g. 36"><button id="fill" style="margin-top:8px">FILL THE LIST BELOW</button>
 <h2>One peg per line</h2><div class="note">Type the animal's name. For a pair type <b>Predator / Prey</b>, for example <b>Fox / Hare</b>.</div><textarea id="xl">${esc(x?.lines)}</textarea>
 <button class="primary" id="ok" style="margin-top:12px">SAVE COURSE</button>${x?`<button class="mapbtn" style="margin-top:10px">🗺 COURSE MAP</button><button id="rm" style="margin-top:10px">🗑 DELETE COURSE</button>`:""}`);
 tap(".mapbtn",()=>openMap(c.id,x.id));
 tap("#back",()=>{cv={id:c.id};warn("");render()});
 tap("#fill",()=>{const n=Math.min(60,Math.max(0,Math.floor(+$("#xq").value)));if(n)$("#xl").value=Array.from({length:n},(_,i)=>"Target "+(i+1)).join("\n")});
 tap("#ok",async()=>{const name=$("#xn").value.trim(),lines=$("#xl").value.trim(),n=parseCourse(lines).length;if(!name||!n)return warn("A course needs a name and at least one target.");if(n>60)return warn("A course can have up to 60 targets.");
  if(!x){x={id:"x"+Date.now()};c.courses.push(x)}Object.assign(x,{name,lines});form=null;cv={id:c.id};warn("");await saveClubs();render()});
 twice("#rm","TAP AGAIN TO DELETE",async()=>{c.courses=c.courses.filter(y=>y!==x);form=null;cv={id:c.id};await saveClubs();render()})}

/* ---------- test log screen ---------- */
const lastCrash=()=>{try{return localStorage.getItem("asc-crash")||""}catch(e){return""}};
async function report_log(){const rs=await allRounds();
 return["ARCHERY SCORECARD TEST LOG","Version "+VERSION,"Made "+new Date().toString(),"Phone/browser: "+navigator.userAgent,"Screen: "+innerWidth+" x "+innerHeight,
 "Database: "+(idb?"working":"BLOCKED "+dbWhy),"Photos: "+(photoWhy?"BLOCKED "+photoWhy:"working"),"Backup store: "+(smallStore()?"working":"BLOCKED"),"Saving files out: "+(dl?"offered":"not available"),
 ...rs.slice(0,10).map(r=>"Round "+r.date+": "+r.targets.filter(t=>t.done).length+"/"+r.targets.length+" targets, "+r.targets.filter(t=>t.photo).length+" photos, "+(r.finished?"finished":"open")),"",...(lastCrash()?["LAST CRASH",lastCrash(),""]:[]),...LOG].join("\n")}
async function logScreen(){const text=await report_log();
 paint(`<button id="back">◀ HELP</button><h2>Report a problem</h2><div class="note">The log stays on this phone until you copy or save it. It has no photos and not your name field. It does list buttons you tapped, including club and shoot names.</div>
 <textarea id="nt" style="min-height:110px" placeholder="What happened? What did you expect?"></textarea>
 <div class="stack" style="margin-top:10px"><button id="add">📝 ADD MY NOTE</button><button class="primary" id="cp">📄 COPY LOG</button><button id="sv">💾 SAVE LOG FILE</button></div>
 <textarea id="full" readonly hidden style="margin-top:10px;font-size:13px"></textarea>
 ${lastCrash()?`<h2>Last crash</h2><div class="card" style="font-size:12px;overflow-wrap:anywhere;max-height:180px;overflow:auto">${esc(lastCrash()).replace(/\n/g,"<br>")}</div>`:""}
 ${phoneCheck()}<h2>Latest entries</h2><div class="card" style="font-size:13px;overflow-wrap:anywhere">${LOG.slice(-40).reverse().map(esc).join("<br>")||"Empty"}</div>
 <button id="clr" style="margin:12px 0">🗑 CLEAR LOG</button>`);
 tap("#back",()=>{mode="help";render()});
 tap("#add",()=>{const v=$("#nt").value.trim();if(!v)return;log("NOTE",v);render()});
 tap("#cp",async b=>{try{await navigator.clipboard.writeText(text);b.textContent="✓ COPIED: PASTE IT INTO THE CHAT"}catch(e){log("FILE","copy refused "+e.name);const f=$("#full");f.hidden=false;f.value=text;f.focus();f.select();b.textContent="Press and hold the box below to copy"}});
 tap("#sv",()=>offer("archery-log-"+today()+".txt",text));
 twice("#clr","TAP AGAIN TO CLEAR",()=>{try{localStorage.removeItem("asc-crash")}catch(e){}LOG=[];log("APP","log cleared");render()})}

/* ---------- course map (your own copy, kept on this phone) ---------- */
let mp=null;
function openMap(hostId,courseId,peg){mp={hostId,courseId,peg,from:mode,zoom:1,key:"map:"+(courseId&&courseId!=="none"?courseId:"host-"+hostId)};mode="map";render()}
async function mapScreen(){if(mp.marking)return markScreen();const m=mp,marks=await getMarks(m.key),c=club(m.hostId),course=c&&c.courses.find(x=>x.id===m.courseId),b=await get("photos",m.key);
 const hasSite=false,page=c&&/^https?:\/\//i.test(c.web||"")?c.web:"";
 const pegs=new Map();if(course)parseCourse(course.lines).forEach(t=>pegs.set(t.peg,[...(pegs.get(t.peg)||[]),(t.role?t.role+": ":"")+t.name]));
 const list=m.from==="shoot"&&round?pegList(round.targets):course?pegList(parseCourse(course.lines)):[];m.list=list;
 const{now,next}=around(list,m.peg),pts=now?points(marks,now,next):[],marked=list.filter(e=>marks["p"+e.peg]).length;
 const pick=label=>`<label class="btn file ${b?"":"primary"}">${label}<input type="file" accept="image/*" class="mapfile"></label>`;
 paint(`<button class="primary" id="back">◀ BACK ${m.from==="shoot"?"TO SCORING":""}</button><h2>${esc(course?course.name:c?c.name:"Course")} map</h2>
 ${m.peg?`<div class="window"><b style="font-size:24px">You are at peg ${m.peg}</b><br>${(pegs.get(m.peg)||[]).map(esc).join("<br>")}</div>`:""}
 ${b&&pts.length?`<canvas class="crop" id="crop" aria-label="Zoomed map"></canvas>${legend(now,next)}<h2>Whole map</h2>`:""}
 ${b&&list.length?`<div class="stack" style="margin-bottom:8px"><button id="mkb" class="${marked?"":"primary"}">📍 MARK PEGS AND TARGETS (${marked} of ${list.length} pegs)</button><button id="auto" class="${autoMap()?"on":""}">Zoomed map at each new peg: ${autoMap()?"ON":"OFF"}</button></div>`:""}
 ${b?`<div class="mapbox"><img id="mapimg" src="${url(b)}" alt="Course map" style="width:${m.zoom*100}%"></div>
   <div class="grid2" style="margin-top:8px"><button id="zo">➖ SMALLER</button><button id="zi">➕ BIGGER</button></div><p style="margin:6px 0;text-align:center">Slide the map with your finger to move around.</p>`
 :`<div class="note"><b>Add the map once:</b><br>1. Open the ${hasSite?"club's course page":"course page or your picture of the map"}.<br>2. Press and hold the map, then choose <b>Save to Photos</b> (or take a screenshot).<br>3. Come back and tap <b>Add map</b>.</div>`}
 <div class="stack" style="margin-top:8px">${page?`<a class="btn" href="${esc(page)}" target="_blank" rel="noopener">🌐 OPEN CLUB COURSE PAGE</a>`:""}${pick(b?"🖼 CHANGE MAP (clears marks)":"🖼 ADD MAP FROM MY PHOTOS")}${b?`<button id="mdel">🗑 DELETE MAP</button>`:""}</div>
 ${pegs.size?`<h2>All pegs</h2><div class="card">${[...pegs].map(([p,n])=>`<div class="pegrow ${p===m.peg?"cur":""}"><b style="min-width:36px">${p}</b><span>${n.map(esc).join("<br>")}</span></div>`).join("")}</div>`:""}`);
 tap("#back",()=>{mode=m.from;render()});
 tap("#mkb",()=>{m.marking=true;m.step=null;m.zoom=2;render()});tap("#auto",()=>{try{localStorage.setItem("asc-automap",autoMap()?"off":"on")}catch(e){}render()});
 if(b&&pts.length)drawCrop($("#crop"),b,pts);
 const z=d=>()=>{m.zoom=Math.min(5,Math.max(1,m.zoom+d));$("#mapimg").style.width=m.zoom*100+"%";log("MAP","zoom "+m.zoom)};if(b){$("#zi").onclick=z(.5);$("#zo").onclick=z(-.5)}
 app.querySelector(".mapfile").onchange=async e=>{const f=e.target.files[0];if(!f)return;const img=await shrink(f,2400);if(!img)return warn("That file could not be read as a picture.");warn("");const ok=await put("photos",m.key,img);await saveMarks(m.key,{}); /* a new picture needs new marks */log("MAP",ok?"saved "+Math.round(img.size/1024)+" KB":"NOT saved");render()};
 twice("#mdel","TAP AGAIN: DELETES MAP AND MARKS",async()=>{await del("photos",m.key);await del("clubs","marks:"+m.key);log("MAP","deleted");render()})}

/* ---------- peg positions, zoomed view and arrival screen ---------- */
const mapKey=(hostId,courseId)=>"map:"+(courseId&&courseId!=="none"?courseId:"host-"+hostId);
const getMarks=async k=>(await get("clubs","marks:"+k))||{};
const saveMarks=(k,m)=>put("clubs","marks:"+k,m);
const autoMap=()=>{try{return localStorage.getItem("asc-automap")!=="off"}catch(e){return true}};
/* every peg with its animals, from a list of targets */
function pegList(targets){const m=new Map();targets.forEach((t,i)=>{const p=t.peg||i+1;if(!m.has(p))m.set(p,[]);m.get(p).push(t.name||"Target "+(i+1))});return[...m].map(([peg,names])=>({peg,names}))}
function around(list,peg){const i=list.findIndex(x=>x.peg===peg);return i<0?{}:{now:list[i],next:list[i+1]}}
function points(marks,now,next){const out=[];const add=(e,isNext)=>{if(!e)return;const p=marks["p"+e.peg];if(p)out.push({xy:p,label:String(e.peg),peg:true,next:isNext});
 e.names.forEach((n,k)=>{const q=marks["t"+e.peg+"-"+k];if(q)out.push({xy:q,label:"🎯"+(e.names.length>1?" "+"AB"[k]:""),next:isNext,k})})};add(now,false);add(next,true);return out}
const colour=p=>p.next?(p.peg?"#1d4ed8":"#0e7490"):(p.peg?"#c81e1e":"#c2410c");
function drawCrop(cv,blob,pts){return new Promise(res=>{const u=URL.createObjectURL(blob),im=new Image();im.onerror=()=>{URL.revokeObjectURL(u);res(false)};
 im.onload=()=>{URL.revokeObjectURL(u);const W=im.width,H=im.height,xs=pts.map(p=>p.xy[0]*W),ys=pts.map(p=>p.xy[1]*H),A=1;
  let w=(Math.max(...xs)-Math.min(...xs))*1.35,h=(Math.max(...ys)-Math.min(...ys))*1.35;w=Math.max(w,h*A,W*.22);h=w/A;
  const cx=(Math.max(...xs)+Math.min(...xs))/2,cy=(Math.max(...ys)+Math.min(...ys))/2;
  const fit=(c,len,full)=>len>=full?(full-len)/2:Math.min(Math.max(0,c-len/2),full-len);const x0=fit(cx,w,W),y0=fit(cy,h,H),S=900/w;
  cv.width=900;cv.height=900;const g=cv.getContext("2d");g.fillStyle="#fff";g.fillRect(0,0,900,900);g.drawImage(im,-x0*S,-y0*S,W*S,H*S);
  const at=p=>[(p.xy[0]*W-x0)*S,(p.xy[1]*H-y0)*S];
  const a=pts.find(p=>p.peg&&!p.next),b=pts.find(p=>p.peg&&p.next);
  if(a&&b){g.strokeStyle="#111";g.lineWidth=7;g.setLineDash([22,16]);g.beginPath();g.moveTo(...at(a));g.lineTo(...at(b));g.stroke();g.setLineDash([])}
  for(const p of pts){const[x,y]=at(p),R=p.peg?36:30;g.lineWidth=7;g.strokeStyle=colour(p);g.beginPath();g.arc(x,y,R+8,0,7);g.stroke();
   /* label sits beside the spot so the map underneath stays visible */
   const txt=(p.next?"NEXT ":"")+(p.peg?"PEG "+p.label:p.label);g.font="bold 34px system-ui";const tw=g.measureText(txt).width+20;
   const lx=Math.min(Math.max(4,x-tw/2),896-tw),ly=y-R-62<4?y+R+14:y-R-62;g.fillStyle=colour(p);g.fillRect(lx,ly,tw,48);g.fillStyle="#fff";g.fillText(txt,lx+10,ly+36)}
  cv.dataset.crop=[x0,y0,w,h].map(Math.round).join(",");res(true)};im.src=u})}
const legend=(now,next)=>`<div class="card" style="margin-top:8px"><b style="color:#c81e1e">● Now: peg ${now.peg}</b><br>${now.names.map((n,k)=>(now.names.length>1?"AB"[k]+": ":"")+esc(n)).join("<br>")}${next?`<br><b style="color:#2563eb">● Next: peg ${next.peg}</b><br>${next.names.map((n,k)=>(next.names.length>1?"AB"[k]+": ":"")+esc(n)).join("<br>")}`:"<br><b>This is the last peg.</b>"}</div>`;

async function shootScreen(){const r=round,t=r.targets[r.cur],peg=t.peg||r.cur+1;
 if(!t.arrows.length&&r.seenPeg!==peg&&autoMap()){const k=mapKey(r.hostId,r.courseId),b=await get("photos",k),marks=b?await getMarks(k):{};
  if(mode!=="shoot"||round!==r)return;const{now,next}=around(pegList(r.targets),peg);
  if(b&&now&&(marks["p"+peg]||marks["t"+peg+"-0"]))return arrive(r,b,marks,now,next)}
 scoring()}
async function arrive(r,b,marks,now,next){log("MAP","arrival view, peg "+now.peg);
 paint(`<div class="head"><b>PEG ${now.peg}</b><b>Total ${stats(r).total}</b></div><canvas class="crop" id="crop" aria-label="Map around peg ${now.peg}"></canvas>
 <button class="primary" id="go" style="margin-top:8px">START SCORING ▶</button>${legend(now,next)}
 <p style="font-size:14px">The dashed line only points to the next peg. Follow the course paths.</p><button class="mapbtn">🗺 FULL MAP</button>`);
 tap("#go",async()=>{r.seenPeg=now.peg;await save(r);render()});tap(".mapbtn",()=>openMap(r.hostId,r.courseId,now.peg));
 await drawCrop($("#crop"),b,points(marks,now,next))}

/* tap each peg and target once on your own map */
async function markScreen(){const m=mp,b=await get("photos",m.key),marks=await getMarks(m.key);
 const steps=[];m.list.forEach(e=>{steps.push({id:"p"+e.peg,text:"PEG "+e.peg});e.names.forEach((n,k)=>steps.push({id:"t"+e.peg+"-"+k,text:"TARGET: "+n+" (peg "+e.peg+")"}))});
 if(m.step==null){m.step=steps.findIndex(x=>!marks[x.id]);if(m.step<0)m.step=0}
 paint(`<div class="window"><div id="mn"></div><b style="font-size:23px" id="mt"></b></div>
 <div class="mapbox" style="max-height:calc(var(--vh)*48)"><div class="mark" id="mk" style="width:${m.zoom*100}%;min-width:0"><img id="mapimg" src="${url(b)}" alt="Course map" style="width:100%"></div></div>
 <div class="grid2" style="margin-top:8px"><button id="zo">➖ SMALLER</button><button id="zi">➕ BIGGER</button><button id="prev">↩ GO BACK ONE</button><button id="skip">SKIP ▶</button></div>
 <button class="primary" id="done" style="margin-top:8px">✓ FINISHED</button><button id="here" style="margin-top:8px">JUMP TO THE NEXT UNMARKED</button>`);
 const draw=()=>{const st=steps[m.step];$("#mt").textContent=st?"Tap the "+st.text:"All done. Tap Finished.";$("#mn").textContent=st?"Step "+(m.step+1)+" of "+steps.length:"";
  const wrap=$("#mk");wrap.querySelectorAll(".dot").forEach(d=>d.remove());
  for(const x of steps){const p=marks[x.id];if(!p)continue;const d=document.createElement("span");d.className="dot";const isPeg=x.id[0]==="p";d.textContent=isPeg?x.id.slice(1):"🎯";d.style.cssText="left:"+p[0]*100+"%;top:"+p[1]*100+"%;background:"+(st&&x.id===st.id?"#c81e1e":isPeg?"#111":"#c2410c");wrap.appendChild(d)}};
 draw();
 $("#mapimg").onclick=async e=>{const st=steps[m.step];if(!st)return;const q=e.target.getBoundingClientRect();marks[st.id]=[(e.clientX-q.left)/q.width,(e.clientY-q.top)/q.height];m.step++;draw();log("MAP","marked "+st.id);await saveMarks(m.key,marks)};
 const z=d=>()=>{m.zoom=Math.min(5,Math.max(1,m.zoom+d));$("#mk").style.width=m.zoom*100+"%"};$("#zi").onclick=z(.5);$("#zo").onclick=z(-.5);
 $("#prev").onclick=()=>{m.step=Math.max(0,m.step-1);draw()};$("#skip").onclick=()=>{m.step=Math.min(steps.length,m.step+1);draw()};
 $("#here").onclick=()=>{const i=steps.findIndex(x=>!marks[x.id]);m.step=i<0?steps.length:i;draw()};
 tap("#done",()=>{m.marking=false;m.zoom=1;render()})}

/* ---------- home dashboard ---------- */
const httpOk=u=>/^https?:\/\//i.test(u||"");
const awayClubs=()=>clubs.list.filter(c=>c.id!==clubs.def);
async function home(){await refreshDemo();const all=await allRounds(),last=all.filter(r=>r.finished).slice(0,3),p=plan&&plan.hostId?plan:null;
 const host=p&&club(p.hostId),course=p&&courseOf(p),hc=club(clubs.def);
 let ready="";if(p){const k=mapKey(p.hostId,p.courseId),b=await get("photos",k),m=b?await getMarks(k):{};
  const row=(ok,t)=>`<div>${ok?"✅":"⬜"} ${t}</div>`;ready=`<div style="margin-top:8px">${row(!!course,"Saved course chosen")}${row(!!b,"Course map saved")}${row(Object.keys(m).length>0,"Pegs marked on map")}${row(!photoWhy,"Photo storage working")}</div>`}
 if(mode!=="home")return;
 const pic=await get("photos","avatar");if(mode!=="home")return;
 paint(`<div class="card" style="text-align:center"><b style="font-size:21px">Archery Scorecard</b><br>Version ${VERSION.slice(1)} · <small>${VDATE}</small></div>
${installCard()}
 ${demoCard()}
 <button id="prof" data-private style="justify-content:flex-start;margin-top:10px">${pic?`<img class="avatar" src="${url(pic)}" alt="">`:`<span class="avatar">🏹</span>`}<span style="text-align:left">${me.name?esc(me.name)+`<br><small style="font-weight:500">${esc(me.style)}${me.style2?" &amp; "+esc(me.style2):""} · ${AGES[ageGroup(+me.age)].n}${me.age?" · age "+esc(me.age):""}</small>`:"SET UP MY PROFILE"}</span></button>
 <div class="grid2" style="margin-top:8px"><button id="sty">🎨 CHANGE STYLE</button><button id="bk">💾 BACK UP</button></div>
 ${round?`<button class="primary" id="cont" style="margin-top:10px">▶ CONTINUE ROUND (target ${round.cur+1})</button>`:""}
 <h2>Next round</h2>
 ${p?`<div class="card"><b>${esc(host?host.name:p.hostText||"Somewhere else")}</b><br>${esc(course?course.name:p.n+" targets")}<br>${esc(EVENT[p.event])} · planned ${esc(fmtDate(p.date))}<br>${esc(p.style)} · ${p.type==="woodsman"?"Woodsman":"Big Game"}${ready}</div>
  <div class="stack" style="margin-top:8px">${round?"<p style='margin:0'>Finish the current round before starting this one.</p>":`<button class="primary" id="go">START THIS ROUND ▶</button>`}<button id="cfg">⚙️ CHANGE THE PLAN</button>${course?`<button id="pmap">🗺 COURSE MAP</button>`:""}<button id="clr">✖ CLEAR THE PLAN</button></div>`
 :`<button class="primary" id="cfg">⚙️ SET UP NEXT ROUND</button>`}
 <h2>Last 3 scores</h2><div class="stack">${last.map(r=>{const st=stats(r);return`<button class="rnd" data-id="${r.id}"><div>${esc(r.host||r.place+" round")}<small>${esc(fmtDate(r.date))} · ${esc(r.style)} · ${st.done}/${r.targets.length} targets · ${esc(EVENT[r.event]||"Round")}</small></div><b style="font-size:34px">${st.total}</b></button>`}).join("")||'<div class="card">No finished rounds yet.</div>'}</div>
 <h2>Home club</h2>${hc?`<button class="rnd" data-c="${hc.id}"><div>🏠 ${esc(hc.name)}<small>${hc.courses.length} course${hc.courses.length===1?"":"s"}</small></div><b>▶</b></button>`:""}
 <h2>Away clubs</h2><div class="stack">${awayClubs().map(c=>`<button class="rnd" data-c="${c.id}"><div>🚗 ${esc(c.name)}<small>${c.courses.length} course${c.courses.length===1?"":"s"}</small></div><b>▶</b></button>`).join("")||'<div class="card">None yet.</div>'}
 <button class="primary" id="newc">＋ ADD A NEW COURSE</button></div>`);
 const configure=()=>{planning=true;form=p?{...defaults(),...p}:defaults();mode="shoot";view.plan=true;render()};
 demoBind();tap("#prof",()=>{draft=null;mode="profile";render()});tap("#sty",()=>{mode="style";render()});tap("#bk",()=>{pendingRestore=null;restoreDone="";mode="backup";render()});
 wireInstall();tap("#cont",()=>{mode="shoot";render()});tap("#cfg",configure);
 tap("#go",async()=>{const f={...defaults(),...p,date:today()};if(!club(f.hostId))f.hostId="other";if(!courseOf(f))f.courseId="none";await savePlan(null);await startRound(f)});
 tap("#pmap",()=>openMap(p.hostId,p.courseId));twice("#clr","TAP AGAIN TO CLEAR",async()=>{await savePlan(null);render()});
 tap("[data-id]",b=>{mode="res";view={id:+b.dataset.id,tab:"targets"};render()});
 tap("[data-c]",b=>{mode="clubs";cv={id:b.dataset.c};render()});tap("#newc",()=>{mode="add";addState={club:"new"};render()})}

/* turn pasted page text into one line per peg; the archer checks it before saving */
