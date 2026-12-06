# docs/moebius.gif: 12 s of the band (the twist travelling, the camera swaying), one
# frame every 0.25 s, played at 3x. Headless Edge, software WebGL; about five minutes.
# .\make-gif.ps1 [-Light]
param([switch] $Light)
$root = Split-Path $PSScriptRoot
$edge = "${env:ProgramFiles(x86)}\Microsoft\Edge\Application\msedge.exe"
$frames = Join-Path $PSScriptRoot 'shots\gif'
$prof = Join-Path $PSScriptRoot '.edge-profile'
New-Item -ItemType Directory -Force $frames | Out-Null
$page = ((Join-Path $PSScriptRoot 'moebius-preview.html') -replace '\\', '/')
$lt = if ($Light) { 1 } else { 0 }
for ($i = 0; $i -lt 48; $i++) {
  $t = 4 + $i * 0.25
  $url = "file:///$page`?w=800&h=450&t=$t&light=$lt&fill=0.35"
  & $edge --headless=new --use-angle=swiftshader --enable-unsafe-swiftshader --virtual-time-budget=60000 `
    --allow-file-access-from-files --user-data-dir="$prof" --hide-scrollbars --window-size="800,450" `
    --screenshot="$frames\f$('{0:d2}' -f $i).png" $url 2>&1 | Out-Null
}
$name = if ($Light) { 'moebius-light.gif' } else { 'moebius.gif' }
python -I -c @"
import sys, glob
from PIL import Image
fs = sorted(glob.glob(sys.argv[1] + '/f*.png'))
ims = [Image.open(f).convert('RGB').resize((640, 360), Image.LANCZOS) for f in fs]
pal = ims[len(ims) // 2].quantize(colors=192, method=Image.Quantize.MEDIANCUT)
out = [im.quantize(palette=pal, dither=Image.Dither.FLOYDSTEINBERG) for im in ims]
out[0].save(sys.argv[2], save_all=True, append_images=out[1:], duration=80, loop=0, optimize=True)
print(sys.argv[2], len(out))
"@ $frames (Join-Path $root "docs\$name")
Get-Item (Join-Path $root "docs\$name") | Select-Object Name, Length
