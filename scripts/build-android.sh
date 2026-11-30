#!/usr/bin/env bash
# Builds the Android app into dist/LearnKit-<version>.apk
#
# Needs: a JDK (17+) and the Android SDK (Android Studio installs one; or set ANDROID_HOME).
# Signing: put android/keystore.properties next to your keystore (see README), or set the
# LEARNKIT_KEYSTORE, LEARNKIT_KEYSTORE_PASSWORD, LEARNKIT_KEY_ALIAS and LEARNKIT_KEY_PASSWORD
# environment variables. Without them you get an unsigned APK, which phones will not install.
set -euo pipefail
cd "$(dirname "$0")/../android"

./gradlew --console=plain assembleRelease

version=$(sed -n 's/.*versionName = "\(.*\)".*/\1/p' app/build.gradle.kts)
out=app/build/outputs/apk/release
mkdir -p ../dist
if [ -f "$out/app-release.apk" ]; then
  cp "$out/app-release.apk" "../dist/LearnKit-$version.apk"
  echo "Signed APK: dist/LearnKit-$version.apk"
else
  cp "$out/app-release-unsigned.apk" "../dist/LearnKit-$version-unsigned.apk"
  echo "No signing key found, so the APK is unsigned: dist/LearnKit-$version-unsigned.apk"
fi
