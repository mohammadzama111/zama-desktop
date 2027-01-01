#!/bin/sh
# Linux Probe APK - bina gradle (aapt2 + javac + d8 + zipalign + apksigner)
set -e
export PATH="$JAVA_HOME/bin:$PATH"
: "${JAVA_HOME:?JAVA_HOME set karo}"
: "${ANDROID_HOME:?ANDROID_HOME set karo}"
BT="$ANDROID_HOME/build-tools/34.0.0"
AJ="$ANDROID_HOME/platforms/android-34/android.jar"
OUT="${1:-linux-probe.apk}"
cd "$(dirname "$0")/app"
rm -rf build && mkdir -p build/gen build/classes build/dex
"$BT/aapt2" compile --dir src/main/res -o build/res.zip
"$BT/aapt2" link -o build/base.apk -I "$AJ" --manifest src/main/AndroidManifest.xml build/res.zip \
  -A ../assets --java build/gen --min-sdk-version 21 --target-sdk-version 34 --version-code 2 --version-name 1.1
javac -encoding UTF-8 -source 8 -target 8 -classpath "$AJ" -d build/classes build/gen/com/zamastudio/linuxprobe/R.java \
  src/main/java/com/zamastudio/linuxprobe/*.java
"$BT/d8" --lib "$AJ" --min-api 21 --output build/dex $(find build/classes -name '*.class')
cp build/base.apk build/unsigned.apk
(cd build && zip -q -j unsigned.apk dex/classes.dex)
(cd ../native && zip -q -r ../app/build/unsigned.apk lib)
"$BT/zipalign" -f 4 build/unsigned.apk build/aligned.apk
KS=../linux-probe.jks
if [ ! -f "$KS" ]; then
  "$JAVA_HOME/bin/keytool" -genkeypair -keystore "$KS" -alias probe -keyalg RSA -keysize 2048 -validity 10000 \
    -storepass zamaprobe2027 -keypass zamaprobe2027 -dname "CN=Zama Linux Probe, O=Zama, C=IN"
fi
"$BT/apksigner" sign --ks "$KS" --ks-pass pass:zamaprobe2027 --key-pass pass:zamaprobe2027 --out "../$OUT" build/aligned.apk
"$BT/apksigner" verify "../$OUT" && ls -l "../$OUT" && echo "OK -> $OUT"
