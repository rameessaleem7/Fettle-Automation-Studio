#!/usr/bin/env python3
"""Lead-magnet PDF builder: content.json -> HTML -> A4 PDF -> text lint (on the real PDF) -> page PNG preview.
Usage: python3 reels/_tools/make_leadmagnet.py reels/lead-magnets/<id>/content.json
"""
import json, os, re, subprocess, sys, html
HERE = os.path.dirname(os.path.abspath(__file__))
CTA = "Book a 30-minute Hourback call"
BOOKING = "https://calendly.com/rameessaleem7/fettle-hourback"

def esc(s):
    s = html.escape(s, quote=False)
    s = re.sub(r"\*\*(.+?)\*\*", r"<strong>\1</strong>", s)
    return re.sub(r"\*(.+?)\*", r'<span class="gold">\1</span>', s).replace("\n", "<br>")

def body(c):
    o = [f'<h1>{esc(c["title"])}</h1>', f'<div class="sub">{esc(c["subtitle"])}</div>', f'<div class="intro">{esc(c["intro"])}</div>']
    for i, s in enumerate(c["sections"], 1):
        num = f'<span class="num">{i}</span>' if c.get("numbered", True) else ""
        o.append(f'<h2>{num}{esc(s["heading"])}</h2>')
        if s.get("lead"): o.append(f'<div class="lead">{esc(s["lead"])}</div>')
        if s.get("items"): o.append("<ul>" + "".join(f'<li>{esc(x)}</li>' for x in s["items"]) + "</ul>")
        if s.get("plain"): o.append('<ul>' + "".join(f'<li class="plain">{esc(x)}</li>' for x in s["plain"]) + '</ul>')
        for t in s.get("templates", []): o.append(f'<div class="tpl"><span class="mono">{esc(t["label"])}</span><p>{esc(t["text"])}</p></div>')
        if s.get("table"):
            tb = s["table"]; o.append("<table><tr>" + "".join(f"<th>{esc(h)}</th>" for h in tb["cols"]) + "</tr>" + "".join("<tr>" + "".join("<td></td>" for _ in tb["cols"]) + "</tr>" for _ in range(tb.get("rows", 5))) + "</table>")
        if s.get("note"): o.append(f'<div class="note">{esc(s["note"])}</div>')
    o.append(f'<div class="cta"><b>{CTA}</b>{esc(c.get("cta_line","Tell us which task takes most of your time and we will look at how it runs today."))}<br><a href="{BOOKING}">{BOOKING}</a></div>')
    o.append(f'<div class="small">{esc(c["closing"])} Examples are fictional and for illustration. Fettle Automation Studio is a UK workflow automation studio for small and medium businesses. @fettle_automation</div>')
    return "\n".join(o)

BAD = [(r"[£$€]\s?\d", "price/currency figure"), (r"(?<!hands-)\bfree\b(?! up)|\b(cheap|discount|per month|per year)\b", "pricing/cost wording"),
       (r"guarantee", "guarantee claim"), (r"\b100\s?%", "100% claim"),
       (r"whatsapp|openai|chatgpt|linkedin|zapier|claude|gemini|facebook|tiktok", "unapproved brand name"),
       (r"lorem|ipsum|todo|tbc", "placeholder text"), (r"[*`#]|&amp;|&lt;|&gt;", "stray markup characters"),
       (r"\b\d+\s?(%|per cent)\b", "percentage claim (needs a source)")]
US = r"\b(organi[zs]e|color|center|analy[zs]e|customi[zs]e|favorite|behavior|optimi[zs]e)\b"

def lint(pdf):
    txt = re.sub(r"\s+", " ", subprocess.run(["pdftotext", "-layout", pdf, "-"], capture_output=True, text=True).stdout)
    errs, warns = [], []
    for pat, label in BAD:
        for m in sorted({m.group(0) for m in re.finditer(pat, txt, re.I)}): errs.append(f'{label}: "{m}"')
    for m in sorted({m.group(0) for m in re.finditer(US, txt, re.I)}): warns.append(f'possible US spelling: "{m}"')
    for need in (CTA, BOOKING): 
        if need.lower() not in txt.lower(): errs.append(f'missing required text: "{need}"')
    if "fictional" not in txt.lower(): errs.append('missing "fictional" disclaimer')
    nums = sorted(set(re.findall(r"\b\d[\d,.]*\b", txt)), key=lambda x: (len(x), x))
    warns.append("numbers in document - confirm each is illustrative or from the live site: " + ", ".join(nums))
    return errs, warns

def main():
    cp = os.path.abspath(sys.argv[1]); c = json.load(open(cp)); folder = os.path.dirname(cp); lid = os.path.basename(folder)
    tpl = open(os.path.join(HERE, "doc_template.html")).read()
    page = tpl.replace("@@TITLE@@", html.escape(c["title"])).replace("@@KIND@@", html.escape(c["kind"])).replace("@@FONTS@@", os.path.relpath(os.path.join(HERE, "fonts"), folder)).replace("@@BODY@@", body(c))
    hp = os.path.join(folder, "doc.html"); open(hp, "w").write(page)
    pdf = os.path.join(folder, f"{lid}.pdf"); npath = subprocess.run(["npm", "root", "-g"], capture_output=True, text=True).stdout.strip()
    subprocess.run(["node", "-e", f"""const {{chromium}}=require('playwright');(async()=>{{const b=await chromium.launch();const p=await b.newPage();await p.goto('file://{hp}');await p.evaluate(()=>document.fonts.ready);
      const ok=await p.evaluate(()=>document.fonts.check('700 20px Geist'));if(!ok){{console.error('Geist not loaded');process.exit(2)}}
      await p.pdf({{path:'{pdf}',format:'A4',printBackground:true,preferCSSPageSize:true}});await b.close()}})()"""], check=True, env={**os.environ, "NODE_PATH": npath})
    errs, warns = lint(pdf)
    pages = int(re.search(r"Pages:\s+(\d+)", subprocess.run(["pdfinfo", pdf], capture_output=True, text=True).stdout).group(1))
    print(json.dumps({"pdf": pdf, "pages": pages, "errors": errs, "warnings": warns}, indent=1))
    if errs: os.remove(pdf); sys.exit("LINT FAILED - PDF removed")
    subprocess.run(["pdftoppm", "-r", "70", "-png", pdf, os.path.join(folder, "preview")], check=True)
main()
