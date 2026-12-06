#!/usr/bin/env python3
"""Print the active carousel theme. Usage: active_theme.py [YYYY-MM-DD]"""
import json, sys, datetime, os
d = json.load(open(os.path.join(os.path.dirname(__file__), "..", "themes.json")))
today = datetime.date.fromisoformat(sys.argv[1]) if len(sys.argv) > 1 else datetime.date.today()
ov = d.get("trend_override")
if ov and today <= datetime.date.fromisoformat(ov["until"]):
    key, why = ov["theme"], "trend override: " + ov["reason"]
else:
    n = max(0, (today - datetime.date.fromisoformat(d["rotation_start"])).days // d["rotation_days"])
    key = d["order"][n % len(d["order"])]
    why = f"rotation period {n + 1} (changes every {d['rotation_days']} days)"
print(json.dumps({"theme": key, **d["themes"][key], "why": why}, indent=1))
