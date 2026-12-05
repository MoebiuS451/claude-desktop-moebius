# Renders the ribbon in each palette (dark and light), lays mockup.html over it, then tiles
# the result into docs/mockup-palettes.png and docs/mockup-glass.png.
# .\mockups.ps1   (software WebGL in headless Edge; about a minute)
$root = Split-Path $PSScriptRoot
$edge = "${env:ProgramFiles(x86)}\Microsoft\Edge\Application\msedge.exe"
$shots = Join-Path $PSScriptRoot 'shots'
$prof = Join-Path $PSScriptRoot '.edge-profile'
New-Item -ItemType Directory -Force $shots | Out-Null
$W = 1280; $H = 720
function Save-Shot([string] $page, [string] $query, [string] $name) {
  $url = "file:///$(((Join-Path $PSScriptRoot $page) -replace '\\', '/'))?$query"
  & $edge --headless=new --use-angle=swiftshader --enable-unsafe-swiftshader --virtual-time-budget=60000 `
    --allow-file-access-from-files --user-data-dir="$prof" --hide-scrollbars --window-size="$W,$H" `
    --screenshot="$shots\$name.png" $url 2>&1 | Out-Null
}
# The ribbon behind the mock, in its own palette: t = 12 s, gauge at 88K of 250K
$tiles = @{ palettes = @(); glass = @() }
foreach ($p in 'nacre', 'copper', 'prism') {
  Save-Shot 'moebius-preview.html' "w=$W&h=$H&t=12&pal=$p&fill=0.35" "bg-$p"
  Save-Shot 'mockup.html' "bg=shots/bg-$p.png&mode=dark&pal=$p&veil=0.45" "mk-$p"; $tiles.palettes += "mk-$p"
}
foreach ($p in 'porcelain', 'linen', 'opaline') {
  Save-Shot 'moebius-preview.html' "w=$W&h=$H&t=12&light=1&pal=$p&fill=0.35" "bg-$p"
  Save-Shot 'mockup.html' "bg=shots/bg-$p.png&mode=light&pal=$p&veil=0.45" "mk-$p"; $tiles.palettes += "mk-$p"
}
foreach ($v in @(@('transparent', 0.3), @('clear', 0.45), @('normal', 0.62), @('frosted', 0.78))) {
  Save-Shot 'mockup.html' "bg=shots/bg-nacre.png&mode=dark&pal=nacre&veil=$($v[1])&tag=Glass: $($v[0]) ($($v[1]))" "gl-d-$($v[0])"
  Save-Shot 'mockup.html' "bg=shots/bg-porcelain.png&mode=light&pal=porcelain&veil=$($v[1])&tag=Glass: $($v[0]) ($($v[1]))" "gl-l-$($v[0])"
}
$tiles.glass = 'gl-d-transparent', 'gl-d-clear', 'gl-d-normal', 'gl-d-frosted', 'gl-l-transparent', 'gl-l-clear', 'gl-l-normal', 'gl-l-frosted'
python -I (Join-Path $PSScriptRoot 'tile.py') $shots (Join-Path $root 'docs\mockup-palettes.png') 3 @($tiles.palettes)
python -I (Join-Path $PSScriptRoot 'tile.py') $shots (Join-Path $root 'docs\mockup-glass.png') 4 @($tiles.glass)
Get-Item (Join-Path $root 'docs\mockup-*.png') | Select-Object Name, Length
