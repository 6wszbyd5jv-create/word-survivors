# Tunes each weapon's damage so that its power (from tools\lettertest.ps1) follows its Scrabble points.
# Runs the lab, then nudges the CAL table in index.html. Repeat until the spread is small.
#   powershell -NoProfile -ExecutionPolicy Bypass -File tools\calibrate.ps1 -rounds 2
param([int]$rounds=2,[double]$step=.8)
$root=Split-Path $PSScriptRoot -Parent
$PTS=@{A=1;E=1;I=1;O=1;U=1;B=3;C=3;D=2;F=4;G=2;H=4;J=8;K=5;L=1;M=3;N=1;P=3;Q=10;R=1;S=1;T=1;V=4;W=4;X=8;Y=4;Z=10}
function ptsPow($ch){ return 0.75+0.12*$PTS[[string]$ch] }
for($r=1;$r -le $rounds;$r++){
 $out=powershell -NoProfile -ExecutionPolicy Bypass -File "$PSScriptRoot\lettertest.ps1" -seeds 3
 $j=$out | ConvertFrom-Json
 "round $r  pointsVsPower $($j.pointsVsPower)"
 $kh=@{};foreach($row in $j.rows){$p=$row.Split(' ');$kh[$p[0]]=[double]($p[2] -replace 'hp','')}
 $logs=0;foreach($k in $kh.Keys){$logs+=[Math]::Log($kh[$k]/(ptsPow $k))};$T=[Math]::Exp($logs/$kh.Count)
 $c=[IO.File]::ReadAllText("$root\index.html")
 $m=[regex]::Match($c,"const CAL=\{([^}]*)\};")
 $cal=@{};foreach($pair in $m.Groups[1].Value.Split(',')){if($pair -match '(\w):([\d.]+)'){$cal[$Matches[1]]=[double]$Matches[2]}}
 foreach($k in $kh.Keys){$old=if($cal.ContainsKey($k)){$cal[$k]}else{1};$cal[$k]=[Math]::Round([Math]::Min(12.0,[Math]::Max(0.03,$old*[Math]::Pow($T*(ptsPow $k)/$kh[$k],$step))),3)}
 $txt=($cal.Keys | Sort-Object | % { "$($_):$($cal[$_])" }) -join ','
 $c=$c.Substring(0,$m.Index)+"const CAL={$txt};"+$c.Substring($m.Index+$m.Length)
 [IO.File]::WriteAllText("$root\index.html",$c)
 "CAL $txt"
}
$out=powershell -NoProfile -ExecutionPolicy Bypass -File "$PSScriptRoot\lettertest.ps1" -seeds 3
"final $out"
