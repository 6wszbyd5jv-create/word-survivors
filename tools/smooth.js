// Measures how smoothly the guns move (run with node). Reports big jumps in barrel angle and slide position per frame.
//   node tools/smooth.js
'use strict';
process.argv.push('--words', 'FIRE', '--mins', '0');
const fs = require('fs'), path = require('path'), vm = require('vm');
const src = fs.readFileSync(path.join(__dirname, 'sim.js'), 'utf8');
const m = {}; new Function('module', 'exports', 'require', '__dirname', '__filename', src.replace(/\/\/ ---------- letter lab[\s\S]*$/, 'module.exports={loadGame};'))(m, {}, require, __dirname, path.join(__dirname, 'sim.js'));
const c = m.exports.loadGame();
const out = vm.runInContext(String.raw`
(function(){Math.random=mulberry32(77);mode='free';diff=1;reset();startL=['T','E','A'];confirmStart();tlogDownload=function(){};tlogSend=function(){};
 g.pool='FIRESKATLOB'.split('').map(function(ch){return {ch:ch,lvl:1}});g.board={'0,0':0,'1,0':1,'2,0':2,'3,0':3,'3,1':4,'3,2':5,'3,3':6,'4,3':7,'0,1':8,'0,2':9,'0,3':10};recompute(true);
 var st={dx:0,dy:0,t:0},prev={},bigA=0,bigU=0,frames=0,sumA=0,sumU=0;
 for(var i=0;i<20*120;i++){g.hp=s.maxHp;st.t-=.05;if(st.t<=0){botSteer(st);st.t=.15}g.x+=st.dx*s.speed*.05;g.y+=st.dy*s.speed*.05;__tick(50);update(.05);if(state!=='play'){if(state==='level'){g.need=1e9;state='play'}else state='play'}
  g.weps.forEach(function(w){if(NOBARREL.includes(w.ch))return;var p=prev[w.word];if(p){var da=Math.abs(Math.atan2(Math.sin(w.aim-p.a),Math.cos(w.aim-p.a))),du=Math.hypot(w.dx-p.x,w.dy-p.y);frames++;sumA+=da;sumU+=du;if(da>.35)bigA++;if(du>8)bigU++}prev[w.word]={a:w.aim,x:w.dx,y:w.dy}})}
 return {guns:g.weps.filter(function(w){return !NOBARREL.includes(w.ch)}).map(function(w){return w.word}),frames:frames,aimJumpsOver20deg:bigA,slideJumpsOver8px:bigU,avgTurnDegPerFrame:+(sumA/frames*57.3).toFixed(2),avgSlidePxPerFrame:+(sumU/frames).toFixed(2)}})()`, c);
console.log(JSON.stringify(out));
