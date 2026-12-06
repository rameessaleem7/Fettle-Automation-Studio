#!/usr/bin/env python3
"""Rank carousel posts per account by engagement vs the account's own median.
Input rows: {username, code, media_type, carousel_media_count, like_count, comment_count, taken_at, caption, followers}
Usage: rank_carousels.py rows.json [--now UNIX] [--carousel-type 8] [--top N]
- carousel = carousel_media_count > 0 OR media_type == --carousel-type (8 is the usual Instagram value; confirm on first live carousel)
- score = (likes + comments) / median of that account's eligible carousels; posts under 7 days old are held back
- accounts with fewer than 5 eligible carousels are flagged thin
- views are not available for carousels, so this measures engagement, not reach"""
import json, sys, time, statistics, argparse
def rank(rows, now, ctype=8):
    out = {"ranked": [], "accumulating": [], "flags": [], "skipped_non_carousel": 0}
    by = {}
    for r in rows:
        if (r.get("carousel_media_count") or 0) > 0 or r.get("media_type") == ctype:
            by.setdefault(r["username"], []).append(r)
        else:
            out["skipped_non_carousel"] += 1
    for u, rs in by.items():
        elig = []
        for r in rs:
            (out["accumulating"] if now - r["taken_at"] < 7 * 86400 else elig).append(r)
        if len(elig) < 5:
            out["flags"].append(f"{u}: only {len(elig)} eligible carousels - median thin")
        if not elig: continue
        eng = lambda r: r["like_count"] + r["comment_count"]
        med = statistics.median(eng(r) for r in elig)
        if med <= 0: out["flags"].append(f"{u}: median engagement 0"); continue
        for r in elig:
            out["ranked"].append({**r, "median": med, "score": round(eng(r) / med, 1)})
    out["ranked"].sort(key=lambda r: -r["score"])
    return out
if __name__ == "__main__":
    ap = argparse.ArgumentParser(); ap.add_argument("rows"); ap.add_argument("--now", type=int, default=int(time.time()))
    ap.add_argument("--carousel-type", type=int, default=8); ap.add_argument("--top", type=int, default=10)
    a = ap.parse_args(); res = rank(json.load(open(a.rows)), a.now, a.carousel_type)
    res["ranked"] = res["ranked"][:a.top]; print(json.dumps(res, indent=1))
