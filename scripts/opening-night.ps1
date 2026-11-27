<#
Plays the arena's first night on the testnet, signed with your key:
  1. sets a description on each starter bot (you own them as the deployer)
  2. plays every pair of bots once, so the season leaderboard has ratings
  3. runs an "Opening Night" tournament with all five bots, start to finish

Asks for the key's password once and keeps it in memory for this run only;
it is never printed or written anywhere.

  ./scripts/opening-night.ps1 -Key codearena-deployer -GnokeyHome "$env:USERPROFILE\.gno-deployer"
#>
param(
    [Parameter(Mandatory = $true)][string]$Key,
    [string]$GnokeyHome = "",
    [string]$Remote = "https://rpc.onyx.testnets.gno.land:443",
    [string]$ChainId = "onyx-1",
    [string]$Arena = "gno.land/r/g1ftppd2jpfx0p8cy08th4u9whwvqcpychhlad28/arena/v2"
)

$ErrorActionPreference = "Stop"
$secure = Read-Host "Password for $Key" -AsSecureString
$plain = [Runtime.InteropServices.Marshal]::PtrToStringBSTR([Runtime.InteropServices.Marshal]::SecureStringToBSTR($secure))

function Invoke-Arena([string]$func, [string[]]$fnArgs) {
    $a = @()
    if ($GnokeyHome) { $a += @("-home", $GnokeyHome) }
    $a += @("maketx", "call", "-pkgpath", $Arena, "-func", $func)
    foreach ($x in $fnArgs) { $a += @("-args", $x) }
    $a += @("-gas-fee", "400000ugnot", "-gas-wanted", "400000000", "-max-deposit", "10000000ugnot",
        "-broadcast", "-chainid", $ChainId, "-remote", $Remote, "-insecure-password-stdin", $Key)
    for ($attempt = 1; $attempt -le 3; $attempt++) {
        # End the password with a newline: piping a bare string from PowerShell
        # leaves a carriage return on it and gnokey rejects the password.
        $out = ($plain + "`n") | & gnokey @a 2>&1 | Out-String
        if ($out -match "OK!") {
            $result = ($out -split "`n" | Where-Object { $_ -match '^\(' } | Select-Object -First 1)
            if ($result) { Write-Host "  $($result.Trim())" } else { Write-Host "  ok" }
            return $true
        }
        if ($out -notmatch "signature verification failed") { break }
        Start-Sleep -Seconds 4 # account sequence catching up
    }
    if ($out -match "invalid account password") {
        throw "Wrong password for $Key. Nothing was sent; run the script again."
    }
    $msg = ($out -split "`n" | Where-Object { $_ -match '^Data: [a-z]' } | Select-Object -First 1)
    Write-Host "  FAILED: $msg" -ForegroundColor Yellow
    return $false
}

Write-Host "1. Bot descriptions"
$descriptions = [ordered]@{
    "hunter"    = "Goes straight for the nearest coin and attacks anyone next to it. Predictable, so parry it."
    "brawler"   = "Chases the enemy and fights. Once it is ahead, it defends instead."
    "coward"    = "Collects coins and runs from fights; defends when cornered."
    "trickster" = "Alternates parries and attacks up close, so blind attackers walk into parries."
    "reader"    = "Takes notes on every opponent across matches and plays the counter to their habits."
}
foreach ($b in $descriptions.Keys) { Write-Host " $b"; [void](Invoke-Arena "SetDescription" @($b, $descriptions[$b])) }

Write-Host "2. Every pair fights once"
$bots = @("hunter", "brawler", "coward", "trickster", "reader")
for ($i = 0; $i -lt $bots.Count; $i++) {
    for ($j = $i + 1; $j -lt $bots.Count; $j++) {
        [void](Invoke-Arena "Fight" @($bots[$i], $bots[$j]))
    }
}

Write-Host "3. Opening Night tournament"
$q = & gnokey query vm/qeval -data "$Arena.TournamentCount()" -remote $Remote 2>&1 | Out-String
$before = [int]([regex]::Match($q, '\((\d+) int\)').Groups[1].Value)
[void](Invoke-Arena "CreateTournament" @("Opening Night", "5"))
$tid = [string]($before + 1)
foreach ($b in $bots) { Write-Host " enter $b"; [void](Invoke-Arena "JoinTournament" @($tid, $b)) }
[void](Invoke-Arena "StartTournament" @($tid))
for ($g = 1; $g -le 10; $g++) {
    if (-not (Invoke-Arena "PlayTournament" @($tid))) { break }
}

$plain = $null
Write-Host ""
Write-Host "Done. See https://code-arena-ebon.vercel.app and /tournaments/$tid"
