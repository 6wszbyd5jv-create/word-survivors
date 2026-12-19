# Letter power lab for Word Survivors (headless Edge). Run from the project folder:
#   powershell -NoProfile -ExecutionPolicy Bypass -File tools\lettertest.ps1
#   (options: -secs 120  -level 1  -letters BCDFGHJKLMNPQRSTVWXYZ)
#
# Measures each consonant's weapon on its own, with no building and no dying:
# the crossword is always <letter> + E + A in a row, the hero cannot die, level-ups are off,
# and the same seeds and the same simple dodging are used for every letter.
# It reports how much number health each letter destroyed (killHP) and how many kills it got,
# next to the letter's Scrabble points, so we can see if rare letters really are stronger.
param([int]$secs=120,[int]$level=1,[string]$letters='ABCDEFGHIJKLMNOPQRSTUVWXYZ',[int]$seeds=3)
$root=Split-Path $PSScriptRoot -Parent
$h=[IO.File]::ReadAllText("$root\index.html")
$head='<script>window.__errs=[];window.addEventListener("error",function(e){__errs.push(e.message+" @"+e.lineno)});</script><script src="words.js">'
$h=$h.Replace('<script src="words.js">',$head)
$t=@"
<script>
var steer={dx:0,dy:0,t:0};
function botSteer(){var an=g.t*0.5,tx=g.x+Math.cos(an)*100,ty=g.y+Math.sin(an)*100;
 var dx=tx-g.x,dy=ty-g.y,d=Math.hypot(dx,dy)||1;dx/=d;dy/=d;
 g.enemies.forEach(function(e){var ex=g.x-e.x,ey=g.y-e.y,ed=Math.hypot(ex,ey)||1,R=120+g.boardR;if(ed<R){var w2=(R-ed)/R*2.2;dx+=ex/ed*w2;dy+=ey/ed*w2}});
 var dd=Math.hypot(dx,dy)||1;steer.dx=dx/dd;steer.dy=dy/dd}
function lab(ch,seed){
 Math.random=mulberry32(seed);steer.t=0;mode="free";diff=1;reset();
 g.pool=[{ch:ch,lvl:1},{ch:"E",lvl:1},{ch:"A",lvl:1}];g.board={"0,0":0,"1,0":1,"2,0":2};g.starter=false;g.level=$level;recompute(true);
 g.hp=s.maxHp=1e12;var kh=0,_k=kill;kill=function(e){kh+=e.max||0;_k(e)};
 for(var i=0;i<$secs*20;i++){g.need=1e12;g.hp=1e12;steer.t-=.05;if(steer.t<=0){botSteer();steer.t=.2}g.x+=steer.dx*s.speed*.05;g.y+=steer.dy*s.speed*.05;update(.05);if(state!=="play")state="play"}
 kill=_k;return {kh:kh,k:g.kills}}
setTimeout(function(){try{localStorage.setItem("wordsurv_seen","1");window.requestAnimationFrame=function(){};var rows=[];
 "$letters".split("").forEach(function(ch){var kh=0,k=0;for(var s0=0;s0<$seeds;s0++){var r=lab(ch,9000+s0);kh+=r.kh;k+=r.k}rows.push({ch:ch,pts:PTS[ch],killHP:Math.round(kh/$seeds),kills:Math.round(k/$seeds)})});
 rows.sort(function(a,b){return b.killHP-a.killHP});
 var n=rows.length,mx=rows.reduce(function(a,r){return a+r.pts},0)/n,my=rows.reduce(function(a,r){return a+r.killHP},0)/n,sxy=0,sxx=0,syy=0;
 rows.forEach(function(r){sxy+=(r.pts-mx)*(r.killHP-my);sxx+=(r.pts-mx)*(r.pts-mx);syy+=(r.killHP-my)*(r.killHP-my)});
 document.title=JSON.stringify({level:$level,secs:$secs,pointsVsPower:+(sxy/Math.sqrt(sxx*syy)).toFixed(2),rows:rows.map(function(r){return r.ch+" "+r.pts+"pt "+r.killHP+"hp "+r.kills+"k"}),err:__errs.join(";")})
 }catch(e){document.title="EXC "+e.message+" "+(e.stack||"").slice(0,200)}},300);
</script></body>
"@
[IO.File]::WriteAllText("$root\t_lab.html",$h.Replace('</body>',$t))
$o=& "C:\Program Files (x86)\Microsoft\Edge\Application\msedge.exe" --headless=new --disable-gpu --virtual-time-budget=600000 --dump-dom "file:///$($root -replace '\\','/')/t_lab.html" 2>&1 | Out-String
$i=$o.IndexOf('<title'); if($i -ge 0){ ($o.Substring($i,[Math]::Min(2000,$o.Length-$i)) -split '</title>')[0] -replace '<title>','' } else { "no result" }
Remove-Item "$root\t_lab.html" -ErrorAction SilentlyContinue
