<#
Deploys the Code Arena packages with gnokey, in dependency order.

Each package's path comes from its gnomod.toml, so the namespace in those
files must belong to the key you deploy with. Packages that are already live
are skipped, so the script can be re-run after a failure.

gnokey asks for the key's password for each package. The script never reads
or stores it, except with -PasswordFile, which is meant only for throwaway
local test keys.

Testnet (default):
  ./scripts/deploy.ps1 -Key codearena-deployer

Local gnodev:
  ./scripts/deploy.ps1 -Key devtest -Remote 127.0.0.1:26657 -ChainId dev
#>
param(
    [Parameter(Mandatory = $true)][string]$Key,
    [string]$Remote = "https://rpc.onyx.testnets.gno.land:443",
    [string]$ChainId = "onyx-1",
    [string]$Root = (Split-Path -Parent $PSScriptRoot),
    [string]$GnokeyHome = "",
    [string]$PasswordFile = "",
    [string]$GasFee = "200000ugnot",
    [string]$GasWanted = "200000000",
    [string]$MaxDeposit = "50000000ugnot"
)

$ErrorActionPreference = "Stop"

# Deploy order: libraries first, then the realms that import them.
$packages = @(
    # the bot arena (live since 2026-11-27)
    "p/*/bot",
    "p/*/game",
    "p/*/strategies",
    "r/*/arena/v2",
    "r/*/bots/starter/v2",
    "r/*/bots/reader/v2",
    # the brawler (rules v4: each path comes from gnomod.toml, so these deploy
    # brawl/v4, brawl/v4, mybots/v4, rooms/v4 and moves/v4): rules, ranked scores,
    # learned bots, agent rooms, move recipes
    "p/*/brawl",
    "r/*/brawl",
    "r/*/mybots",
    "r/*/rooms",
    "r/*/moves",
    # live matches (anchored real-time fights, live/v1)
    "r/*/live"
)

function Get-ModulePath([string]$dir) {
    $line = Get-Content (Join-Path $dir "gnomod.toml") | Where-Object { $_ -match '^\s*module\s*=' } | Select-Object -First 1
    if (-not $line) { throw "no module line in $dir/gnomod.toml" }
    return ($line -replace '^\s*module\s*=\s*"([^"]+)".*$', '$1')
}

function Test-Deployed([string]$pkgPath) {
    $out = & gnokey query vm/qfile -data $pkgPath -remote $Remote 2>&1 | Out-String
    return $out -match '\.gno'
}

$common = @()
if ($GnokeyHome) { $common += @("-home", $GnokeyHome) }

foreach ($pattern in $packages) {
    $dirs = @(Get-ChildItem -Path (Join-Path $Root $pattern) -Directory)
    if ($dirs.Count -ne 1) { throw "expected exactly one directory for $pattern, found $($dirs.Count)" }
    $dir = $dirs[0].FullName
    $pkgPath = Get-ModulePath $dir

    if (Test-Deployed $pkgPath) {
        Write-Host "skip   $pkgPath (already live)"
        continue
    }
    Write-Host "deploy $pkgPath"
    $txArgs = $common + @(
        "maketx", "addpkg",
        "-pkgpath", $pkgPath,
        "-pkgdir", $dir,
        "-gas-fee", $GasFee,
        "-gas-wanted", $GasWanted,
        "-max-deposit", $MaxDeposit,
        "-broadcast",
        "-chainid", $ChainId,
        "-remote", $Remote
    )
    if ($PasswordFile) { $txArgs += "-insecure-password-stdin" }

    # A transaction signed right after the previous one can be rejected with
    # "signature verification failed" while the chain catches up on the
    # account sequence. Wait a moment and retry; never deploy twice.
    $out = ""
    for ($attempt = 1; $attempt -le 4; $attempt++) {
        if ($attempt -gt 1) {
            Start-Sleep -Seconds 4
            if (Test-Deployed $pkgPath) { $out = "OK! (confirmed live)"; break }
            Write-Host "       retrying ($attempt/4)"
        }
        if ($PasswordFile) {
            $out = Get-Content -Raw $PasswordFile | & gnokey @txArgs $Key 2>&1 | Out-String
        } else {
            & gnokey @txArgs $Key
            $out = if ($LASTEXITCODE -eq 0) { "OK!" } else { "" }
        }
        if ($out -match "OK!") { break }
        if ($PasswordFile -and $out -notmatch "signature verification failed") { break }
    }
    if ($out -notmatch "OK!") {
        Write-Host $out
        throw "deploying $pkgPath failed"
    }
    if ($PasswordFile) {
        ($out -split "`n" | Where-Object { $_ -match "GAS USED|STORAGE DELTA|STORAGE FEE|TOTAL TX COST" }) | ForEach-Object { Write-Host "       $($_.Trim())" }
    }
}

Write-Host ""
Write-Host "Done. Open them on gnoweb:"
foreach ($pattern in @("r/*/arena/v2", "r/*/brawl", "r/*/rooms", "r/*/moves", "r/*/mybots")) {
    $path = Get-ModulePath (Get-ChildItem -Path (Join-Path $Root $pattern) -Directory)[0].FullName
    Write-Host "  $($path -replace '^gno\.land', '')"
}
