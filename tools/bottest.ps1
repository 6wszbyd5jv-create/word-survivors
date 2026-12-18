# Bot balance test for Word Survivors (headless Edge). Run from the project folder:
#   powershell -NoProfile -ExecutionPolicy Bypass -File tools\bottest.ps1
#   (options: -runs 10  -maxT 1500  -skills careless,average,careful)
#
# Three bot skill levels play whole runs with NO normal time limit (maxT is only a safety cap).
# Every skill plays the SAME starter words and the SAME random seeds, so numbers compare fairly
# and a rerun gives the same answer.
#
# What it reports, per skill:
#   death    - median / quartiles of the time of death (capped runs count as maxT)
#   target   - the goal for that skill and whether the median is inside it
#   bossKill - median time each boss (1st, 2nd, 3rd...) was killed
#   per2min  - how many runs ended in each 2-minute window ("0-2", "2-4", ...)
#   early    - starter words that died in the first 3 minutes (bad starts)
#
# Targets (agreed with Noah on 2026-12-17):
#   careless: dies at 2-4 minutes   average: dies at 8-12 minutes   careful: often past 20 minutes
param([int]$runs=10,[int]$maxT=1500,[string]$skills='careless,average,careful')
$root=Split-Path $PSScriptRoot -Parent
$h=[IO.File]::ReadAllText("$root\index.html")
$head='<script>window.__errs=[];window.addEventListener("error",function(e){__errs.push(e.message+" @"+e.lineno)});</script><script src="words.js">'
$h=$h.Replace('<script src="words.js">',$head)
foreach($skill in $skills.Split(',')){
$t=@"
<script>
// react = seconds between steering decisions, R = how far away it starts dodging, hints = hint words per build screen
var SK={
 careless:{react:.8,R:40,hints:1,pick:"random",kite:false,lo:120,hi:240},
 average:{react:.2,R:120,hints:6,pick:"ok",kite:true,lo:480,hi:720},
 careful:{react:.05,R:170,hints:99,pick:"smart",kite:true,lo:1200,hi:1e9}}["$skill"];
function botBuild(){g.hints=99;var n=0;while(n++<SK.hints){var h0=g.hints;hintB();if(g.hints===h0)break}confirmB();if(state==="spell")keepOldB()}
function botPick(){var best=0,bv=-1e9,vr=g.pool.filter(function(p){return VOWELS.indexOf(p.ch)>=0}).length/Math.max(1,g.pool.length);
 choices.forEach(function(c,i){var L=c.letter,vow=VOWELS.indexOf(L)>=0,freq=BAG.split(L).length-1,v;
  if(SK.pick==="random")v=Math.random();
  else if(SK.pick==="ok")v=freq+Math.random()*3;                                   // common letters, a bit random
  else v=(vow?(vr<.4?10:0):(vr>=.4?10:0))+freq*.5+(L==="E"||L==="O"?1:0);          // keep about 40% vowels, then common letters
  if(v>bv){bv=v;best=i}});pickChoice(best)}
var steer={dx:0,dy:0,t:0};
function botSteer(){
 var bs=g.enemies.filter(function(e){return e.boss}),tx,ty;
 if(bs.length&&SK.kite){var b=bs[0],a=Math.atan2(g.y-b.y,g.x-b.x)+0.9;tx=b.x+Math.cos(a)*(250+g.boardR);ty=b.y+Math.sin(a)*(250+g.boardR)}else{var an=g.t*0.5;tx=g.x+Math.cos(an)*100;ty=g.y+Math.sin(an)*100}
 var dx=tx-g.x,dy=ty-g.y,d=Math.hypot(dx,dy)||1;dx/=d;dy/=d;
 g.enemies.forEach(function(e){var ex=g.x-e.x,ey=g.y-e.y,ed=Math.hypot(ex,ey)||1,R=SK.R+g.boardR;if(ed<R){var w2=(R-ed)/R*2.2;dx+=ex/ed*w2;dy+=ey/ed*w2}});
 var dd=Math.hypot(dx,dy)||1;steer.dx=dx/dd;steer.dy=dy/dd}
function botMove(dt){steer.t-=dt;if(steer.t<=0){botSteer();steer.t=SK.react}g.x+=steer.dx*s.speed*dt;g.y+=steer.dy*s.speed*dt}
var W3=["TEA","SUN","SEA","ZOO","BIG","FOX","JAR","PEN","DOT","KEY","HAT","MAP","RUG","SKY","VAN","WAX","CUP","HUT","JET","OWL"];
function runBot(maxT,w,seed){
 Math.random=mulberry32(seed);steer.t=0;
 mode="free";diff=1;reset();
 startL=w.split("");confirmStart();
 var bt=[],_k=kill;kill=function(e){if(e.boss)bt.push(Math.round(g.t));_k(e)};
 var guard=0;
 while(guard++<400000&&g.t<maxT){
  if(state==="play"){botMove(0.05);update(0.05)}
  else if(state==="level")botPick();
  else if(state==="spell")botBuild();
  else break}
 kill=_k;
 return {w:w,t:Math.round(g.t),dead:state==="dead",lvl:g.level,boss:bt}}
function med(a){if(!a.length)return null;var b=a.slice().sort(function(x,y){return x-y});return b[Math.floor(b.length/2)]}
function q(a,p){var b=a.slice().sort(function(x,y){return x-y});return b[Math.min(b.length-1,Math.floor(b.length*p))]}
function mmss(t){t=Math.round(t);return Math.floor(t/60)+":"+String(t%60).padStart(2,"0")}
setTimeout(function(){try{localStorage.setItem("wordsurv_seen","1");window.requestAnimationFrame=function(){};var out=[];
 for(var r=0;r<$runs;r++)out.push(runBot($maxT,W3[r%W3.length],7000+r));
 var ts=out.map(function(o){return o.t}),m=med(ts);
 var bk=[];for(var i=0;i<8;i++){var col=out.map(function(o){return o.boss[i]}).filter(function(x){return x!=null});if(col.length>=Math.ceil(out.length/2))bk.push((i+1)+":"+mmss(med(col)))}
 var win={};out.forEach(function(o){var k=o.dead?(Math.floor(o.t/120)*2)+"-"+(Math.floor(o.t/120)*2+2):"capped";win[k]=(win[k]||0)+1});
 document.title=JSON.stringify({skill:"$skill",runs:out.length,
  death:"median "+mmss(m)+" (middle half "+mmss(q(ts,.25))+" to "+mmss(q(ts,.75))+")",
  target:(SK.hi>1e8?"past "+mmss(SK.lo):mmss(SK.lo)+"-"+mmss(SK.hi))+(m>=SK.lo&&m<=SK.hi?" OK":m<SK.lo?" TOO HARD":" TOO EASY"),
  capped:out.filter(function(o){return !o.dead}).length,
  bossKill:bk.join(" "),per2min:win,
  early:out.filter(function(o){return o.dead&&o.t<180}).map(function(o){return o.w+"@"+mmss(o.t)}),
  err:__errs.join(";")})
 }catch(e){document.title="EXC "+e.message+" "+(e.stack||"").slice(0,200)}},300);
</script></body>
"@
[IO.File]::WriteAllText("$root\t_bot.html",$h.Replace('</body>',$t))
$o=& "C:\Program Files (x86)\Microsoft\Edge\Application\msedge.exe" --headless=new --disable-gpu --virtual-time-budget=600000 --dump-dom "file:///$($root -replace '\\','/')/t_bot.html" 2>&1 | Out-String
$i=$o.IndexOf('<title'); if($i -ge 0){ ($o.Substring($i,[Math]::Min(1600,$o.Length-$i)) -split '</title>')[0] -replace '<title>','' } else { "no result for $skill" }
Remove-Item "$root\t_bot.html" -ErrorAction SilentlyContinue
}
