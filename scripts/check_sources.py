"""Validate project metadata and XML without installing mobile dependencies."""
import json
from pathlib import Path
import xml.etree.ElementTree as ET

root = Path(__file__).resolve().parents[1]
for directory, expected in [("clarinote api", "clarinote-api"), ("clarinotemobile", "clarinote-mobile")]:
    folder = root / directory
    package = json.loads((folder / "package.json").read_text(encoding="utf-8-sig"))
    lock = json.loads((folder / "package-lock.json").read_text(encoding="utf-8-sig"))
    assert package["name"] == lock["name"] == lock["packages"][""]["name"] == expected
    print(f"Valid metadata: {directory}")

mobile = root / "clarinotemobile"
for directory in [mobile / "app", mobile / "App_Resources"]:
    for path in directory.rglob("*"):
        if path.suffix in {".xml", ".plist", ".storyboard"}:
            ET.parse(path)
print("Valid XML resources")
