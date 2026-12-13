// Match Day sync service: email + password accounts that keep club, fixtures and referees the same
// on every device. Player details are never accepted. DB = its own database. KEYS = the invite-key
// database (read only here), so only someone holding a working Match Day key can make an account.
// The password is scrambled on the device before it is sent. No secrets in this file.
const APP='match-day';
const SHARED=['home','season','seasons','fixtures','teams','refs'];
const now=()=>new Date().toISOString();
const hex=b=>[...new Uint8Array(b)].map(x=>x.toString(16).padStart(2,'0')).join('');
const sha=async t=>hex(await crypto.subtle.digest('SHA-256',new TextEncoder().encode(t)));
const rand=()=>hex(crypto.getRandomValues(new Uint8Array(24)));
class Stop extends Error{constructor(status,msg){super(msg);this.status=status;}}
const q=(env,sql,...a)=>env.DB.prepare(sql).bind(...a);
const cleanEmail=e=>String(e||'').slice(0,200).trim().toLowerCase();
const goodPass=p=>/^[0-9a-f]{64}$/.test(p||'');
const ip=req=>req.headers.get('CF-Connecting-IP')||'?';

async function limit(env,key,max,mins){
  const t=Date.now(),r=await q(env,'INSERT INTO tries(k,n,since) VALUES(?1,1,?2) ON CONFLICT(k) DO UPDATE SET n=CASE WHEN ?2-since>?3 THEN 1 ELSE n+1 END, since=CASE WHEN ?2-since>?3 THEN ?2 ELSE since END RETURNING n',key,t,mins*60000).first();
  if(r.n>max)throw new Stop(429,'Too many tries. Please wait a while and try again.');
}
const keyOn=async(env,code)=>!!await env.KEYS.prepare('SELECT 1 FROM keys WHERE code=? AND app=? AND revoked=0').bind(code,APP).first();
async function auth(req,env){
  const m=/^Bearer ([0-9a-f]{48})$/.exec(req.headers.get('Authorization')||'');
  const d=m&&await q(env,'SELECT d.token_hash,d.account,a.salt,a.pass_hash,a.invite FROM devices d JOIN accounts a ON a.id=d.account WHERE d.token_hash=?',await sha(m[1])).first();
  if(!d)throw new Stop(401,'Please sign in again');
  return d;
}
async function addDevice(env,account){
  const token=rand();
  await q(env,'INSERT INTO devices(token_hash,account,created) VALUES(?,?,?)',await sha(token),account,now()).run();
  return token;
}
async function checkPass(d,p){if(!goodPass(p)||await sha(d.salt+p)!==d.pass_hash)throw new Stop(403,'The password is not right');}

const ROUTES={
  async '/register'({req,env,body}){
    await limit(env,'reg:'+ip(req),10,60);
    const email=cleanEmail(body.email);
    if(!/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(email))throw new Stop(400,'Please check the email address');
    if(!goodPass(body.pass))throw new Stop(400,'Please choose a password');
    // the device must already be unlocked with a working invite key
    const k=await env.KEYS.prepare('SELECT k.code FROM passes p JOIN keys k ON k.code=p.code WHERE p.token_hash=? AND k.app=? AND k.revoked=0').bind(await sha(String(body.gate||'').slice(0,100)),APP).first();
    if(!k)throw new Stop(403,'Unlock the app with your invite key first.');
    if(await q(env,'SELECT 1 FROM accounts WHERE email=?',email).first())throw new Stop(409,'That email already has an account. Choose Sign in.');
    if(await q(env,'SELECT 1 FROM accounts WHERE invite=?',k.code).first())throw new Stop(409,'Your invite key already has an account. Sign in with that email.');
    const salt=rand();
    const a=await q(env,'INSERT INTO accounts(email,salt,pass_hash,created,invite) VALUES(?,?,?,?,?) RETURNING id',email,salt,await sha(salt+body.pass),now(),k.code).first();
    return{token:await addDevice(env,a.id)};
  },
  async '/login'({req,env,body}){
    const email=cleanEmail(body.email);
    await limit(env,'in:'+email,10,15);await limit(env,'inip:'+ip(req),30,15);
    const a=await q(env,'SELECT id,salt,pass_hash,invite,must_change FROM accounts WHERE email=?',email).first();
    if(!a||!goodPass(body.pass)||await sha(a.salt+body.pass)!==a.pass_hash)throw new Stop(403,'The email or password is not right');
    if(!await keyOn(env,a.invite))throw new Stop(402,'Your invite key has been switched off.');
    return{token:await addDevice(env,a.id),mustChange:!!a.must_change};
  },
  // no data: read. With data: save, but only if nobody else saved since "base".
  async '/sync'({req,env,body}){
    const d=await auth(req,env);
    if(!await keyOn(env,d.invite))throw new Stop(402,'Your invite key has been switched off.');
    const old=await q(env,'SELECT version,data FROM docs WHERE account=?',d.account).first();
    const current={version:old?old.version:0,data:old?JSON.parse(old.data):null};
    if(!body.data)return current;
    if(body.base!==current.version)return{...current,conflict:true};
    const clean={};
    for(const k of SHARED)if(body.data[k]!==undefined)clean[k]=body.data[k];
    const text=JSON.stringify(clean);
    if(text.length>500_000)throw new Stop(413,'Too much to sync');
    if(old){
      await q(env,'INSERT INTO history(account,data,saved) VALUES(?,?,?)',d.account,old.data,now()).run();
      await q(env,'DELETE FROM history WHERE account=?1 AND id NOT IN (SELECT id FROM history WHERE account=?1 ORDER BY id DESC LIMIT 20)',d.account).run();
    }
    const saved=old
      ?await q(env,'UPDATE docs SET version=version+1,data=?,saved=? WHERE account=? AND version=? RETURNING version',text,now(),d.account,current.version).first()
      :await q(env,'INSERT INTO docs(account,version,data,saved) VALUES(?,1,?,?) ON CONFLICT(account) DO NOTHING RETURNING version',d.account,text,now()).first();
    if(!saved)return{...current,conflict:true};
    return{version:saved.version};
  },
  async '/password'({req,env,body}){
    const d=await auth(req,env);await checkPass(d,body.old);
    if(!goodPass(body.pass))throw new Stop(400,'Please choose a new password');
    await q(env,'UPDATE accounts SET pass_hash=?,must_change=0 WHERE id=?',await sha(d.salt+body.pass),d.account).run();
    await q(env,'DELETE FROM devices WHERE account=? AND token_hash<>?',d.account,d.token_hash).run();
    return{ok:true};
  },
  async '/signout'({req,env}){const d=await auth(req,env);await q(env,'DELETE FROM devices WHERE token_hash=?',d.token_hash).run();return{ok:true};},
  async '/delete-account'({req,env,body}){
    const d=await auth(req,env);await checkPass(d,body.pass);
    await env.DB.batch(['docs','history','devices'].map(t=>q(env,'DELETE FROM '+t+' WHERE account=?',d.account)).concat(q(env,'DELETE FROM accounts WHERE id=?',d.account)));
    return{ok:true};
  }
};

export default{async fetch(req,env){
  const origin=req.headers.get('Origin')||'';
  const ok=(env.ALLOW_ORIGIN||'').split(',').map(s=>s.trim()).includes(origin);
  const head={'Content-Type':'application/json','Cache-Control':'no-store','X-Content-Type-Options':'nosniff','Vary':'Origin'};
  if(ok)Object.assign(head,{'Access-Control-Allow-Origin':origin,'Access-Control-Allow-Headers':'Content-Type, Authorization','Access-Control-Allow-Methods':'GET, POST, OPTIONS','Access-Control-Max-Age':'86400'});
  if(req.method==='OPTIONS')return new Response(null,{status:204,headers:head});
  const send=(o,status=200)=>new Response(JSON.stringify(o),{status,headers:head});
  const path=new URL(req.url).pathname;
  try{
    if(path==='/health')return send({ok:true,service:'match-day-sync'});
    const route=req.method==='POST'&&ROUTES[path];
    if(!route)throw new Stop(404,'Not found');
    const text=await req.text();if(text.length>600_000)throw new Stop(413,'Too much to sync');
    let body;try{body=JSON.parse(text||'{}');}catch(e){throw new Stop(400,'Bad request');}
    return send(await route({req,env,body}));
  }catch(e){
    if(e instanceof Stop)return send({error:e.message},e.status);
    console.log(e.stack||e.message);
    return send({error:'The sync service had a problem. It will try again.'},500);
  }
}};
