#!/bin/bash
set -e
cd "$(dirname "$0")"
xcodebuild -project ios/App/App.xcodeproj -scheme App -configuration Debug -destination 'generic/platform=iOS Simulator' -derivedDataPath out/ios CODE_SIGNING_ALLOWED=NO build
