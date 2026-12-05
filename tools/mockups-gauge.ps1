# Renders the band at each gauge level and in the cold cache (Nacre, Porcelain), lays
# mockup.html over each, then tiles docs/mockup-gauge.png.  .\mockups-gauge.ps1
$root = Split-Path $PSScriptRoot
$edge = "${env:ProgramFiles(x86)}\Microsoft\Edge\Application\msedge.exe"
$shots = Join-Path $PSScriptRoot 'shots'
$prof = Join-Path $PSScriptRoot '.edge-profile'
$W = 1280; $H = 720
function Save-Shot([string] $page, [string] $query, [string] $name) {
  $url = "file:///$(((Join-Path $PSScriptRoot $page) -replace '\\', '/'))?$query"
  & $edge --headless=new --use-angle=swiftshader --enable-unsafe-swiftshader --virtual-time-budget=60000 `
    --allow-file-access-from-files --user-data-dir="$prof" --hide-scrollbars --window-size="$W,$H" `
    --screenshot="$shots\$name.png" $url 2>&1 | Out-Null
}
$tiles = @()
foreach ($lv in @(@('0', 0), @('30', 0.3), @('60', 0.6), @('85', 0.85), @('100', 1.0), @('120', 1.2))) {
  Save-Shot 'moebius-preview.html' "w=$W&h=$H&t=12&fill=$($lv[1])" "gb-$($lv[0])"
  Save-Shot 'mockup.html' "bg=shots/gb-$($lv[0]).png&mode=dark&pal=nacre&veil=0.45&tag=Gauge $($lv[0]) %" "gm-$($lv[0])"; $tiles += "gm-$($lv[0])"
}
foreach ($lv in @(@('30', 0.3), @('100', 1.0))) {
  Save-Shot 'moebius-preview.html' "w=$W&h=$H&t=12&fill=$($lv[1])&cold=1" "gb-c$($lv[0])"
  Save-Shot 'mockup.html' "bg=shots/gb-c$($lv[0]).png&mode=dark&pal=nacre&veil=0.45&tag=Cold cache, gauge $($lv[0]) %" "gm-c$($lv[0])"; $tiles += "gm-c$($lv[0])"
}
foreach ($lv in @(@('60', 0.6), @('120', 1.2))) {
  Save-Shot 'moebius-preview.html' "w=$W&h=$H&t=12&light=1&pal=porcelain&fill=$($lv[1])" "gb-l$($lv[0])"
  Save-Shot 'mockup.html' "bg=shots/gb-l$($lv[0]).png&mode=light&pal=porcelain&veil=0.45&tag=Light, gauge $($lv[0]) %" "gm-l$($lv[0])"; $tiles += "gm-l$($lv[0])"
}
python -I (Join-Path $PSScriptRoot 'tile.py') $shots (Join-Path $root 'docs\mockup-gauge.png') 4 @($tiles)
