/* ================= sign in, sync and share ================= */
/* Sync covers club, home ground, seasons, fixtures, clubs played and referees.
   Players, availability, results, training and subs never leave the device. */
var SYNC_URL='https://match-day-sync.pulse-shift.workers.dev',SYNC_KEY='matchday-sync-v1';
var sync={state:null,busy:false,again:false,timer:null,msg:''};
try{sync.state=JSON.parse(localStorage.getItem(SYNC_KEY));}catch(e){}
function syncKeep(){try{if(sync.state)localStorage.setItem(SYNC_KEY,JSON.stringify(sync.state));else localStorage.removeItem(SYNC_KEY);}catch(e){}}
function copyOf(o){return JSON.parse(JSON.stringify(o));}
function same(a,b){return stable(a)===stable(b);}
function stable(o){
  if(o===undefined)return '';
  if(o===null||typeof o!=='object')return JSON.stringify(o);
  if(Array.isArray(o))return '['+o.map(stable).join(',')+']';
  return '{'+Object.keys(o).filter(function(k){return o[k]!==undefined;}).sort().map(function(k){return k+':'+stable(o[k]);}).join(',')+'}';
}
var LISTS=['seasons','fixtures','teams','refs'];
function sharedData(){
  var d=copyOf({home:C.home,season:C.season,seasons:C.seasons,fixtures:C.fixtures,teams:C.teams,refs:C.refs});
  d.fixtures.forEach(function(f){delete f.avail;delete f.played;});
  d.fixtures.sort(function(a,b){return a.id<b.id?-1:1;});
  return d;
}
/* Three-way merge. base = what both sides last agreed. A side that has not changed gives way.
   With no base (first sync) the account wins a clash and both lists are kept. */
function pick(b,l,r,first){
  if(first)return r!==undefined&&r!==''?r:l;
  return same(l,b)?r:l;
}
function merge(base,local,remote){
  if(!remote)return copyOf(local);
  var first=!base,out={home:{},season:pick(base&&base.season,local.season,remote.season,first)};
  var keys=Object.assign({},local.home,remote.home,base&&base.home);
  Object.keys(keys).forEach(function(k){var v=pick(base&&base.home&&base.home[k],local.home[k],(remote.home||{})[k],first);if(v!==undefined)out.home[k]=v;});
  LISTS.forEach(function(name){
    function map(list){var m=Object.create(null);(list||[]).forEach(function(x){m[x.id]=x;});return m;}
    var b=map(base&&base[name]),l=map(local[name]),r=map(remote[name]),ids=Object.keys(Object.assign(Object.create(null),b,l,r)).sort();
    var rows=ids.map(function(id){return {x:pick(b[id],l[id],r[id],first),theirs:!!r[id]};}).filter(function(o){return o.x;});
    /* the same thing typed on two devices: keep one, preferring the account's copy */
    var seen=Object.create(null);
    rows.sort(function(a,b){return (b.theirs?1:0)-(a.theirs?1:0);});
    out[name]=rows.map(function(o){return o.x;}).filter(function(x){
      var k=name==='teams'?x.name.toLowerCase():name==='fixtures'?x.date+'|'+x.opp.toLowerCase():name==='seasons'?x.name+x.start+x.end:x.name+'|'+x.phone;
      if(seen[k])return false;seen[k]=1;return true;
    }).sort(function(a,b){return a.id<b.id?-1:1;});
  });
  return copyOf(out);
}
function applyShared(d){
  if(same(d,sharedData()))return;
  var mine=Object.create(null);C.fixtures.forEach(function(f){mine[f.id]=f;});
  d=copyOf(d);
  d.fixtures.forEach(function(f){var m=mine[f.id];if(m){if(m.avail&&m.date===f.date)f.avail=m.avail;if(m.played)f.played=m.played;}});
  C.home=d.home;C.season=d.season;LISTS.forEach(function(n){C[n]=d[n];});
  try{localStorage.setItem(CLUBKEY,JSON.stringify(C));}catch(e){}
  var a=document.activeElement;
  if($('ov').hidden&&!(a&&/INPUT|SELECT|TEXTAREA/.test(a.tagName)))redrawKeep();else header();
}
function api(path,body){
  var head={'Content-Type':'application/json'};
  if(sync.state&&sync.state.token)head.Authorization='Bearer '+sync.state.token;
  var stop=new AbortController(),timer=setTimeout(function(){stop.abort();},20000);
  return fetch(SYNC_URL+path,{method:'POST',headers:head,body:JSON.stringify(body||{}),signal:stop.signal}).finally(function(){clearTimeout(timer);}).then(function(r){
    return r.json().then(function(d){if(!r.ok){var e=new Error(d.error||'Something went wrong');e.status=r.status;throw e;}return d;});
  },function(){throw new Error('No signal. It will sync when you are back online.');});
}
function status(text){sync.msg=text;var el=$('syncMsg');if(el)el.textContent=text;}
function syncNow(){
  if(!sync.state||!sync.state.token)return Promise.resolve();
  if(sync.busy){sync.again=true;return Promise.resolve();}
  sync.busy=true;status('Syncing…');
  var mine=sync.state,tries=0;
  function round(){
    return api('/sync').then(function(r){
      var before=sharedData(),merged=merge(mine.base,before,r.data);
      var send=r.data&&same(merged,r.data)?Promise.resolve({version:r.version}):api('/sync',{base:r.version,data:merged});
      return send.then(function(s){
        if(s.conflict){if(++tries>3)throw new Error('Busy. It will try again.');return round();}
        if(sync.state!==mine)return;              /* signed out while waiting */
        applyShared(merge(before,sharedData(),merged));   /* keeps anything typed while we waited */
        mine.base=merged;mine.at=Date.now();syncKeep();
        status('Synced at '+new Date().toLocaleTimeString('en-GB',{hour:'2-digit',minute:'2-digit'}));
        if(!same(sharedData(),merged))sync.again=true;
      });
    });
  }
  return round().catch(function(e){
    if(e.status===401){sync.state=null;syncKeep();status('');if(tab==='club'&&more==='account')redrawKeep();toast('Please sign in again.');}
    else status(e.message);
  }).then(function(){sync.busy=false;if(sync.again){sync.again=false;syncSoon();}});
}
function syncSoon(){clearTimeout(sync.timer);sync.timer=setTimeout(syncNow,1500);}
function syncOff(){sync.state=null;syncKeep();status('');}

/* the password is scrambled here, so the real one is never sent */
function scramble(email,password){
  var enc=new TextEncoder();
  return crypto.subtle.importKey('raw',enc.encode(password),'PBKDF2',false,['deriveBits']).then(function(key){
    return crypto.subtle.deriveBits({name:'PBKDF2',hash:'SHA-256',iterations:150000,salt:enc.encode('match-day:'+email)},key,256);
  }).then(function(bits){return [].map.call(new Uint8Array(bits),function(x){return ('0'+x.toString(16)).slice(-2);}).join('');});
}
function accountHTML(){
  var st=sync.state;
  var about='<p class="note"><b>Syncs:</b> club, home ground, seasons, fixtures, clubs you play and referees.<br><b>Stays on this device:</b> players, availability, match records, training and subs. Use Backup to move those.</p>';
  if(!st)return '<section class="card"><h2>Sign in and sync</h2>'+about+
    '<label for="aEmail">Email</label><input id="aEmail" type="email" autocomplete="username" autocapitalize="off" maxlength="200">'+
    '<label for="aPass">Password (8 characters or more)</label><input id="aPass" type="password" autocomplete="current-password" maxlength="100">'+
    '<p id="aErr" class="note" style="color:var(--red)" role="alert"></p><button id="aIn" class="green wide">Sign in</button><button id="aNew" class="blue wide">Create account</button>'+
    '<p class="note">Forgotten your password? Ask the person who sent you your invite key to reset it.</p></section>';
  return '<section class="card"><h2>Signed in</h2><p>'+esc(st.email)+'</p><p class="note" id="syncMsg" role="status">'+esc(sync.msg)+'</p>'+
    (st.mustChange?'<p class="card warn">You are using a temporary password. Please change it below.</p>':'')+
    '<button id="aSync" class="green wide">Sync now</button>'+about+'<button id="aOut" class="wide">Sign out on this device</button></section>'+
    '<section class="card"><h2>Change password</h2><label for="aOld">Current password</label><input id="aOld" type="password" autocomplete="current-password">'+
    '<label for="aNewPass">New password</label><input id="aNewPass" type="password" autocomplete="new-password"><p id="aErr" class="note" style="color:var(--red)" role="alert"></p><button id="aChange" class="blue wide">Change password</button>'+
    '<button id="aDel" class="wide" style="color:var(--red)">Delete my account</button></section>';
}
function wireAccount(){
  function fail(e){if($('aErr'))$('aErr').textContent=e.message;else toast(e.message);each('#main button',function(b){b.disabled=false;});}
  function enter(path){
    var email=$('aEmail').value.trim().toLowerCase(),pw=$('aPass').value;
    if(!/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(email))return fail(new Error('Type your email address.'));
    if(pw.length<8)return fail(new Error('The password needs 8 characters or more.'));
    $('aIn').disabled=$('aNew').disabled=true;$('aErr').textContent='One moment…';
    var gate='';try{gate=localStorage.getItem('invitepass_match-day')||'';}catch(e){}
    scramble(email,pw).then(function(hash){return api(path,{email:email,pass:hash,gate:gate});}).then(function(d){
      sync.state={token:d.token,email:email,base:null,mustChange:!!d.mustChange};syncKeep();render(true);toast('Signed in');return syncNow();
    }).catch(fail);
  }
  if($('aIn')){onClick('aIn',function(){enter('/login');});onClick('aNew',function(){enter('/register');});return;}
  onClick('aSync',syncNow);
  onClick('aOut',function(){confirmSheet('Sign out?','Everything stays on this device. It just stops syncing.','Sign out',function(){api('/signout').catch(function(){});syncOff();render(true);});});
  onClick('aChange',function(){
    var st=sync.state,old=$('aOld').value,pw=$('aNewPass').value;
    if(pw.length<8)return fail(new Error('The new password needs 8 characters or more.'));
    Promise.all([scramble(st.email,old),scramble(st.email,pw)]).then(function(h){return api('/password',{old:h[0],pass:h[1]});})
      .then(function(){st.mustChange=false;syncKeep();render(true);toast('Password changed. Other devices need to sign in again.');}).catch(fail);
  });
  onClick('aDel',function(){
    var pw=$('aOld').value;
    if(!pw)return fail(new Error('Type your current password first, then press Delete again.'));
    confirmSheet('Delete your account?','Removes your login and the synced copy. What is on this device stays.','Delete account',function(){
      scramble(sync.state.email,pw).then(function(h){return api('/delete-account',{pass:h});}).then(function(){syncOff();render(true);toast('Account deleted');}).catch(fail);
    });
  });
}

/* ---------- share by WhatsApp or email ---------- */
function copyOnly(text,title){
  function fallback(){
    sheet('<h2>'+esc(title||'Copy this')+'</h2><p class="note">Press and hold in the box, then Select all and Copy.</p><textarea id="ta" readonly></textarea><button id="taDone" class="wide green">Done</button>');
    $('ta').value=text;$('ta').select();onClick('taDone',closeSheet);
  }
  try{navigator.clipboard.writeText(text).then(function(){toast('Copied');},fallback);}catch(e){fallback();}
}
function copyText(text,title){
  var subject=teamName()+': '+(title&&title!=='Copy the report'?title:title?'match report':'details');
  sheet('<h2>Share</h2><p class="note" style="white-space:pre-wrap;max-height:30vh;overflow:auto">'+esc(text)+'</p>'+
    (young()?'<p class="note">Under 11s and younger: send to your own parents or coaches, not to public pages.</p>':'')+
    '<a class="btn" id="shWa" target="_blank" rel="noopener" href="https://wa.me/?text='+encodeURIComponent(text)+'">💬 WhatsApp</a>'+
    '<a class="btn" id="shMail" style="margin-top:8px" href="mailto:?subject='+encodeURIComponent(subject)+'&body='+encodeURIComponent(text.replace(/\n/g,'\r\n'))+'">✉️ Email</a>'+
    '<div class="row"><button id="shCopy">Copy</button><button id="shDone" class="green">Done</button></div>');
  onClick('shCopy',function(){closeSheet();copyOnly(text,title);});onClick('shDone',closeSheet);
}
function fixtureText(f){
  return shortDate(f.date)+(f.ko?', '+f.ko:', time to be confirmed')+'\n'+teamName()+' v '+(f.opp||'opponent to be confirmed')+(f.ha?' ('+(f.ha==='H'?'home':'away')+')':'')+
    (f.venue?'\n'+f.venue+'\nhttps://www.google.com/maps/search/?api=1&query='+encodeURIComponent(f.venue):'');
}

/* keep devices level: when the app opens, comes back, gets signal, and once a minute */
addEventListener('online',syncNow);
document.addEventListener('visibilitychange',function(){if(!document.hidden)syncNow();});
setInterval(function(){if(!document.hidden)syncNow();},60000);
