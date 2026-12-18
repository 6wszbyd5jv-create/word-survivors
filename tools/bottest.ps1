# Bot balance test for Word Survivors (headless Edge). Run from the project folder:
#   powershell -NoProfile -ExecutionPolicy Bypass -File tools\bottest.ps1 -runs 8 -maxT 600
# Three bot skill levels play whole runs with unlimited hints and report how far they get.
param([int]$runs=8,[int]$maxT=600,[string]$skills='careless,average,careful')
$root=Split-Path $PSScriptRoot -Parent
$h=[IO.File]::ReadAllText("$root\index.html")
$head='<script>window.__errs=[];window.addEventListener("error",function(e){__errs.push(e.message+" @"+e.lineno)});</script><script src="words.js">'
$h=$h.Replace('<script src="words.js">',$head)
foreach($skill in $skills.Split(',')){
$t=@"
<script>
var SK={
 careless:{react:.45,R:80,hints:2,pick:"random"},
 average:{react:.2,R:130,hints:8,pick:"bag"},
 careful:{react:.05,R:170,hints:60,pick:"smart"}}["$skill"];
function botBuild(){g.hints=99;var n=0;while(n++<SK.hints){var h0=g.hints;hintB();if(g.hints===h0)break}confirmB();if(state==="spell")keepOldB()}
function botPick(){var best=0,bv=-1e9;
 choices.forEach(function(c,i){var L=c.letter,own=g.pool.filter(function(p){return p.ch===L}).length,v;
  if(SK.pick==="random")v=Math.random();
  else if(SK.pick==="bag")v=(BAG.split(L).length-1)+(VOWELS.indexOf(L)>=0?2:0);
  else v=(VOWELS.indexOf(L)>=0?3:(own?2:5))+Math.random();
  if(v>bv){bv=v;best=i}});pickChoice(best)}
var steer={dx:0,dy:0,t:0};
function botSteer(){
 var bs=g.enemies.filter(function(e){return e.boss}),tx,ty;
 if(bs.length&&SK.react<.3){var b=bs[0],a=Math.atan2(g.y-b.y,g.x-b.x)+0.9;tx=b.x+Math.cos(a)*(250+g.boardR);ty=b.y+Math.sin(a)*(250+g.boardR)}else{var an=g.t*0.5;tx=g.x+Math.cos(an)*100;ty=g.y+Math.sin(an)*100}
 var dx=tx-g.x,dy=ty-g.y,d=Math.hypot(dx,dy)||1;dx/=d;dy/=d;
 g.enemies.forEach(function(e){var ex=g.x-e.x,ey=g.y-e.y,ed=Math.hypot(ex,ey)||1,R=SK.R+g.boardR;if(ed<R){var w2=(R-ed)/R*2.2;dx+=ex/ed*w2;dy+=ey/ed*w2}});
 var dd=Math.hypot(dx,dy)||1;steer.dx=dx/dd;steer.dy=dy/dd}
function botMove(dt){steer.t-=dt;if(steer.t<=0){botSteer();steer.t=SK.react}g.x+=steer.dx*s.speed*dt;g.y+=steer.dy*s.speed*dt}
var W3=["TEA","SUN","SEA","ZOO","BIG","FOX","JAR","PEN","DOT","KEY","HAT","MAP","RUG","SKY","VAN","WAX","CUP","HUT","JET","OWL"];
function runBot(maxT,w){
 mode="free";diff=1;reset();
 defStatus[w.toLowerCase()]="found";startL=w.split("");confirmStart();
 var guard=0;
 while(guard++<80000&&g.t<maxT){
  if(state==="play"){botMove(0.05);update(0.05)}
  else if(state==="level")botPick();
  else if(state==="spell")botBuild();
  else break}
 return {w:w,t:Math.round(g.t),dead:state==="dead",lvl:g.level,boss:g.bossKills,placed:g.lets.length,pool:g.pool.length}}
setTimeout(function(){try{localStorage.setItem("wordsurv_seen","1");window.requestAnimationFrame=function(){};var out=[];
 for(var r=0;r<$runs;r++)out.push(runBot($maxT,W3[r%W3.length]));
 var ts=out.map(function(o){return o.t}).sort(function(a,b){return a-b}),surv=out.filter(function(o){return !o.dead}).length;
 var bucket={};out.forEach(function(o){if(o.dead){var k=Math.floor(o.t/100)*100;bucket[k]=(bucket[k]||0)+1}});
 document.title=JSON.stringify({skill:"$skill",runs:out.length,survived:surv,pct:Math.round(100*surv/out.length),median:ts[Math.floor(ts.length/2)],avgBoss:+(out.reduce(function(a,o){return a+o.boss},0)/out.length).toFixed(1),avgLvl:Math.round(out.reduce(function(a,o){return a+o.lvl},0)/out.length),unplaced:Math.round(100*(1-out.reduce(function(a,o){return a+o.placed},0)/out.reduce(function(a,o){return a+o.pool},0))),deathsPer100s:bucket,earlyDeaths:out.filter(function(o){return o.dead&&o.t<200}).map(function(o){return o.w+"@"+o.t}),err:__errs.join(";")})
 }catch(e){document.title="EXC "+e.message+" "+(e.stack||"").slice(0,200)}},300);
</script></body>
"@
[IO.File]::WriteAllText("$root\t_bot.html",$h.Replace('</body>',$t))
$o=& "C:\Program Files (x86)\Microsoft\Edge\Application\msedge.exe" --headless=new --disable-gpu --virtual-time-budget=90000 --dump-dom "file:///$($root -replace '\\','/')/t_bot.html" 2>&1 | Out-String
$i=$o.IndexOf('<title'); if($i -ge 0){ ($o.Substring($i,[Math]::Min(1200,$o.Length-$i)) -split '</title>')[0] -replace '<title>','' } else { "no result for $skill" }
Remove-Item "$root\t_bot.html" -ErrorAction SilentlyContinue
}
