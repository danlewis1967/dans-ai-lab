"use strict";
/* ================= settings ================= */
var HALF = 25 * 60;                 // seconds in a half
var ON_PITCH = 7;
var KEY = 'matchday-v1';    // where the match is saved on this device

/* ================= saved data ================= */
function today(){var d=new Date();return d.getFullYear()+'-'+pad(d.getMonth()+1)+'-'+pad(d.getDate());}
function freshState(old){
  var players=[];
  for(var i=1;i<=12;i++){
    var o=old&&old.players[i-1];
    players.push({id:i,name:o?o.name:'',start:o?o.start:false,sq:o?o.sq||null:null});
  }
  return {v:1,date:today(),team:old?old.team:'',opp:'',players:players,
          phase:'pre',acc:[0,0],startedAt:null,events:[],seq:0,
          ha:'',venue:'',ko:'',refId:'',fixtureId:null,matchId:'m'+Date.now().toString(36)};
}
var S, tab='setup', draft=null, canSave=true;
function load(){
  try{var raw=localStorage.getItem(KEY);if(raw){var d=JSON.parse(raw);if(d&&d.v===1)return d;}}catch(e){canSave=false;}
  return freshState();
}
function save(){
  try{localStorage.setItem(KEY,JSON.stringify(S));canSave=true;}catch(e){canSave=false;}
  $('nosave').hidden=canSave;
  syncRecord();
}

/* ================= small helpers ================= */
function $(id){return document.getElementById(id);}
function pad(n){return (n<10?'0':'')+n;}
function mmss(s){return pad(Math.floor(s/60))+':'+pad(s%60);}
function esc(t){return String(t).replace(/[&<>"']/g,function(c){return '&#'+c.charCodeAt(0)+';';});}
function nameOf(id){var p=S.players[id-1];return p?(p.name.trim()||'Player '+id):'Nobody';}
function teamName(){return (C&&C.home&&C.home.name)||S.team.trim()||'My Team';}
function oppName(){return S.opp.trim()||'Opposition';}

/* ================= the match clock =================
   We store the moment the clock was started, not a ticking counter.
   So a refresh or a locked phone does not lose any time. */
function running(){return S.startedAt!==null;}
function curHalf(){return (S.phase==='h2'||S.phase==='ft')?2:1;}
function elapsed(h){
  var ms=S.acc[h-1];
  if(running()&&curHalf()===h)ms+=Date.now()-S.startedAt;
  return Math.max(0,Math.floor(ms/1000));
}
function shown(h,t){return mmss((h===2?HALF:0)+t);}      // 2nd half starts at 25:00
function halfLabel(h){return h===1?'1st half':'2nd half';}

/* ================= playing time (the important sums) ================= */
function ordered(events){
  return events.slice().sort(function(a,b){return a.half-b.half||a.t-b.t||a.seq-b.seq;});
}
/* Replays every substitution in time order.
   Returns {error} if the list is impossible, otherwise seconds per player and who is on now. */
function replay(players,events,len1,len2){
  var on={},since={},secs={},count=0,end=len1+len2;
  players.forEach(function(p){secs[p.id]=0;if(p.start){on[p.id]=true;since[p.id]=0;count++;}});
  var subs=ordered(events).filter(function(e){return e.type==='sub';});
  for(var i=0;i<subs.length;i++){
    var e=subs[i],now=e.half===1?e.t:len1+e.t;
    if(e.off){
      if(!on[e.off])return {error:nameOf(e.off)+' was not on the pitch at '+shown(e.half,e.t)};
      secs[e.off]+=now-since[e.off];delete on[e.off];count--;
    }
    if(e.on){
      if(on[e.on])return {error:nameOf(e.on)+' was already on the pitch at '+shown(e.half,e.t)};
      on[e.on]=true;since[e.on]=now;count++;
    }
    if(count>ON_PITCH)return {error:'That would put more than '+ON_PITCH+' players on at '+shown(e.half,e.t)};
  }
  Object.keys(on).forEach(function(id){secs[id]+=end-since[id];});   // still on: count to the end
  return {secs:secs,on:on,count:count,total:end};
}
function now_(){return replay(S.players,S.events,elapsed(1),elapsed(2));}
function score(){
  var u=0,t=0;S.events.forEach(function(e){if(e.type==='goal'){if(e.team==='us')u++;else t++;}});
  return [u,t];
}

/* ================= changing the match ================= */
/* Every change to events goes through here, so impossible line-ups are refused. */
function setEvents(list){
  var r=replay(S.players,list,elapsed(1),elapsed(2));
  if(r.error){toast("Can't do that: "+r.error+'. Fix the later substitution first.');return false;}
  S.events=list;save();render();return true;
}
function addEvent(ev){
  S.seq++;ev.id=ev.seq=S.seq;
  if(!setEvents(S.events.concat([ev])))return;
  toast('Saved '+shown(ev.half,ev.t)+' · '+evText(ev),function(){removeEvent(ev.id);});
}
function removeEvent(id){
  if(setEvents(S.events.filter(function(e){return e.id!==id;})))toast('Removed');
}
function lastEvent(){return S.events.reduce(function(a,e){return !a||e.seq>a.seq?e:a;},null);}

function startClock(){S.startedAt=Date.now();keepAwake();}
function stopClock(){
  if(running()){S.acc[curHalf()-1]+=Date.now()-S.startedAt;S.startedAt=null;}
  releaseAwake();
}
function kickOff(){
  var starters=S.players.filter(function(p){return p.start;});
  if(starters.length!==ON_PITCH){toast('Choose exactly '+ON_PITCH+' starters on the team sheet in Setup (you have '+starters.length+').');return;}
  var blank=starters.filter(function(p){return !p.name.trim();});
  if(blank.length){toast('Add a name for starter number '+blank[0].id+' in Setup.');return;}
  function start(){S.phase='h1';startClock();save();hideToast();render();}
  if(active().some(function(q){return q.gk;})&&!starters.some(function(p){var q=byId(C.squad,p.sq);return q&&q.gk;}))
    confirmSheet('No goalkeeper in your starting 7','Kick off anyway?','Kick off',start);
  else start();
}
function pauseResume(){
  if(running())stopClock();else startClock();
  save();render();
}
function endHalf(){
  var first=S.phase==='h1';
  confirmSheet(first?'End the first half?':'Full time?',
    first?'The clock stops for half time.':'The clock stops and the report is ready.',
    first?'Yes, half time':'Yes, full time',function(){
      stopClock();S.phase=first?'ht':'ft';
      if(!first)tab='report';
      save();render();scrollTop_();
    });
}
function startSecond(){S.phase='h2';startClock();save();render();}
function reopen(){
  var toPhase=S.phase==='ht'?'h1':'h2';
  confirmSheet('Re-open the '+(toPhase==='h1'?'first':'second')+' half?','Use this if you ended it by mistake. The clock will be paused.','Re-open',function(){
    S.phase=toPhase;tab='match';save();render();
  });
}

/* ================= keep the screen on while the clock runs ================= */
var wake=null;
function keepAwake(){
  try{if(navigator.wakeLock)navigator.wakeLock.request('screen').then(function(w){wake=w;}).catch(function(){});}catch(e){}
}
function releaseAwake(){try{if(wake)wake.release();}catch(e){}wake=null;}
document.addEventListener('visibilitychange',function(){if(!document.hidden&&S&&running())keepAwake();tick();});

/* ================= pop-up sheets ================= */
var openedAt=0;
function sheet(html){
  openedAt=Date.now();$('sheet').innerHTML=html;$('ov').hidden=false;$('sheet').scrollTop=0;hideToast();
}
function closeSheet(){$('ov').hidden=true;$('sheet').innerHTML='';}
function onClick(id,fn){$(id).onclick=fn;}
/* stops a double-tap from also pressing something in the sheet that just opened */
$('ov').addEventListener('click',function(e){if(Date.now()-openedAt<350){e.stopPropagation();e.preventDefault();}},true);

function confirmSheet(title,text,yes,fn){
  sheet('<h2>'+esc(title)+'</h2><p>'+esc(text)+'</p><div class="row"><button id="cNo">Cancel</button><button id="cYes" class="red">'+esc(yes)+'</button></div>');
  onClick('cNo',closeSheet);onClick('cYes',function(){closeSheet();fn();});
}

/* The time is captured the instant you tap, so choosing names slowly doesn't matter. */
function stamp(){var h=curHalf();return {half:h,t:elapsed(h)};}

function goalThem(){
  var at=stamp();
  sheet('<h2>Goal for '+esc(oppName())+' at '+shown(at.half,at.t)+'?</h2><div class="row"><button id="tNo">Cancel</button><button id="tYes" class="red big">Save their goal</button></div>');
  onClick('tNo',closeSheet);
  onClick('tYes',function(){closeSheet();addEvent({type:'goal',team:'them',scorer:'',half:at.half,t:at.t});});
}

function subSheet(preOff,preOn){
  var at=S.phase==='ht'?{half:2,t:0}:stamp();
  var r=now_(),off=preOff||null,on=preOn||null,offNone=false,onNone=false;
  var named=S.players.filter(function(p){return p.start||p.name.trim();});
  function col(list,side){
    return list.map(function(p){return '<button class="pick" data-side="'+side+'" data-n="'+p.id+'">'+esc(nameOf(p.id))+'</button>';}).join('')+
      '<button class="pick" data-side="'+side+'" data-n="0">Nobody</button>';
  }
  sheet('<h2>Substitution · '+(S.phase==='ht'?'half time':shown(at.half,at.t))+'</h2><div class="two">'+
    '<div><h3>⬇ Coming OFF</h3>'+col(named.filter(function(p){return r.on[p.id];}),'off')+'</div>'+
    '<div><h3>⬆ Coming ON</h3>'+col(named.filter(function(p){return !r.on[p.id];}),'on')+'</div></div>'+
    '<div class="row"><button id="sCancel">Cancel</button><button id="sSave" class="green">Confirm</button></div>');
  var picks=[].slice.call(document.querySelectorAll('.pick'));
  function paint(){
    picks.forEach(function(b){
      var n=+b.dataset.n,isOff=b.dataset.side==='off';
      var sel=isOff?(n?off===n:offNone):(n?on===n:onNone);
      b.classList.toggle('sel',sel);b.setAttribute('aria-pressed',sel);
    });
    $('sSave').disabled=!((off||offNone)&&(on||onNone)&&(off||on));
  }
  picks.forEach(function(b){b.onclick=function(){
    var n=+b.dataset.n;
    if(b.dataset.side==='off'){off=n||null;offNone=!n;}else{on=n||null;onNone=!n;}
    paint();
  };});
  paint();
  onClick('sCancel',closeSheet);
  onClick('sSave',function(){closeSheet();addEvent({type:'sub',off:off,on:on,half:at.half,t:at.t});});
}

function editEvent(id){
  var e=byId(S.events,id);if(!e)return;
  if(e.type!=='goal'&&e.type!=='sub'){
    sheet('<h2>'+esc(evText(e))+'</h2><p>'+shown(e.half,e.t)+' · '+halfLabel(e.half)+'</p><div class="row"><button id="wCancel">Close</button><button id="wDel" class="red">Delete</button></div>');
    onClick('wCancel',closeSheet);onClick('wDel',function(){closeSheet();removeEvent(id);});
    return;
  }
  function opts(cur){
    return '<option value="0">Nobody</option>'+S.players.filter(function(p){return p.start||p.name.trim();}).map(function(p){
      return '<option value="'+p.id+'"'+(cur===p.id?' selected':'')+'>'+esc(nameOf(p.id))+'</option>';}).join('');
  }
  var body=e.type==='goal'
    ?'<label for="eTeam">Scored by team</label><select id="eTeam"><option value="us">'+esc(teamName())+'</option><option value="them"'+(e.team==='them'?' selected':'')+'>'+esc(oppName())+'</option></select>'+
     '<label for="eScorer">Scorer (our goals only, optional)</label><input id="eScorer" list="squad" maxlength="30" autocomplete="off" value="'+esc(e.scorer)+'">'+
     '<datalist id="squad">'+S.players.filter(function(p){return p.name.trim();}).map(function(p){return '<option value="'+esc(p.name.trim())+'">';}).join('')+'</datalist>'
    :'<label for="eOff">Coming off</label><select id="eOff">'+opts(e.off)+'</select><label for="eOn">Coming on</label><select id="eOn">'+opts(e.on)+'</select>';
  sheet('<h2>Edit event</h2>'+body+
    '<div class="row"><div><label for="eHalf">Half</label><select id="eHalf"><option value="1">1st half</option>'+
    (S.phase==='h1'?'':'<option value="2"'+(e.half===2?' selected':'')+'>2nd half</option>')+'</select></div>'+
    '<div><label for="eTime">Time (mm:ss)</label><input id="eTime" inputmode="numeric" value="'+shown(e.half,e.t)+'"></div></div>'+
    '<p id="eErr" class="note" style="color:var(--red)"></p>'+
    '<div class="row"><button id="eCancel">Cancel</button><button id="eSave" class="green">Save changes</button></div>'+
    '<button id="eDel" class="red wide">Delete this event</button>');
  onClick('eCancel',closeSheet);
  onClick('eDel',function(){confirmSheet('Delete this event?',evText(e),'Delete',function(){removeEvent(id);});});
  onClick('eSave',function(){
    var h=+$('eHalf').value,t=parseTime($('eTime').value);
    if(t!==null&&h===2)t-=HALF;
    if(t===null||t<0||t>elapsed(h)){$('eErr').textContent='Enter a time from '+shown(h,0)+' to '+shown(h,elapsed(h))+'.';return;}
    var n={id:e.id,seq:e.seq,type:e.type,half:h,t:t};
    if(e.type==='goal'){n.team=$('eTeam').value;n.scorer=n.team==='us'?$('eScorer').value.trim():'';}
    else{n.off=+$('eOff').value||null;n.on=+$('eOn').value||null;
      if(!n.off&&!n.on||n.off===n.on){$('eErr').textContent='Choose two different players.';return;}}
    closeSheet();
    if(setEvents(S.events.map(function(x){return x.id===id?n:x;})))toast('Changes saved');
  });
}
function parseTime(v){
  var m=/^\s*(\d{1,3})(?:[:.](\d{1,2}))?\s*$/.exec(v);
  if(!m||(m[2]&&+m[2]>59))return null;
  return +m[1]*60+(+(m[2]||0));
}

/* Put the clock right, e.g. if you started late or forgot to end a half. */
function fixClock(){
  var h=curHalf();
  sheet('<h2>Fix the '+halfLabel(h)+' clock</h2><p id="fNow" style="font-size:34px;font-weight:800;text-align:center"></p>'+
    '<div class="row"><button data-d="-60">− 1 min</button><button data-d="60">+ 1 min</button><button data-d="-10">− 10 sec</button><button data-d="10">+ 10 sec</button></div>'+
    '<label for="fSet">Or set it to (mm:ss)</label><input id="fSet" inputmode="numeric" placeholder="'+shown(h,0)+'">'+
    '<p id="fErr" class="note" style="color:var(--red)"></p><div class="row"><button id="fGo" class="blue">Set time</button><button id="fDone" class="green">Done</button></div>');
  function min(){return S.events.reduce(function(m,e){return e.half===h?Math.max(m,e.t):m;},0);}
  function paint(){if($('fNow'))$('fNow').textContent=shown(h,elapsed(h));}
  function set(sec){
    var lo=min();$('fErr').textContent='';
    if(sec<lo){sec=lo;$('fErr').textContent="It can't go earlier than your last event, "+shown(h,lo)+'.';}
    S.acc[h-1]+=(sec-elapsed(h))*1000;save();paint();render();
  }
  [].forEach.call(document.querySelectorAll('#sheet [data-d]'),function(b){b.onclick=function(){set(elapsed(h)+ +b.dataset.d);};});
  onClick('fGo',function(){
    var t=parseTime($('fSet').value);if(t!==null&&h===2)t-=HALF;
    if(t===null||t<0){$('fErr').textContent='Type a time such as '+shown(h,90)+'.';return;}
    set(t);
  });
  onClick('fDone',closeSheet);paint();
}

/* ================= message bar ================= */
var toastTimer;
function toast(msg,undo){
  $('toastMsg').textContent=msg;$('toast').hidden=false;
  $('toastBtn').hidden=!undo;$('toastBtn').onclick=function(){hideToast();undo();};
  clearTimeout(toastTimer);toastTimer=setTimeout(hideToast,6000);
}
function hideToast(){$('toast').hidden=true;}

/* ================= screens ================= */
function startersNow(){return S.players.map(function(p,i){return draft?draft[i]:p.start;});}
function countStarters(){
  var n=startersNow().filter(Boolean).length;
  if($('startCount'))$('startCount').textContent=n+' of '+ON_PITCH+' starters';
  if($('saveLineup'))$('saveLineup').hidden=!draft;
}

function chip(p,secs,cls){
  return '<div class="chip '+cls+'">'+esc(nameOf(p.id))+'<small>⏱ <span data-secs="'+p.id+'">'+mmss(secs[p.id])+'</span> played</small></div>';
}
function eventsHTML(){
  if(!S.events.length)return '<p class="note">No goals or substitutions yet.</p>';
  return ordered(S.events).map(function(e){
    return '<button class="ev" data-id="'+e.id+'"><span class="t">'+shown(e.half,e.t)+'<small>'+halfLabel(e.half)+'</small></span><span>'+esc(evText(e))+'</span><span class="e">Edit</span></button>';
  }).join('');
}

/* ---------- full-time report ---------- */
function reportData(){
  var r=now_(),sc=score();
  var goals=ordered(S.events).filter(function(e){return e.type==='goal';});
  var subs=ordered(S.events).filter(function(e){return e.type==='sub';});
  var mins=S.players.filter(function(p){return p.start||p.name.trim();}).map(function(p){
    return {name:nameOf(p.id),start:p.start,secs:r.secs[p.id],mins:Math.round(r.secs[p.id]/60)};
  });
  var sum=mins.reduce(function(a,m){return a+m.secs;},0);
  return {score:sc,goals:goals,subs:subs,mins:mins,sum:sum,total:r.total};
}
function niceDate(){var d=new Date(S.date+'T12:00');return isNaN(d)?S.date:d.toLocaleDateString('en-GB',{weekday:'short',day:'numeric',month:'long',year:'numeric'});}
function subLine(e){return 'Off: '+(e.off?nameOf(e.off):'—')+' | On: '+(e.on?nameOf(e.on):'—');}
function goalLine(e){return (e.team==='us'?teamName():oppName())+(e.team==='us'?' – '+(e.scorer||'scorer not recorded'):'');}

/* ================= drawing the page ================= */
function header(){
  var sc=score(),h=curHalf(),p=S.phase;
  $('usName').textContent=teamName();$('themName').textContent=oppName();
  $('scoreTxt').textContent=sc[0]+' – '+sc[1];
  var stopped=(p==='h1'||p==='h2')&&!running();
  var label={pre:'NOT STARTED',h1:'1ST HALF',ht:'HALF TIME',h2:'2ND HALF',ft:'FULL TIME'}[p];
  var e=elapsed(h);
  if((p==='h1'||p==='h2')&&e>HALF)label+=' +'+mmss(e-HALF);
  if(stopped)label+=' ⏸ PAUSED';
  $('half').textContent=label;
  $('half').className=running()?'run':stopped?'paused':'';
  $('clock').textContent=p==='pre'?'00:00':shown(h,e);
  $('clock').className=stopped?'paused':'';
}
var lastSetupDrawn=false;
function render(force){
  header();
  [].forEach.call(document.querySelectorAll('#tabs button'),function(b){b.classList.toggle('on',b.dataset.tab===tab);});
  /* don't redraw Setup while someone may be typing in it */
    if(tab==='setup'){
    if(force||!lastSetupDrawn){$('main').innerHTML=setupHTML();wireSetup();lastSetupDrawn=true;}
    return;
  }
  lastSetupDrawn=false;
  if(tab==='match'){$('main').innerHTML=matchHTML();wireMatch();}
  else if(tab==='report'){$('main').innerHTML=reportHTML();wireReport();}
  else if(tab==='fixtures'){$('main').innerHTML=fixturesHTML();wireFixtures();}
  else if(tab==='records'){$('main').innerHTML=recordsHTML();wireRecords();}
  else{$('main').innerHTML=clubHTML();wireClub();}
}
function go(t){tab=t;draft=null;hideToast();render(true);scrollTop_();}
/* four times a second: only update the changing numbers, so buttons never jump */

/* ================= scrolling ================= */
function scrollTop_(){window.scrollTo(0,0);}
function getY(){return window.scrollY;}
function setY(y){window.scrollTo(0,y);}

/* ================= club data: squad, referees, fixtures, past results =================
   Kept separately from the match in progress, so "New match" never touches it. */
var CLUBKEY='matchday-club-v1', C, BENCH=5;
function emptyClub(){return {v:1,squad:[],refs:[],fixtures:[],results:[],teams:[],training:[],charges:[],remind:8,next:1,home:{},seasons:[],season:''};}
function uid(){return 'x'+Date.now().toString(36)+(C.next++);}
function loadClub(){
  try{var d=JSON.parse(localStorage.getItem(CLUBKEY));if(d&&d.v===1){C=d;ensureClub();return;}}catch(e){}
  C=emptyClub();
}
function saveClub(){
  try{localStorage.setItem(CLUBKEY,JSON.stringify(C));}catch(e){canSave=false;$('nosave').hidden=false;}
  syncSoon();
}
function byId(list,id){return list.filter(function(x){return x.id===id;})[0];}
function byDate(a,b){return (a.date+(a.ko||'')).localeCompare(b.date+(b.ko||''));}
function shortDate(s){var d=new Date(s+'T12:00');return isNaN(d)?s:d.toLocaleDateString('en-GB',{weekday:'short',day:'numeric',month:'short',year:'numeric'});}
function isoDate(d){return d.getFullYear()+'-'+pad(d.getMonth()+1)+'-'+pad(d.getDate());}
function refName(id){var r=byId(C.refs,id);return r?r.name:'';}

/* When a match reaches full time it is copied into the records (and removed again if re-opened). */

/* ---------- picking the match squad from the club squad ---------- */
function slotFor(sid){return S.players.filter(function(p){return p.sq===sid;})[0];}
function picked(start){return S.players.filter(function(p){return p.sq&&p.start===start;}).length;}
function seasonStats(since){
  var s={};
  C.results.forEach(function(m){
    if(m.date<since||!inSeason(m.date))return;
    function of(n){return s[n]||(s[n]={games:0,secs:0,goals:0});}
    m.mins.forEach(function(x){var o=of(x.name);o.games++;o.secs+=x.secs;});
    m.scorers.forEach(function(n){if(n)of(n).goals++;});
  });
  return s;
}
function season(){return byId(C.seasons,C.season)||null;}
function seasonStart(){var q=season();if(q)return q.start;var d=new Date();return (d.getMonth()>=7?d.getFullYear():d.getFullYear()-1)+'-08-01';}
function inSeason(date){var q=season();return q?date>=q.start&&date<=q.end:date>=seasonStart();}

/* ---------- opponents ---------- */
function findTeam(name){var n=String(name||'').trim().toLowerCase();return C.teams.filter(function(t){return t.name.toLowerCase()===n;})[0];}
/* Adds a club once only (capital letters ignored), and remembers its ground if we didn't have it. */
function addTeam(name,ground){
  name=String(name||'').trim();if(!name)return null;
  var t=findTeam(name);
  if(!t){t={id:uid(),name:name,venue:ground||''};C.teams.push(t);}
  else if(ground&&!t.venue)t.venue=ground;
  return t;
}
function groundOf(name){var t=findTeam(name);return t?t.venue:'';}
function teamOptions(cur){
  var list=C.teams.map(function(t){return t.name;});
  if(cur&&!findTeam(cur))list.push(cur);
  list.sort(function(a,b){return a.localeCompare(b);});
  return '<option value="">Choose a club…</option>'+list.map(function(n){
    return '<option value="'+esc(n)+'"'+(n===cur?' selected':'')+'>'+esc(n)+'</option>';}).join('')+
    '<option value="+new">+ Add a new club…</option>';
}
function editTeam(id,after){
  var t=byId(C.teams,id)||{name:'',venue:''};
  sheet('<h2>'+(id?'Edit':'New')+' club</h2><label for="tName">Club name</label><input id="tName" maxlength="40" autocapitalize="words" value="'+esc(t.name)+'">'+
    '<label for="tGround">Their ground: address or postcode (optional)</label><input id="tGround" maxlength="100" value="'+esc(t.venue)+'">'+
    '<p id="tErr" class="note" style="color:var(--red)"></p><div class="row"><button id="tCancel">Cancel</button><button id="tSave" class="green">Save club</button></div>'+
    (id?'<button id="tDel" class="red wide">Remove from list</button>':''));
  onClick('tCancel',function(){closeSheet();if(after)after(null);});
  onClick('tSave',function(){
    var name=$('tName').value.trim(),ground=$('tGround').value.trim(),same=findTeam(name);
    if(!name){$('tErr').textContent='Type the club name.';return;}
    if(same&&same.id!==id){$('tErr').textContent=same.name+' is already in your list.';return;}
    var old=byId(C.teams,id);
    if(old){
      C.fixtures.concat(C.results).forEach(function(m){if(m.opp===old.name)m.opp=name;});
      if(S.opp===old.name){S.opp=name;}
      old.name=name;old.venue=ground;
    }else addTeam(name,ground);
    saveClub();save();closeSheet();if(after)after(name);else render(true);
  });
  if(id)onClick('tDel',function(){confirmSheet('Remove this club?',t.name+'. Fixtures and past results are kept.','Remove',function(){
    C.teams=C.teams.filter(function(x){return x.id!==id;});saveClub();render(true);});});
}
function teamsHTML(){
  var since=seasonStart();
  return '<section class="card"><h2>Opponents this season ('+C.teams.length+')</h2>'+C.teams.slice().sort(function(a,b){return a.name.localeCompare(b.name);}).map(function(t){
      var played=C.results.filter(function(m){return m.opp===t.name&&m.date>=since;}).length,due=upcoming().filter(function(f){return f.opp===t.name;}).length;
      return '<button class="line tm" data-id="'+t.id+'"><span>'+esc(t.name)+'<small>'+esc(t.venue||'No ground saved')+'</small><small>Played '+played+' · to play '+due+'</small></span><b>Edit</b></button>';}).join('')+
    '<button id="tmAdd" class="blue wide">+ Add club</button></section>';
}

/* ---------- referees ---------- */
function refOptions(cur){
  return '<option value="">No referee yet</option>'+C.refs.map(function(r){
    return '<option value="'+r.id+'"'+(r.id===cur?' selected':'')+'>'+esc(r.name)+'</option>';}).join('')+
    '<option value="new">+ Add a new referee…</option>';
}
function refContact(id){
  var r=byId(C.refs,id);if(!r)return '';
  return '<p class="note">🟨 Ref: <b>'+esc(r.name)+'</b>'+(r.phone?' · <a href="tel:'+esc(r.phone.replace(/\s/g,''))+'">'+esc(r.phone)+'</a>':'')+
    (r.email?'<br>'+esc(r.email):'')+(r.notes?'<br>'+esc(r.notes):'')+'</p>';
}
/* Opens the referee form. "after" is told which referee was saved. */
function editRef(id,after){
  var r=byId(C.refs,id)||{name:'',phone:'',email:'',notes:''};
  sheet('<h2>'+(id?'Edit':'New')+' referee</h2>'+
    '<label for="rName">Name</label><input id="rName" maxlength="40" value="'+esc(r.name)+'">'+
    '<label for="rPhone">Phone (optional)</label><input id="rPhone" type="tel" maxlength="20" value="'+esc(r.phone)+'">'+
    '<label for="rEmail">Email (optional)</label><input id="rEmail" type="email" maxlength="60" value="'+esc(r.email)+'">'+
    '<label for="rNotes">Notes (optional)</label><input id="rNotes" maxlength="80" value="'+esc(r.notes)+'">'+
    '<p id="rErr" class="note" style="color:var(--red)"></p><div class="row"><button id="rCancel">Cancel</button><button id="rSave" class="green">Save referee</button></div>'+
    (id?'<button id="rDel" class="red wide">Delete referee</button>':''));
  onClick('rCancel',function(){closeSheet();if(after)after(null);});
  onClick('rSave',function(){
    var name=$('rName').value.trim();if(!name){$('rErr').textContent='Type a name.';return;}
    var n={id:id||uid(),name:name,phone:$('rPhone').value.trim(),email:$('rEmail').value.trim(),notes:$('rNotes').value.trim()};
    var old=byId(C.refs,id);if(old){C.refs[C.refs.indexOf(old)]=n;}else C.refs.push(n);
    saveClub();closeSheet();if(after)after(n.id);else render(true);
  });
  if(id)onClick('rDel',function(){confirmSheet('Delete referee?',r.name,'Delete',function(){C.refs=C.refs.filter(function(x){return x.id!==id;});saveClub();render(true);});});
}

/* ---------- fixtures ---------- */
function mapLinks(venue){
  var q=encodeURIComponent(venue);
  return '<div class="row"><a class="btn" target="_blank" rel="noopener" href="https://www.google.com/maps/dir/?api=1&destination='+q+'">📍 Google Maps</a>'+
    '<a class="btn" target="_blank" rel="noopener" href="https://waze.com/ul?q='+q+'&navigate=yes">🚗 Waze</a></div>';
}
function badge(ha){return ha?'<span class="badge '+ha+'">'+(ha==='H'?'HOME':'AWAY')+'</span>':'';}
function upcoming(){return C.fixtures.filter(function(f){return !f.played&&f.date>=today();}).sort(byDate);}
function fixturesHTML(){
  var up=upcoming(),old=C.fixtures.filter(function(f){return !f.played&&f.date<today();}).sort(byDate);
  return '<button id="fAdd" class="blue big wide">+ Add fixture</button><button id="fImport" class="wide">📂 Import file</button><input id="fFile" type="file" accept=".csv,.txt,text/csv,text/plain,text/comma-separated-values,application/vnd.ms-excel" hidden><button id="fSeason" class="wide">📅 Season, match days and paste fixtures</button><button id="fShareAll" class="wide">📤 Share all fixtures</button>'+
    '<p class="note">'+up.length+' coming up · '+up.filter(function(f){return f.ha==='H';}).length+' home, '+up.filter(function(f){return f.ha==='A';}).length+' away</p>'+
    up.map(fixtureCard).join('')+(old.length?'<h3>Date passed, no result recorded</h3>'+old.map(fixtureCard).join(''):'');
}
function lastHomeVenue(){
  if(C.home.ground)return C.home.ground;
  var h=C.fixtures.filter(function(f){return f.ha==='H'&&f.venue;});return h.length?h[h.length-1].venue:'';
}
function useFixture(id){
  var f=byId(C.fixtures,id);if(!f)return;
  if(!f.opp||!f.ha){editFixture(id);return;}
  if(S.phase==='h1'||S.phase==='ht'||S.phase==='h2'){toast('A match is in progress. Finish it first.');return;}
  if(S.phase==='ft')S=freshState(S);
  S.fixtureId=f.id;S.date=f.date;S.opp=f.opp;S.ha=f.ha;S.venue=f.venue;S.ko=f.ko;S.refId=f.refId;save();go('setup');
}
function each(sel,fn){[].forEach.call(document.querySelectorAll(sel),fn);}

/* ---------- past records ---------- */
function yearAgo(){var d=new Date();d.setFullYear(d.getFullYear()-1);return isoDate(d);}
function wireRecords(){
  each('.rec',function(b){b.onclick=function(){
    var m=byId(C.results,b.dataset.id);
    sheet('<h2>'+esc(m.opp)+' · '+m.us+' – '+m.them+'</h2><p class="note">'+esc(shortDate(m.date))+' '+badge(m.ha)+(m.ref?' · Ref: '+esc(m.ref):'')+'</p>'+
      '<h3>Our scorers</h3><p>'+(m.scorers.map(function(n){return esc(n||'not recorded');}).join(', ')||'None')+'</p><h3>Minutes</h3><table>'+
      m.mins.map(function(x){return '<tr><td>'+esc(x.name)+'</td><td class="num">'+Math.round(x.secs/60)+'</td></tr>';}).join('')+'</table>'+
      '<button id="vClose" class="wide green">Close</button><button id="vDel" class="wide" style="color:var(--red)">Delete this record</button>');
    onClick('vClose',closeSheet);
    onClick('vDel',function(){confirmSheet('Delete this record?','It cannot be undone.','Delete',function(){
      C.results=C.results.filter(function(x){return x.id!==m.id;});
      if(S.matchId===m.id){S.matchId=null;S.phase='pre';S=freshState(S);save();}
      saveClub();render(true);});});
  };});
}

/* ---------- club tab: squad and referees ---------- */

/* =====================================================================
   Season tools: availability, fair play, planner, stats, training,
   subs money, tournament planner and backup.
   Several of these "wrap" an earlier function: keep the old one, add to it.
   ===================================================================== */
function ensureClub(){C.home=C.home||{};C.seasons=C.seasons||[];C.season=C.season||'';C.teams=C.teams||[];C.training=C.training||[];C.charges=C.charges||[];C.remind=C.remind===undefined?8:C.remind;}
function fx(){return byId(C.fixtures,S.fixtureId);}
function sq(sid){return byId(C.squad,sid);}
function active(){return C.squad.filter(function(q){return !q.retired;});}
function awayOn(q,date){return !!(q.from&&q.to&&date>=q.from&&date<=q.to);}
/* 'yes', 'maybe', 'no' or '' (no reply) */
function avail(f,q){if(f&&awayOn(q,f.date))return 'no';return (f&&f.avail&&f.avail[q.id])||'';}
function num(q){return q&&q.num?'#'+q.num+' ':'';}
function redrawKeep(){var y=getY();render(true);setY(y);}

/* ---------- availability ---------- */
function tally(f){
  var t={yes:0,maybe:0,no:0,none:0,gk:0};
  active().forEach(function(q){var a=avail(f,q);t[a||'none']++;if(q.gk&&a==='yes')t.gk++;});
  return t;
}
function availText(f){var t=tally(f);return '✓ '+t.yes+' · ? '+t.maybe+' · ✗ '+t.no+' · no reply '+t.none;}
function availMessage(f){
  return teamName()+': can your child play v '+f.opp+' ('+(f.ha==='H'?'home':'away')+') on '+shortDate(f.date)+', kick-off '+(f.ko||'TBC')+(f.venue?', at '+f.venue:'')+'?\nPlease reply AVAILABLE, MAYBE or OUT. Thank you.';
}
function availSheet(id){
  var f=byId(C.fixtures,id),t=tally(f),keep=$('sheet').scrollTop;
  sheet('<h2>Who can play? v '+esc(f.opp)+'</h2><p id="avSum"><b>'+availText(f)+'</b></p>'+
    (t.gk?'':'<p class="card warn">No goalkeeper has said yes yet.</p>')+(t.yes<ON_PITCH?'<p class="note">You need '+(ON_PITCH-t.yes)+' more for a full 7.</p>':'')+
    active().map(function(q){var a=avail(f,q);
      return '<div class="av"><span><b>'+(q.gk?'🧤 ':'')+esc(q.name)+'</b>'+(awayOn(q,f.date)?'<small>away</small>':'')+'</span>'+
        [['yes','✓','green'],['maybe','?','amber'],['no','✗','red']].map(function(o){return '<button data-q="'+q.id+'" data-a="'+o[0]+'" class="'+(a===o[0]?o[2]:'')+'" aria-label="'+o[0]+'">'+o[1]+'</button>';}).join('')+'</div>';
    }).join('')+
    '<div class="row"><button id="avMsg" class="blue">Share with parents</button><button id="avDone" class="green">Done</button></div>');
  $('sheet').scrollTop=keep;openedAt=0;
  each('.av button',function(b){b.onclick=function(){
    f.avail=f.avail||{};var q=b.dataset.q;
    f.avail[q]=f.avail[q]===b.dataset.a?'':b.dataset.a;
    /* someone who is Out comes off the team sheet */
    var slot=slotFor(q);if(S.fixtureId===f.id&&S.phase==='pre'&&slot&&f.avail[q]==='no'){slot.sq=null;slot.name='';slot.start=false;save();}
    saveClub();var y=$('sheet').scrollTop;availSheet(id);$('sheet').scrollTop=y;
  };});
  onClick('avMsg',function(){copyText(availMessage(f),'Message for parents');});
  onClick('avDone',function(){closeSheet();redrawKeep();});
}

/* ---------- fixtures: competition, notes, calendar ---------- */
function calendarLink(f){
  var d=f.date.replace(/-/g,''),dates;
  if(f.ko){var a=new Date(f.date+'T'+f.ko),b=new Date(a.getTime()+75*60000),st=function(x){return x.getFullYear()+pad(x.getMonth()+1)+pad(x.getDate())+'T'+pad(x.getHours())+pad(x.getMinutes())+'00';};dates=st(a)+'/'+st(b);}
  else{var n=new Date(f.date+'T12:00');n.setDate(n.getDate()+1);dates=d+'/'+isoDate(n).replace(/-/g,'');}
  return 'https://calendar.google.com/calendar/render?action=TEMPLATE&ctz=Europe/London&text='+encodeURIComponent(teamName()+' v '+f.opp)+'&dates='+dates+'&location='+encodeURIComponent(f.venue||'');
}

/* ---------- fair play ---------- */
var FULL=HALF*2,HALFSHARE=HALF;          // a fair share is at least half the match
function timeLeft(){
  if(S.phase==='pre')return FULL;
  if(S.phase==='h1')return Math.max(0,HALF-elapsed(1))+HALF;
  if(S.phase==='ht')return HALF;
  if(S.phase==='h2')return Math.max(0,HALF-elapsed(2));
  return 0;
}
function isGk(p){var q=sq(p.sq);return !!(q&&q.gk);}
function inSquad(){return S.players.filter(function(p){return p.start||p.name.trim();});}
function suggestion(){
  var r=now_(),bench=inSquad().filter(function(p){return !r.on[p.id];}),on=inSquad().filter(function(p){return r.on[p.id];});
  if(!bench.length)return null;
  bench.sort(function(a,b){return isGk(a)-isGk(b)||r.secs[a.id]-r.secs[b.id];});
  var inn=bench[0];
  on=on.filter(function(p){return isGk(p)===isGk(inn);}).concat(on.filter(function(p){return isGk(p)!==isGk(inn);}));
  var same=on.filter(function(p){return isGk(p)===isGk(inn);});
  var pool=same.length?same:on;
  pool.sort(function(a,b){return r.secs[b.id]-r.secs[a.id];});
  return pool.length?{off:pool[0].id,on:inn.id}:null;
}
function absNow(){return S.phase==='h1'?elapsed(1):S.phase==='ht'?HALF:HALF+elapsed(2);}
function nextPlanned(){
  var r=now_();
  return (S.plan||[]).filter(function(x){return r.on[x.off]&&!r.on[x.on];})[0];
}
function fairHTML(){
  var p=S.phase;if(p!=='h1'&&p!=='h2'&&p!=='ht')return '';
  var r=now_(),left=timeLeft(),out='';
  inSquad().forEach(function(x){
    if(r.on[x.id])return;
    var need=HALFSHARE-r.secs[x.id];
    if(need<=0)return;
    if(need>left)out+='<p>🔴 '+esc(nameOf(x.id))+' can no longer reach half the match.</p>';
    else if(left-need<=300)out+='<p>⚠ '+esc(nameOf(x.id))+' needs to be on within '+Math.ceil((left-need)/60)+' min to get half the match.</p>';
  });
  var plan=nextPlanned();
  if(plan){
    var due=plan.at-absNow();
    out+='<p>📋 Plan: '+esc(nameOf(plan.off))+' off, '+esc(nameOf(plan.on))+' on '+(due>59?'in '+Math.ceil(due/60)+' min':'<b>now</b>')+'.</p>';
  }else if(C.remind){
    var last=S.events.reduce(function(m,e){return e.type==='sub'?Math.max(m,e.half===1?e.t:elapsed(1)+e.t):m;},0);
    var since=(p==='h1'?elapsed(1):elapsed(1)+elapsed(2))-last;
    if(since>=C.remind*60&&suggestion())out+='<p>⏰ No changes for '+Math.floor(since/60)+' min.</p>';
  }
  if(suggestion())out+='<button id="suggest" class="wide">💡 Suggest a fair substitution</button>';
  return out?'<div class="card warn">'+out+'</div>':'';
}
function drawFair(){
  var box=$('fair');if(!box)return;
  var h=fairHTML();if(h===box._h)return;
  box._h=h;box.innerHTML=h;
  if($('suggest'))$('suggest').onclick=function(){
    var plan=nextPlanned(),s=plan&&plan.at-absNow()<60?plan:suggestion();
    subSheet(s.off,s.on);
    each('.pick',function(b){var n=+b.dataset.n;if((b.dataset.side==='off'&&n===s.off)||(b.dataset.side==='on'&&n===s.on)){openedAt=0;b.click();}});
  };
}

/* ---------- rotation planner: share the time out before kick-off ---------- */
function makePlan(blocks){
  var picks=S.players.filter(function(p){return p.sq||p.name.trim();});
  var starters=picks.filter(function(p){return p.start;}),gk=starters.filter(isGk)[0];
  var field=picks.filter(function(p){return !gk||p.id!==gk.id;}),slots=ON_PITCH-(gk?1:0);
  var len=FULL/blocks,time={},on={},plan=[];
  starters.forEach(function(p){on[p.id]=true;});
  field.forEach(function(p){time[p.id]=on[p.id]?len:0;});
  for(var b=1;b<blocks;b++){
    var next=field.slice().sort(function(a,c){return time[a.id]-time[c.id]||(on[c.id]?1:0)-(on[a.id]?1:0)||a.id-c.id;}).slice(0,slots);
    var want={};next.forEach(function(p){want[p.id]=true;time[p.id]+=len;});
    var offs=field.filter(function(p){return on[p.id]&&!want[p.id];}),ons=next.filter(function(p){return !on[p.id];});
    offs.forEach(function(p,i){plan.push({at:Math.round(b*len),off:p.id,on:ons[i].id});delete on[p.id];on[ons[i].id]=true;});
  }
  return {plan:plan,time:time,gk:gk};
}
function planHTML(){
  if(S.phase!=='pre')return '';
  var n=S.players.filter(function(p){return p.sq||p.name.trim();}).length;
  var h='<section class="card"><h2>Rotation planner</h2>';
  if(picked(true)!==ON_PITCH||n<=ON_PITCH)return h+'<p class="note">Pick 7 starters and at least 1 sub to plan equal playing time.</p></section>';
  h+='<label for="plBlocks">Make changes every</label><select id="plBlocks">'+[[4,'12½ min'],[6,'about 8 min'],[8,'about 6 min'],[10,'5 min']].map(function(o){return '<option value="'+o[0]+'"'+(o[0]===(S.blocks||6)?' selected':'')+'>'+o[1]+'</option>';}).join('')+'</select>'+
    '<button id="plMake" class="blue wide">'+(S.plan?'Redo the plan':'Make a plan')+'</button>';
  if(S.plan){
    var res=makePlan(S.blocks||6);
    h+='<table style="margin-top:8px">'+S.plan.map(function(x){return '<tr><td><b>'+mmss(x.at)+'</b></td><td>'+esc(nameOf(x.off))+' off → '+esc(nameOf(x.on))+' on</td></tr>';}).join('')+'</table>'+
      '<p class="note">Planned minutes: '+Object.keys(res.time).map(function(id){return esc(nameOf(+id))+' '+Math.round(res.time[id]/60);}).join(', ')+(res.gk?', '+esc(nameOf(res.gk.id))+' (keeper) 50':'')+'.</p><button id="plClear" class="wide">Clear plan</button>';
  }
  return h+'</section>';
}

/* ---------- line-up on the pitch ---------- */
var SHAPES={'2-3-1':[[50,86],[28,66],[72,66],[18,42],[50,45],[82,42],[50,16]],
  '3-2-1':[[50,86],[18,64],[50,68],[82,64],[30,42],[70,42],[50,16]],
  '2-2-2':[[50,86],[28,66],[72,66],[28,42],[72,42],[30,16],[70,16]]};
var swapFrom=null;
function order(){
  var starters=S.players.filter(function(p){return p.start&&(p.sq||p.name.trim());});
  var ids=starters.map(function(p){return p.id;});
  var pos=(S.pos||[]).slice();
  if(pos.length!==7||ids.some(function(i){return pos.indexOf(i)<0;})){
    /* keeper goes in goal, everyone else keeps their place where possible */
    var keep=pos.map(function(i){return ids.indexOf(i)>=0?i:null;});
    var rest=starters.slice().sort(function(a,b){return isGk(b)-isGk(a);}).map(function(p){return p.id;}).filter(function(i){return keep.indexOf(i)<0;});
    pos=[0,1,2,3,4,5,6].map(function(k){return keep[k]||rest.shift()||null;});
  }
  return pos;
}
function pitchHTML(){
  if(S.phase!=='pre'||!picked(true))return '';
  var shape=S.shape||'2-3-1',pos=order();
  return '<section class="card"><h2>Line-up</h2><select id="shape" aria-label="Formation">'+Object.keys(SHAPES).map(function(k){return '<option'+(k===shape?' selected':'')+'>'+k+'</option>';}).join('')+'</select>'+
    '<div class="pitch">'+SHAPES[shape].map(function(xy,k){var id=pos[k],p=id&&S.players[id-1];
      return '<button data-k="'+k+'" class="'+(swapFrom===k?'amber':'')+'" style="left:'+xy[0]+'%;top:'+xy[1]+'%">'+(p?esc(num(sq(p.sq))+nameOf(id)):'—')+'</button>';}).join('')+
    '</div><p class="note">Tap one player then another to swap places. Goalkeeper at the bottom.</p></section>';
}
/* any change to the team sheet makes an old plan wrong */

/* ---------- match day extras: assists, saves, cards ---------- */
function goalUs(){
  var at=stamp(),r=now_(),on=S.players.filter(function(p){return r.on[p.id];});
  sheet('<h2>⚽ Goal for us at '+shown(at.half,at.t)+'</h2><label for="gAssist">Assist (optional, choose first)</label><select id="gAssist"><option value="">No assist</option>'+on.map(function(p){return '<option>'+esc(nameOf(p.id))+'</option>';}).join('')+'</select>'+
    '<p style="margin-top:8px">Tap the scorer to save.</p><div class="names" style="margin-top:8px">'+on.map(function(p){return '<button class="scorer" data-n="'+p.id+'">'+esc(nameOf(p.id))+'</button>';}).join('')+'</div>'+
    '<button id="gNone" class="green big wide">Save without a scorer</button><label for="gOther">Or type a name (e.g. own goal)</label><input id="gOther" maxlength="30" autocomplete="off">'+
    '<div class="row"><button id="gCancel">Cancel</button><button id="gSave" class="blue">Save typed name</button></div>');
  function done(scorer){var a=$('gAssist').value;closeSheet();addEvent({type:'goal',team:'us',scorer:scorer,assist:a===scorer?'':a,half:at.half,t:at.t});}
  each('.scorer',function(b){b.onclick=function(){done(nameOf(+b.dataset.n));};});
  onClick('gNone',function(){done('');});onClick('gSave',function(){done($('gOther').value.trim());});onClick('gCancel',closeSheet);
}
function whoSheet(title,types){
  var at=stamp(),r=now_();
  var on=inSquad().filter(function(p){return r.on[p.id];}).sort(function(a,b){return isGk(b)-isGk(a);});
  sheet('<h2>'+title+' at '+shown(at.half,at.t)+'</h2>'+types.map(function(t){
      return '<h3>'+t[1]+'</h3><div class="names">'+on.map(function(p){return '<button data-t="'+t[0]+'" data-n="'+p.id+'">'+(isGk(p)?'🧤 ':'')+esc(nameOf(p.id))+'</button>';}).join('')+'</div>';}).join('')+
    '<button id="wCancel" class="wide">Cancel</button>');
  each('#sheet [data-t]',function(b){b.onclick=function(){closeSheet();addEvent({type:b.dataset.t,who:+b.dataset.n,half:at.half,t:at.t});};});
  onClick('wCancel',closeSheet);
}

/* ---------- full time: awards, report and records ---------- */
function extras(){
  var ev=ordered(S.events);
  function names(type){return ev.filter(function(e){return e.type===type;}).map(function(e){return nameOf(e.who);});}
  var r=now_();
  return {assists:ev.filter(function(e){return e.type==='goal'&&e.assist;}).map(function(e){return e.assist;}),saves:names('save'),
    yellows:names('yellow'),reds:names('red'),potm:S.potm||'',gkm:S.gkm||'',
    keepers:S.players.filter(function(p){return isGk(p)&&r.secs[p.id]>0;}).map(function(p){return nameOf(p.id);})};
}

/* ---------- season stats ---------- */
function attendance(sid){
  var done=C.training.filter(function(s){return s.date<=today()&&Object.keys(s.att||{}).some(function(k){return s.att[k];});});
  return done.length?Math.round(100*done.filter(function(s){return s.att[sid];}).length/done.length)+'%':'–';
}

/* ---------- squad: shirt number and holidays ---------- */

/* ---------- "More" menu ---------- */

/* ---------- ticking people off (training and money) ---------- */
function ticks(title,store,yes,footer,after){
  var y=$('ov').hidden?0:$('sheet').scrollTop;
  var list=active(),n=list.filter(function(q){return store[q.id];}).length;
  sheet('<h2>'+title+'</h2><p><b>'+n+' of '+list.length+' '+yes+'</b></p><div class="names">'+list.map(function(q){return '<button data-q="'+q.id+'" class="'+(store[q.id]?'green':'')+'">'+(store[q.id]?'✓ ':'')+esc(q.name)+'</button>';}).join('')+'</div>'+footer+'<div class="row"><button id="kDel" style="color:var(--red)">Delete</button><button id="kDone" class="blue">Done</button></div>');
  $('sheet').scrollTop=y;openedAt=0;
  each('#sheet [data-q]',function(b){b.onclick=function(){store[b.dataset.q]=!store[b.dataset.q];saveClub();ticks(title,store,yes,footer,after);};});
  onClick('kDone',function(){closeSheet();redrawKeep();});
  after();
}
function trainingHTML(){
  var list=C.training.slice().sort(function(a,b){return a.date.localeCompare(b.date);});
  var up=list.filter(function(s){return s.date>=today();}),past=list.filter(function(s){return s.date<today();}).reverse().slice(0,8);
  function row(s){return '<button class="line tr" data-id="'+s.id+'"><span>'+esc(shortDate(s.date))+' '+esc(s.time||'')+'<small>'+C.squad.filter(function(q){return (s.att||{})[q.id];}).length+' ticked</small></span><b>Register</b></button>';}
  return '<section class="card"><h2>Add training</h2><div class="row"><div><label for="tDate">Date</label><input id="tDate" type="date" value="'+today()+'"></div><div><label for="tTime">Time</label><input id="tTime" type="time" value="18:00"></div></div>'+
    '<label for="tRep">Repeat weekly</label><select id="tRep"><option value="1">Just once</option><option value="4">4 weeks</option><option value="10">10 weeks</option><option value="20">20 weeks</option></select><button id="tAdd" class="blue wide">Add</button></section>'+
    '<section class="card"><h2>Coming up</h2>'+(up.map(row).join('')||'<p class="note">Nothing booked.</p>')+(past.length?'<h3>Recent</h3>'+past.map(row).join(''):'')+'</section>';
}
function wireTraining(){
  onClick('tAdd',function(){
    var d=$('tDate').value;if(!d){toast('Choose a date.');return;}
    for(var i=0;i<+$('tRep').value;i++){var x=new Date(d+'T12:00');x.setDate(x.getDate()+7*i);C.training.push({id:uid(),date:isoDate(x),time:$('tTime').value,att:{}});}
    saveClub();redrawKeep();toast('Training added');
  });
  each('.tr',function(b){b.onclick=function(){
    var s=byId(C.training,b.dataset.id);s.att=s.att||{};
    ticks('Register · '+esc(shortDate(s.date)),s.att,'here','',function(){onClick('kDel',function(){confirmSheet('Delete this session?',shortDate(s.date),'Delete',function(){C.training=C.training.filter(function(x){return x!==s;});saveClub();render(true);});});});
  };});
}
function moneyHTML(){
  return '<p class="note">A record only. The app never takes or moves money.</p><section class="card"><h2>New charge</h2><label for="cTitle">What for</label><input id="cTitle" maxlength="40" placeholder="January subs">'+
    '<div class="row"><div><label for="cAmt">£ each</label><input id="cAmt" inputmode="decimal"></div><div><label for="cDue">Due by</label><input id="cDue" type="date"></div></div><button id="cAdd" class="blue wide">Add charge</button></section>'+
    '<section class="card"><h2>Charges</h2>'+(C.charges.map(function(c){var p=C.squad.filter(function(q){return c.paid[q.id];}).length;
      return '<button class="line ch" data-id="'+c.id+'"><span>'+esc(c.title)+' · £'+c.amount.toFixed(2)+'<small>'+p+' paid, '+(active().filter(function(q){return !c.paid[q.id];}).length)+' to pay · £'+(p*c.amount).toFixed(2)+' in'+(c.due&&c.due<today()&&active().some(function(q){return !c.paid[q.id];})?' · OVERDUE':'')+'</small></span><b>Open</b></button>';}).join('')||'<p class="note">None yet.</p>')+'</section>';
}
function wireMoney(){
  onClick('cAdd',function(){
    var t=$('cTitle').value.trim(),a=parseFloat($('cAmt').value);
    if(!t||!(a>0)){toast('Add a title and an amount.');return;}
    C.charges.unshift({id:uid(),title:t,amount:a,due:$('cDue').value,paid:{}});saveClub();redrawKeep();
  });
  each('.ch',function(b){b.onclick=function(){
    var c=byId(C.charges,b.dataset.id);
    ticks(esc(c.title)+' · £'+c.amount.toFixed(2),c.paid,'paid','<button id="kMsg" class="wide">Send a reminder to parents</button>',function(){
      onClick('kMsg',function(){copyText(teamName()+': a friendly reminder that '+c.title+' (£'+c.amount.toFixed(2)+')'+(c.due?' is due by '+shortDate(c.due):' is due')+'. Thank you, and ignore this if you have paid.','Reminder');});
      onClick('kDel',function(){confirmSheet('Delete this charge?',c.title,'Delete',function(){C.charges=C.charges.filter(function(x){return x!==c;});saveClub();render(true);});});
    });
  };});
}

/* ---------- tournament planner: everyone plays everyone once ---------- */
function roundRobin(teams,pitches,mins,gap,start){
  var t=teams.slice();if(t.length%2)t.push(null);
  var rounds=[],n=t.length;
  for(var r=0;r<n-1;r++){
    var games=[];for(var i=0;i<n/2;i++){var a=t[i],b=t[n-1-i];if(a&&b)games.push([a,b]);}
    rounds.push(games);t.splice(1,0,t.pop());
  }
  var h=+start.split(':')[0],m=+start.split(':')[1],clock=h*60+m,out=[];
  rounds.forEach(function(games,ri){
    for(var i=0;i<games.length;i+=pitches){
      games.slice(i,i+pitches).forEach(function(g,p){out.push({time:pad(Math.floor(clock/60)%24)+':'+pad(clock%60),pitch:p+1,round:ri+1,a:g[0],b:g[1]});});
      clock+=mins+gap;
    }
  });
  return out;
}
var cup=null;
function cupHTML(){
  var v=cup||{teams:teamName()+'\n',pitches:2,mins:10,gap:3,start:'10:00'};
  var h='<section class="card"><h2>Tournament planner</h2><label for="uTeams">Teams, one per line (2 to 16)</label><textarea id="uTeams">'+esc(v.teams)+'</textarea>'+
    '<div class="row"><div><label for="uP">Pitches</label><input id="uP" inputmode="numeric" value="'+v.pitches+'"></div><div><label for="uS">First kick-off</label><input id="uS" type="time" value="'+v.start+'"></div>'+
    '<div><label for="uM">Game (min)</label><input id="uM" inputmode="numeric" value="'+v.mins+'"></div><div><label for="uG">Break (min)</label><input id="uG" inputmode="numeric" value="'+v.gap+'"></div></div><button id="uGo" class="blue wide">Make the schedule</button></section>';
  if(v.games)h+='<section class="card"><h2>'+v.games.length+' games</h2><table>'+v.games.map(function(g){return '<tr><td><b>'+g.time+'</b><br><small>Pitch '+g.pitch+'</small></td><td>'+esc(g.a)+' v '+esc(g.b)+'</td></tr>';}).join('')+'</table><button id="uCopy" class="wide">Copy for WhatsApp</button></section>';
  return h;
}
function wireCup(){
  onClick('uGo',function(){
    var names=$('uTeams').value.split('\n').map(function(x){return x.trim();}).filter(Boolean);
    var p=Math.min(8,Math.max(1,parseInt($('uP').value,10)||1)),m=parseInt($('uM').value,10)||10,g=Math.max(0,parseInt($('uG').value,10)||0),s=$('uS').value||'10:00';
    if(names.length<2||names.length>16){toast('Enter 2 to 16 teams.');return;}
    cup={teams:$('uTeams').value,pitches:p,mins:m,gap:g,start:s,games:roundRobin(names,p,m,g,s)};redrawKeep();
  });
  if($('uCopy'))onClick('uCopy',function(){copyText(cup.games.map(function(x){return x.time+' Pitch '+x.pitch+': '+x.a+' v '+x.b;}).join('\n'),'Schedule');});
}

/* ---------- backup ---------- */
function backupHTML(){
  return '<section class="card"><h2>Save a backup</h2><p class="note">Copies everything as text. Paste it into a note or an email to yourself. It contains children’s names, so keep it private.</p><button id="bCopy" class="green wide">Copy backup</button></section>'+
    '<section class="card"><h2>Restore</h2><p class="note">Paste a backup here. It replaces what is on this device.</p><textarea id="bText"></textarea><button id="bGo" class="red wide">Restore</button></section>';
}
function backupText(){return JSON.stringify({app:'matchday',club:C,match:S});}
function restore(text){
  var d;try{d=JSON.parse(text);}catch(e){return false;}
  if(!d||(d.app!=='matchday'&&d.app!=='pirates-matchday')||!d.club||!d.match||!Array.isArray(d.club.squad)||!Array.isArray(d.match.players))return false;
  C=d.club;S=d.match;ensureClub();if(sync.state){sync.state.base=null;syncKeep();}saveClub();save();return true;
}
function wireBackup(){
  onClick('bCopy',function(){copyOnly(backupText(),'Your backup');});
  onClick('bGo',function(){
    var t=$('bText').value;
    confirmSheet('Replace everything?','What is on this device now will be overwritten.','Restore',function(){toast(restore(t)?'Backup restored':'That does not look like a backup from this app.');render(true);});
  });
}

/* ---------- team sheet ---------- */
function choose(sid,start){
  var slot=slotFor(sid),q=byId(C.squad,sid);
  if(slot&&slot.start===start){slot.sq=null;slot.name='';slot.start=false;}
  else{
    if(!slot&&avail(fx(),q)==='no'){toast(q.name+' is marked Out for this match.');return;}
    if(picked(start)>=(start?ON_PITCH:BENCH)){toast(start?'You already have 7 starters.':'You already have 5 substitutes.');return;}
    if(!slot)slot=S.players.filter(function(p){return !p.sq&&!p.name.trim();})[0];
    if(!slot){toast('The match squad is full (12).');return;}
    slot.sq=sid;slot.name=q.name;slot.start=start;
  }
  S.plan=null;                      // the team changed, so any rotation plan is out of date
  save();redrawKeep();
}
function pickerHTML(){
  var stats=seasonStats(seasonStart()),f=fx();
  var rows=active().map(function(q){
    var slot=slotFor(q.id),st=slot?slot.start:null,o=stats[q.name]||{games:0,secs:0};
    var reply=f?{yes:'✓ Available · ',maybe:'? Maybe · ',no:'<b style="color:var(--red)">✗ Out</b> · ','':'No reply · '}[avail(f,q)]:'';
    return '<div class="pick3"><span><b>'+esc(num(q))+(q.gk?'🧤 ':'')+esc(q.name)+'</b><small>'+reply+o.games+' games · '+Math.round(o.secs/60)+' min this season</small></span>'+
      '<button data-sid="'+q.id+'" data-start="1" class="'+(st===true?'green':'')+'" aria-pressed="'+(st===true)+'">Start</button>'+
      '<button data-sid="'+q.id+'" data-start="0" class="'+(st===false?'blue':'')+'" aria-pressed="'+(st===false)+'">Sub</button></div>';
  }).join('');
  return (f?'<button id="setAvail" class="wide">👥 '+availText(f)+'</button>':'')+
    '<section class="card"><h2>Team sheet</h2><p><b id="startCount"></b> · <b>'+picked(false)+' of '+BENCH+' subs</b></p>'+
    (rows?rows+'<button id="clearSheet" class="wide">Clear team sheet</button>':'<p class="note">Add your players first.</p><button id="goSquad" class="blue wide">Add your squad</button>')+'</section>';
}
function setupHTML(){
  var started=S.phase!=='pre';
  var rows=started?S.players.map(function(p){
    var st=draft?draft[p.id-1]:p.start;
    return '<div class="prow"><span class="n">'+p.id+'</span>'+
      '<input class="pname'+(st?' s':'')+'" data-n="'+p.id+'" value="'+esc(p.name)+'" maxlength="30" autocomplete="off" autocapitalize="words" placeholder="'+(st?'Starter name':'Substitute name')+'" aria-label="Name of player '+p.id+'">'+
      '<button class="role '+(st?'green':'')+'" data-n="'+p.id+'" aria-pressed="'+st+'">'+(st?'★ START':'SUB')+'</button></div>';
  }).join(''):'';
  var next=upcoming()[0];
  return (!started&&(!C.home.name||!active().length||!season())?'<section class="card warn"><h2>Getting started</h2><p>1. Set up your club and home ground.<br>2. Add your players.<br>3. Create your season and match days.<br>4. Back here, pick your 7 and subs.</p><button id="goStart" class="blue wide">'+(!C.home.name?'Set up your club':!active().length?'Add your players':'Create your season')+'</button></section>':'')+
    (!started&&next&&!S.fixtureId?'<section class="card"><h2>Next fixture</h2><p>'+badge(next.ha)+' '+esc(shortDate(next.date))+(next.opp?' v <b>'+esc(next.opp)+'</b>':' · opponent not set')+'</p><button id="useNext" data-id="'+next.id+'" class="green wide">'+(next.opp?'Use this fixture':'Add the opponent')+'</button></section>':'')+
    '<section class="card"><h2>Match</h2>'+
    '<label for="mDate">Date</label><input type="date" id="mDate" value="'+esc(S.date)+'">'+
        '<label for="mOpp">Opponent</label><select id="mOpp">'+teamOptions(S.opp)+'</select>'+
    '<label for="mHa">Home or away</label><select id="mHa"><option value="">Choose…</option><option value="H"'+(S.ha==='H'?' selected':'')+'>Home</option><option value="A"'+(S.ha==='A'?' selected':'')+'>Away</option></select>'+
    '<label for="mVenue">Ground address or postcode</label><input id="mVenue" value="'+esc(S.venue)+'" maxlength="100">'+
    (S.ha==='A'&&S.venue?mapLinks(S.venue):'')+
    '<label for="mRef">Referee</label><select id="mRef">'+refOptions(S.refId)+'</select>'+refContact(S.refId)+'</section>'+
    (started?'<section class="card"><h2>Line-up · <span id="startCount"></span></h2><p class="note">To correct the kick-off line-up, change START / SUB then press Save line-up. A late arrival can be typed into an empty row.</p>'+rows+
      '<button id="saveLineup" class="blue wide" hidden>Save line-up</button></section>'
      :pickerHTML()+pitchHTML()+planHTML()+'<button id="toMatch" class="green big wide">Ready → go to match</button>')+
    '<button id="newMatch" class="wide">New match (keeps team sheet)</button>'+
    '<button id="wipe" class="wide" style="color:var(--red)">Delete all saved data</button>';
}
function wireSetup(){
  $('mDate').oninput=function(){S.date=this.value;save();};
  function redraw(){save();redrawKeep();}
  function setOpp(name){
    if(S.ha==='A'&&(!S.venue||S.venue===groundOf(S.opp)))S.venue=groundOf(name);
    S.opp=name;redraw();
  }
  $('mOpp').onchange=function(){
    if(this.value==='+new'){editTeam(null,function(name){if(name)setOpp(name);else redraw();});return;}
    setOpp(this.value);
  };
  $('mHa').onchange=function(){
    S.ha=this.value;
    if(S.ha==='H'&&(!S.venue||S.venue===groundOf(S.opp)))S.venue=lastHomeVenue();
    if(S.ha==='A'&&(!S.venue||S.venue===lastHomeVenue()))S.venue=groundOf(S.opp);
    redraw();};
  $('mVenue').onchange=function(){S.venue=this.value.trim();redraw();};
  $('mRef').onchange=function(){
    if(this.value==='new'){editRef(null,function(id){if(id)S.refId=id;redraw();});return;}
    S.refId=this.value;redraw();
  };
  if($('useNext'))$('useNext').onclick=function(){useFixture(this.dataset.id);};
  if($('goStart'))$('goStart').onclick=function(){more=C.home.name&&active().length?'season':'club';go('club');};
  if($('goSquad'))$('goSquad').onclick=function(){more='club';go('club');};
  if($('setAvail'))$('setAvail').onclick=function(){availSheet(S.fixtureId);};
  each('.pick3 button',function(b){b.onclick=function(){choose(b.dataset.sid,b.dataset.start==='1');};});
  if($('clearSheet'))$('clearSheet').onclick=function(){S.players.forEach(function(p){p.sq=null;p.name='';p.start=false;});S.plan=null;redraw();};
  each('.pname',function(inp){inp.oninput=function(){S.players[inp.dataset.n-1].name=inp.value;save();};});
  each('.role',function(b){
    b.onclick=function(){
      var i=b.dataset.n-1,cur=startersNow();
      if(!cur[i]&&cur.filter(Boolean).length>=ON_PITCH){toast('You already have '+ON_PITCH+' starters. Make one a SUB first.');return;}
      cur[i]=!cur[i];draft=cur;redrawKeep();
    };
  });
  if($('saveLineup'))$('saveLineup').onclick=function(){
    if(draft.filter(Boolean).length!==ON_PITCH){toast('Choose exactly '+ON_PITCH+' starters.');return;}
    var test=S.players.map(function(p,i){return {id:p.id,name:p.name,start:draft[i],sq:p.sq};});
    var r=replay(test,S.events,elapsed(1),elapsed(2));
    if(r.error){toast("Can't save: "+r.error+'. Edit that substitution first.');return;}
    S.players=test;draft=null;save();render(true);toast('Line-up corrected');
  };
  if($('shape'))$('shape').onchange=function(){S.shape=this.value;redraw();};
  each('.pitch button',function(b){b.onclick=function(){
    var k=+b.dataset.k;
    if(swapFrom===null)swapFrom=k;
    else{var pos=order(),t=pos[k];pos[k]=pos[swapFrom];pos[swapFrom]=t;S.pos=pos;swapFrom=null;save();}
    redrawKeep();
  };});
  if($('plBlocks'))$('plBlocks').onchange=function(){S.blocks=+this.value;S.plan=null;redraw();};
  if($('plMake'))$('plMake').onclick=function(){S.blocks=+$('plBlocks').value;S.plan=makePlan(S.blocks).plan;redraw();};
  if($('plClear'))$('plClear').onclick=function(){S.plan=null;redraw();};
  if($('toMatch'))$('toMatch').onclick=function(){go('match');};
  $('newMatch').onclick=function(){
    confirmSheet('Start a new match?','Goals, substitutions and the clock are cleared. The team sheet stays. Finished matches are already in Stats.','New match',function(){
      S=freshState(S);draft=null;save();render(true);scrollTop_();
    });
  };
  $('wipe').onclick=function(){
    confirmSheet('Delete everything?','Removes the squad, referees, fixtures, records and match data from this device. This cannot be undone.','Delete all',function(){
      syncOff();C=emptyClub();saveClub();S=freshState();draft=null;save();render(true);scrollTop_();
    });
  };
  countStarters();
}

/* ---------- match screen ---------- */
function evText(e){
  if(e.type==='goal')return '⚽ Goal – '+(e.team==='us'?teamName()+(e.scorer?' ('+e.scorer+')':''):oppName())+(e.assist?' · assist '+e.assist:'');
  if(e.type==='save')return '🧤 Save – '+nameOf(e.who);
  if(e.type==='yellow'||e.type==='red')return (e.type==='red'?'🟥 Red card – ':'🟨 Yellow card – ')+nameOf(e.who);
  if(!e.off)return '🔁 ON: '+nameOf(e.on);
  if(!e.on)return '🔁 OFF: '+nameOf(e.off)+' (no replacement)';
  return '🔁 OFF: '+nameOf(e.off)+' → ON: '+nameOf(e.on);
}
function matchHTML(){
  var r=now_(),p=S.phase,html='',live=p==='h1'||p==='h2',named=inSquad();
  if(p==='pre')html+='<button id="kick" class="green big wide">▶ Kick off</button>';
  if(live){
    html+='<div class="row"><button id="gUs" class="green big">⚽ Goal<br>Us</button><button id="gThem" class="red big">⚽ Goal<br>Them</button></div>'+
      '<div class="row"><button id="saveBtn">🧤 Save</button><button id="cardBtn">🟨 Card</button></div>'+
      '<button id="sub" class="blue big wide">🔁 Substitution</button>'+
      '<div class="row"><button id="pause" class="big '+(running()?'amber':'green')+'">'+(running()?'⏸ Pause':'▶ Resume')+'</button>'+
      '<button id="end" class="navy big">'+(p==='h1'?'End 1st half':'Full time')+'</button></div>';
  }
  if(p==='ht')html+='<div class="card warn"><h2>Half time</h2>Make any changes now, then start the second half.</div>'+
    '<button id="second" class="green big wide">▶ Start 2nd half</button><button id="sub" class="blue big wide">🔁 Half-time substitution</button>';
  if(p==='ft')html+='<button id="seeReport" class="green big wide">See full-time report</button>';
  html+='<div id="fair"></div><section class="card"><h2>On the pitch ('+r.count+')</h2><div class="chips">'+
    named.filter(function(x){return r.on[x.id];}).map(function(x){return chip(x,r.secs,'');}).join('')+'</div>'+
    '<h3>Bench</h3><div class="chips">'+
    (named.filter(function(x){return !r.on[x.id];}).map(function(x){return chip(x,r.secs,'bench');}).join('')||'<p class="note">No substitutes.</p>')+'</div></section>'+
    '<section class="card"><h2>Match events</h2>'+eventsHTML()+
    (S.events.length?'<button id="undo" class="wide">↶ Undo latest event</button>':'')+'</section>';
  if(p!=='pre')html+='<div class="row"><button id="fix">⏱ Fix clock</button>'+(p==='ht'||p==='ft'?'<button id="reopen">Re-open half</button>':'<span></span>')+'</div>';
  return html;
}
function wireMatch(){
  var map={kick:kickOff,gUs:goalUs,gThem:goalThem,sub:function(){subSheet();},pause:pauseResume,end:endHalf,second:startSecond,
    saveBtn:function(){whoSheet('🧤 Save',[['save','Who saved it?']]);},
    cardBtn:function(){whoSheet('Card',[['yellow','🟨 Yellow'],['red','🟥 Red']]);},
    fix:fixClock,reopen:reopen,seeReport:function(){go('report');},
    undo:function(){var e=lastEvent();if(e)confirmSheet('Undo the latest event?',shown(e.half,e.t)+' · '+evText(e),'Undo it',function(){removeEvent(e.id);});}};
  Object.keys(map).forEach(function(id){if($(id))$(id).onclick=map[id];});
  each('.ev',function(b){b.onclick=function(){editEvent(+b.dataset.id);};});
  drawFair();
}
/* four times a second the clock is checked; the rest only changes once a second */
var lastSecond='';
function tick(){
  if(!S)return;
  header();
  var key=elapsed(1)+'/'+elapsed(2)+'/'+tab;
  if(key===lastSecond||!running()||tab!=='match')return;
  lastSecond=key;
  var r=now_();
  each('[data-secs]',function(el){el.textContent=mmss(r.secs[el.dataset.secs]);});
  drawFair();
}

/* ---------- report and records ---------- */
function syncRecord(){
  var i=-1;C.results.forEach(function(x,n){if(x.id===S.matchId)i=n;});
  var f=fx();
  if(S.phase!=='ft'){
    if(i>=0){C.results.splice(i,1);if(f)delete f.played;saveClub();}
    return;
  }
  var d=reportData(),x=extras();
  var rec={id:S.matchId,date:S.date,opp:oppName(),ha:S.ha,venue:S.venue,us:d.score[0],them:d.score[1],ref:refName(S.refId),
    scorers:d.goals.filter(function(e){return e.team==='us';}).map(function(e){return e.scorer;}),
    mins:d.mins.filter(function(m){return m.secs>0;}).map(function(m){return {name:m.name,secs:m.secs};})};
  Object.keys(x).forEach(function(k){rec[k]=x[k];});
  if(i>=0)C.results[i]=rec;else C.results.push(rec);
  if(f)f.played=S.matchId;
  saveClub();
}
function reportText(){
  var d=reportData(),x=extras(),L=[];
  if(young()){
    L.push(teamName()+' – '+niceDate(),'','MINUTES PLAYED');
    d.mins.forEach(function(m){L.push(m.name+': '+m.mins+' min');});
    L.push('','Score and scorers are left out: FA rules say results for Under 11s and younger are not published.');
    return L.join('\n');
  }
  L.push((S.phase==='ft'?'FULL TIME':'MATCH SO FAR')+' – '+niceDate());
  L.push(teamName()+' '+d.score[0]+' – '+d.score[1]+' '+oppName());
  L.push((S.ha==='A'?'Away':S.ha==='H'?'Home':'')+(refName(S.refId)?' · Referee: '+refName(S.refId):''),'');
  L.push('GOALS');d.goals.forEach(function(e){L.push(shown(e.half,e.t)+' ('+halfLabel(e.half)+') '+goalLine(e));});
  if(!d.goals.length)L.push('None');
  L.push('','SUBSTITUTIONS');d.subs.forEach(function(e){L.push(shown(e.half,e.t)+' ('+halfLabel(e.half)+') '+subLine(e));});
  if(!d.subs.length)L.push('None');
  L.push('','MINUTES PLAYED');d.mins.forEach(function(m){L.push(m.name+': '+m.mins+' min ('+mmss(m.secs)+')');});
  L.push('','Match length '+mmss(d.total)+'. Minutes are rounded to the nearest minute.');
  if(x.assists.length)L.push('Assists: '+x.assists.join(', '));
  if(x.potm)L.push('Player of the Match: '+x.potm);
  if(x.gkm)L.push('Goalkeeper of the Match: '+x.gkm);
  return L.join('\n');
}
function reportHTML(){
  var d=reportData(),x=extras();
  function list(items,line){
    if(!items.length)return '<p class="note">None</p>';
    return '<table>'+items.map(function(e){return '<tr><td><b>'+shown(e.half,e.t)+'</b><br><small>'+halfLabel(e.half)+'</small></td><td>'+esc(line(e))+'</td></tr>';}).join('')+'</table>';
  }
  function sel(id,label,cur){return '<label for="'+id+'">'+label+'</label><select id="'+id+'"><option value="">Not chosen</option>'+d.mins.filter(function(m){return m.secs>0;}).map(function(m){return '<option'+(m.name===cur?' selected':'')+'>'+esc(m.name)+'</option>';}).join('')+'</select>';}
  var extra=[['Assists',x.assists],['Saves',x.saves],['Yellow cards',x.yellows],['Red cards',x.reds]].map(function(o){return o[1].length?'<p><b>'+o[0]+':</b> '+o[1].map(esc).join(', ')+'</p>':'';}).join('');
  return '<section class="card" style="text-align:center"><h2>'+(S.phase==='ft'?'Full-time report':'Report so far (not full time)')+'</h2><p>'+esc(niceDate())+'</p>'+
    '<p class="note">'+badge(S.ha)+(refName(S.refId)?' Referee: '+esc(refName(S.refId)):'')+'</p><p style="font-size:24px;font-weight:800;margin-top:6px">'+esc(teamName())+' '+d.score[0]+' – '+d.score[1]+' '+esc(oppName())+'</p></section>'+
    '<section class="card"><h2>Goals</h2>'+list(d.goals,goalLine)+'</section>'+
    '<section class="card"><h2>Substitutions</h2>'+list(d.subs,subLine)+'</section>'+
    '<section class="card"><h2>Minutes played</h2><table><tr><th>Player</th><th class="num">Minutes</th><th class="num">Exact</th></tr>'+
    d.mins.map(function(m){return '<tr><td>'+esc(m.name)+(m.start?' ★':'')+'</td><td class="num"><b>'+m.mins+'</b></td><td class="num">'+mmss(m.secs)+'</td></tr>';}).join('')+
    '</table><p class="note">★ started. Match length '+mmss(d.total)+'. All players added together: '+mmss(d.sum)+'.</p>'+
    '<p class="note">Times are kept in whole seconds. “Minutes” rounds to the nearest minute (30 seconds or more rounds up), so rounded figures may not add up exactly.</p></section>'+
    '<section class="card"><h2>Awards and extras</h2>'+(S.phase==='ft'?sel('potm','⭐ Player of the Match',S.potm)+sel('gkm','🧤 Goalkeeper of the Match',S.gkm):'<p class="note">Choose awards after full time.</p>')+extra+'</section>'+
    (young()?'<p class="note">Under 11s and younger: the copied report has minutes only. The score and scorers stay on this device.</p>':'')+'<button id="copy" class="blue big wide">Share report</button>';
}
function wireReport(){
  $('copy').onclick=function(){copyText(reportText(),'Copy the report');};
  ['potm','gkm'].forEach(function(k){if($(k))$(k).onchange=function(){S[k]=this.value;save();};});
}
function recordsHTML(){
  var since=yearAgo(),q=season(),list=C.results.filter(function(m){return q?inSeason(m.date):m.date>=since;}).sort(byDate).reverse();
  if(!list.length)return '<section class="card"><h2>Stats and records'+(q?' · '+esc(q.name):'')+'</h2><p class="note">Finished matches appear here automatically at full time.</p></section>';
  var w=0,d=0,l=0,gf=0,ga=0,t=Object.create(null);
  function of(n){return t[n]||(t[n]={games:0,secs:0,goals:0,assists:0,potm:0,saves:0,clean:0,cards:0});}
  list.forEach(function(m){
    gf+=m.us;ga+=m.them;if(m.us>m.them)w++;else if(m.us<m.them)l++;else d++;
    m.mins.forEach(function(x){var o=of(x.name);o.games++;o.secs+=x.secs;});
    m.scorers.forEach(function(n){if(n)of(n).goals++;});(m.assists||[]).forEach(function(n){of(n).assists++;});
    if(m.potm)of(m.potm).potm++;(m.saves||[]).forEach(function(n){of(n).saves++;});
    if(m.them===0)(m.keepers||[]).forEach(function(n){of(n).clean++;});
    (m.yellows||[]).concat(m.reds||[]).forEach(function(n){of(n).cards++;});
  });
  var form=list.slice(0,5).reverse().map(function(m){var r=m.us>m.them?'W':m.us<m.them?'L':'D';return '<span class="form '+r+'">'+r+'</span>';}).join('');
  var names=Object.keys(t).filter(function(n){return t[n].games;}).sort(function(a,b){return t[b].secs-t[a].secs||a.localeCompare(b);});
  var boot=Object.keys(t).filter(function(n){return t[n].goals;}).sort(function(a,b){return t[b].goals-t[a].goals;}).slice(0,5);
  return '<section class="card"><h2>'+(q?'Season '+esc(q.name):'Past 12 months')+'</h2><table><tr><th>Played</th><th>Won</th><th>Drew</th><th>Lost</th><th>Goals</th></tr>'+
    '<tr><td>'+list.length+'</td><td>'+w+'</td><td>'+d+'</td><td>'+l+'</td><td>'+gf+'–'+ga+'</td></tr></table></section>'+
    '<section class="card"><h2>Form (last 5)</h2><p>'+form+'</p></section>'+
    (boot.length?'<section class="card"><h2>👟 Golden Boot</h2><table>'+boot.map(function(n,i){return '<tr><td>'+(i+1)+'. '+esc(n)+'</td><td class="num"><b>'+t[n].goals+'</b></td></tr>';}).join('')+'</table></section>':'')+
    '<section class="card"><h2>Players</h2><table><tr><th>Name</th><th class="num">Games</th><th class="num">Mins</th><th class="num">Goals</th></tr>'+
    names.map(function(n){return '<tr><td>'+esc(n)+'</td><td class="num">'+t[n].games+'</td><td class="num">'+Math.round(t[n].secs/60)+'</td><td class="num">'+t[n].goals+'</td></tr>';}).join('')+'</table></section>'+
    '<section class="card scroll"><h2>Awards and training</h2><table class="small"><tr><th>Name</th><th class="num">Ast</th><th class="num">⭐</th><th class="num">Saves/ clean · cards</th><th class="num">Train</th></tr>'+
    C.squad.filter(function(q){return !q.retired||t[q.name];}).map(function(q){var x=of(q.name);return '<tr><td>'+esc(q.name)+'</td><td class="num">'+x.assists+'</td><td class="num">'+x.potm+'</td><td class="num">'+(q.gk?x.saves+' / '+x.clean:x.cards||'–')+'</td><td class="num">'+attendance(q.id)+'</td></tr>';}).join('')+'</table></section>'+
    '<section class="card"><h2>Matches</h2>'+list.map(function(m){
      return '<button class="ev rec" data-id="'+m.id+'"><span class="t">'+m.us+' – '+m.them+'<small>'+(m.us>m.them?'Won':m.us<m.them?'Lost':'Drew')+'</small></span><span>'+esc(m.opp)+'<br><small>'+esc(shortDate(m.date))+' · '+(m.ha==='A'?'Away':m.ha==='H'?'Home':'')+'</small></span><span class="e">View</span></button>';
    }).join('')+'</section>';
}

/* ---------- fixtures ---------- */
function fixtureCard(f){
  return '<section class="card"><p>'+badge(f.ha)+' <b>'+esc(shortDate(f.date))+(f.ko?' · '+esc(f.ko):' · kick-off TBC')+'</b></p><h2 style="margin:4px 0 0">'+esc(f.opp||'Opponent to be confirmed')+'</h2>'+
    '<p class="note">'+esc(f.comp||'League')+(f.venue?' · '+esc(f.venue):'')+(f.notes?'<br>📝 '+esc(f.notes):'')+'</p>'+
    (f.ha==='A'&&f.venue?mapLinks(f.venue):'')+(refContact(f.refId)||'<p class="note">🟨 No referee yet</p>')+
    '<button class="wide fAvail" data-id="'+f.id+'">👥 '+availText(f)+'</button><button class="wide fShare" data-id="'+f.id+'">📤 Share by WhatsApp or email</button>'+
    '<a class="btn" style="margin-top:8px" target="_blank" rel="noopener" href="'+calendarLink(f)+'">📅 Add to Google Calendar</a>'+
    '<div class="row"><button class="green fUse" data-id="'+f.id+'">Use for match</button><button class="fEdit" data-id="'+f.id+'">Edit</button></div></section>';
}
function wireFixtures(){
  wireImport();
  onClick('fAdd',function(){editFixture(null);});
  onClick('fSeason',function(){more='season';go('club');});
  each('.fUse',function(b){b.onclick=function(){useFixture(b.dataset.id);};});
  each('.fEdit',function(b){b.onclick=function(){editFixture(b.dataset.id);};});
  each('.fAvail',function(b){b.onclick=function(){availSheet(b.dataset.id);};});
  each('.fShare',function(b){b.onclick=function(){copyText(fixtureText(byId(C.fixtures,b.dataset.id)),'Fixture');};});
  onClick('fShareAll',function(){var l=upcoming();if(!l.length){toast('No fixtures coming up yet.');return;}copyText(l.map(fixtureText).join('\n\n'),'Fixtures');});
}
function editFixture(id,keep){
  var f=keep||byId(C.fixtures,id)||{date:'',ko:'10:00',opp:'',ha:'',venue:'',refId:''};
  var ha=f.ha,opp=f.opp;
  sheet('<h2>'+(id?'Edit':'Add')+' fixture</h2>'+
    '<div class="row"><div><label for="xDate">Date</label><input id="xDate" type="date" value="'+esc(f.date)+'"></div><div><label for="xKo">Kick-off</label><input id="xKo" type="time" value="'+esc(f.ko)+'"></div></div>'+
    '<label for="xOpp">Opponent</label><select id="xOpp">'+teamOptions(f.opp)+'</select>'+
    '<label>Home or away?</label><div class="row" style="margin-top:0"><button id="xH">🏠 Home</button><button id="xA">🚗 Away</button></div>'+
    '<label for="xVenue">Ground address or postcode</label><input id="xVenue" maxlength="100" value="'+esc(f.venue)+'">'+
    '<label for="xRef">Referee</label><select id="xRef">'+refOptions(f.refId)+'</select>'+
    '<label for="xComp">Type of match</label><select id="xComp">'+['League','Cup','Friendly','Tournament'].map(function(c){return '<option'+(c===f.comp?' selected':'')+'>'+c+'</option>';}).join('')+'</select>'+
    '<label for="xNotes">Notes and parent jobs (oranges, nets, kit wash…)</label><input id="xNotes" maxlength="140" value="'+esc(f.notes||'')+'">'+
    '<p id="xErr" class="note" style="color:var(--red)"></p><div class="row"><button id="xCancel">Cancel</button><button id="xSave" class="green">Save fixture</button></div>'+
    (id?'<button id="xDel" class="red wide">Delete fixture</button>':''));
  function paint(){$('xH').className=ha==='H'?'navy':'';$('xA').className=ha==='A'?'navy':'';}
  function form(){return {date:$('xDate').value,ko:$('xKo').value,opp:$('xOpp').value,ha:ha,venue:$('xVenue').value.trim(),refId:$('xRef').value,comp:$('xComp').value,notes:$('xNotes').value.trim()};}
  paint();
  onClick('xH',function(){ha='H';if(!$('xVenue').value||$('xVenue').value===groundOf($('xOpp').value))$('xVenue').value=lastHomeVenue();paint();});
  onClick('xA',function(){if(!$('xVenue').value||$('xVenue').value===lastHomeVenue())$('xVenue').value=groundOf($('xOpp').value);ha='A';paint();});
  $('xOpp').onchange=function(){
    if(this.value==='+new'){
      var d=form();d.opp=opp;
      editTeam(null,function(name){
        if(name){if(ha==='A'&&(!d.venue||d.venue===groundOf(opp)))d.venue=groundOf(name);d.opp=name;}
        editFixture(id,d);
      });
      return;
    }
    if(ha==='A'&&(!$('xVenue').value||$('xVenue').value===groundOf(opp)))$('xVenue').value=groundOf(this.value);
    opp=this.value;
  };
  $('xRef').onchange=function(){
    if(this.value!=='new')return;
    var d=form();
    editRef(null,function(rid){d.refId=rid||'';editFixture(id,d);});
  };
  onClick('xCancel',closeSheet);
  onClick('xSave',function(){
    var n=form(),err=!n.date?'Choose a date.':!n.opp?'':!n.ha?'Choose Home or Away.':(n.ha==='A'&&!n.venue)?'Away game: add the ground address or postcode so directions work.':'';
    if(err){$('xErr').textContent=err;return;}
    var old=byId(C.fixtures,id);
    n.id=id||uid();
    if(old){n.played=old.played;n.avail=old.avail;n.leagueVenue=old.leagueVenue;C.fixtures[C.fixtures.indexOf(old)]=n;}else C.fixtures.push(n);
    if(n.opp)addTeam(n.opp,n.ha==='A'?n.venue:'');
    saveClub();closeSheet();render(true);toast('Fixture saved');
  });
  if(id)onClick('xDel',function(){confirmSheet('Delete fixture?',f.opp+' on '+shortDate(f.date),'Delete',function(){C.fixtures=C.fixtures.filter(function(x){return x.id!==id;});saveClub();render(true);});});
}

/* ---------- squad editor ---------- */
function editPlayer(id){
  var q=byId(C.squad,id)||{name:'',gk:false},live=S.phase!=='pre';
  sheet('<h2>'+(id?'Edit':'Add')+' player</h2><label for="pName">Name</label><input id="pName" maxlength="30" autocapitalize="words" value="'+esc(q.name)+'">'+
    '<label for="pGk">Position</label><select id="pGk"><option value="">Outfield</option><option value="1"'+(q.gk?' selected':'')+'>Goalkeeper</option></select>'+
    '<label for="pNum">Shirt number (optional)</label><input id="pNum" inputmode="numeric" maxlength="3" value="'+esc(q.num||'')+'">'+
    '<div class="row"><div><label for="pFrom">Away from</label><input id="pFrom" type="date" value="'+esc(q.from||'')+'"></div><div><label for="pTo">Away until</label><input id="pTo" type="date" value="'+esc(q.to||'')+'"></div></div>'+
    '<p id="pErr" class="note" style="color:var(--red)"></p><div class="row"><button id="pCancel">Cancel</button><button id="pSave" class="green">Save player</button></div>'+
    (id?(q.retired?'<button id="pBack" class="green wide">Bring back into the squad</button>':'<button id="pRetire" class="amber wide">Retire player (keeps their records)</button>')+'<button id="pDel" class="red wide">Delete (added by mistake)</button>':''));
  if(id&&q.retired)onClick('pBack',function(){delete q.retired;saveClub();closeSheet();redrawKeep();});
  if(id&&!q.retired)onClick('pRetire',function(){confirmSheet('Retire '+q.name+'?','They leave the team sheet and lists. Past records stay, and you can bring them back.','Retire',function(){
    q.retired=today();var slot=slotFor(id);if(slot&&!live){slot.sq=null;slot.name='';slot.start=false;S.plan=null;save();}
    saveClub();render(true);});});
  onClick('pCancel',closeSheet);
  onClick('pSave',function(){
    var name=$('pName').value.trim();
    if(!name){$('pErr').textContent='Type a name.';return;}
    if(C.squad.some(function(x){return x.id!==id&&x.name.toLowerCase()===name.toLowerCase();})){$('pErr').textContent='That name is already in the squad or retired list. Add a surname initial.';return;}
    var p=byId(C.squad,id);
    if(p){
      /* keep past records under the new name */
      var old=p.name,swap=function(n){return n===old?name:n;};
      C.results.forEach(function(m){
        m.mins.forEach(function(x){x.name=swap(x.name);});
        ['scorers','assists','saves','yellows','reds','keepers'].forEach(function(k){if(m[k])m[k]=m[k].map(swap);});
        if(m.potm)m.potm=swap(m.potm);if(m.gkm)m.gkm=swap(m.gkm);
      });
      var slot=slotFor(id);if(slot&&!live){slot.name=name;save();}
    }else{p={id:uid()};C.squad.push(p);}
    p.name=name;p.gk=!!$('pGk').value;p.num=$('pNum').value.trim();p.from=$('pFrom').value;p.to=$('pTo').value||p.from;
    saveClub();closeSheet();redrawKeep();
  });
  if(id)onClick('pDel',function(){confirmSheet('Delete '+q.name+'?','Use this only if added by mistake. Past match results still show the name.','Delete',function(){
    C.squad=C.squad.filter(function(x){return x.id!==id;});
    var slot=slotFor(id);if(slot&&!live){slot.sq=null;slot.name='';slot.start=false;save();}
    saveClub();render(true);});});
}

/* ---------- "More" menu ---------- */
var more='club';
function clubHTML(){
  var menu='<div class="menu">'+[['club','Club'],['season','Season'],['training','Training'],['money','Subs £'],['cup','Tournament'],['backup','Backup'],['account','Sign in & sync']].map(function(o){return '<button data-m="'+o[0]+'" class="'+(more===o[0]?'navy':'')+'">'+o[1]+'</button>';}).join('')+'</div>';
  if(more==='account')return menu+accountHTML();
  if(more==='season')return menu+seasonHTML();
  if(more==='training')return menu+trainingHTML();
  if(more==='money')return menu+moneyHTML();
  if(more==='cup')return menu+cupHTML();
  if(more==='backup')return menu+backupHTML();
  var gone=C.squad.filter(function(q){return q.retired;});
  function row(q){return '<button class="line sq" data-id="'+q.id+'"><span>'+esc(num(q))+(q.gk?'🧤 ':'')+esc(q.name)+(q.gk?' <small>Goalkeeper</small>':'')+(q.retired?' <small>Retired '+esc(shortDate(q.retired))+'</small>':'')+'</span><b>Edit</b></button>';}
  return menu+homeHTML()+'<section class="card"><h2>Squad ('+active().length+')</h2>'+active().map(row).join('')+
    '<button id="sqAdd" class="blue wide">+ Add new player</button>'+
    (gone.length?'<h3>Retired players ('+gone.length+')</h3>'+gone.map(row).join(''):'')+'</section>'+teamsHTML()+
    '<section class="card"><h2>Referees ('+C.refs.length+')</h2>'+C.refs.map(function(r){
      return '<button class="line rf" data-id="'+r.id+'"><span>'+esc(r.name)+' <small>'+esc(r.phone)+'</small></span><b>Edit</b></button>';}).join('')+
    '<button id="rfAdd" class="blue wide">+ Add referee</button></section>'+
    '<section class="card"><h2>Match day reminder</h2><label for="remind">Nudge me if I have made no changes for</label><select id="remind">'+[0,5,8,10,12].map(function(n){return '<option value="'+n+'"'+(C.remind===n?' selected':'')+'>'+(n?n+' minutes':'Never')+'</option>';}).join('')+'</select></section>'+
    '<section class="card"><h2>About · Beta 1.3</h2><p><b>Put it on your phone</b><br>iPhone: open this page in Safari, tap Share, then Add to Home Screen.<br>Android: open in Chrome, tap the ⋮ menu, then Install app.</p>'+
    '<p class="note">Players and match records stay on this device. If you sign in, your club, fixtures and referees are also stored online so your devices match. Use More → Backup now and then.</p></section>';
}
function wireClub(){
  each('.menu button',function(b){b.onclick=function(){more=b.dataset.m;render(true);};});
  if(more==='account')return wireAccount();
  if(more==='season')return wireSeason();
  if(more==='training')return wireTraining();
  if(more==='money')return wireMoney();
  if(more==='cup')return wireCup();
  if(more==='backup')return wireBackup();
  wireHome();
  onClick('sqAdd',function(){editPlayer(null);});onClick('rfAdd',function(){editRef(null);});onClick('tmAdd',function(){editTeam(null);});
  each('.sq',function(b){b.onclick=function(){editPlayer(b.dataset.id);};});
  each('.rf',function(b){b.onclick=function(){editRef(b.dataset.id);};});
  each('.tm',function(b){b.onclick=function(){editTeam(b.dataset.id);};});
  $('remind').onchange=function(){C.remind=+this.value;saveClub();};
}

/* ================= our club, leagues, seasons ================= */
/* A starting list, not every league. "Other" lets a coach type their own. */
var LEAGUES=[
  ['Devon',['Exeter and District Youth League','Pioneer Youth League','Adrenalin Devon Junior & Minor League','North Devon Youth League','Devon Girls Football League','Devon County Youth League (U18)']],
  ['South West England',['Cornwall Youth Football League','Dorset Youth Football League','Bournemouth Youth Football League','Avon Youth League','Cheltenham Youth Football League','Mid Wilts Youth Football League']],
  ['Rest of England',['Accrington and District Junior Football League','Central Warwickshire Youth Football League','Eastern Junior Alliance','Fylde & Lancashire Youth Football League','Herefordshire Junior Football League','Kent Youth League','Mid Solent Youth Football League','Mid Sussex Youth Football League','Midland Junior Premier League','Norfolk Combined Youth Football League','Oxfordshire Youth Football League','Penrith and District Junior Football League','Portsmouth Youth Football League','Sheffield & District Junior Sunday League','Surrey Youth League','Teesside Junior Football Alliance League','West Herts Youth League']],
  ['Scotland',['Aberdeen & District Juvenile Football Association','Ayrshire Youth Football League','Central Scotland Football Association','Dundee & District Youth Football Association','Glasgow and District Youth Football League','Moray Firth Youth League','Scottish Borders Junior FA']],
  ['Wales',['Swansea Junior Football League']],
  ['Northern Ireland',['Derry & District Youth Football Association','Lisburn Invitational Junior League','Mid-Ulster Youth League','South Belfast Youth League']]
];
var AGES=['U7','U8','U9','U10','U11','U12','U13','U14','U15','U16','U17','U18','Adult'];
function young(){var n=parseInt(String(C.home.age||'').slice(1),10);return n>0&&n<=11;}
function knownLeague(n){return LEAGUES.some(function(g){return g[1].indexOf(n)>=0;});}
function homeHTML(){
  var h=C.home,other=h.league&&!knownLeague(h.league);
  var opts='<option value="">Choose your league…</option>'+LEAGUES.map(function(g){return '<optgroup label="'+g[0]+'">'+g[1].map(function(n){return '<option'+(n===h.league?' selected':'')+'>'+esc(n)+'</option>';}).join('')+'</optgroup>';}).join('')+
    '<option value="+other"'+(other?' selected':'')+'>Other (type it)…</option>';
  return '<section class="card"><h2>Our club</h2>'+
    '<label for="hName">Club or team name</label><input id="hName" maxlength="40" value="'+esc(h.name||'')+'">'+
    '<label for="hGround">Home ground (address or postcode)</label><input id="hGround" maxlength="100" value="'+esc(h.ground||'')+'">'+
    (h.ground?mapLinks(h.ground):'')+
    '<label for="hAge">Age group</label><select id="hAge"><option value="">Choose…</option>'+AGES.map(function(a){return '<option'+(a===h.age?' selected':'')+'>'+a+'</option>';}).join('')+'</select>'+
    '<label for="hLeague">League</label><select id="hLeague">'+opts+'</select>'+
    '<input id="hOther" maxlength="80" placeholder="League name" value="'+esc(other?h.league:'')+'"'+(other?'':' hidden')+' aria-label="League name">'+
    '<button id="hSave" class="green wide">Save club</button></section>'+
    (h.league==='Exeter and District Youth League'?
      '<section class="card"><h2>Exeter and District Youth League</h2><p>Age groups U7 to U16. Matches are usually on Saturdays. County governing body: Devon FA.</p>'+
      '<a class="btn" target="_blank" rel="noopener" href="https://www.exeteryouthleague.co.uk">League website</a>'+
      '<a class="btn" style="margin-top:8px" target="_blank" rel="noopener" href="https://fulltime.thefa.com/index.html?league=341110202">Fixtures on FA Full-Time</a></section>':'');
}
function wireHome(){
  if(!$('hSave'))return;
  $('hLeague').onchange=function(){$('hOther').hidden=this.value!=='+other';};
  onClick('hSave',function(){
    var h=C.home;
    h.name=$('hName').value.trim();h.ground=$('hGround').value.trim();h.age=$('hAge').value;
    h.league=$('hLeague').value==='+other'?$('hOther').value.trim():$('hLeague').value;
    S.team=h.name;save();saveClub();header();redrawKeep();toast('Club saved');
  });
}
var DAYS=['Sunday','Monday','Tuesday','Wednesday','Thursday','Friday','Saturday'];
function datesIn(q,day){
  var out=[],d=new Date(q.start+'T12:00');
  while(d.getDay()!==day)d.setDate(d.getDate()+1);
  while(isoDate(d)<=q.end&&out.length<80){out.push(isoDate(d));d.setDate(d.getDate()+7);}
  return out;
}
function fixtureOn(date){return C.fixtures.filter(function(f){return f.date===date;})[0];}
function blankFixture(date){return {id:uid(),date:date,ko:'',opp:'',ha:'',venue:'',refId:'',comp:'League'};}
function seasonHTML(){
  var q=season(),html='<section class="card"><h2>Season</h2>';
  if(C.seasons.length>1)html+='<label for="sPick">Current season</label><select id="sPick">'+C.seasons.map(function(x){return '<option value="'+x.id+'"'+(x.id===C.season?' selected':'')+'>'+esc(x.name)+'</option>';}).join('')+'</select>';
  if(q)html+='<p><b>'+esc(q.name)+'</b><br>'+esc(shortDate(q.start))+' to '+esc(shortDate(q.end))+'</p><button id="sEdit" class="wide">Change dates</button>';
  else html+='<p class="note">Create a season to choose your match days.</p>';
  html+='<button id="sNew" class="blue wide">+ Create new season</button></section>';
  if(q){
    var day=q.day===undefined?6:q.day,list=datesIn(q,day);
    C.fixtures.forEach(function(f){if(f.date>=q.start&&f.date<=q.end&&list.indexOf(f.date)<0)list.push(f.date);});
    list.sort();
    var count=list.filter(fixtureOn).length;
    html+='<section class="card"><h2>Match days ('+count+')</h2><label for="sDay">Show every</label><select id="sDay">'+DAYS.map(function(n,i){return '<option value="'+i+'"'+(i===day?' selected':'')+'>'+n+'</option>';}).join('')+'</select>'+
      '<p class="note">Tap the dates you play. Tap again to remove one with no opponent.</p><div class="days">'+list.map(function(d){
        var f=fixtureOn(d);return '<button data-d="'+d+'" class="'+(f?f.opp?'blue':'green':'')+'" aria-pressed="'+!!f+'">'+new Date(d+'T12:00').toLocaleDateString('en-GB',{day:'numeric',month:'short'})+(f&&f.opp?'<small>'+esc(f.opp)+'</small>':'')+'</button>';}).join('')+'</div>'+
      '<label for="sOther">Another date</label><input id="sOther" type="date" min="'+q.start+'" max="'+q.end+'"><button id="sAddDate" class="wide">Add this date</button></section>';
  }
  return html+'<section class="card"><h2>Paste fixtures</h2><p class="note">On your league’s FA Full-Time page, select your fixtures, copy them, and paste here. You check them before anything is added.</p>'+
    '<label for="sFt">Our team name as Full-Time shows it (if different)</label><input id="sFt" maxlength="60" value="'+esc(C.home.ftName||'')+'">'+
    '<label for="sPaste">Pasted fixtures</label><textarea id="sPaste" rows="6"></textarea><button id="sRead" class="blue wide">Read fixtures</button></section>';
}
function editSeason(id){
  var now=new Date(),y=now.getMonth()>=5?now.getFullYear():now.getFullYear()-1;
  var q=byId(C.seasons,id)||{name:y+'–'+String(y+1).slice(2),start:y+'-09-01',end:(y+1)+'-05-31'};
  sheet('<h2>'+(id?'Change':'Create')+' season</h2><label for="nName">Season name</label><input id="nName" maxlength="30" value="'+esc(q.name)+'">'+
    '<label for="nStart">First day</label><input id="nStart" type="date" value="'+q.start+'"><label for="nEnd">Last day</label><input id="nEnd" type="date" value="'+q.end+'">'+
    '<p id="nErr" class="note" style="color:var(--red)"></p><div class="row"><button id="nCancel">Cancel</button><button id="nSave" class="green">Save season</button></div>'+
    (id?'<button id="nDel" class="red wide">Delete season</button>':''));
  onClick('nCancel',closeSheet);
  onClick('nSave',function(){
    var name=$('nName').value.trim(),a=$('nStart').value,b=$('nEnd').value;
    var err=!name?'Give the season a name.':!a||!b?'Enter both dates.':b<=a?'The last day must be after the first.':(new Date(b)-new Date(a))>550*864e5?'A season can be 18 months at most.':'';
    if(err){$('nErr').textContent=err;return;}
    var x=byId(C.seasons,id);if(!x){x={id:uid()};C.seasons.push(x);}
    x.name=name;x.start=a;x.end=b;C.season=x.id;saveClub();closeSheet();redrawKeep();
  });
  if(id)onClick('nDel',function(){confirmSheet('Delete season?','Fixtures and results are kept.','Delete',function(){
    C.seasons=C.seasons.filter(function(x){return x.id!==id;});C.season=C.seasons.length?C.seasons[C.seasons.length-1].id:'';saveClub();render(true);});});
}
function toggleDate(d){
  var f=fixtureOn(d);
  if(!f)C.fixtures.push(blankFixture(d));
  else if(f.opp){toast('That date has a match. Change it under Fixtures.');return;}
  else C.fixtures.splice(C.fixtures.indexOf(f),1);
  saveClub();redrawKeep();
}
/* ---------- reading pasted fixtures ---------- */
var MONTHS=['jan','feb','mar','apr','may','jun','jul','aug','sep','oct','nov','dec'];
var DATE_RE=/(\d{1,2})\/(\d{1,2})\/(\d{4}|\d{2})|(\d{1,2})(?:st|nd|rd|th)?\s+(jan|feb|mar|apr|may|jun|jul|aug|sep|oct|nov|dec)[a-z]*\.?\s+(\d{4}|\d{2})/ig;
function words(n){return n.toLowerCase().replace(/[^a-z0-9 ]+/g,' ').split(' ').filter(function(w){return w&&!/^(fc|afc|youth|junior|juniors|u\d+|under\d*|the)$/.test(w);});}
function isUs(team,name){var t=words(team),u=words(name);return u.length>0&&u.every(function(w){return t.indexOf(w)>=0;});}
function readFixtures(text,name){
  var marks=[],m;DATE_RE.lastIndex=0;
  while((m=DATE_RE.exec(text))){
    var dd=+(m[1]||m[4]),mm=m[2]?+m[2]:MONTHS.indexOf(m[5].toLowerCase())+1,yy=+(m[3]||m[6]);if(yy<100)yy+=2000;
    var dt=new Date(yy,mm-1,dd);
    if(dt.getMonth()===mm-1&&dt.getDate()===dd)marks.push({date:isoDate(dt),from:m.index,to:DATE_RE.lastIndex});
  }
  var found=[],skipped=0;
  marks.forEach(function(k,i){
    var part=text.slice(k.to,i+1<marks.length?marks[i+1].from:text.length);
    var time=part.match(/\b([01]?\d|2[0-3])[:.]([0-5]\d)\b/);
    if(time)part=part.replace(time[0],'\n');
    var bits=part.replace(/[ ]+(vs?\.?)[ ]+/ig,'\n$1\n').split(/[\n\t]+| {2,}/).map(function(x){return x.trim();}).filter(Boolean);
    var v=-1;bits.some(function(x,n){if(/^(v|vs)\.?$/i.test(x)){v=n;return true;}return false;});
    if(v<1||v+1>=bits.length){skipped++;return;}
    var h=bits[v-1],a=bits[v+1],us=isUs(h,name)?'H':isUs(a,name)?'A':'';
    if(!us){skipped++;return;}
    var venue=bits.slice(v+2).filter(function(x){return x!==a&&/venue|ground|field|park|pitch|school|centre|sports|meadow|club|road|lane/i.test(x);})[0]||'';
    found.push({date:k.date,ko:time?pad(+time[1])+':'+time[2]:'',ha:us,opp:(us==='H'?a:h).slice(0,40),venue:venue.replace(/^venue:\s*/i,'').slice(0,100)});
  });
  return {found:found,skipped:skipped};
}
function addPasted(list){
  var added=0;
  list.forEach(function(p){
    if(C.fixtures.some(function(f){return f.date===p.date&&f.opp.toLowerCase()===p.opp.toLowerCase();}))return;
    var f=C.fixtures.filter(function(x){return x.date===p.date&&!x.opp;})[0];
    if(!f){f=blankFixture(p.date);C.fixtures.push(f);}
    f.ko=p.ko;f.opp=p.opp;f.ha=p.ha;f.venue=p.ha==='H'?(lastHomeVenue()||p.venue):(p.venue||groundOf(p.opp));
    addTeam(p.opp,p.ha==='A'?f.venue:'');added++;
  });
  saveClub();return added;
}
/* ---------- importing a fixtures file (CSV) ----------
   Headings understood: Date, KickOff, Home, Away, Venue, Competition, Status.
   A teams file (Team, HomeVenue) and plain pasted text work too. */
function parseCSV(text){
  var rows=[],row=[],cell='',quoted=false;
  for(var i=0;i<text.length;i++){
    var c=text[i];
    if(quoted){if(c!=='"')cell+=c;else if(text[i+1]==='"'){cell+='"';i++;}else quoted=false;}
    else if(c==='"')quoted=true;
    else if(c===','){row.push(cell);cell='';}
    else if(c==='\n'){row.push(cell);rows.push(row);row=[];cell='';}
    else if(c!=='\r')cell+=c;
  }
  row.push(cell);rows.push(row);
  return rows.filter(function(r){return r.join('').trim();});
}
function fileDate(t){
  var m=String(t).trim().match(/^(\d{4})-(\d\d)-(\d\d)$/),y,mo,d;
  if(m){y=+m[1];mo=+m[2];d=+m[3];}
  else{m=String(t).trim().match(/^(\d{1,2})\/(\d{1,2})\/(\d{4}|\d{2})$/);if(!m)return '';d=+m[1];mo=+m[2];y=+m[3];if(y<100)y+=2000;}
  var x=new Date(y,mo-1,d);
  return x.getMonth()===mo-1&&x.getDate()===d?isoDate(x):'';
}
function readFile(text,name){
  text=text.replace(/^﻿/,'');
  var rows=parseCSV(text),head=(rows.shift()||[]).map(function(h){return h.toLowerCase().replace(/[^a-z]/g,'');});
  function col(r,k){var i=head.indexOf(k);return i<0?'':String(r[i]||'').trim();}
  var out={found:[],postponed:[],teams:{},past:0};
  function team(n,ground){
    n=n.slice(0,40);if(!n||isUs(n,name))return;
    var k=n.toLowerCase();out.teams[k]=out.teams[k]||{name:n,venue:''};
    if(ground)out.teams[k].venue=ground.slice(0,100);
  }
  if(head.indexOf('team')>=0&&head.indexOf('homevenue')>=0){rows.forEach(function(r){team(col(r,'team'),col(r,'homevenue'));});return out;}
  if(head.indexOf('date')<0||head.indexOf('home')<0||head.indexOf('away')<0){
    out.found=readFixtures(text,name).found.map(function(p){p.comp='League';return p;});
    out.found.forEach(function(p){team(p.opp,p.ha==='A'?p.venue:'');});
    out.found=out.found.filter(function(p){return p.date>=today();});
    return out;
  }
  var grounds={};
  rows.forEach(function(r){if(col(r,'venue'))grounds[col(r,'home').toLowerCase()]=col(r,'venue');});
  rows.forEach(function(r){
    var h=col(r,'home'),a=col(r,'away'),date=fileDate(col(r,'date')),us=isUs(h,name)?'H':isUs(a,name)?'A':'';
    if(!us||!date)return;
    var status=col(r,'status')||col(r,'result');
    var opp=us==='H'?a:h,time=col(r,'kickoff').match(/^(\d{1,2})[:.](\d\d)/);
    team(opp,grounds[opp.toLowerCase()]||'');
    if(date<today()||/^played/i.test(status)){if(!/postponed|cancel/i.test(status))out.past++;return;}
    var p={date:date,ko:time?pad(+time[1])+':'+time[2]:'',ha:us,opp:opp.slice(0,40),venue:col(r,'venue').slice(0,100),
      comp:/cup|plate|trophy|u\d+[cp]\b/i.test(col(r,'competition'))?'Cup':'League'};
    (/postponed|cancel|abandon/i.test(status)?out.postponed:out.found).push(p);
  });
  return out;
}
var PC_RE=/\b[A-Z]{1,2}\d[A-Z\d]?\s*\d[A-Z]{2}\b/i;
/* Works out what would change, without changing anything yet. */
function planImport(data){
  var plan={add:[],move:[],update:[],off:[],same:0},used=[];
  function same(f,p){return String(f.opp||'').toLowerCase()===p.opp.toLowerCase();}
  function key(p){return (p.opp+'|'+p.ha+'|'+p.comp).toLowerCase();}
  function venueFor(p){
    var g=groundOf(p.opp);
    if(p.ha==='H')return p.venue||C.home.ground||lastHomeVenue();
    return PC_RE.test(g)?g:(p.venue||g);
  }
  var rest=[];
  data.found.forEach(function(p){
    var f=C.fixtures.filter(function(x){return !x.played&&x.date===p.date&&same(x,p)&&used.indexOf(x)<0;})[0];
    if(!f){rest.push(p);return;}
    used.push(f);
    var v=venueFor(p),newVenue=v&&(!f.venue||(f.leagueVenue&&f.leagueVenue!==p.venue&&f.venue===f.leagueVenue));
    var off=/^POSTPONED/.test(f.notes||'');
    if((p.ko&&p.ko!==f.ko)||newVenue||off||p.ha!==f.ha)plan.update.push({f:f,p:p,venue:newVenue?v:f.venue});else plan.same++;
  });
  rest.forEach(function(p){
    /* the same game on a new date: only when there is no doubt which one it is */
    var old=C.fixtures.filter(function(x){return !x.played&&same(x,p)&&x.ha===p.ha&&(x.comp||'League')===p.comp&&used.indexOf(x)<0;});
    var twins=rest.filter(function(q){return key(q)===key(p);}).length;
    if(old.length===1&&twins===1){
      used.push(old[0]);
      var f=old[0],v=f.leagueVenue&&f.venue===f.leagueVenue?venueFor(p):f.venue||venueFor(p);
      plan.move.push({f:f,p:p,venue:v});
    }else plan.add.push({p:p,venue:venueFor(p)});
  });
  data.postponed.forEach(function(p){
    var f=C.fixtures.filter(function(x){return !x.played&&x.date===p.date&&same(x,p)&&used.indexOf(x)<0;})[0];
    if(f&&!/^POSTPONED/.test(f.notes||''))plan.off.push({f:f});
  });
  plan.teams=Object.keys(data.teams).map(function(k){return data.teams[k];}).filter(function(t){var x=findTeam(t.name);return !x||(!x.venue&&t.venue);});
  return plan;
}
function applyImport(plan){
  function set(f,p,venue){
    f.date=p.date;if(p.ko)f.ko=p.ko;f.ha=p.ha;f.venue=venue;f.leagueVenue=p.venue;
    if(f.notes)f.notes=f.notes.replace(/^POSTPONED\s*(· )?/,'');
  }
  plan.teams.forEach(function(t){addTeam(t.name,t.venue);});
  plan.update.forEach(function(x){set(x.f,x.p,x.venue);});
  plan.move.forEach(function(x){set(x.f,x.p,x.venue);delete x.f.avail;});
  plan.off.forEach(function(x){x.f.notes='POSTPONED'+(x.f.notes?' · '+x.f.notes:'');});
  plan.add.forEach(function(x){
    var f=C.fixtures.filter(function(y){return y.date===x.p.date&&!y.opp;})[0];
    if(!f){f=blankFixture(x.p.date);C.fixtures.push(f);}
    f.opp=x.p.opp;f.comp=x.p.comp;set(f,x.p,x.venue);
  });
  saveClub();
}
function importName(){return C.home.ftName||C.home.name||'';}
function askImportName(text,why){
  sheet('<h2>Which team is yours?</h2><p>'+esc(why)+'</p><label for="iName">Your team name, as your league writes it</label><input id="iName" maxlength="60" value="'+esc(importName())+'">'+
    '<div class="row"><button id="iCancel">Cancel</button><button id="iGo" class="green">Find my games</button></div>');
  onClick('iCancel',closeSheet);
  onClick('iGo',function(){var n=$('iName').value.trim();if(!n)return;C.home.ftName=n;saveClub();showImport(text);});
}
function showImport(text){
  var name=importName();
  if(!name){askImportName(text,'Tell me your team name so I can pick your games out of the file.');return;}
  var data=readFile(text,name);
  if(!data.found.length&&!data.postponed.length&&!Object.keys(data.teams).length){askImportName(text,'I found nothing for “'+name+'” in that file. Check the name, or choose a different file.');return;}
  var plan=planImport(data),n=plan.add.length+plan.move.length+plan.update.length+plan.off.length+plan.teams.length;
  if(!n){sheet('<h2>Nothing new</h2><p>Everything in that file is already here.</p><button id="iClose" class="wide">Close</button>');onClick('iClose',closeSheet);return;}
  function list(title,items,line){return items.length?'<h3>'+title+' ('+items.length+')</h3>'+items.map(function(x){return '<p>'+line(x)+'</p>';}).join(''):'';}
  function game(x){return badge(x.p.ha)+' <b>'+esc(shortDate(x.p.date))+'</b> '+esc(x.p.ko)+'<br>'+esc(x.p.opp)+(x.venue?'<br><small>'+esc(x.venue)+'</small>':'');}
  sheet('<h2>Import this file?</h2>'+
    list('Moved to a new date',plan.move,function(x){return game(x)+'<br><small>Was '+esc(shortDate(x.f.date))+'. Check who can play and the referee again.</small>';})+
    list('Postponed',plan.off,function(x){return esc(x.f.opp)+' · '+esc(shortDate(x.f.date));})+
    list('New games',plan.add,game)+list('Details changed',plan.update,game)+
    (plan.teams.length?'<p class="note">'+plan.teams.length+' club'+(plan.teams.length>1?'s':'')+' and their grounds will be saved.</p>':'')+
    (plan.same?'<p class="note">'+plan.same+' already up to date.</p>':'')+
    (data.past?'<p class="note">'+data.past+' game'+(data.past>1?'s':'')+' already played: not added.</p>':'')+
    '<div class="row"><button id="iCancel">Cancel</button><button id="iAdd" class="green">Import</button></div>');
  onClick('iCancel',closeSheet);
  onClick('iAdd',function(){applyImport(plan);closeSheet();redrawKeep();toast('Fixtures imported');});
}
function wireImport(){
  onClick('fImport',function(){$('fFile').click();});
  $('fFile').onchange=function(){
    var file=this.files&&this.files[0];this.value='';if(!file)return;
    if(file.size>1000000){toast('That file is too big to be a fixtures list.');return;}
    var r=new FileReader();
    r.onload=function(){showImport(String(r.result));};
    r.onerror=function(){toast('Could not read that file.');};
    r.readAsText(file);
  };
}
function wireSeason(){
  if($('sPick'))$('sPick').onchange=function(){C.season=this.value;saveClub();redrawKeep();};
  onClick('sNew',function(){editSeason(null);});
  if($('sEdit'))onClick('sEdit',function(){editSeason(C.season);});
  if($('sDay'))$('sDay').onchange=function(){season().day=+this.value;saveClub();redrawKeep();};
  each('.days button',function(b){b.onclick=function(){toggleDate(b.dataset.d);};});
  if($('sAddDate'))onClick('sAddDate',function(){
    var d=$('sOther').value,q=season();
    if(!d||d<q.start||d>q.end){toast('Choose a date inside the season.');return;}
    if(fixtureOn(d)){toast('That date is already a match day.');return;}
    toggleDate(d);
  });
  onClick('sRead',function(){
    C.home.ftName=$('sFt').value.trim();saveClub();
    var name=C.home.ftName||C.home.name;
    if(!name){toast('Save your club name first, under Club.');return;}
    var r=readFixtures($('sPaste').value,name);
    if(!r.found.length){sheet('<h2>No fixtures found</h2><p>I looked for a date, then two team names with “v” or “VS” between them, one of them “'+esc(name)+'”. Check the name above matches Full-Time.</p><button id="rClose" class="wide">Close</button>');onClick('rClose',closeSheet);return;}
    sheet('<h2>Add '+r.found.length+' fixture'+(r.found.length>1?'s':'')+'?</h2>'+r.found.map(function(p){return '<p>'+badge(p.ha)+' <b>'+esc(shortDate(p.date))+'</b> '+esc(p.ko)+'<br>'+esc(p.opp)+(p.venue?'<br><small>'+esc(p.venue)+'</small>':'')+'</p>';}).join('')+
      (r.skipped?'<p class="note">'+r.skipped+' other date(s) skipped: not your team, or not readable.</p>':'')+
      '<div class="row"><button id="rCancel">Cancel</button><button id="rAdd" class="green">Add them</button></div>');
    onClick('rCancel',closeSheet);
    onClick('rAdd',function(){var n=addPasted(r.found);closeSheet();redrawKeep();toast(n+' added. Already listed ones were left alone.');});
  });
}

/* ================= start-up ================= */
loadClub();
S=load();
if(!C.home.name&&S.team.trim()){C.home.name=S.team.trim();saveClub();}
if(S.phase!=='pre')tab='match';
if(S.phase==='ft')tab='report';
each('#tabs button',function(b){b.onclick=function(){go(b.dataset.tab);};});
/* phone or computer: worked out automatically, with no switch for the visitor */
function device(){
  var desktop=matchMedia('(hover:hover) and (pointer:fine)').matches&&!/Android|iPhone|iPad|Mobi/i.test(navigator.userAgent)&&
    !(navigator.platform==='MacIntel'&&navigator.maxTouchPoints>1)&&innerWidth>=820;
  document.documentElement.dataset.device=desktop?'desktop':'phone';
}
addEventListener('resize',device);device();
render(true);
syncNow();
if(running())keepAwake();
setInterval(tick,250);
if('serviceWorker' in navigator&&location.protocol==='https:')navigator.serviceWorker.register('/match-day-sw.js',{scope:'/match-day'}).catch(function(){});

