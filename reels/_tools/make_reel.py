#!/usr/bin/env python3
"""Spec-driven Fettle reel builder.
Usage: python3 reels/_tools/make_reel.py reels/<slug>/spec.json [--no-render]
One spec -> reel.html + soundtrack.wav -> checks (overflow, font size, brand lint) -> MP4 + contact sheet.
Duration and sound cues are derived from the spec, never typed twice.
"""
import json, os, re, subprocess, sys, html, hashlib
HERE = os.path.dirname(os.path.abspath(__file__))
sys.path.insert(0, HERE)
from synth import make as synth

CTA_TEXT = "Book a 30-minute<br>Hourback call"
HANDLE = "@fettle_automation"

def esc(s):
    """escape, then *gold* -> span, newline -> <br>"""
    s = html.escape(s, quote=False)
    s = re.sub(r"\*(.+?)\*", r'<span class="gold">\1</span>', s)
    return s.replace("\n", "<br>")

class B:
    def __init__(self): self.out = []; self.pops = []; self.clicks = []; self.chimes = []; self.dings = []; self.scenes = []
    def el(self, cls, tin, tout, inner, tag="div", style=""):
        o = f' data-out="{tout:.2f}"' if tout else ""
        st = f' style="{style}"' if style else ""
        self.out.append(f'<{tag} class="{cls} el" data-in="{tin:.2f}"{o}{st}>{inner}</{tag}>')

def build(spec):
    b = B(); t0 = 0.0
    kw = spec.get("keyword", "").upper()
    for i, sc in enumerate(spec["scenes"]):
        ty = sc["type"]; start = t0
        cls = "scene" + (" center" if ty in ("hook", "tagline", "cta") else "") + (" tight" if ty == "hook" else "")
        b.out.append(f'<div class="{cls}" id="scene{i}">')
        if ty == "hook":
            lines = sc["lines"]; n = len(lines)
            dur = max(4.0, 0.3 + n * 1.0 + (1.2 if sc.get("sub") else 0.6) + 1.0); end = start + dur
            for k, ln in enumerate(lines):
                b.el("ttl big", start + 0.25 + k * 1.0, end, esc(ln)); b.pops.append(start + 0.25 + k * 1.0)
            if sc.get("sub"): b.el("sub", start + 0.25 + n * 1.0, end, esc(sc["sub"]))
        elif ty in ("steps", "list"):
            items = sc["items"]; n = len(items); step = 3.4
            dur = 1.0 + n * step + (0.8 if sc.get("note") else 0) + 2.4; end = start + dur
            b.el("ttl", start + 0.25, end, esc(sc["title"]))
            if sc.get("label"): b.el("mono", start + 0.5, end, esc(sc["label"]))
            for k, it in enumerate(items):
                ti = start + 1.0 + k * step
                approve = it.get("approve")
                kind = "card" if approve else "panel"
                inner = f'<div class="n">{k+1}</div><div><div class="t">{esc(it["title"])}</div><div class="d">{esc(it.get("desc",""))}</div></div>'
                if approve: inner += '<div class="btn">Approve</div>'
                if ty == "list":
                    nxt = start + 1.0 + (k + 1) * step if k < n - 1 else end - 1.0
                    inner += f'<div class="hl el" data-in="{ti:.2f}" data-out="{nxt:.2f}"></div>'
                b.el(f"step {kind}", ti, end, inner)
                (b.clicks if approve else b.pops).append(ti + (0.35 if approve else 0))
                if it.get("cue") == "chime": b.chimes.append(ti + 0.4)
                if ty == "steps" and k < n - 1: b.el("conn", ti + 0.5, end, "")
            if sc.get("note"): b.el("mono", start + 1.0 + n * step, end, esc(sc["note"]))
        elif ty == "beforeafter":
            dur = 7.0; end = start + dur
            b.el("ttl", start + 0.25, end, esc(sc["title"]))
            bl = "".join(f"<li>{esc(x)}</li>" for x in sc["before"]); al = "".join(f"<li>{esc(x)}</li>" for x in sc["after"])
            b.out.append('<div class="ba">')
            b.el("side before", start + 1.2, end, f"<h4>Before</h4><ul>{bl}</ul>")
            b.el("div", start + 2.0, end, "")
            b.el("side after", start + 2.4, end, f"<h4>After</h4><ul>{al}</ul>")
            b.out.append('</div>'); b.pops += [start + 1.2, start + 2.4]
        elif ty == "tagline":
            lines = sc["lines"]; n = len(lines); dur = 0.3 + n * 1.0 + 2.4; end = start + dur
            for k, ln in enumerate(lines):
                b.el("ttl big", start + 0.3 + k * 1.0, end, esc(ln)); b.pops.append(start + 0.3 + k * 1.0)
            if sc.get("sub"): b.el("sub", start + 0.3 + n * 1.0, end, esc(sc["sub"]))
        elif ty == "cta":
            dur = 7.0; end = start + dur
            b.el("mono cent", start + 0.3, None, esc(sc.get("intro", "Want this set up for your business?")))
            b.el("ttl big cent", start + 0.6, None, f'Comment <span class="gold">{html.escape(kw)}</span>'); b.pops.append(start + 0.6)
            b.el("sub cent", start + 1.2, None, esc(f"and we’ll send {spec['lead_magnet']}."))
            b.el("cta", start + 2.0, None, CTA_TEXT); b.dings.append(start + 2.0)
            b.el("handle", start + 2.8, None, HANDLE)
            b.el("mono cent", start + 3.2, None, "Link in bio")
        else:
            raise SystemExit(f"unknown scene type: {ty}")
        b.out.append('</div>')
        b.scenes.append({"id": f"scene{i}", "type": ty, "start": round(start, 2), "end": round(end, 2)})
        t0 = end
    return b, t0

PROGS = [
 ([[48,55,64,71],[45,52,60,67],[41,48,57,64],[43,50,60,65]],[[60,64,67,71],[57,60,64,67],[53,57,60,64],[55,59,62,65]],96),
 ([[50,57,66,73],[47,54,62,69],[43,50,59,66],[45,52,62,67]],[[62,66,69,73],[59,62,66,69],[55,59,62,66],[57,62,64,69]],92),
 ([[41,48,57,64],[38,45,53,60],[46,53,62,69],[48,55,64,67]],[[53,57,60,64],[50,53,57,60],[58,62,65,69],[48,52,55,60]],100)]

def main():
    if len(sys.argv) < 2: raise SystemExit(__doc__)
    spec_path = os.path.abspath(sys.argv[1]); render = "--no-render" not in sys.argv
    spec = json.load(open(spec_path)); folder = os.path.dirname(spec_path); slug = os.path.basename(folder)
    assert spec["scenes"][-1]["type"] == "cta", "last scene must be cta"
    # keyword registry: one keyword = one asset
    reg_path = os.path.join(HERE, "..", "keywords.json"); reg = json.load(open(reg_path))
    kw = spec.get("keyword", "").upper(); asset = spec.get("lead_magnet_id")
    if not kw or not asset: raise SystemExit("spec needs 'keyword' and 'lead_magnet_id'")
    if kw in reg and kw != "_NOTE" and reg[kw]["lead_magnet_id"] != asset:
        raise SystemExit(f"KEYWORD COLLISION: '{kw}' already maps to '{reg[kw]['lead_magnet_id']}' (reel {reg[kw]['reel']}). Use a new keyword or the same lead_magnet_id.")
    b, T = build(spec)
    tpl = open(os.path.join(HERE, "engine_template.html")).read()
    page = (tpl.replace("@@TITLE@@", html.escape(spec.get("title", slug))).replace("@@BODY@@", "\n".join(b.out))
            .replace("@@FONTS@@", os.path.relpath(os.path.join(HERE,"fonts"), folder)).replace("@@TOTAL@@", f"{T:.2f}").replace("@@SCENES@@", json.dumps(b.scenes)))
    open(os.path.join(folder, "reel.html"), "w").write(page)
    ch, arp, bpm = PROGS[int(hashlib.md5(slug.encode()).hexdigest(), 16) % len(PROGS)]
    synth(os.path.join(folder, "soundtrack.wav"), T, ch, arp, [round(x, 2) for x in b.pops], b.clicks, [], b.chimes, b.dings, bpm=bpm)
    print(f"built {slug}: {T:.1f}s, {len(b.scenes)} scenes")
    r = subprocess.run(["node", os.path.join(HERE, "check.js"), os.path.join(folder, "reel.html")], env={**os.environ, "NODE_PATH": subprocess.run(["npm","root","-g"],capture_output=True,text=True).stdout.strip()})
    if r.returncode != 0: raise SystemExit("CHECKS FAILED - fix the spec, nothing rendered")
    if not render: return
    env = {**os.environ, "NODE_PATH": subprocess.run(["npm","root","-g"],capture_output=True,text=True).stdout.strip()}
    subprocess.run(["node", os.path.join(HERE, "render.js"), slug, f"{T:.2f}"], check=True, env=env)
    mp4 = os.path.join(folder, f"fettle-{slug}-reel-with-sound.mp4")
    # contact sheet: one frame near the end of each scene
    frames = []
    for s in b.scenes[:8]:
        tt = s["end"] - 0.8 if s["type"] != "cta" else T - 0.4
        fp = os.path.join(folder, f"_f{len(frames)}.png")
        subprocess.run(["ffmpeg","-v","error","-y","-ss",f"{tt:.2f}","-i",mp4,"-frames:v","1","-vf","scale=360:-1",fp], check=True); frames.append(fp)
    cmd = ["ffmpeg","-v","error","-y"]; [cmd.extend(["-i",f]) for f in frames]
    cmd += ["-filter_complex", "".join(f"[{i}]" for i in range(len(frames))) + f"hstack={len(frames)}", os.path.join(folder, "contact-sheet.png")]
    subprocess.run(cmd, check=True); [os.remove(f) for f in frames]
    if kw not in reg:
        reg[kw] = {"lead_magnet_id": asset, "reel": slug, "asset_ready": False, "dm_live": False}
        json.dump(reg, open(reg_path, "w"), indent=2); print("registered keyword", kw)
    print("done:", mp4)
main()
