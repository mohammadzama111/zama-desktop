#!/bin/sh
# Zama Desktop - APK build (bina gradle: aapt2 + javac + d8 + zipalign + apksigner)
# Zaroorat: JDK 17, Android SDK build-tools 34.0.0 + platforms/android-34
set -e
export PATH="$JAVA_HOME/bin:$PATH"
: "${JAVA_HOME:?JAVA_HOME set karo}"
: "${ANDROID_HOME:?ANDROID_HOME set karo}"
BT="$ANDROID_HOME/build-tools/34.0.0"
AJ="$ANDROID_HOME/platforms/android-34/android.jar"
OUT="${1:-zama-desktop.apk}"
cd "$(dirname "$0")/app"
rm -rf build && mkdir -p build/gen build/classes build/dex
"$BT/aapt2" compile --dir src/main/res -o build/res.zip
"$BT/aapt2" link -o build/base.apk -I "$AJ" --manifest src/main/AndroidManifest.xml build/res.zip \
  -A ../assets --java build/gen --min-sdk-version 21 --target-sdk-version 34 --version-code 1 --version-name 0.1
javac -encoding UTF-8 -source 8 -target 8 -classpath "$AJ" -d build/classes build/gen/com/zamastudio/zamadesktop/R.java \
  src/main/java/com/zamastudio/zamadesktop/*.java
"$BT/d8" --lib "$AJ" --min-api 21 --output build/dex $(find build/classes -name '*.class')
cp build/base.apk build/unsigned.apk
(cd build && zip -q -j unsigned.apk dex/classes.dex)
# proot binaries -> lib/<abi>/libproot.so (Android inhe nativeLibraryDir me extract karta hai = executable)
if [ -d ../native/lib ]; then (cd ../native && zip -q -r ../app/build/unsigned.apk lib); fi
"$BT/zipalign" -f 4 build/unsigned.apk build/aligned.apk
KS=../zama-desktop.jks
"$BT/apksigner" sign --ks "$KS" --ks-pass pass:zamadesktop2027 --key-pass pass:zamadesktop2027 --out "../$OUT" build/aligned.apk
"$BT/apksigner" verify "../$OUT" && echo "OK -> $OUT"
