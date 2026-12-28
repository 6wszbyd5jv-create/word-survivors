# Bot balance test for Word Survivors (headless Edge). Run from the project folder:
#   powershell -NoProfile -ExecutionPolicy Bypass -File tools\bottest.ps1
#   (options: -runs 10  -maxT 1500  -styles sloppy,lazy,tidy,long,dense)
#
# Bots with different BUILD STYLES. All of them dodge the same way (except "sloppy"), so any
# difference in how long they live comes from how they build their crossword.
#   sloppy - dodges badly, never edits, picks letters at random   (the floor)
#   lazy   - never moves a letter; just adds whole new words when they fit (hints)
#   tidy   - like lazy, but will pull out ONE word if that lets it place more letters
#   long   - takes the crossword apart every level-up and rebuilds it, preferring long words
#   dense  - takes it apart every level-up and rebuilds it, preferring many crossings
# Every style plays the SAME starter words and the SAME random seeds. No normal time limit:
# maxT (25 min) is only a safety cap.
#
# Reported per style: death time (median and middle half) and target check, boss kill times,
# deaths per 2-minute window, early deaths by starter word, seconds between level-ups
# (early = levels 2-10, late = level 15+), and the average crossword at death.
#
# Goal (agreed with Noah 2026-12-17): longer runs should come from smarter building.
#   sloppy ~1-2.5 min, lazy ~2-3.5 min, tidy in between, long/dense ~10-20 min. Nobody lives forever.
param([int]$runs=10,[int]$maxT=1500,[string]$styles='sloppy,lazy,tidy,long,dense',[int]$parallel=3)
$root=Split-Path $PSScriptRoot -Parent
$h=[IO.File]::ReadAllText("$root\index.html")
$head='<script>window.__errs=[];window.addEventListener("error",function(e){__errs.push(e.message+" @"+e.lineno)});</script><script src="words.js">'
$h=$h.Replace('<script src="words.js">',$head)
foreach($style in $styles.Split(',')){
$t=@"
<script>
var ST={
 sloppy:{react:.8,R:40,kite:false,pick:"random",build:"lazy",lo:60,hi:150},
 lazy:{react:.2,R:120,kite:true,pick:"smart",build:"lazy",lo:120,hi:210},
 tidy:{react:.2,R:120,kite:true,pick:"smart",build:"tidy",lo:180,hi:600},
 long:{react:.2,R:120,kite:true,pick:"smart",build:"rebuild",goal:"long",w:{u:100,c:5,l:1000},lo:600,hi:1200},
 dense:{react:.2,R:120,kite:true,pick:"smart",build:"rebuild",goal:"dense",w:{u:300,c:1000,l:0},lo:600,hi:1200}}["$style"];
var DEF_W={u:1000,c:20,l:1};
function hintAll(w){HINT_W=w||DEF_W;var n=0;while(n++<80){g.hints=99;var h0=g.hints;hintB();if(g.hints===h0)break}HINT_W=DEF_W}
function placedOf(b){return Object.keys(playableOf(b)).length}
function botBuild(){
 hintAll();
 if(ST.build==="tidy"&&looseOf(playableOf(wb))>0){
  var base=cloneB(wb),bestB=cloneB(wb),bestN=placedOf(wb),R=boardRuns(playableOf(base));
  R.words.slice(0,10).forEach(function(w){wb=cloneB(base);
   w.cells.forEach(function(c){var k=bk(c.x,c.y);if((R.cw[k]||[]).length<2){var idx=wb[k];delete wb[k];var p=parkFree(wb);wb[bk(p.x,p.y)]=idx}});
   hintAll();var n=placedOf(wb);if(n>bestN){bestN=n;bestB=cloneB(wb)}});
  wb=bestB}
 if(ST.build==="rebuild"){   // take it all apart and try a few different first words; keep the best crossword found
  var best=cloneB(wb),bs=goal(best);
  var tryB=function(){var v=goal(wb);if(v>bs){bs=v;best=cloneB(wb)}};   // keep the best crossword by this bot's own idea of "good"
  startWords().forEach(function(sw){
   apartB();
   var ks=Object.keys(wb),used={},ok=true;
   for(var i=0;i<sw.length;i++){var k=ks.filter(function(q){return !used[q]&&g.pool[wb[q]].ch===sw[i]})[0];if(!k){ok=false;break}used[k]=1}
   if(!ok)return;
   var idxs=Object.keys(used).map(function(q){return wb[q]});Object.keys(used).forEach(function(q){delete wb[q]});
   idxs.forEach(function(idx,i){wb[bk(i,0)]=idx});
   hintAll(ST.w);tryB()});
  for(var it=0;it<4;it++){wb=cloneB(best);var P0=playableOf(wb),R0=boardRuns(P0);if(R0.words.length<2)break;   // then pull out one word and refill
   var w=R0.words[Math.floor(Math.random()*R0.words.length)];
   w.cells.forEach(function(c){var k=bk(c.x,c.y);if((R0.cw[k]||[]).length<2){var idx=wb[k];delete wb[k];var p=parkFree(wb);wb[bk(p.x,p.y)]=idx}});
   hintAll(ST.w);tryB()}
  wb=best}
 confirmB();if(state==="spell")keepOldB()}
// a few different first words for a rebuild: the longest one, and one each of about 3, 5 and 7 letters
function startWords(){var rack={};g.pool.forEach(function(t){rack[t.ch]=(rack[t.ch]||0)+1});var want={3:1,5:1,7:1},out=[],longest=null;
 var fits=function(w){var c={};for(var i=0;i<w.length;i++){var ch=w[i];c[ch]=(c[ch]||0)+1;if(c[ch]>(rack[ch]||0))return false}return true};
 var L=wordList();for(var i=0;i<L.length;i++){var w=L[i];if(w.length>g.pool.length||!fits(w))continue;if(!longest){longest=w;out.push(w)}if(want[w.length]){want[w.length]=0;out.push(w)}if(!want[3]&&!want[5]&&!want[7])break}
 return out}
// dense bots want crossings; long bots want long words (length squared). Both want every letter placed.
function goal(b){var P=playableOf(b),R=boardRuns(P),n=Object.keys(P).length;
 if(ST.goal==="dense")return R.inter*20+n*6;
 return R.words.reduce(function(a,w){return a+w.w.length*w.w.length},0)+n*40}   // long words, but still place every letter
function looseOf(P){return g.pool.length-Object.keys(P).length}
function botPick(){var best=0,bv=-1e9,vr=g.pool.filter(function(p){return VOWELS.indexOf(p.ch)>=0}).length/Math.max(1,g.pool.length);
 choices.forEach(function(c,i){var L=c.letter,vow=VOWELS.indexOf(L)>=0,freq=BAG.split(L).length-1,v;
  if(ST.pick==="random")v=Math.random();
  else v=(vow?(vr<.4?10:0):(vr>=.4?10:0))+freq*.5+(L==="E"||L==="O"?1:0);   // keep about 40% vowels, then common letters
  if(v>bv){bv=v;best=i}});pickChoice(best)}
var steer={dx:0,dy:0,t:0};
function botSteer(){
 var bs=g.enemies.filter(function(e){return e.boss}),tx,ty;
 if(bs.length&&ST.kite){var b=bs[0],a=Math.atan2(g.y-b.y,g.x-b.x)+0.9;tx=b.x+Math.cos(a)*(250+g.boardR);ty=b.y+Math.sin(a)*(250+g.boardR)}else{var gm=null,gd=600;g.gems.forEach(function(q){var d=Math.hypot(q.x-g.x,q.y-g.y);if(d<gd){gd=d;gm=q}});if(gm){tx=gm.x;ty=gm.y}else{var an=g.t*0.5;tx=g.x+Math.cos(an)*100;ty=g.y+Math.sin(an)*100}}   // gems no longer come to you: go pick them up
 var dx=tx-g.x,dy=ty-g.y,d=Math.hypot(dx,dy)||1;dx/=d;dy/=d;
 g.enemies.forEach(function(e){var ex=g.x-e.x,ey=g.y-e.y,ed=Math.hypot(ex,ey)||1,R=ST.R+g.boardR;if(ed<R){var w2=(R-ed)/R*2.2;dx+=ex/ed*w2;dy+=ey/ed*w2}});
 var dd=Math.hypot(dx,dy)||1;steer.dx=dx/dd;steer.dy=dy/dd}
function botMove(dt){steer.t-=dt;if(steer.t<=0){botSteer();steer.t=ST.react}g.x+=steer.dx*s.speed*dt;g.y+=steer.dy*s.speed*dt}
var W3=["TEA","SUN","SEA","ZOO","BIG","FOX","JAR","PEN","DOT","KEY","HAT","MAP","RUG","SKY","VAN","WAX","CUP","HUT","JET","OWL"];
function runBot(maxT,w,seed){
 Math.random=mulberry32(seed);steer.t=0;
 mode="free";diff=1;reset();
 startL=w.split("");confirmStart();
 var bt=[],lt=[],_k=kill,_o=openLevel;kill=function(e){if(e.boss)bt.push(Math.round(g.t));_k(e)};openLevel=function(){lt.push({lv:g.level,t:g.t});_o()};
 var guard=0;
 while(guard++<400000&&g.t<maxT){
  if(state==="play"){botMove(0.05);update(0.05)}
  else if(state==="level")botPick();
  else if(state==="spell")botBuild();
  else break}
 kill=_k;openLevel=_o;
 var gaps=[];for(var i=1;i<lt.length;i++)gaps.push({lv:lt[i].lv,d:lt[i].t-lt[i-1].t});
 return {w:w,t:Math.round(g.t),dead:state==="dead",lvl:g.level,boss:bt,gaps:gaps,lets:g.lets.length,pool:g.pool.length,words:g.nWords,cross:g.nConn}}
function med(a){if(!a.length)return null;var b=a.slice().sort(function(x,y){return x-y});return b[Math.floor(b.length/2)]}
function q(a,p){var b=a.slice().sort(function(x,y){return x-y});return b[Math.min(b.length-1,Math.floor(b.length*p))]}
function mmss(t){t=Math.round(t);return Math.floor(t/60)+":"+String(t%60).padStart(2,"0")}
setTimeout(function(){try{localStorage.setItem("wordsurv_seen","1");window.requestAnimationFrame=function(){};var out=[];
 for(var r=0;r<$runs;r++)out.push(runBot($maxT,W3[r%W3.length],7000+r));
 var ts=out.map(function(o){return o.t}),m=med(ts);
 var bk=[];for(var i=0;i<8;i++){var col=out.map(function(o){return o.boss[i]}).filter(function(x){return x!=null});if(col.length>=Math.ceil(out.length/2))bk.push((i+1)+":"+mmss(med(col)))}
 var win={};out.forEach(function(o){var k=o.dead?(Math.floor(o.t/120)*2)+"-"+(Math.floor(o.t/120)*2+2):"capped";win[k]=(win[k]||0)+1});
 var ge=[],gl=[];out.forEach(function(o){o.gaps.forEach(function(x){if(x.lv<=10)ge.push(x.d);else if(x.lv>=15)gl.push(x.d)})});
 var avg=function(f){return +(out.reduce(function(a,o){return a+f(o)},0)/out.length).toFixed(1)};
 document.title=JSON.stringify({style:"$style",runs:out.length,
  death:"median "+mmss(m)+" (middle half "+mmss(q(ts,.25))+" to "+mmss(q(ts,.75))+")",
  target:mmss(ST.lo)+"-"+mmss(ST.hi)+(m>=ST.lo&&m<=ST.hi?" OK":m<ST.lo?" TOO HARD":" TOO EASY"),
  capped:out.filter(function(o){return !o.dead}).length,bossKill:bk.join(" "),per2min:win,
  levelGap:"early "+(ge.length?med(ge).toFixed(0)+"s":"-")+", late "+(gl.length?med(gl).toFixed(0)+"s":"-"),
  crossword:"letters "+avg(function(o){return o.lets})+"/"+avg(function(o){return o.pool})+", words "+avg(function(o){return o.words})+", crossings "+avg(function(o){return o.cross}),
  early:out.filter(function(o){return o.dead&&o.t<180}).map(function(o){return o.w+"@"+mmss(o.t)}),
  err:__errs.join(";")})
 }catch(e){document.title="EXC "+e.message+" "+(e.stack||"").slice(0,200)}},300);
</script></body>
"@
[IO.File]::WriteAllText("$root\t_bot_$style.html",$h.Replace('</body>',$t))
}
# run the styles side by side ($parallel at a time), each in its own headless Edge
$queue=[System.Collections.Queue]::new($styles.Split(','));$running=@()
while($queue.Count -or $running.Count){
 while($queue.Count -and $running.Count -lt $parallel){$st=$queue.Dequeue()
  $ud="$env:TEMP\ws_bot_$st";$outF="$root\t_bot_$st.out"
  $pr=Start-Process "C:\Program Files (x86)\Microsoft\Edge\Application\msedge.exe" -ArgumentList "--headless=new","--disable-gpu","--user-data-dir=$ud","--virtual-time-budget=600000","--dump-dom","file:///$($root -replace '\\','/')/t_bot_$st.html" -RedirectStandardOutput $outF -RedirectStandardError "$outF.err" -PassThru -WindowStyle Hidden
  $running+=@{p=$pr;st=$st;f=$outF}}
 Start-Sleep 3
 foreach($r in @($running)){ if($r.p.HasExited){
  $o=$null;for($try=0;$try -lt 20 -and $o -eq $null;$try++){try{$o=[IO.File]::ReadAllText($r.f)}catch{Start-Sleep 1}}   # Edge may still hold the file for a moment
  if($o -eq $null){$o=''};$i=$o.IndexOf('<title')
  if($i -ge 0){ ($o.Substring($i,[Math]::Min(1800,$o.Length-$i)) -split '</title>')[0] -replace '<title>','' } else { "no result for $($r.st)" }
  Remove-Item $r.f,"$($r.f).err","$root\t_bot_$($r.st).html" -ErrorAction SilentlyContinue
  $running=@($running | ? { $_.st -ne $r.st })}}
}
