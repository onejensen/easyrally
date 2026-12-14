#!/bin/bash
set -e
cd "$(dirname "$0")"
mkdir -p out/Rally.iconset
src=../icon-512.png
size(){ sips -z "$1" "$1" "$src" --out "$2" >/dev/null; }
for n in 16 32 128 256 512; do
 size "$n" "out/Rally.iconset/icon_${n}x${n}.png"
 size "$((2*n))" "out/Rally.iconset/icon_${n}x${n}@2x.png"
done
node icns.cjs
assets=ios/App/App/Assets.xcassets
size 1024 "$assets/AppIcon.appiconset/AppIcon-512@2x.png"
sips -p 2732 2732 --padColor 15283D "$src" --out out/splash.png >/dev/null
for f in "$assets"/Splash.imageset/*.png; do cp out/splash.png "$f"; done
res=android/app/src/main/res
for pair in mdpi:48 hdpi:72 xhdpi:96 xxhdpi:144 xxxhdpi:192; do
 n=${pair#*:}; folder="$res/mipmap-${pair%:*}"
 for name in ic_launcher ic_launcher_round; do size "$n" "$folder/$name.png"; done
 size "$((n*9/4))" "$folder/ic_launcher_foreground.png"
done
for f in "$res"/drawable*/splash.png; do size 180 "$f"; done
