#!/bin/bash
export ANDROID_HOME=/c/Users/aront/AppData/Local/Android/Sdk
export ANDROID_SDK_ROOT=/c/Users/aront/AppData/Local/Android/Sdk
export JAVA_HOME=/c/Program\ Files/Eclipse\ Adoptium/jdk-17.0.19.10-hotspot
export PATH=$JAVA_HOME/bin:$PATH

cd /c/Users/aront/Documents/water-reminder-app/android
echo "sdk.dir=$ANDROID_HOME" > local.properties

echo "JAVA_HOME: $JAVA_HOME"
echo "ANDROID_HOME: $ANDROID_HOME"
java -version 2>&1
./gradlew assembleDebug 2>&1
