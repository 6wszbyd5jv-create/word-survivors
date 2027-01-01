// Fast "pressure test" for Word Survivors. Runs the real game code in Node (no browser, no drawing).
//
//   node tools/sim.js                      (default: 6 starter words, Hard, 8 minutes each)
//   node tools/sim.js --words TEA,FOX --diff 1 --mins 10 --seeds 2 --json
//
// The bot CANNOT die. Instead we keep a pretend health bar and record when it WOULD have died,
// plus how much damage comes in and how much healing goes out each minute. That makes the test
// fair even though the bot dodges worse than a person: we compare builds by pressure, not by luck.
// Node: %LOCALAPPDATA%\Programs\node-v24.24.0-win-x64\node.exe (see PROJECT_LOG.md).
'use strict';
const fs = require('fs'), path = require('path'), vm = require('vm');
const root = path.join(__dirname, '..');

function arg(name, def) { const i = process.argv.indexOf('--' + name); return i > 0 ? process.argv[i + 1] : def; }
const OPT = {
  words: arg('words', 'TEA,FOX,SUN,MIX,FAT,WAX').toUpperCase().split(','),
  diff: +arg('diff', 2), mins: +arg('mins', 8), seeds: +arg('seeds', 1), json: process.argv.includes('--json'),
  dt: +arg('dt', 0.05), hints: +arg('hints', 6)
};

// ---------- a fake browser, just enough for the game to load and run its update() ----------
function makeContext() {
  const noop = () => {};
  const ctx2d = new Proxy({}, { get: (t, k) => (k in t ? t[k] : (k === 'measureText' ? () => ({ width: 10 }) : (k === 'createRadialGradient' || k === 'createLinearGradient' ? () => ({ addColorStop: noop }) : (k === 'createPattern' ? () => ({}) : (k === 'getImageData' ? () => ({ data: [0, 0, 0, 0] }) : noop))))), set: (t, k, v) => { t[k] = v; return true; } });
  const canvas = { getContext: () => ctx2d, addEventListener: noop, width: 1000, height: 650, style: {} };
  const store = {};
  let now = 0;
  const sandbox = {
    console, Math, JSON, Date, Set, Map, Array, Object, Number, String, Boolean, RegExp, Error, Promise, Uint32Array, Float32Array, Proxy, Symbol, parseInt, parseFloat, isNaN, isFinite,
    innerWidth: 1000, innerHeight: 650, devicePixelRatio: 1,
    document: { getElementById: () => canvas, createElement: () => canvas, body: { appendChild: noop }, addEventListener: noop },
    navigator: { userAgent: 'node' },
    localStorage: { getItem: k => (k in store ? store[k] : null), setItem: (k, v) => { store[k] = String(v); }, removeItem: k => { delete store[k]; } },
    performance: { now: () => now },
    requestAnimationFrame: noop, cancelAnimationFrame: noop,
    setTimeout: (f) => 0, clearTimeout: noop, setInterval: () => 0, clearInterval: noop,
    addEventListener: noop, removeEventListener: noop,
    fetch: () => Promise.resolve({ ok: false, json: () => Promise.resolve({}) }),
    URL: { createObjectURL: () => '', revokeObjectURL: noop }, Blob: function () {},
    AbortController: function () { this.signal = {}; this.abort = noop; },
    Audio: function () { this.play = noop; },
  };
  sandbox.window = sandbox; sandbox.globalThis = sandbox; sandbox.self = sandbox;
  sandbox.__tick = (ms) => { now += ms; };
  return vm.createContext(sandbox);
}

function loadGame() {
  const html = fs.readFileSync(path.join(root, 'index.html'), 'utf8');
  const m = html.match(/<script src="words\.js"><\/script>\s*<script>([\s\S]*?)<\/script>\s*<\/body>/);
  if (!m) throw new Error('could not find the game script in index.html');
  const c = makeContext();
  vm.runInContext(fs.readFileSync(path.join(root, 'words.js'), 'utf8'), c, { filename: 'words.js' });
  vm.runInContext(m[1], c, { filename: 'game.js' });
  vm.runInContext(BOT, c, { filename: 'bot.js' });
  return c;
}

// ---------- the bot (runs inside the game) ----------
const BOT = String.raw`
var __now=0,KEEP=${+arg('keep',110)},DODGE=${+arg('dodge',70)};   // KEEP = how close it stays to the nearest number, DODGE = how close before it backs off
function botSteer(st){
 var bs=g.enemies.filter(function(e){return e.boss}),tx,ty;
 var gm=null,gd=420;for(var i=0;i<g.gems.length;i++){var q=g.gems[i],d=Math.hypot(q.x-g.x,q.y-g.y);if(d<gd){gd=d;gm=q}}
 if(bs.length){var b=bs[0],a=Math.atan2(g.y-b.y,g.x-b.x)+0.9;tx=b.x+Math.cos(a)*(250+g.boardR);ty=b.y+Math.sin(a)*(250+g.boardR)}
 else if(gm&&gd<KEEP*1.5){tx=gm.x;ty=gm.y}
 else{var ne=null,nd=1e9;for(var i=0;i<g.enemies.length;i++){var e=g.enemies[i],d=Math.hypot(e.x-g.x,e.y-g.y);if(d<nd){nd=d;ne=e}}
  if(ne){var a2=Math.atan2(g.y-ne.y,g.x-ne.x)+.6;tx=ne.x+Math.cos(a2)*(KEEP+g.boardR);ty=ne.y+Math.sin(a2)*(KEEP+g.boardR)}   // stay close enough to hit, circling
  else if(gm){tx=gm.x;ty=gm.y}else{var an=g.t*0.5;tx=g.x+Math.cos(an)*100;ty=g.y+Math.sin(an)*100}}
 var dx=tx-g.x,dy=ty-g.y,dd=Math.hypot(dx,dy)||1;dx/=dd;dy/=dd;
 for(var i=0;i<g.enemies.length;i++){var e=g.enemies[i],ex=g.x-e.x,ey=g.y-e.y,ed=Math.hypot(ex,ey)||1,R=DODGE+g.boardR;if(ed<R){var w2=(R-ed)/R*2.2;dx+=ex/ed*w2;dy+=ey/ed*w2}}
 var n=Math.hypot(dx,dy)||1;st.dx=dx/n;st.dy=dy/n}
function botPick(){var best=0,bv=-1e9,vr=g.pool.filter(function(p){return VOWELS.indexOf(p.ch)>=0}).length/Math.max(1,g.pool.length);
 choices.forEach(function(c,i){if(c.taken)return;var L=c.letter,vow=VOWELS.indexOf(L)>=0,freq=BAG.split(L).length-1;
  var v=(vow?(vr<.4?10:0):(vr>=.4?10:0))+freq*.5+Math.random()*.5;if(v>bv){bv=v;best=i}});pickChoice(best)}
function botBuild(H){var n=0;while(n++<H){g.hints=99;var h0=g.hints;hintB();if(g.hints===h0)break}confirmB();if(state==='spell')keepOldB()}
function runSim(word,diffN,maxT,seed,dt,H){
 Math.random=mulberry32(seed);mode='free';diff=diffN;reset();startL=word.split('');confirmStart();
 tlogDownload=function(){};tlogSend=function(){};
 var st={dx:0,dy:0,t:0},V=s.maxHp,dieT=null,minHp=V,mins=[],cur={dmg:0,heal:0,kills:0},lastKills=0,lvT=[],levels=[];
 var _hp=hitPlayer,EV=[],_th=tlogHurt;tlogHurt=function(src,d,tick){if(!tick&&g.t>90&&g.t<180&&EV.length<40)EV.push(Math.round(g.t)+'s '+src+' '+Math.round(d)+' ('+g.enemies.length+' alive, boss '+g.enemies.filter(function(e){return e.boss}).length+')');_th(src,d,tick)};
 var guard=0;
 while(guard++<2e6&&g.t<maxT){
  if(state==='play'){
   st.t-=dt;if(st.t<=0){botSteer(st);st.t=.15}
   g.x+=st.dx*s.speed*dt;g.y+=st.dy*s.speed*dt;
   var base=s.maxHp*.5;g.hp=base;var t0=g.t;
   __tick(dt*1000);update(dt);
   if(state==='dead'){state='play'}
   var dh=g.hp-base;if(dh<0)cur.dmg-=dh;else cur.heal+=dh;
   V=Math.min(s.maxHp,V+dh);if(V<minHp)minHp=V;if(V<=0&&dieT===null)dieT=g.t;
   if(Math.floor(g.t/60)>mins.length){mins.push({m:mins.length+1,dmg:Math.round(cur.dmg),heal:Math.round(cur.heal),kills:g.kills-lastKills,alive:g.enemies.length,lv:g.level,maxHp:Math.round(s.maxHp)});cur={dmg:0,heal:0};lastKills=g.kills}
  }
  else if(state==='level'){lvT.push(Math.round(g.t));botPick()}
  else if(state==='spell')botBuild(H);
  else break}
 var gaps=[];for(var i=1;i<lvT.length;i++)gaps.push(lvT[i]-lvT[i-1]);
 var dealt={};if(TLOG){for(var k in TLOG.dealt)dealt[k]=Math.round(TLOG.dealt[k])}
 return {word:word,seed:seed,wouldDie:dieT===null?null:Math.round(dieT),level:g.level,kills:g.kills,bosses:g.bossKills,words:g.words.slice(),firstLevels:lvT.slice(0,6),gaps:gaps,mins:mins,dealt:dealt,ev:EV,hurt:TLOG?Object.fromEntries(Object.entries(TLOG.hurt).map(function(e){return [e[0],Math.round(e[1])]})):{}}}
`;

// ---------- letter lab:  node tools/sim.js --lab [--rounds 4] [--write] [--secs 120] [--level 1] ----------
// Each letter alone (letter + E + A), cannot die, no level-ups, same seeds and dodging for all.
// Measures health destroyed. --rounds N tunes each letter's CAL so power follows its Scrabble points
// (power target = .75 + .12 x points). --write saves the tuned CAL into index.html.
if (process.argv.includes('--lab')) {
  const LAB = String.raw`
  function labRun(ch,seed,secs,lvl){Math.random=mulberry32(seed);mode='free';diff=1;reset();
   g.pool=[{ch:ch,lvl:1},{ch:'E',lvl:1},{ch:'A',lvl:1}];g.board={'0,0':0,'1,0':1,'2,0':2};g.starter=false;g.level=lvl;recompute(true);state='play';
   tlogDownload=function(){};tlogSend=function(){};var kh=0,_k=kill;kill=function(e){kh+=e.max||0;_k(e)};var st={dx:0,dy:0,t:0};
   for(var i=0;i<secs*20;i++){g.need=1e12;g.hp=s.maxHp;st.t-=.05;if(st.t<=0){botSteer(st);st.t=.15}g.x+=st.dx*s.speed*.05;g.y+=st.dy*s.speed*.05;__tick(50);update(.05);if(state!=='play')state='play'}
   kill=_k;return kh}`;
  const c = loadGame(); vm.runInContext(LAB, c);
  if (process.argv.includes('--shapes')) {   // same 9 letters: one long row vs a 3x3 dense block vs a 5+4 mixed board
    vm.runInContext(String.raw`function shapeRun(letters,shape,seed,secs,lvl){Math.random=mulberry32(seed);mode='free';diff=1;reset();
     g.pool=letters.split('').map(function(ch){return {ch:ch,lvl:1}});var b={};
     for(var i=0;i<9;i++){var x,y;if(shape==='long'){x=i;y=0}else if(shape==='dense'){x=i%3;y=Math.floor(i/3)}else{x=i<5?i:i-5+1;y=i<5?0:1}b[x+','+y]=i}
     g.board=b;g.starter=false;g.level=lvl;recompute(true);state='play';var info=g.nWords+'w/'+g.nConn+'x';
     tlogDownload=function(){};tlogSend=function(){};var kh=0,_k=kill;kill=function(e){kh+=e.max||0;_k(e)};var st={dx:0,dy:0,t:0};
     for(var i=0;i<secs*20;i++){g.need=1e12;g.hp=s.maxHp;st.t-=.05;if(st.t<=0){botSteer(st);st.t=.15}g.x+=st.dx*s.speed*.05;g.y+=st.dy*s.speed*.05;__tick(50);update(.05);if(state!=='play')state='play'}
     kill=_k;return kh}`, c);
    const sets = (arg('sets', 'STRANGELY,PLOWBRICK,FLAMESHOT,DRIVEMUNK')).split(','), secs = +arg('secs', 90), lvl = +arg('level', 1), seeds = +arg('lseeds', 2);
    const tot = { long: 0, dense: 0, mixed: 0 };
    for (const L of sets) { const row = []; for (const sh of ['long', 'dense', 'mixed']) { let s = 0; for (let k = 0; k < seeds; k++) s += vm.runInContext(`shapeRun('${L}','${sh}',${9000 + k},${secs},${lvl})`, c); s /= seeds; tot[sh] += s; row.push(sh + ' ' + Math.round(s)); } console.log(L + ': ' + row.join('  ')); }
    console.log(`total: long ${Math.round(tot.long)}  dense ${Math.round(tot.dense)}  mixed ${Math.round(tot.mixed)}  | dense/long x${(tot.dense / tot.long).toFixed(2)}  mixed/long x${(tot.mixed / tot.long).toFixed(2)}`);
    return;
  }
  if (process.argv.includes('--boosts')) {   // boost lab: weapon + 3 x boost letter vs weapon + 3 x filler (A = magnet, no damage)
    vm.runInContext(String.raw`function boostRun(w,bl,seed,secs,lvl){Math.random=mulberry32(seed);mode='free';diff=1;reset();
     g.pool=[{ch:w,lvl:1},{ch:bl,lvl:1},{ch:bl,lvl:1},{ch:bl,lvl:1}];g.board={'0,0':0,'1,0':1,'2,0':2,'3,0':3};g.starter=false;g.level=lvl;recompute(true);state='play';
     tlogDownload=function(){};tlogSend=function(){};var kh=0,_k=kill;kill=function(e){kh+=e.max||0;_k(e)};var st={dx:0,dy:0,t:0};
     for(var i=0;i<secs*20;i++){g.need=1e12;g.hp=s.maxHp;st.t-=.05;if(st.t<=0){botSteer(st);st.t=.15}g.x+=st.dx*s.speed*.05;g.y+=st.dy*s.speed*.05;__tick(50);update(.05);if(state!=='play')state='play'}
     kill=_k;return kh}`, c);
    const W = arg('weapon', 'S'), secs = +arg('secs', 120), lvl = +arg('level', 1), seeds = +arg('lseeds', 3);
    const run = bl => { let s = 0; for (let k = 0; k < seeds; k++) s += vm.runInContext(`boostRun('${W}','${bl}',${9000 + k},${secs},${lvl})`, c); return s / seeds; };
    const base = run('A'), out = {};
    for (const bl of 'BCDEFGHIJKLMNOPQRSTUVWXYZ'.split('')) out[bl] = run(bl) / base;
    const med = Object.values(out).sort((a, b) => a - b)[12];
    console.log(`weapon ${W}, level ${lvl}: plain filler = ${Math.round(base)} health destroyed; median boost gain x${med.toFixed(2)}`);
    for (const bl of Object.keys(out).sort((a, b) => out[b] - out[a])) console.log(`  ${bl} x${out[bl].toFixed(2)} of plain  (gain ${(out[bl] - 1 >= 0 ? '+' : '')}${((out[bl] - 1) * 100).toFixed(0)}%)`);
    return;
  }
  const letters = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ'.split(''), secs = +arg('secs', 120), lvl = +arg('level', 1), seeds = +arg('lseeds', 3), rounds = +arg('rounds', 0);
  const PTS = vm.runInContext('PTS', c), CAL = vm.runInContext('CAL', c);
  const target = ch => .75 + .12 * PTS[ch];
  const measure = () => { const out = {}; for (const ch of letters) { let s = 0; for (let k = 0; k < seeds; k++) s += vm.runInContext(`labRun('${ch}',${9000 + k},${secs},${lvl})`, c); out[ch] = s / seeds; } return out; };
  const corr = m => { const xs = letters.map(target), ys = letters.map(ch => Math.log(Math.max(1, m[ch]))); const mx = xs.reduce((a, b) => a + b) / 26, my = ys.reduce((a, b) => a + b) / 26; let sxy = 0, sxx = 0, syy = 0; xs.forEach((x, i) => { sxy += (x - mx) * (ys[i] - my); sxx += (x - mx) ** 2; syy += (ys[i] - my) ** 2; }); return sxy / Math.sqrt(sxx * syy); };
  const spread = m => { const r = letters.map(ch => m[ch] / target(ch)), med = r.slice().sort((a, b) => a - b)[13]; return Math.max(...r.map(x => Math.max(x / med, med / x))); };
  let m = measure();
  console.log(`round 0: match to points ${corr(m).toFixed(2)}, worst letter is x${spread(m).toFixed(2)} off`);
  for (let r = 1; r <= rounds; r++) {
    const ratio = letters.map(ch => m[ch] / target(ch)).sort((a, b) => a - b)[13];   // median power per target point
    for (const ch of letters) { const want = ratio * target(ch), have = Math.max(1, m[ch]); CAL[ch] = Math.min(15, Math.max(.02, (CAL[ch] || 1) * Math.pow(want / have, .75))); }
    m = measure();
    console.log(`round ${r}: match to points ${corr(m).toFixed(2)}, worst letter is x${spread(m).toFixed(2)} off`);
  }
  for (const ch of letters.slice().sort((a, b) => m[b] - m[a])) console.log(`  ${ch} ${String(PTS[ch]).padStart(2)}pt  ${String(Math.round(m[ch])).padStart(6)} health destroyed  (x${(m[ch] / target(ch) / (letters.map(q => m[q] / target(q)).sort((a, b) => a - b)[13])).toFixed(2)} of target)  CAL ${(+CAL[ch]).toFixed(3)}`);
  if (process.argv.includes('--write')) {
    const file = path.join(root, 'index.html'); let html = fs.readFileSync(file, 'utf8');
    const txt = letters.map(ch => ch + ':' + (+CAL[ch]).toFixed(3)).join(',');
    html = html.replace(/const CAL=\{[^}]*\};/, 'const CAL={' + txt + '};'); fs.writeFileSync(file, html); console.log('CAL written to index.html');
  }
  return;
}

// ---------- run (several Node processes side by side with --par N) ----------
const t0 = Date.now();
const results = [];
const PAR = +arg('par', 1);
if (PAR > 1 && !process.env.SIM_CHILD) {
  const { spawn } = require('child_process');
  const jobs = [];
  for (const w of OPT.words) for (let sd = 0; sd < OPT.seeds; sd++) jobs.push({ w, sd });
  let running = 0, idx = 0;
  const next = () => {
    if (idx >= jobs.length) { if (running === 0) finish(); return; }
    const j = jobs[idx++]; running++;
    const a = [__filename, '--keep', String(arg('keep',110)), '--dodge', String(arg('dodge',70)), '--words', j.w, '--seeds', '1', '--seed0', String(j.sd), '--diff', String(OPT.diff), '--mins', String(OPT.mins), '--dt', String(OPT.dt), '--hints', String(OPT.hints), '--json'];
    const p = spawn(process.execPath, a, { env: Object.assign({}, process.env, { SIM_CHILD: '1' }) });
    let out = ''; p.stdout.on('data', d => out += d); p.stderr.on('data', d => process.stderr.write(d));
    p.on('close', () => { try { results.push(...JSON.parse(out.trim().split('\n').pop())); } catch (e) { console.error('job failed', j, e.message); } running--; next(); });
  };
  for (let i = 0; i < PAR; i++) next();
  return;
}
const SEED0 = +arg('seed0', 0);
for (const w of OPT.words) for (let sd = SEED0; sd < SEED0 + OPT.seeds; sd++) {
  const c = loadGame();
  const r = vm.runInContext(`runSim(${JSON.stringify(w)},${OPT.diff},${OPT.mins * 60},${900 + sd},${OPT.dt},${OPT.hints})`, c);
  r.secs = +((Date.now() - t0) / 1000).toFixed(1);
  results.push(r);
}
finish();

function finish() {
  if (OPT.json) { console.log(JSON.stringify(results)); return; }
  const mm = t => t == null ? 'never' : Math.floor(t / 60) + ':' + String(t % 60).padStart(2, '0');
  results.sort((a, b) => (a.word + a.seed).localeCompare(b.word + b.seed));
  for (const r of results) {
    console.log(`${r.word} seed${r.seed}: would die ${mm(r.wouldDie)}, level ${r.level}, bosses ${r.bosses}, kills ${r.kills}, first level-ups at ${r.firstLevels.join(',')}s`);
    console.log('   per minute  dmg in / heal / kills / alive: ' + r.mins.map(x => `${x.m}:${x.dmg}/${x.heal}/${x.kills}/${x.alive}`).join('  '));
    if(process.argv.includes('--trace'))console.log('   hits 1:30-3:00: '+(r.ev||[]).join(' | '));
    console.log('   hurt by: ' + Object.entries(r.hurt||{}).sort((a, b) => b[1] - a[1]).map(e => e[0] + '=' + e[1]).join(' '));
    console.log('   top damage: ' + Object.entries(r.dealt).sort((a, b) => b[1] - a[1]).slice(0, 4).map(e => e[0] + '=' + e[1]).join(' '));
  }
  // summary: median would-die time, and per minute the median "pressure" = damage in / (max health + healing)
  const med = a => { const b = a.slice().sort((x, y) => x - y); return b.length ? b[Math.floor(b.length / 2)] : null; };
  const dies = results.map(r => r.wouldDie == null ? OPT.mins * 60 : r.wouldDie);
  const P = [];
  for (let m = 1; m <= OPT.mins; m++) { const v = results.map(r => r.mins[m - 1]).filter(Boolean).map(x => x.dmg / (x.maxHp + x.heal)); if (v.length) P.push(m + ':' + med(v).toFixed(2)); }
  console.log(`\nSUMMARY  runs ${results.length}  median would-die ${mm(med(dies))}  (fastest ${mm(Math.min(...dies))}, slowest ${mm(Math.max(...dies))})`);
  console.log('pressure per minute (1.0 = a full health bar of damage that minute): ' + P.join('  '));
  console.log(`done in ${((Date.now() - t0) / 1000).toFixed(1)}s`);
}
