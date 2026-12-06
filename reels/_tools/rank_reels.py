#!/usr/bin/env python3
"""Rank reels per account by views / account-median.

Input: JSON file, a list of rows {username, code, play_count, like_count, comment_count, taken_at (unix), caption}
Usage: rank_reels.py rows.json [--now UNIX] [--top N] [--expect handle1,handle2]
Rules:
- reels younger than 7 days are excluded and listed as 'still accumulating'
- score = play_count / median(play_count of that account's eligible reels)
- accounts with fewer than 5 eligible reels are flagged 'thin'
- flags: username not in --expect (scraper returned someone else); all like_counts identical (unreliable)
Limitation: pinned reels cannot be detected from trimmed data; old pinned reels can inflate the median.
"""
import json, sys, time, statistics, argparse

def rank(rows, now, expect=None):
    out = {"ranked": [], "accumulating": [], "flags": []}
    by = {}
    for r in rows:
        by.setdefault(r["username"], []).append(r)
    for u, rs in by.items():
        if expect and u not in expect:
            out["flags"].append(f"{u}: not in expected handles - scraper may have returned a different account; excluded")
            continue
        likes = {r["like_count"] for r in rs}
        if len(rs) >= 5 and len(likes) == 1:
            out["flags"].append(f"{u}: identical like_count on every reel - like data unreliable")
        elig = []
        for r in rs:
            if now - r["taken_at"] < 7 * 86400:
                out["accumulating"].append({**r, "note": "still accumulating"})
            else:
                elig.append(r)
        if len(elig) < 5:
            out["flags"].append(f"{u}: only {len(elig)} eligible reels - median thin")
        if not elig:
            continue
        med = statistics.median(r["play_count"] for r in elig)
        if med <= 0:
            out["flags"].append(f"{u}: median views 0 - skipped"); continue
        for r in elig:
            out["ranked"].append({**r, "median": med, "score": round(r["play_count"] / med, 1)})
    out["ranked"].sort(key=lambda r: -r["score"])
    return out

if __name__ == "__main__":
    ap = argparse.ArgumentParser()
    ap.add_argument("rows"); ap.add_argument("--now", type=int, default=int(time.time()))
    ap.add_argument("--top", type=int, default=10); ap.add_argument("--expect")
    a = ap.parse_args()
    rows = json.load(open(a.rows))
    res = rank(rows, a.now, a.expect.split(",") if a.expect else None)
    res["ranked"] = res["ranked"][:a.top]
    print(json.dumps(res, indent=1))
