# Renders moebius-preview.html frames to PNG with headless Edge, or times them.
# .\moebius-shoot.ps1 -Name hero -Query 't=4&bg=2'                -> shots\hero.png (software WebGL, exact)
# .\moebius-shoot.ps1 -Name bench -Query 't=4&bench=60' -Bench    -> shots\bench.png carries the timing (real GPU)
# .\moebius-shoot.ps1 -List shots.txt   (one "name<TAB>query" per line, rendered in turn)
param(
  [string] $Name,
  [string] $Query = '',
  [string] $List,
  [int] $Width = 1280,
  [int] $Height = 720,
  [switch] $Bench
)
$edge = "${env:ProgramFiles(x86)}\Microsoft\Edge\Application\msedge.exe"
$page = ((Join-Path $PSScriptRoot 'moebius-preview.html') -replace '\\', '/')
$out = Join-Path $PSScriptRoot 'shots'
$prof = Join-Path $PSScriptRoot '.edge-profile'
New-Item -ItemType Directory -Force $out | Out-Null

function Invoke-Shot([string] $n, [string] $q) {
  $url = "file:///$page`?w=$Width&h=$Height&$q"
  if ($Bench) {
    & $edge --headless=new --use-angle=d3d11 --enable-gpu --ignore-gpu-blocklist --allow-file-access-from-files `
      --user-data-dir="$prof" --hide-scrollbars --window-size="$Width,$Height" `
      --screenshot="$out\$n.png" $url 2>&1 | Out-Null
  } else {
    & $edge --headless=new --use-angle=swiftshader --enable-unsafe-swiftshader --allow-file-access-from-files `
      --user-data-dir="$prof" --hide-scrollbars --window-size="$Width,$Height" --virtual-time-budget=60000 `
      --screenshot="$out\$n.png" $url 2>&1 | Out-Null
  }
  Get-Item "$out\$n.png" | Select-Object Name, Length
}

if ($List) {
  foreach ($line in Get-Content $List) {
    if (-not $line.Trim() -or $line.StartsWith('#')) { continue }
    $n, $q = $line -split "`t", 2
    Invoke-Shot $n $q
  }
} else { Invoke-Shot $Name $Query }
