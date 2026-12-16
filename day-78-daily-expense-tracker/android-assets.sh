#!/usr/bin/env bash
# Applies the custom launcher icon, splash screen and splash colour to the
# generated Capacitor Android project. Run after `npx cap add android`.
set -euo pipefail
cd "$(dirname "$0")"
RES=android/app/src/main/res
[ -d "$RES" ] || { echo "android/ project not found, run npx cap add android first"; exit 1; }

# launcher icons (legacy + adaptive)
for d in android-res/mipmap-*; do
  name=$(basename "$d")
  mkdir -p "$RES/$name"
  cp -f "$d"/* "$RES/$name/"
done
mkdir -p "$RES/drawable"
cp -f android-res/drawable/* "$RES/drawable/"

# splash images (portrait + landscape)
find "$RES" -name 'splash.png' | while read -r f; do
  case "$f" in
    *drawable-land*) cp -f android-res/splash-land.png "$f" ;;
    *) cp -f android-res/splash-port.png "$f" ;;
  esac
done

# splash / window background colour
COLORS="$RES/values/colors.xml"
if [ ! -f "$COLORS" ]; then
  printf '<?xml version="1.0" encoding="utf-8"?>\n<resources>\n</resources>\n' > "$COLORS"
fi
grep -q 'splash_bg' "$COLORS" || sed -i 's#</resources>#    <color name="splash_bg">\#0B0B1A</color>\n</resources>#' "$COLORS"
STYLES="$RES/values/styles.xml"
if [ -f "$STYLES" ] && ! grep -q 'windowSplashScreenBackground' "$STYLES"; then
  sed -i 's#<style name="AppTheme.NoActionBarLaunch" parent="Theme.SplashScreen">#&\n        <item name="windowSplashScreenBackground">@color/splash_bg</item>#' "$STYLES"
fi
echo "Custom Android assets applied."
