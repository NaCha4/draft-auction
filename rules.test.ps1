$ErrorActionPreference='Stop'
$base='http://127.0.0.1:9006'
$ns='demo-auction'
Invoke-RestMethod -Method Put -Uri "$base/.settings/rules.json?ns=$ns" -Headers @{Authorization='Bearer owner'} -ContentType application/json -InFile "$PSScriptRoot/database.rules.json"
$room='TEST'+(Get-Random -Minimum 2222 -Maximum 9999).ToString().Replace('0','A').Replace('1','B')
function Test-Access($user,$method,$path,$body,$allow=$true){
 $auth=[Uri]::EscapeDataString((ConvertTo-Json -Compress @{uid=$user;token=@{sub=$user}}))
 $target=if($path -eq '/') {''} else {"rooms/$room$path"}
 $url="$base/$target.json?ns=$ns&auth_variable_override=$auth"
 try{
  $null=Invoke-RestMethod -Method $method -Uri $url -Headers @{Authorization='Bearer owner'} -ContentType application/json -Body (ConvertTo-Json -Depth 12 -Compress $body)
  if(!$allow){throw "Unexpected grant $user $method $path"}
 }catch{
  if($allow -or [int]$_.Exception.Response.StatusCode -notin @(401,403)){throw}
 }
 Write-Host "OK $user $method $path allow=$allow"
}
$game=@{phase='ready';teams=@(@{id=0;money=40;members=@(0)},@{id=1;money=40;members=@(1)});queue=@(2,3);limit=2;step=10;offer=@{price=0;winner=-1}}
$lease='test-lease--'+$room
$data=@{host='admin';game=$game;createdAt=1;names=@('a','b','c','d');lease=$lease;presence=@{admin=@{tab=$true}}}
Test-Access admin PATCH / @{"rooms/$room"=$data;"leases/$lease"=$true;"targets/$lease"=$room}
Test-Access alice PATCH '' @{'players/alice'='p0';'seats/p0'='alice'}
Test-Access bob PATCH '' @{'players/bob'='p0';'seats/p0'='bob'} $false
Test-Access alice PATCH '' @{'players/alice'='p1';'seats/p1'='alice'} $false
Test-Access bob PATCH '' @{'players/bob'='p1';'seats/p1'='bob'}
Test-Access bob PATCH '' @{'players/bob'=$false;'seats/p1'=$false}
Test-Access bob PATCH '' @{'players/bob'='p1';'seats/p1'='bob'}
Test-Access bob PUT /presence/bob/tab $true
Test-Access admin PATCH '' @{'players/bob'=$false;'seats/p1'=$false} $false
Test-Access carol PATCH '' @{'players/carol'='p2';'seats/p2'='carol'}
Test-Access carol PUT /presence/carol/tab $true
Test-Access alice PUT /game/leaders @(2,1) $false
Test-Access admin PUT /game/leaders @(2,2) $false
Test-Access admin PUT /game/leaders @(2,4) $false
Test-Access admin PUT /game/leaders @(2,'1') $false
Test-Access admin PUT /game/leaders @(2,1,0) $false
Test-Access admin PUT /game/leaders @{'0'=2} $false
Test-Access admin PUT /game/leaders @(2,3)
Test-Access admin PUT /game/leaders @(2,1)
Test-Access admin PUT /game/teams/0/money 500 $false
$game.phase='live'
Test-Access admin PUT /game $game $false
$game.teams[0]=@{id=2;money=40;members=@(2)}
$game.queue=@(0,3)
Test-Access alice PUT /game $game $false
$stamp=@{'.sv'='timestamp'}
Test-Access alice PUT /game/introAt $stamp $false
Test-Access admin PUT /game/introAt 1 $false
Test-Access admin PUT /game/introAt $stamp
Test-Access admin PUT /game/introAt $stamp $false
Test-Access admin PUT /game/leaders @(0,1) $false
Test-Access admin PUT /game $game $false
Test-Access bob PATCH /game @{introAt=$null} $false
Test-Access admin PATCH /game @{introAt=$null}
Test-Access admin PUT /game/introAt $stamp
# Lane rooms go straight into the first matchup.
$randomRoom=$room
$laneRoom=$room='LANE'+$randomRoom.Substring(4)
$laneLease='test-lease--'+$laneRoom
$laneGame=@{phase='ready';fixedLanes=$true;teams=@(@{id=0;money=40;members=@(0)},@{id=1;money=40;members=@(1)});queue=@(2,3,4,5);limit=3;step=10;offer=@{price=0;winner=-1}}
$laneData=$data.Clone()
$laneData.names=@('a','b','c','d','e','f')
$laneData.game=$laneGame
$laneData.lease=$laneLease
Test-Access admin PATCH / @{"rooms/$room"=$laneData;"leases/$laneLease"=$true;"targets/$laneLease"=$room}
Test-Access alice PATCH '' @{'players/alice'='p0';'seats/p0'='alice'}
Test-Access bob PATCH '' @{'players/bob'='p1';'seats/p1'='bob'}
$laneGame.phase='live'
$laneGame.quickBid=$true
$laneGame.choice=3
$laneGame.choiceAt=$stamp
Test-Access admin PUT /game $laneGame
$first=@{"ballots/$room/p2/1"=3;"rooms/$room/voted/p2/1"=$true;"rooms/$room/voted/p2/last"=1}
$second=@{"ballots/$room/p2/0"=3;"rooms/$room/voted/p2/0"=$true;"rooms/$room/voted/p2/last"=0}
Test-Access bob PATCH / $first $false
Start-Sleep -Seconds 6
Test-Access bob PUT /voted/p2/last 1 $false
Test-Access alice PATCH / $first $false
Test-Access bob PATCH / @{"ballots/$room/p2/1"=3;"rooms/$room/voted/p2/1"=$true} $false
Test-Access bob PATCH / $first
Test-Access alice PATCH / $second
Test-Access bob PUT /voted/p2/last 1 $false
$laneGame.Remove('choice')
$laneGame.Remove('choiceAt')
$laneGame.queue=@(3,2,4,5)
$laneGame.offer=@{winner=0;index=0;price=10;target=3;base=0;at=$stamp}
Test-Access admin PUT /game $laneGame $false
$laneGame.offer.winner=1
$laneGame.offer.index=1
$laneGame.offer.price=20
Test-Access admin PUT /game $laneGame $false
$laneGame.offer.price=10
Test-Access admin PUT /game $laneGame
Test-Access alice PUT /game/offer @{at=$stamp;winner=0;index=0;price=20;base=10;target=3}
$room=$randomRoom
Test-Access admin PUT /game $game
Test-Access admin PUT /game/introAt $stamp $false
Test-Access admin PUT /game/leaders @(0,1) $false
Test-Access alice PUT /game/teams/0/money 500 $false
$bid=@{winner=2;index=0;price=10;base=0;target=0}
Test-Access carol PUT /game/offer $bid $false
$bid.at=$stamp
Test-Access viewer PUT /game/offer $bid $false
Test-Access alice PUT /game/offer $bid $false
Test-Access carol PUT /game/offer $bid
Start-Sleep -Seconds 4
Test-Access bob PUT /game/offer @{at=$stamp;winner=1;index=1;price=10;base=0;target=0} $false
Test-Access bob PUT /game/offer @{at=$stamp;winner=1;index=1;price=60;base=10;target=0} $false
Test-Access bob PUT /game/offer @{at=$stamp;winner=1;index=1;price=19;base=10;target=0} $false
Test-Access bob PUT /game/offer @{at=$stamp;winner=1;index=1;price=30;base=10;target=0}
$game.queue=@(3)
$game.log=@(@{player=0;id=1;price=30})
$game.teams[1].money=10
$game.teams[1].members=@(1,0)
Test-Access admin PUT /game $game $false
Start-Sleep -Seconds 8
Test-Access admin PUT /game $game $false
Start-Sleep -Milliseconds 2300
Test-Access carol PUT /game/offer @{at=$stamp;winner=2;index=0;price=40;base=30;target=0} $false
Test-Access admin PUT /game $game
Test-Access bob PUT /game/offer @{at=$stamp;winner=1;index=1;price=10;base=0;target=3} $false
Test-Access carol PUT /game/offer $bid $false
Test-Access carol PUT /game/offer @{at=$stamp;winner=2;index=0;price=10;base=0;target=3}
# After a paid lane, block ballots through the sale and VS, then allow seven seconds.
$room=$laneRoom
$laneGame.teams[0].money=20
$laneGame.teams[0].members=@(0,3)
$laneGame.teams[1].members=@(1,2)
$laneGame.log=@(@{player=3;id=0;price=20},@{player=2;id=1;price=0;automatic=$true})
$laneGame.queue=@(4,5)
$laneGame.offer=@{price=0;winner=-1}
$laneGame.choice=5
$laneGame.choiceAt=$stamp
Test-Access admin PUT /game $laneGame
$voteA=@{"ballots/$room/p4/0"=4;"rooms/$room/voted/p4/0"=$true;"rooms/$room/voted/p4/last"=0}
$voteB=@{"ballots/$room/p4/1"=5;"rooms/$room/voted/p4/1"=$true;"rooms/$room/voted/p4/last"=1}
Start-Sleep -Milliseconds 2600
Test-Access alice PATCH / $voteA $false
Start-Sleep -Milliseconds 1700
Test-Access alice PATCH / $voteA
$laneGame.reveal=@{picks=@(4,5);at=$stamp}
Start-Sleep -Seconds 8
Test-Access admin PUT /game $laneGame $false
Start-Sleep -Seconds 2
Test-Access bob PATCH / $voteB $false
Test-Access admin PUT /game $laneGame
