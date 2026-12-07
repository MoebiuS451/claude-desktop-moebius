# P8 pictures for the README, rendered with headless Edge (software WebGL, exact):
#   docs/preview.png          the app over the band, dark and light (the README's head)
#   docs/mockup-backgrounds.png  the app over each background, dark and light
#   docs/rings.png            the band's variants: deformations, textures, camera, size
#   docs/texts.png            the text setting: three words on the band
#   docs/social-preview.png   1280 x 640, for the repository's social card
#   .claude-plugin/icon.png   1024 x 1024
# .\make-docs.ps1   (a few minutes)
$root = Split-Path $PSScriptRoot
$edge = "${env:ProgramFiles(x86)}\Microsoft\Edge\Application\msedge.exe"
$shots = Join-Path $PSScriptRoot 'shots'
$prof = Join-Path $PSScriptRoot '.edge-profile'
New-Item -ItemType Directory -Force $shots | Out-Null
function Save-Shot([string] $page, [string] $query, [string] $name, [int] $w = 1280, [int] $h = 720) {
  $url = "file:///$(((Join-Path $PSScriptRoot $page) -replace '\\', '/'))?$query"
  & $edge --headless=new --use-angle=swiftshader --enable-unsafe-swiftshader --virtual-time-budget=60000 `
    --allow-file-access-from-files --user-data-dir="$prof" --hide-scrollbars --window-size="$w,$h" `
    --screenshot="$shots\$name.png" $url 2>&1 | Out-Null
}
$tile = Join-Path $PSScriptRoot 'tile.py'

# the app over each background (0 plain, 1 mist, 2 cassini, 3 dust), Nacre and Porcelain
# each mode: a row of bare renders, then the app over them with the transparent glass
$names = @()
foreach ($mode in 'dark', 'light') {
  $pal = if ($mode -eq 'dark') { 'nacre' } else { 'porcelain' }
  $lt = if ($mode -eq 'dark') { 0 } else { 1 }
  $row = @()
  foreach ($b in @(@(2, 'cassini'), @(1, 'mist'), @(3, 'dust'), @(0, 'plain'))) {
    Save-Shot 'moebius-preview.html' "w=1280&h=720&t=12&light=$lt&pal=$pal&bg=$($b[0])&fill=0.35&lab=background $($b[1])" "bgl-$mode-$($b[1])"
    Save-Shot 'moebius-preview.html' "w=1280&h=720&t=12&light=$lt&pal=$pal&bg=$($b[0])&fill=0.35" "bgk-$mode-$($b[1])"
    Save-Shot 'mockup.html' "bg=shots/bgk-$mode-$($b[1]).png&mode=$mode&pal=$pal&veil=0.3&tag=background $($b[1]), glass transparent" "mkb-$mode-$($b[1])"
    $names += "bgl-$mode-$($b[1])"; $row += "mkb-$mode-$($b[1])"
  }
  $names += $row
}
python -I $tile $shots (Join-Path $root 'docs\mockup-backgrounds.png') 4 @names
foreach ($mode in 'dark', 'light') {
  $pal = if ($mode -eq 'dark') { 'nacre' } else { 'porcelain' }
  Save-Shot 'mockup.html' "bg=shots/bgk-$mode-cassini.png&mode=$mode&pal=$pal&veil=0.45" "hero-$mode"
}
python -I $tile $shots (Join-Path $root 'docs\preview.png') 2 'hero-dark' 'hero-light'

# the band's variants, without the app
$rings = @(
  @('def=0', 'deform none'), @('def=1', 'deform lobe'), @('def=2', 'deform swell'), @('def=3', 'deform fold'),
  @('tex=2', 'texture film'), @('tex=1', 'texture bands'), @('tex=3', 'texture engraving'), @('cam=3&t=9', 'camera drift')
)
$names = @()
for ($i = 0; $i -lt $rings.Count; $i++) {
  $q = $rings[$i][0]; $t = if ($q -match 't=') { '' } else { '&t=12' }
  Save-Shot 'moebius-preview.html' "w=1280&h=720$t&$q&lab=$($rings[$i][1])" "ring-$i"
  $names += "ring-$i"
}
python -I $tile $shots (Join-Path $root 'docs\rings.png') 4 @names

# the text and word settings
$names = @()
foreach ($x in @(@('MoebiuS', 0), @('Claude Code', 0), @('No%C3%ABl %C3%A0 Paris', 1), @('142K', 0), @('Opus 5.5', 0), @('14:32', 0))) {
  $n = "text-$($names.Count)"
  Save-Shot 'moebius-preview.html' "w=1280&h=720&t=12&light=$($x[1])&text=$($x[0])&lab=$(if ($names.Count -lt 3) { 'text' } else { 'word' }) $([uri]::UnescapeDataString($x[0]))" $n
  $names += $n
}
python -I $tile $shots (Join-Path $root 'docs\texts.png') 3 @names

# social card and icon
Save-Shot 'moebius-preview.html' 'w=1280&h=640&t=12&fill=0.35' 'social' 1280 640
Copy-Item "$shots\social.png" (Join-Path $root 'docs\social-preview.png') -Force
Save-Shot 'moebius-preview.html' 'w=1024&h=1024&t=12&zoom=0.8&bg=0&dec=0' 'icon' 1024 1024
Copy-Item "$shots\icon.png" (Join-Path $root '.claude-plugin\icon.png') -Force
Get-Item (Join-Path $root 'docs\*.png'), (Join-Path $root '.claude-plugin\icon.png') | Select-Object Name, Length
