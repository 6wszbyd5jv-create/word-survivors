// Boss test for Word Survivors: runs the real game code in Node and fights one boss at a time.
//   node tools/bosstest.js [--words ZEST,SHUN,ME] [--level 6] [--boss 1-11] [--diff 0] [--secs 60] [--seeds 3] [--stand] [--json] [--dir <other game folder>]
// For each boss number it spawns that boss alone (no other numbers), at the time it would normally come,
// with the board you give (each word on its own row), and reports its health, how long it lived,
// how many times it hit you, and any NaN health. Your health is refilled every step, so "hits on you"
// shows how much damage you WOULD take. The bot circles the boss at a fixed distance (--stand: it stands still),
// so use it to compare builds and settings, not as exact times. --dir runs an older copy of the game (for example a git worktree).
'use strict';
const fs=require('fs'),path=require('path'),vm=require('vm');
function arg0(n,d){const i=process.argv.indexOf('--'+n);return i>0?process.argv[i+1]:d}
const root=path.resolve(arg0('dir',path.join(__dirname,'..')));
function arg(n,d){const i=process.argv.indexOf('--'+n);return i>0?process.argv[i+1]:d}
const OPT={words:arg('words','FAX').toUpperCase().split(','),level:+arg('level',1),bosses:arg('boss','1-11'),diff:+arg('diff',0),secs:+arg('secs',60),seeds:+arg('seeds',3),stand:process.argv.includes('--stand'),json:process.argv.includes('--json')};
function range(s){const [a,b]=s.split('-').map(Number);const o=[];for(let i=a;i<=(b||a);i++)o.push(i);return o}
function makeContext(){const noop=()=>{};
 const ctx2d=new Proxy({},{get:(t,k)=>(k in t?t[k]:(k==='measureText'?()=>({width:10}):(k==='createRadialGradient'||k==='createLinearGradient'?()=>({addColorStop:noop}):(k==='createPattern'?()=>({}):(k==='getImageData'?()=>({data:[0,0,0,0]}):noop))))),set:(t,k,v)=>{t[k]=v;return true}});
 const canvas={getContext:()=>ctx2d,addEventListener:noop,width:1000,height:650,style:{}};const store={};let now=0;
 const sb={console,Math,JSON,Date,Set,Map,Array,Object,Number,String,Boolean,RegExp,Error,Promise,Uint32Array,Float32Array,Proxy,Symbol,parseInt,parseFloat,isNaN,isFinite,
  innerWidth:1000,innerHeight:650,devicePixelRatio:1,document:{getElementById:()=>canvas,createElement:()=>canvas,body:{appendChild:noop},addEventListener:noop},
  navigator:{userAgent:'node'},localStorage:{getItem:k=>(k in store?store[k]:null),setItem:(k,v)=>{store[k]=String(v)},removeItem:k=>{delete store[k]}},
  performance:{now:()=>now},requestAnimationFrame:noop,cancelAnimationFrame:noop,setTimeout:()=>0,clearTimeout:noop,setInterval:()=>0,clearInterval:noop,
  addEventListener:noop,removeEventListener:noop,fetch:()=>Promise.resolve({ok:false,json:()=>Promise.resolve({})}),URL:{createObjectURL:()=>'',revokeObjectURL:noop},Blob:function(){},
  AbortController:function(){this.signal={};this.abort=noop},Audio:function(){this.play=noop}};
 sb.window=sb;sb.globalThis=sb;sb.self=sb;sb.__tick=ms=>{now+=ms};return vm.createContext(sb)}
function loadGame(){const html=fs.readFileSync(path.join(root,'index.html'),'utf8');
 const m=html.match(/<script src="words\.js"><\/script>\s*<script>([\s\S]*?)<\/script>\s*<\/body>/);if(!m)throw new Error('no game script');
 const c=makeContext();vm.runInContext(fs.readFileSync(path.join(root,'words.js'),'utf8'),c);vm.runInContext(m[1],c);vm.runInContext(T,c);return c}
const T=String.raw`
function __rng(a){return function(){a|=0;a=a+0x6D2B79F5|0;var t=Math.imul(a^a>>>15,1|a);t=t+Math.imul(t^t>>>7,61|t)^t;return((t^t>>>14)>>>0)/4294967296}}
function bossFight(words,lvl,N,diffN,secs,seed,stand){
 Math.random=__rng(seed);mode='free';diff=diffN;reset();
 if(typeof tlogDownload!=='undefined')tlogDownload=function(){};if(typeof tlogSend!=='undefined')tlogSend=function(){};
 var pool=[],board={};words.forEach(function(w,r){w.split('').forEach(function(ch,i){board[i+','+(r*2)]=pool.length;pool.push({ch:ch,lvl:1})})});
 g.pool=pool;g.board=board;g.starter=false;g.level=lvl;recompute(true);state='play';
 g.t=130+75*(N-1)-.01;g.bossN=N-1;g.nextBoss=1e9;g.enemies=[];spawnBoss();var b=g.enemies[g.enemies.length-1];
 var hp0=b.max,hits=0,dmgIn=0,nan=false,k0=g.bossKills,_hp=hitPlayer;hitPlayer=function(d,src){var before=g.hp;_hp(d,src);if(g.hp<before)hits++};
 var st={dx:0,dy:0,t:0},dt=.05,t=0,dead=null,minD=1e9;
 for(;t<secs;t+=dt){g.spawn=1e9;g.need=1e12;g.hp=s.maxHp;
  if(!stand){st.t-=dt;if(st.t<=0){st.t=.15;var a=Math.atan2(g.y-b.y,g.x-b.x)+.9,tx=b.x+Math.cos(a)*(220+g.boardR),ty=b.y+Math.sin(a)*(220+g.boardR),dx=tx-g.x,dy=ty-g.y,dd=Math.hypot(dx,dy)||1;st.dx=dx/dd;st.dy=dy/dd}
   g.x+=st.dx*s.speed*dt;g.y+=st.dy*s.speed*dt}
  __tick(dt*1000);update(dt);if(state!=='play')state='play';dmgIn+=Math.max(0,s.maxHp-g.hp);
  for(var i=0;i<g.enemies.length;i++){var q=g.enemies[i];if(q.boss&&q.hp!==q.hp)nan=true}minD=Math.min(minD,Math.hypot(b.x-g.x,b.y-g.y));
  if(g.bossKills>k0||!g.enemies.some(function(q){return q.boss&&(q===b||(b.grp&&q.grp===b.grp))})){dead=t;break}}
 hitPlayer=_hp;
 return {boss:N,type:b.type||'',v:b.v,hp:Math.round(hp0),left:Math.round(Math.max(0,b.hp)),killedIn:dead==null?null:+dead.toFixed(1),hits:hits,dmgIn:Math.round(dmgIn),maxHp:Math.round(s.maxHp),nan:nan,closest:Math.round(minD),bossKills:g.bossKills}}`;
const out=[];
for(const N of range(OPT.bosses)){const rs=[];for(let sd=0;sd<OPT.seeds;sd++){const c=loadGame();rs.push(vm.runInContext('bossFight('+JSON.stringify(OPT.words)+','+OPT.level+','+N+','+OPT.diff+','+OPT.secs+','+(500+sd)+','+OPT.stand+')',c))}out.push(rs)}
if(OPT.json){console.log(JSON.stringify(out));return}
console.log('board '+OPT.words.join(' ')+'  level '+OPT.level+'  diff '+OPT.diff+(OPT.stand?'  (standing still)':'  (circling)'));
for(const rs of out){const r=rs[0];const k=rs.map(x=>x.killedIn==null?'alive':x.killedIn+'s').join('/');
 console.log('boss '+String(r.boss).padStart(2)+' ('+r.v+(r.type?' '+r.type:'')+') health '+String(r.hp).padStart(7)+'  died after '+k+'  hits on you '+rs.map(x=>x.hits).join('/')+'  damage taken '+rs.map(x=>x.dmgIn).join('/')+' (max health '+r.maxHp+')'+(rs.some(x=>x.nan)?'  NaN HEALTH!':'')+(rs.some(x=>x.left>0)?'  left '+rs.map(x=>x.left).join('/'):''))}
