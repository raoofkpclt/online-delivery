#!/usr/bin/env bash
# Run from your project root (the folder with capacitor.config.ts):
#   bash /path/to/rahath-icons/install-icons.sh
set -e
SRC="$(cd "$(dirname "$0")" && pwd)"
[ -f capacitor.config.ts ] || { echo "Run this from your client/ project root"; exit 1; }
mkdir -p public android/app/src/main/res ios/App/App/Assets.xcassets/AppIcon.appiconset
cp -R "$SRC/public/."  public/
cp -R "$SRC/android/app/src/main/res/." android/app/src/main/res/
rm -rf ios/App/App/Assets.xcassets/AppIcon.appiconset/*
cp -R "$SRC/ios/App/App/Assets.xcassets/AppIcon.appiconset/." ios/App/App/Assets.xcassets/AppIcon.appiconset/
echo "Icons installed. Now run: npm run build && npx cap sync"
