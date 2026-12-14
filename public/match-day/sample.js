/* ================= try it with sample data =================
   Loaded after app.js and uses its own records and save functions.
   Every made-up item is marked sample:true with a note of what it was called (sk).
   If someone renames or re-dates an item it counts as theirs, and erasing leaves it alone. */
(function(){
  var NO='matchday-sample-no';
  var TEAM='Sample Rovers (made up)';
  var HOME={name:TEAM,ground:'Pretend Park, Sampletown',age:'U12',league:'Make-Believe Youth League'};
  var NAMES=['Alex Example','Billie Sample','Charlie Pretend','Dee Demo','Eli Madeup','Fran Fiction','Gus Placeholder','Harper Notreal','Izzy Invented','Jo Dummy','Kit Mockup','Lou Testing'];
  var LISTS=['squad','refs','teams','fixtures','seasons','training','charges','results'];
  var KEYS={
    squad:function(x){return x.name+'|'+(x.num||'');},
    refs:function(x){return x.name+'|'+(x.phone||'');},
    teams:function(x){return x.name;},
    fixtures:function(x){return x.date+'|'+x.opp;},
    seasons:function(x){return x.name;},
    training:function(x){return x.date+'|'+(x.time||'');},
    charges:function(x){return x.title+'|'+x.amount;}
  };

  function mark(list,item){item.sample=true;item.sk=KEYS[list](item);return item;}
  function made(n){return NAMES.indexOf(n)>=0;}
  function isSample(list,x){
    if(list==='results')return !!x.sample||/^sample/.test(x.id)||(x.mins.length>0&&x.mins.every(function(m){return made(m.name);}));
    return !!x.sample&&x.sk===KEYS[list](x);
  }
  function named(s){return s.players.filter(function(p){return p.sq||p.name.trim();});}
  function sampleMatch(s){var n=named(s);return n.length>0&&n.every(function(p){return made(p.name);});}

  /* a copy of the data with the samples taken out; the originals are not touched */
  function without(club,match){
    var c=copyOf(club),s=copyOf(match);
    LISTS.forEach(function(l){c[l]=(c[l]||[]).filter(function(x){return !isSample(l,x);});});
    Object.keys(HOME).forEach(function(k){if(c.home[k]===HOME[k])delete c.home[k];});
    if(!c.seasons.some(function(q){return q.id===c.season;}))c.season=c.seasons.length?c.seasons[c.seasons.length-1].id:'';
    if(/^sample/.test(s.matchId)||sampleMatch(s))s=freshState();
    else s.players.forEach(function(p){if(made(p.name)){p.name='';p.sq=null;p.start=false;}});
    if(s.team===TEAM)s.team=c.home.name||'';
    return {c:c,s:s};
  }
  function hasSamples(){
    return C.home.name===TEAM||/^sample/.test(S.matchId)||sampleMatch(S)||LISTS.some(function(l){return C[l].some(function(x){return isSample(l,x);});});
  }
  function isEmpty(){
    return LISTS.every(function(l){return !C[l].length;})&&!C.home.name&&!C.home.ground&&
      !named(S).length&&!S.events.length&&!S.team&&!S.opp&&S.phase==='pre';
  }

  function day(n){var d=new Date(today()+'T12:00');d.setDate(d.getDate()+n);return isoDate(d);}

  function load(){
    if(!isEmpty())return;
    var last=-(((new Date().getDay()+1)%7)||7);          /* days back to last Saturday */
    var now=new Date(),y=now.getMonth()>=7?now.getFullYear():now.getFullYear()-1;
    var first=day(last-42),end=(y+1)+'-05-31';
    var start=y+'-09-01';if(first<start)start=first;
    if(day(last+28)>end)end=day(last+28);

    C.home=copyOf(HOME);
    var q=mark('seasons',{id:uid(),name:'Sample season',start:start,end:end,day:6});
    C.seasons=[q];C.season=q.id;
    C.squad=NAMES.map(function(n,i){return mark('squad',{id:uid(),name:n,gk:i===0,num:String(i+1),from:'',to:''});});
    var ref=mark('refs',{id:uid(),name:'Ref Example',phone:'07700 900123',email:'ref@example.com',notes:'Made-up referee'});
    C.refs=[ref];
    var clubs=['Example United','Placeholder Athletic','Demo Town','Pretend Wanderers','Fictional City','Imaginary Albion'];
    C.teams=clubs.map(function(n){return mark('teams',{id:uid(),name:n,venue:n.split(' ')[0]+' Field, Sampletown'});});

    function fixture(offset,i,ha){
      var f=blankFixture(day(offset));
      f.ko='10:30';f.opp=clubs[i];f.ha=ha;f.venue=ha==='H'?HOME.ground:C.teams[i].venue;f.refId=ref.id;
      C.fixtures.push(mark('fixtures',f));return f;
    }

    /* earlier results: score, scorers (squad places), assists, player of the match */
    var past=[[-42,1,'H',[9,9,7],1,[6],9],[-35,2,'A',[10],1,[9],3],[-28,3,'H',[5,9,11,7],2,[6,5],5],[-21,4,'A',[8,9],3,[10],0],[-14,5,'H',[7,10,9],0,[5,6],7],[-7,0,'A',[11],2,[9],4]];
    past.forEach(function(m,k){
      var f=fixture(last+m[0],m[1],m[2]),id='sample'+k+uid();
      var mins=NAMES.map(function(n,i){return {name:n,secs:[3000,2400,1800][(i+k)%3]};});
      f.played=id;
      C.results.push({id:id,sample:true,date:f.date,opp:f.opp,ha:f.ha,venue:f.venue,us:m[3].length,them:m[4],ref:ref.name,
        scorers:m[3].map(function(i){return NAMES[i];}),assists:m[5].map(function(i){return NAMES[i];}),
        saves:[NAMES[0],NAMES[0]],yellows:[],reds:[],potm:NAMES[m[6]],gkm:NAMES[0],keepers:[NAMES[0]],mins:mins});
    });

    /* last Saturday's match, finished, so the Match and Report tabs are full */
    var f=fixture(last,1,'H'),s=freshState();
    s.date=f.date;s.team=TEAM;s.opp=f.opp;s.ha=f.ha;s.venue=f.venue;s.ko=f.ko;s.refId=ref.id;s.fixtureId=f.id;
    s.matchId='sample'+uid();f.played=s.matchId;
    s.players.forEach(function(p,i){p.name=NAMES[i];p.sq=C.squad[i].id;p.start=i<7;});
    s.phase='ft';s.acc=[HALF*1000,HALF*1000];s.potm=NAMES[5];s.gkm=NAMES[0];
    var events=[
      {type:'goal',team:'us',scorer:NAMES[4],assist:NAMES[5],half:1,t:412},
      {type:'save',who:1,half:1,t:700},
      {type:'goal',team:'them',half:1,t:905},
      {type:'sub',off:3,on:8,half:1,t:750},
      {type:'sub',off:4,on:9,half:1,t:750},
      {type:'sub',off:5,on:10,half:2,t:0},
      {type:'sub',off:6,on:11,half:2,t:0},
      {type:'sub',off:7,on:12,half:2,t:0},
      {type:'goal',team:'us',scorer:NAMES[9],assist:NAMES[7],half:2,t:360},
      {type:'yellow',who:8,half:2,t:800},
      {type:'sub',off:8,on:3,half:2,t:750},
      {type:'sub',off:9,on:4,half:2,t:750},
      {type:'goal',team:'us',scorer:NAMES[7],assist:NAMES[9],half:2,t:1310}
    ];
    events.forEach(function(e){e.id=e.seq=++s.seq;});
    s.events=events;S=s;

    var up=[[7,2,'A'],[14,3,'H'],[21,4,'A'],[28,5,'H']].map(function(m){return fixture(last+m[0],m[1],m[2]);});
    up[0].avail={};C.squad.forEach(function(p,i){up[0].avail[p.id]=i<9?'yes':i===9?'maybe':i===10?'no':'';});

    [-25,-18,-11,-4,3,10].forEach(function(n,k){
      var att={};if(n<0)C.squad.forEach(function(p,i){att[p.id]=(i+k)%5!==0;});
      C.training.push(mark('training',{id:uid(),date:day(last+n+5),time:'18:00',att:att}));
    });
    var paid={};C.squad.forEach(function(p,i){if(i<8)paid[p.id]=true;});
    C.charges=[mark('charges',{id:uid(),title:'Sample monthly subs',amount:12,due:day(last+14),paid:paid})];

    save();saveClub();more='club';go('report');
    toast('Sample data added. All of it is made up.');
  }

  function erase(){
    var w=without(C,S);C=w.c;S=w.s;
    save();saveClub();
  }

  /* ---------- the panel at the top ---------- */
  var box=document.createElement('div');box.id='samplebox';
  var main=document.getElementById('main');
  main.parentNode.insertBefore(box,main);
  var shownAs='';
  function declined(){try{return localStorage.getItem(NO)==='1';}catch(e){return false;}}
  function panel(){
    var state=sync.state?(hasSamples()?'erase':''):hasSamples()?'erase':isEmpty()&&!declined()&&canSave?'offer':'';
    if(state===shownAs)return;
    shownAs=state;
    if(state==='offer'){
      box.innerHTML='<section class="card warn"><h2>Want a look round first?</h2>'+
        '<p>Fill the app with a made-up team to see how it works, before you install it or type in your own players. You can erase it all afterwards.</p>'+
        '<button id="smTry" class="green wide">Try it with sample data</button><button id="smNo" class="wide">No thanks</button></section>';
      $('smTry').onclick=load;
      $('smNo').onclick=function(){try{localStorage.setItem(NO,'1');}catch(e){}panel();};
    }else if(state==='erase'){
      box.innerHTML='<section class="card warn"><p><b>Sample data: the made-up items are not real.</b> Erase them before adding your own.</p>'+
        '<button id="smErase" class="wide">Erase the sample data</button></section>';
      $('smErase').onclick=function(){
        confirmSheet('Erase the sample data?','Only the made-up items are removed. Anything you added or renamed yourself stays.','Erase',function(){
          erase();more='club';go('setup');toast('Sample data erased');
        });
      };
    }else box.innerHTML='';
  }

  /* ---------- keep samples out of backups, sharing and sign-in ---------- */
  backupText=function(){var w=without(C,S);return JSON.stringify({app:'matchday',club:w.c,match:w.s});};
  var share=copyText;
  copyText=function(text,title){
    if(hasSamples()){toast('This is sample data, so it can’t be shared. Erase it first.');return;}
    share(text,title);
  };
  document.addEventListener('click',function(e){
    var t=e.target.closest?e.target.closest('#aIn,#aNew,a[href^="https://calendar.google.com"]'):null;
    if(!t||!hasSamples())return;
    if(t.tagName==='A'){e.preventDefault();toast('This is sample data, so it can’t be shared. Erase it first.');}
    else erase();                    /* signing in means adding your own: clear the samples first */
  },true);

  var draw=render,keepClub=saveClub,keepMatch=save;
  render=function(force){draw(force);panel();};
  saveClub=function(){keepClub();panel();};
  save=function(){keepMatch();panel();};
  panel();
})();
