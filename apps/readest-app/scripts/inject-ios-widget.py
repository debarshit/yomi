#!/usr/bin/env python3
"""Idempotently inject the ReadestWidget extension and main-app entitlements
into src-tauri/gen/apple/project.yml (which `tauri ios init` regenerates).
Uses only Python stdlib so it works in any macOS / CI environment.
"""

import json
import os
import re
import sys
from pathlib import Path

PROJECT_YML = sys.argv[1] if len(sys.argv) > 1 else "src-tauri/gen/apple/project.yml"
TEAM_ID = os.environ.get("APPLE_TEAM_ID", "9W7R4BWG7X")
WIDGET_PROFILE_UUID = os.environ.get("IOS_WIDGET_PROFILE_UUID", "").strip()

with open(PROJECT_YML, "r", encoding="utf-8") as f:
    content = f.read()

if "ReadestWidget:" in content:
    print("==> ReadestWidget already present in project.yml")
    sys.exit(0)

# Match the parent app's CFBundleShortVersionString so App Store Connect does
# not reject the extension for a version mismatch with Readest_iOS.
app_version = None
ver_match = re.search(r'CFBundleShortVersionString:\s*"?([^\s"\n]+)"?', content)
if ver_match:
    app_version = ver_match.group(1)
else:
    pkg_json = Path(PROJECT_YML).resolve().parents[3] / "package.json"
    if pkg_json.is_file():
        with open(pkg_json, "r", encoding="utf-8") as f:
            app_version = json.load(f).get("version")
app_version = app_version or "1.0"

# 1. Inject CODE_SIGN_ENTITLEMENTS and Swift embedding settings into the main
#    app target's `settings: base:` block.
base_marker = re.search(r"(^    settings:\n      base:\n)", content, re.MULTILINE)
if base_marker:
    insert_lines = ""
    if "CODE_SIGN_ENTITLEMENTS:" not in content:
        insert_lines += "        CODE_SIGN_ENTITLEMENTS: Readest_iOS/Readest_iOS.entitlements\n"
    if "ALWAYS_EMBED_SWIFT_STANDARD_LIBRARIES:" not in content:
        insert_lines += "        ALWAYS_EMBED_SWIFT_STANDARD_LIBRARIES: true\n"
    if "EMBEDDED_CONTENT_CONTAINS_SWIFT_CODE:" not in content:
        insert_lines += "        EMBEDDED_CONTENT_CONTAINS_SWIFT_CODE: YES\n"
    if insert_lines:
        idx = base_marker.end()
        content = content[:idx] + insert_lines + content[idx:]

# 2. Inject ReadestWidget + WidgetKit.framework into the main app target's
#    `dependencies:` block (or add one if missing).
deps_marker = re.search(r"(^    dependencies:\n)", content, re.MULTILINE)
widget_deps = (
    "      - target: ReadestWidget\n"
    "        embed: true\n"
    "        codeSign: true\n"
    "      - sdk: WidgetKit.framework\n"
)
if deps_marker:
    idx = deps_marker.end()
    content = content[:idx] + widget_deps + content[idx:]
else:
    # Append dependencies to the main app target before any `preBuildScripts:` or at EOF
    prebuild = re.search(r"^    preBuildScripts:", content, re.MULTILINE)
    deps_block = "    dependencies:\n" + widget_deps
    if prebuild:
        idx = prebuild.start()
        content = content[:idx] + deps_block + content[idx:]
    else:
        content = content.rstrip() + "\n" + deps_block

# 3. Append ReadestWidget target under `targets:`.
signing_lines = ""
if WIDGET_PROFILE_UUID:
    signing_lines = (
        "        CODE_SIGN_STYLE: Manual\n"
        f'        PROVISIONING_PROFILE_SPECIFIER: "{WIDGET_PROFILE_UUID}"\n'
        '        CODE_SIGN_IDENTITY: "Apple Distribution"\n'
    )

widget_target = f"""
  ReadestWidget:
    type: app-extension
    platform: iOS
    sources:
      - path: ReadestWidget
    info:
      path: ReadestWidget/Info.plist
      properties:
        CFBundleDisplayName: Yomi
        CFBundleShortVersionString: "{app_version}"
        NSExtension:
          NSExtensionPointIdentifier: com.apple.widgetkit-extension
    settings:
      base:
        PRODUCT_NAME: ReadestWidget
        PRODUCT_BUNDLE_IDENTIFIER: com.biblophile.yomi.ReadestWidget
        DEVELOPMENT_TEAM: {TEAM_ID}
{signing_lines}        CODE_SIGN_ENTITLEMENTS: ReadestWidget/ReadestWidget.entitlements
        SWIFT_VERSION: "5.0"
        IPHONEOS_DEPLOYMENT_TARGET: 16.4
        ARCHS: [arm64]
        VALID_ARCHS: arm64
        EXCLUDED_ARCHS[sdk=iphoneos*]: x86_64
        ENABLE_BITCODE: false
        ALWAYS_EMBED_SWIFT_STANDARD_LIBRARIES: false
        SKIP_INSTALL: true
    dependencies:
      - sdk: WidgetKit.framework
"""

content = content.rstrip() + "\n" + widget_target

with open(PROJECT_YML, "w", encoding="utf-8") as f:
    f.write(content)

print("==> Injected ReadestWidget target into project.yml")
