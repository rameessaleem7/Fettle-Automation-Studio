#!/usr/bin/env python3
"""score.py: the whole soundtrack, synthesised from scratch. No samples or loops, so nothing to license.

    python audio/score.py [out/soundtrack.wav] [--only music|sfx]

Needs numpy, scipy and ffmpeg. 120 bpm in D major. Timings come from cues.json, the same file the
picture reads, so a moved cue moves in both. Mastered to -14 LUFS with true peaks under -1 dBTP.
"""
import json
import re
import subprocess
import sys
from pathlib import Path

import numpy as np
from scipy import signal
from scipy.io import wavfile
from scipy.ndimage import minimum_filter1d, uniform_filter1d

ROOT = Path(__file__).resolve().parent.parent
Q = json.loads((ROOT / "cues.json").read_text())
SR, DUR, BEAT = 48000, 35.0, 0.5
PI2 = 2 * np.pi
rng = np.random.default_rng(1204)

# ------------------------------------------------------------------ helpers
STEP = {"C": 0, "C#": 1, "D": 2, "D#": 3, "E": 4, "F": 5, "F#": 6, "G": 7, "G#": 8, "A": 9, "A#": 10, "B": 11}


def hz(n):
    m = re.match(r"([A-G]#?)(\d)", n)
    return 440.0 * 2 ** ((STEP[m[1]] + 12 * (int(m[2]) + 1) - 69) / 12)


def tv(s):
    return np.arange(int(round(s * SR))) / SR


def noise(s):
    return rng.standard_normal(int(round(s * SR)))


def flt(x, kind, f, order=2):
    return signal.sosfilt(signal.butter(order, f, btype=kind, fs=SR, output="sos"), x)


def lp(x, f, o=2):
    return flt(x, "lowpass", f, o)


def hp(x, f, o=2):
    return flt(x, "highpass", f, o)


def bp(x, a, b, o=2):
    return flt(x, "bandpass", [a, b], o)


def sweep(x, fc, kind="low", q=0.75, block=48):
    """Filter whose cut-off moves with time (fc is one value per sample)."""
    y, zi = np.zeros_like(x), np.zeros(2)
    for s in range(0, len(x), block):
        w = PI2 * float(np.clip(fc[min(s + block // 2, len(x) - 1)], 30, SR * 0.44)) / SR
        al, c = np.sin(w) / (2 * q), np.cos(w)
        b = np.array([(1 - c) / 2, 1 - c, (1 - c) / 2]) if kind == "low" else np.array([al, 0, -al])
        a = np.array([1 + al, -2 * c, 1 - al])
        y[s:s + block], zi = signal.lfilter(b / a[0], a / a[0], x[s:s + block], zi=zi)
    return y


def saw(f, n, ph=0.0):
    f = np.broadcast_to(np.asarray(f, float), (n,))
    dt = f / SR
    p = (ph + np.cumsum(dt)) % 1.0
    y = 2 * p - 1
    m = p < dt
    u = p[m] / dt[m]
    y[m] -= u + u - u * u - 1
    m = p > 1 - dt
    u = (p[m] - 1) / dt[m]
    y[m] -= u * u + u + u + 1
    return y


def smooth(x):
    x = np.clip(x, 0, 1)
    return x * x * (3 - 2 * x)


def pan(x, p):
    a = (np.asarray(p) + 1) * np.pi / 4
    return np.stack([x * np.cos(a), x * np.sin(a)]) * 1.189


class Bus:
    def __init__(self):
        self.x = np.zeros((2, int(SR * (DUR + 4))))

    def add(self, sig, t, gain=1.0, p=0.0):
        if sig.ndim == 1:
            sig = pan(sig, p)
        i = int(round(t * SR))
        if i < 0:
            sig, i = sig[:, -i:], 0
        n = min(sig.shape[1], self.x.shape[1] - i)
        if n > 0:
            self.x[:, i:i + n] += gain * sig[:, :n]


# ------------------------------------------------------------------ instruments
def pad(notes, dur, c0, c1, att=0.35, rel=1.1):
    t = tv(dur + rel)
    out = np.zeros((2, len(t)))
    for i, nt in enumerate(notes):
        for v in range(6):
            d = (v - 2.5) / 2.5
            f = hz(nt) * (1 + 0.0058 * d) * (1 + 0.0011 * np.sin(PI2 * (0.19 + 0.06 * v) * t + v * 1.7 + i))
            out += pan(saw(f, len(t), rng.random()), 0.85 * np.sin(v * 2.4 + i * 1.1)) * 0.5
        out += pan(np.sin(PI2 * hz(nt) * t + i), 0.0) * 0.5
    fc = np.geomspace(c0, c1, len(t))
    out = np.stack([sweep(sweep(ch, fc, q=0.62), fc * 1.6, q=0.62) for ch in out])
    env = smooth(t / att) * smooth((dur + rel - t) / rel)
    return out * env / len(notes) ** 0.6


def mallet(note, vel=1.0, dec=0.30, bright=1.0, length=1.1):
    """Rounded, woody pluck: the main voice."""
    t, f = tv(length), hz(note)
    idx = bright * (0.5 + 0.5 * vel) * (1.9 * np.exp(-t / 0.03) + 0.32 * np.exp(-t / 0.17))
    x = np.sin(PI2 * f * t + idx * np.sin(PI2 * 2 * f * t)) * np.exp(-t / dec)
    x += 0.26 * bright * np.sin(PI2 * 4.01 * f * t) * np.exp(-t / 0.045)
    x += 0.16 * bright * np.sin(PI2 * 2 * f * t) * np.exp(-t / (dec * 0.6)) + 0.07 * bright * np.sin(PI2 * 5.98 * f * t) * np.exp(-t / 0.028)
    x += 0.14 * bp(noise(length), 1800, 5200) * np.exp(-t / 0.006)
    return vel * x * smooth(t / 0.0016) * smooth((length - t) / 0.08)


def bell(note, vel=1.0, length=1.6, air=1.0):
    """Clear confirmation tone for every completed task."""
    t, f = tv(length), hz(note)
    x = np.zeros_like(t)
    for r, a, d in ((1, 1, 0.52), (2.001, 0.42, 0.34), (3.004, 0.20 * air, 0.20), (4.21, 0.10 * air, 0.11), (6.3, 0.05 * air, 0.05)):
        if f * r < 14000:
            x += a * np.sin(PI2 * f * r * t) * np.exp(-t / d)
    return vel * x * smooth(t / 0.0022) * smooth((length - t) / 0.1)


def bass(note, dur, vel=1.0):
    t, f = tv(dur + 0.05), hz(note)
    x = 0.85 * np.sin(PI2 * f * t) + 0.42 * sweep(saw(f, len(t)), 150 + 850 * vel * np.exp(-t / 0.075), q=1.0) + 0.16 * np.sin(PI2 * 2 * f * t) * np.exp(-t / 0.2)
    return vel * np.tanh(1.5 * x) * smooth(t / 0.004) * np.exp(-t / (dur * 1.6)) * smooth((dur + 0.05 - t) / 0.05)


def keys(notes, vel=1.0, length=2.2):
    t = tv(length)
    out = np.zeros((2, len(t)))
    for i, nt in enumerate(notes):
        f = hz(nt)
        x = np.sin(PI2 * f * t + (1.1 * np.exp(-t / 0.22) + 0.15) * np.sin(PI2 * f * t)) + 0.13 * np.sin(PI2 * 7 * f * t) * np.exp(-t / 0.05)
        out += pan(x * np.exp(-t / 0.75), (i / max(1, len(notes) - 1) - 0.5) * 0.7)
    return vel * out * smooth(t / 0.003) * smooth((length - t) / 0.2) / len(notes) ** 0.6


def kick(soft=False):
    t = tv(0.42)
    f = 46 + 100 * np.exp(-t / 0.021) + 20 * np.exp(-t / 0.10)
    x = np.sin(PI2 * np.cumsum(f) / SR) * np.exp(-t / 0.17) * smooth(t / 0.0012)
    x += 0.11 * hp(noise(0.42), 2200) * np.exp(-t / 0.0022)
    x = np.tanh(1.7 * x) / np.tanh(1.7)
    return (lp(x, 190, 2) * 1.25 if soft else x) * smooth((0.42 - t) / 0.05)


def clap():
    t = tv(0.34)
    e = sum(np.exp(-np.maximum(t - d, 0) / 0.0045) * (t >= d) for d in (0, 0.0105, 0.021)) * 0.7 + np.exp(-np.maximum(t - 0.027, 0) / 0.075) * (t >= 0.027) * 0.8
    return np.stack([bp(noise(0.34), 1050, 5200) * e, bp(noise(0.34), 1050, 5200) * e]) * 0.7


def hat(d=0.022, f=5600):
    t = tv(0.16)
    return bp(noise(0.16), f, 10500) * np.exp(-t / d) * smooth(t / 0.0008)


def tock(f):
    """Dry office-clock tick for the manual half of the film."""
    t = tv(0.09)
    return (np.sin(PI2 * f * t) * np.exp(-t / 0.011) + 0.5 * np.sin(PI2 * f * 2.63 * t) * np.exp(-t / 0.005) + 0.35 * bp(noise(0.09), 2000, 6500) * np.exp(-t / 0.0022)) * smooth(t / 0.0006)


def swish(dur, f0, f1, p0=0.0, p1=0.0, peak=0.55, q=1.0):
    t = tv(dur)
    u = t / dur
    e = np.where(u < peak, smooth(u / peak) ** 1.6, smooth((1 - u) / (1 - peak)) ** 1.3)
    f = f0 * (f1 / f0) ** u
    x = sweep(noise(dur), f, "band", q) + 0.5 * sweep(noise(dur), f * 2.1, "band", q)
    return pan(x * e, p0 + (p1 - p0) * smooth(u))


def riser(dur, n0, n1):
    t = tv(dur)
    u = t / dur
    f = hz(n0) * (hz(n1) / hz(n0)) ** (u ** 1.5)
    ph = PI2 * np.cumsum(f) / SR
    tone = np.stack([np.sin(ph) + 0.3 * np.sin(2.01 * ph), np.sin(1.004 * ph) + 0.3 * np.sin(2 * ph + 1)]) * 0.22
    air = np.stack([sweep(noise(dur), 500 * 13 ** u, "band", 1.3) for _ in range(2)])
    return (air * 0.55 + tone) * u ** 2.4 * smooth((dur - t) / 0.03)


def boom(f0=78, f1=37, d=0.55, length=1.5):
    t = tv(length)
    f = f1 + (f0 - f1) * np.exp(-t / 0.12)
    return np.tanh(1.4 * np.sin(PI2 * np.cumsum(f) / SR) * np.exp(-t / d)) * smooth(t / 0.004) * smooth((length - t) / 0.2)


def shimmer(dur, notes):
    """Backwards swell that leans into a downbeat."""
    t = tv(dur)
    x = sum(pan(np.sin(PI2 * hz(n) * (1 + 0.002 * np.sin(PI2 * (4 + i) * t)) * t + i), np.sin(i * 2.2) * 0.7) for i, n in enumerate(notes))
    return x / len(notes) * (t / dur) ** 3 * smooth((dur - t) / 0.02)


# small interface sounds
def click():
    out = np.zeros(int(0.16 * SR))
    for at, f, a in ((0, 2500, 1.0), (0.078, 3300, 0.5)):
        t = tv(0.045)
        x = bp(noise(0.045), f * 0.7, f * 1.7) * np.exp(-t / 0.0024) + 0.55 * np.sin(PI2 * f * 0.31 * t) * np.exp(-t / 0.0055)
        i = int(at * SR)
        out[i:i + len(x)] += a * x * smooth(t / 0.0004)
    return out


def key_press():
    t = tv(0.12)
    return (lp(noise(0.12), 2600) * np.exp(-t / 0.007) * 1.6 + 0.8 * np.sin(PI2 * 185 * t) * np.exp(-t / 0.016) + 0.3 * bp(noise(0.12), 2500, 6000) * np.exp(-t / 0.003)) * smooth(t / 0.0008)


def bubble(note, dn=1.55, d=0.075):
    """Soft pop: a window or card arriving."""
    t = tv(0.32)
    f = hz(note) * (1 - (1 - 1 / dn) * np.exp(-t / 0.016))
    x = np.sin(PI2 * np.cumsum(f) / SR) * np.exp(-t / d) + 0.22 * np.sin(2 * PI2 * np.cumsum(f) / SR) * np.exp(-t / (d * 0.5))
    return (x + 0.22 * bp(noise(0.32), 1200, 5200) * np.exp(-t / 0.010)) * smooth(t / 0.002)


def zipper(dur, n0, n1):
    """A line being drawn from one card to the next."""
    t = tv(dur)
    u = t / dur
    f = hz(n0) * (hz(n1) / hz(n0)) ** smooth(u)
    x = np.sin(PI2 * np.cumsum(f) / SR) * 0.45 + 0.8 * sweep(noise(dur), f * 5.0, "band", 3.0)
    return x * smooth(u / 0.12) * smooth((1 - u) / 0.22)


# ------------------------------------------------------------------ the arrangement
def compose():
    B = {k: Bus() for k in ("kick", "drums", "bass", "pad", "arp", "lead", "clock", "fx", "ui")}
    ev = []                                                                  # (time, label): checked against the picture

    def ui(sig, t, gain, p=0.0, label=None):
        B["ui"].add(sig, t, gain, p)
        if label:
            ev.append((t, label))

    # ---- scenes 1 and 2: a desk clock, one nagging note, the same thing over and over
    chords_a = [(0, 2, ["B2", "F#3", "A3", "D4"], "B1"), (2, 2, ["G2", "D3", "F#3", "B3"], "G1"), (4, 2, ["B2", "E3", "G3", "D4"], "E2"), (6, 2, ["A2", "E3", "G3", "D4"], "A1")]
    for i, (t, d, ch, b) in enumerate(chords_a):
        B["pad"].add(pad(ch, d, 520 + 130 * i, 640 + 170 * i, att=0.12 if t == 0 else 0.4, rel=0.9), t, 0.50)
        B["bass"].add(bass(b, 1.5, 0.75), t, 0.62)
        B["kick"].add(kick(True), t, 0.62)
        B["kick"].add(kick(True), t + 1.5, 0.34)
    for k in range(20):                                                      # tick, tock
        t = k * BEAT
        B["clock"].add(tock(1320 if k % 2 == 0 else 990), t, 0.36 if t < 8 else 0.30, -0.12 if k % 2 == 0 else 0.12)
    same = [1, 0, .7, .55, 0, .8, .5, 0, .95, 0, .7, .55, 0, .8, 0, .6]
    for bar in range(4):
        note = ["F#4", "F#4", "F#4", "E4"][bar]
        low = ["B3", "D4", "D4", "D4"][bar]
        for s, v in enumerate(same):
            t = bar * 2 + s * 0.125
            if v:
                B["arp"].add(mallet(note, v, dec=0.10, bright=0.65, length=0.5), t, 0.40, 0.18 * (-1) ** s)
                if s in (0, 8):
                    B["arp"].add(mallet(low, 0.8, dec=0.22, bright=0.5), t, 0.36, -0.2)
                if bar >= 2 and s % 4 != 0:                                  # scene 2: the same data again, a beat late
                    B["arp"].add(mallet(note, v * 0.6, dec=0.08, bright=0.8, length=0.4), t + 0.1875, 0.26, 0.62 * (-1) ** (s + 1))
        if bar >= 2:
            for s in range(16):
                B["drums"].add(hat(0.014, 5000), bar * 2 + s * 0.125, 0.10 * (1 if s % 4 == 2 else 0.5), 0.3)

    # ---- 8 to 10.5: the build, one note for each connection
    B["pad"].add(pad(["A2", "E3", "G3", "B3"], 1.25, 900, 1200, rel=0.7), 8.0, 0.44)
    B["pad"].add(pad(["A2", "E3", "A3", "C#4"], 1.2, 1200, 2300, rel=0.12), 9.25, 0.46)
    for k in range(5):
        B["bass"].add(bass("A1", 0.36, 0.55 + 0.09 * k), 8 + k * BEAT, 0.56)
        if k < 4 or True:
            B["kick"].add(kick(True), 8 + k * BEAT, 0.34 + 0.08 * k)
    for s in range(19):
        B["drums"].add(hat(0.016, 5200), 8 + s * 0.125, 0.04 + 0.009 * s, 0.35 * (-1) ** s)
    for s, n in enumerate(["A3", "E4", "A4", "B4", "A3", "E4", "A4", "B4", "A3", "E4", "A4", "C#5", "E4", "A4", "C#5", "E5", "A4", "C#5", "E5"]):
        B["arp"].add(mallet(n, 0.45 + 0.02 * s, dec=0.16, bright=0.6 + 0.02 * s), 8 + s * 0.125, 0.30, 0.45 * np.sin(s * 1.9))
    B["fx"].add(riser(2.3, "A3", "A4"), Q["active"] - 2.32, 0.30)
    B["fx"].add(shimmer(1.2, ["A5", "C#6", "E6"]), Q["active"] - 1.21, 0.20)

    # ---- from 10.5 everything is connected: D major, four on the floor, bars every two seconds
    a = Q["active"]
    prog = [  # start bar, beats, bass, pad, arpeggio
        (0, 4, "D2", ["D3", "A3", "E4", "F#4"], ["A4", "D5", "E5", "F#5", "A5"]),
        (1, 4, "C#2", ["E3", "A3", "C#4", "B4"], ["A4", "C#5", "E5", "A5", "B5"]),
        (2, 4, "B1", ["D3", "A3", "D4", "F#4"], ["F#4", "B4", "D5", "F#5", "A5"]),
        (3, 4, "G1", ["D3", "B3", "F#4", "A4"], ["G4", "B4", "D5", "F#5", "A5"]),
        (4, 4, "B1", ["D3", "A3", "C#4", "F#4"], ["F#4", "B4", "C#5", "D5", "F#5"]),
        (5, 4, "G1", ["D3", "G3", "B3", "F#4"], ["G4", "B4", "D5", "F#5", "G5"]),
        (6, 2, "A1", ["E3", "A3", "D4", "E4"], ["A4", "D5", "E5", "A5", "B5"]),
        (6.5, 2, "A1", ["E3", "A3", "C#4", "E4"], ["A4", "C#5", "E5", "A5", "C#6"]),
        (7, 4, "D2", ["F#3", "A3", "D4", "E4", "A4"], ["A4", "D5", "F#5", "A5", "D6"]),
        (8, 4, "B1", ["F#3", "A3", "D4", "F#4", "A4"], ["B4", "D5", "F#5", "A5", "D6"]),
        (9, 2, "G1", ["G3", "B3", "D4", "F#4", "A4"], ["B4", "D5", "F#5", "A5", "B5"]),
        (9.5, 2, "A1", ["E3", "A3", "C#4", "E4", "B4"], ["A4", "C#5", "E5", "A5", "B5"]),
    ]
    order = [0, 3, 1, 4, 2, 3, 1, 4, 0, 3, 2, 4, 1, 3, 2, 4]
    vel = [1, 0, .62, .82, 0, .74, .5, 0, .92, 0, .62, .84, 0, .72, .55, .42]
    syn = [(0, .95, .30), (3, .7, .20), (6, .82, .26), (8, .6, .16), (11, .72, .20), (14, .82, .22)]
    level = {0: .80, 1: .95, 2: 1, 3: 1, 4: .55, 5: .72, 6: .85, 7: 1.12, 8: 1.12, 9: 1.12}  # how full each bar is
    for sb, beats, bs, pd, ar in prog:
        t0, L = a + sb * 2, level[int(sb)]
        c = 900 + 1500 * L if int(sb) not in (4, 5) else 760 + 500 * (int(sb) - 4)
        B["pad"].add(pad(pd, beats * BEAT, c * 0.8, c * 1.15, att=0.05 if sb in (0, 7) else 0.22, rel=0.8), t0, 0.40 + 0.10 * L)
        for s in range(beats * 4):
            st = int(round((sb % 1) * 16)) + s
            if vel[st]:
                n = ar[order[st]]
                B["arp"].add(mallet(n, vel[st], dec=0.20 + 0.06 * L, bright=0.85 + 0.55 * L), t0 + s * 0.125, 0.33 * (0.55 + 0.45 * L), 0.5 * np.sin(st * 2.3))
        for s, v, d in syn:
            q = s - int(round((sb % 1) * 16))
            if 0 <= q < beats * 4:
                if int(sb) == 4 and s not in (0, 8):
                    continue
                B["bass"].add(bass(bs, d * (3 if int(sb) == 4 else 1), v), t0 + q * 0.125, 0.70 if int(sb) != 4 else 0.52)
    end = Q["scenes"][6] + 0.5                                                # 30.5: the band stops, the last chord rings
    for k in range(int(round((end - a) / BEAT))):
        t, bar, b = a + k * BEAT, k // 4, k % 4
        if bar == 4:                                                         # split screen: only a heartbeat
            if b == 0:
                B["kick"].add(kick(True), t, 0.62)
        elif bar == 5:
            if b in (0, 2):
                B["kick"].add(kick(), t, 0.62)
        elif not (bar == 6 and b == 3):
            B["kick"].add(kick(), t, 0.80 if bar < 7 else 0.86)
        if bar not in (0, 4) and b in (1, 3) and not (bar == 6 and b == 3):
            B["drums"].add(clap(), t, 0.34 if bar in (5, 6) else 0.46)
        for e, g in ((0, .35), (1, .28), (2, 1.0), (3, .42)):                # sixteenths, leaning on the off-beat
            L = level[bar] * (0.55 if bar in (0, 4) else 1)
            B["drums"].add(hat(0.036 if e == 2 else 0.016), t + e * 0.125 + (0.004 if e % 2 else 0), 0.17 * g * L, 0.28 if e % 2 else -0.18)
    for s in range(12):                                                      # lift into the network
        B["drums"].add(hat(0.018, 5200), 23.0 + s * 0.125, 0.05 + 0.012 * s, 0.4 * (-1) ** s)
    B["fx"].add(riser(1.9, "A3", "A4"), 24.47 - 1.9, 0.26)
    B["fx"].add(shimmer(1.1, ["A5", "C#6", "E6"]), 24.49 - 1.1, 0.17)

    # hook over the network
    for t, n, v in ((24.5, "F#5", 1), (25.25, "E5", .8), (25.5, "D5", .85), (27.5, "A5", .9), (28.0, "F#5", .8), (28.5, "D5", .95), (29.0, "E5", .8), (29.5, "E5", .95), (30.0, "C#5", .85), (30.5, "D5", 1)):
        B["lead"].add(mallet(n, v, dec=0.55, bright=1.15, length=1.8), t, 0.36, 0.06)
        B["lead"].add(bell(n, v * 0.35, air=0.4), t, 0.22, -0.1)

    # ---- scene 7: the chord settles and stays out of the way of the button
    B["pad"].add(pad(["D3", "A3", "D4", "E4", "F#4"], 3.1, 1900, 700, att=0.06, rel=1.5), end, 0.50)
    B["bass"].add(bass("D2", 2.6, 0.95), end, 0.72)
    B["kick"].add(kick(), end, 0.80)
    for t, n, v in ((31.0, "A4", .5), (31.25, "D5", .5), (32.0, "A4", .45), (32.25, "E5", .45), (32.5, "F#5", .5), (33.0, "D5", .42), (33.25, "A4", .36)):
        B["arp"].add(mallet(n, v, dec=0.5, bright=0.5, length=1.8), t, 0.34, 0.35 * np.sin(t * 9))
    B["lead"].add(keys(["D3", "A3", "D4", "F#4"], 0.6, 1.9), 33.5, 0.34)
    B["lead"].add(bell("D5", 0.4, air=0.3), 33.5, 0.22)

    # ================================================================ sounds that belong to the picture
    CL = Q["clicks"]
    for i, t in enumerate(CL):
        ui(click(), t, 0.85 if i < 2 else 1.9, -0.15 if i % 2 == 0 else 0.2, f"click {i + 1}")
    for t in (CL[0] + 0.10, CL[1] + 0.14, CL[2] + 0.08, CL[3] + 0.12):       # copy, paste, copy, paste
        ui(key_press(), t, 0.46, -0.05)
        ui(key_press(), t + 0.055, 0.30, 0.06)
    for i, t in enumerate(Q["windows"]):
        ui(bubble(["B3", "D4", "F#4", "E4", "A4", "B4"][i], d=0.06), t, 0.62 if i == 4 else 0.38, [-.5, .5, .55, -.55, -.4, .4][i], f"window {i + 1}")
        B["fx"].add(swish(0.26, 900, 2600, 0, [-.5, .5, .55, -.55, -.4, .4][i], peak=0.35), t - 0.03, 0.07)
    # windows lift off and turn over
    B["fx"].add(swish(1.25, 260, 2300, -0.1, 0.25, peak=0.56, q=0.8), 3.02, 0.30)
    for i, t in enumerate((3.624, 3.695, 3.761, 3.660, 3.725, 3.791)):
        B["fx"].add(swish(0.20, 1500 + 250 * i, 3800 + 250 * i, -0.4 + 0.16 * i, -0.3 + 0.16 * i, peak=0.4, q=1.4), t - 0.08, 0.055)
    ui(boom(64, 40, 0.22, 0.6), 4.25, 0.26, 0, None)
    # records set off, and turn up twice
    for t, n, p in ((4.55, "D4", -.4), (4.85, "E4", .4), (5.35, "B3", 0)):
        ui(bubble(n, 1.4, 0.05), t, 0.17, p)
    for i, t in enumerate(Q["duplicates"]):
        for dt, n, g in ((0, "A#3", .9), (0.125, "A3", 1), (0.25, "A#3", 1)):
            ui(bubble(n, 1.15, 0.055), t + dt, 0.20 * g, [-.25, .1, .4][i], f"duplicate {i + 1}" if dt == 0.25 else None)
    # first orange lines
    for i, t in enumerate(Q["links"]):
        n = ["A4", "B4", "D5", "E5", "A5"][i]
        ui(zipper(0.46, "A3", n), t, 0.10, -0.5 + 0.25 * i)
        ui(bell(n, 0.55, 0.9, 0.5), t + 0.44, 0.12, -0.4 + 0.2 * i)
    # apps regroup round the engine
    B["fx"].add(swish(1.15, 380, 1700, 0.45, -0.05, peak=0.5, q=0.9), 8.05, 0.20)
    ui(bubble("A3", 1.8, 0.12), 8.72, 0.30, 0, "engine")
    # CRM > automation > spreadsheet > email > notification
    for i, t in enumerate(Q["chain"]):
        n = ["A4", "B4", "C#5", "E5"][i]
        ui(zipper(0.40, "A3", n), t, 0.13, [-.4, .3, .5, 0][i])
        ui(bell(n, 0.9, 1.2, 0.7), t, 0.24, [-.4, .3, .5, -.3][i], f"chain {i + 1}")
    # active
    B["fx"].add(boom(), a, 0.55)
    B["fx"].add(swish(1.5, 5200, 1500, 0, 0, peak=0.03, q=0.5), a, 0.12)
    for i, n in enumerate(("D5", "F#5", "A5", "D6")):
        ui(bell(n, 1, 2.2), a + i * 0.012, 0.17, -0.45 + 0.3 * i, "active" if i == 0 else None)
    for k, n, p in (("crm", "F#5", -.5), ("sheet", "A5", .5), ("email", "B5", .5), ("note", "D6", -.5)):
        ui(bell(n, 0.8, 1.2), Q["nodeTicks"][k], 0.21, p, "tick " + k)
    # the dashboard opens and lands on the laptop
    B["fx"].add(swish(0.95, 260, 3600, 0, 0, peak=0.62, q=0.75), Q["open"], 0.34)
    B["fx"].add(swish(0.95, 3000, 300, 0, 0, peak=0.30, q=0.8), 12.82, 0.22)
    ui(boom(70, 44, 0.16, 0.5), 13.32, 0.26)
    # six steps, climbing
    for i, t in enumerate(Q["steps"]):
        n, up = [("A4", "D5"), ("B4", "E5"), ("D5", "F#5"), ("E5", "A5"), ("F#5", "B5"), ("A5", "D6")][i]
        ui(bubble(n, 1.3, 0.05), t, 0.48 if i < 2 else 0.34, [-.35, -.35, 0, 0, .35, .35][i], f"step {i + 1}")
        ui(bell(up, 0.95, 1.3), t + 0.17, 0.24, [-.35, -.35, 0, 0, .35, .35][i])
        if i < 5:
            ui(zipper(0.40, n, up), t + 0.32, 0.065, [-.35, -.2, 0, .2, .35][i])
    ui(bell("B5", 0.9, 1.4), Q["toast"], 0.20, 0.3, "toast")
    ui(bell("D6", 1.0, 1.8), Q["toast"] + 0.125, 0.22, 0.4)
    # cards lift off, the divider slides in
    B["fx"].add(swish(1.35, 300, 2100, -0.2, 0.3, peak=0.45, q=0.8), 18.5, 0.24)
    B["fx"].add(swish(0.95, 700, 1500, -0.9, 0.0, peak=0.5, q=1.1), Q["wipe"], 0.24)
    for i, t in enumerate((19.75, 20.1, 20.5, 20.9, 21.3)):                  # the manual side keeps piling up
        ui(bubble(["A#2", "B2", "A2", "C3", "A#2"][i], 1.25, 0.05), t + 0.03, 0.22, -0.65)
        ui(key_press(), t + 0.17, 0.12, -0.6)
    for i, t in enumerate(Q["benefits"]):
        ch = (["B3", "D4", "F#4", "C#5"], ["B3", "D4", "F#4", "G4"], ["A3", "D4", "E4", "A4"])[i]
        B["lead"].add(keys(ch, 0.95), t, 0.40)
        B["fx"].add(boom(70, 41, 0.28, 0.9), t, 0.30)
        ui(bell(["D5", "F#5", "A5"][i], 1, 1.6), t, 0.24, -0.35, f"benefit {i + 1}")
    # rows fan out into the network
    B["fx"].add(swish(1.2, 420, 2900, 0.1, -0.1, peak=0.5, q=0.8), 24.42, 0.26)
    B["fx"].add(boom(), 24.5, 0.42)
    for i in range(6):
        B["fx"].add(swish(0.2, 1500 + 220 * i, 3700, -0.5 + 0.2 * i, 0.5 - 0.2 * i, peak=0.4, q=1.4), 24.856 + 0.06 * i, 0.05)
    ui(bubble("D4", 1.8, 0.12), Q["hub"], 0.26, 0, "hub")
    for i, t in enumerate(Q["ecoTicks"]):
        ui(bell(["D5", "E5", "F#5", "A5", "B5", "D6"][i], 1, 1.5), t, 0.23, [0, .5, .5, 0, -.5, -.5][i], f"network {i + 1}")
    # down to the desk
    B["fx"].add(swish(1.8, 2300, 280, 0.1, 0, peak=0.36, q=0.7), 29.62, 0.22)
    B["fx"].add(swish(1.4, 6000, 2600, 0, 0, peak=0.02, q=0.45), end, 0.07)
    # the button
    c = Q["button"]
    for i, n in enumerate(("D5", "F#5", "A5", "D6")):
        ui(bell(n, 1 - 0.12 * i, 2.6, 0.7), c + i * 0.0625, 0.21, -0.3 + 0.2 * i, "button" if i == 0 else None)
    B["lead"].add(keys(["D3", "A3", "E4", "F#4"], 0.9, 2.6), c, 0.36)
    B["fx"].add(boom(66, 38, 0.4, 1.3), c, 0.32)
    B["fx"].add(swish(1.0, 3800, 7600, -0.5, 0.5, peak=0.5, q=0.8), c + 0.7, 0.035)
    return B, ev


# ------------------------------------------------------------------ space, balance, master
def room(length=2.2, seed=5):
    r = np.random.default_rng(seed)
    t = tv(length)
    ir = np.zeros((2, len(t)))
    for lo, hi, d in ((180, 700, 0.42), (700, 2600, 0.36), (2600, 8000, 0.20)):
        ir += np.stack([bp(r.standard_normal(len(t)), lo, hi) for _ in range(2)]) * np.exp(-t / d)
    ir *= smooth((t - 0.016) / 0.012)
    return ir / np.sqrt((ir ** 2).sum(axis=1, keepdims=True))


def convolve(x, ir):
    return np.stack([signal.fftconvolve(x[c], ir[c])[: x.shape[1]] for c in range(2)])


def echo(x, step=0.375, fb=0.36, n=5):
    """Ping-pong delay, a dotted eighth, darker each time."""
    y, src = np.zeros_like(x), x.mean(axis=0)
    for k in range(1, n + 1):
        src = lp(hp(src, 320, 1), 3600, 1)
        d = int(round(k * step * SR))
        s = np.zeros_like(src)
        s[d:] = src[:-d]
        y += pan(s, 0.75 * (-1) ** k) * fb ** (k - 1)
    return y


def duck(times, n, depth, rel=0.13):
    t = np.arange(n) / SR
    g = np.ones(n)
    for k in times:
        i, j = int((k - 0.004) * SR), int((k + 0.9) * SR)
        i = max(i, 0)
        u = t[i:j] - k
        g[i:j] = np.minimum(g[i:j], 1 - depth * np.where(u < 0, smooth((u + 0.004) / 0.004), np.exp(-np.maximum(u - 0.02, 0) / rel)))
    return g


def shelf(x, f, db, kind):
    A = 10 ** (db / 40)
    w = PI2 * f / SR
    al, c, r = np.sin(w) / np.sqrt(2), np.cos(w), 2 * np.sqrt(A) * np.sin(w) / np.sqrt(2)
    s = 1 if kind == "low" else -1
    b = [A * ((A + 1) - s * (A - 1) * c + r), s * 2 * A * ((A - 1) - s * (A + 1) * c), A * ((A + 1) - s * (A - 1) * c - r)]
    a = [(A + 1) + s * (A - 1) * c + r, -s * 2 * ((A - 1) + s * (A + 1) * c), (A + 1) + s * (A - 1) * c - r]
    return signal.lfilter(np.array(b) / a[0], np.array(a) / a[0], x, axis=-1)


def glue(x, thr_db=-17.0, ratio=1.8, att=0.02, rel=0.20):
    k = 64
    m = np.sqrt((x ** 2).mean(axis=0))
    e = m[: len(m) // k * k].reshape(-1, k).max(axis=1)
    a, r, v, out = np.exp(-k / (att * SR)), np.exp(-k / (rel * SR)), 0.0, np.zeros_like(e)
    for i, q in enumerate(e):
        v = a * v + (1 - a) * q if q > v else r * v + (1 - r) * q
        out[i] = v
    over = np.maximum(20 * np.log10(np.maximum(out, 1e-6)) - thr_db, 0)
    g = 10 ** (-over * (1 - 1 / ratio) / 20)
    return x * np.interp(np.arange(x.shape[1]), np.arange(len(g)) * k + k / 2, g)


def limit(x, ceiling_db):
    c = 10 ** (ceiling_db / 20)
    pk = np.abs(signal.resample_poly(x, 4, 1, axis=1)).max(axis=0).reshape(-1, 4).max(axis=1)[: x.shape[1]]
    L = int(0.005 * SR) | 1
    g = uniform_filter1d(minimum_filter1d(np.minimum(1, c / np.maximum(pk, 1e-9)), L), L)
    return x * minimum_filter1d(g, 3)


def loudness(path):
    r = subprocess.run(["ffmpeg", "-hide_banner", "-nostats", "-i", str(path), "-af", "ebur128=peak=true", "-f", "null", "-"], capture_output=True, text=True).stderr
    r = r[r.rfind("Summary:"):]
    return float(re.search(r"I:\s+(-?[\d.]+) LUFS", r)[1]), float(re.search(r"Peak:\s+(-?[\d.]+|-inf) dBFS", r)[1])


def save(path, x):
    wavfile.write(str(path), SR, np.asarray(np.clip(x.T, -1, 1) * (2 ** 31 - 1), dtype=np.int32))


# how loud each part of the story is: restrained, then connected, a breath for the comparison, then the full picture
ARC = [(0, .80), (7.9, .84), (10.3, .95), (10.5, 1.0), (18.4, 1.0), (18.7, .87), (20.4, .88), (22.5, .94), (24.4, .97), (24.5, 1.07), (30.4, 1.07), (30.7, .94), (35, .94)]


def mix(B, only=None):
    n, G = B["pad"].x.shape[1], {"kick": 0.58, "drums": 1.45, "bass": 0.66, "pad": 0.40, "arp": 0.95, "lead": 0.72, "clock": 1.15, "fx": 0.90, "ui": 1.05}
    kicks = [Q["active"] + k * BEAT for k in range(int((30.5 - Q["active"]) / BEAT) + 1) if k // 4 not in (4,) and not (k // 4 == 5 and k % 2) and k != 27]
    d = {"pad": duck(kicks, n, 0.55, 0.16), "bass": duck(kicks, n, 0.60, 0.09), "arp": duck(kicks, n, 0.22), "fx": duck(kicks, n, 0.18)}
    send = {"drums": .10, "pad": .22, "arp": .22, "lead": .30, "clock": .10, "fx": .22, "ui": .24}
    taps = {"arp": .30, "lead": .26, "ui": .16}
    use = [k for k in B if only is None or (only == "sfx") == (k in ("ui", "fx"))]
    dry = {k: B[k].x * G[k] * d.get(k, 1) for k in use}
    dry["pad" if "pad" in dry else use[0]] = hp(dry["pad" if "pad" in dry else use[0]], 130)
    if "bass" in dry:
        dry["bass"] = np.repeat(dry["bass"].mean(axis=0, keepdims=True), 2, axis=0)
    zero = np.zeros((2, n))
    wet = hp(convolve(sum((dry[k] * v for k, v in send.items() if k in dry), zero), room()), 220)
    rep = echo(sum((dry[k] * v for k, v in taps.items() if k in dry), zero))
    x = sum(dry.values(), zero) + wet * 0.9 + rep
    x = shelf(shelf(hp(x, 27), 4200, 3.0, "high"), 100, -1.5, "low")
    t, v = zip(*ARC)
    return x * np.interp(np.arange(n) / SR, t, v), dry


def master(x, path):
    t = np.arange(x.shape[1]) / SR
    x = (x * smooth((DUR - t) / 0.9) * smooth(t / 0.004))[:, : int(DUR * SR)]
    x = glue(x / np.sqrt((x ** 2).mean()) * 10 ** (-17 / 20))
    g, tmp = 2.0, Path(path)
    for _ in range(8):
        y = limit(np.tanh(x * 10 ** (g / 20) * 0.9) / 0.9, -1.4)
        save(tmp, y)
        I, tp = loudness(tmp)
        if abs(I + 14) < 0.05:
            break
        g += -14 - I
    return I, tp, y


if __name__ == "__main__":
    args = [a for a in sys.argv[1:] if not a.startswith("--")]
    only = sys.argv[sys.argv.index("--only") + 1] if "--only" in sys.argv else None
    if only in args:
        args.remove(only)
    out = Path(args[0]) if args else ROOT / "out" / "soundtrack.wav"
    out.parent.mkdir(parents=True, exist_ok=True)
    tracks, events = compose()
    x, stems = mix(tracks, only)
    I, tp, y = master(x, out)
    print(f"{out}: {I:.1f} LUFS, true peak {tp:.1f} dBTP, {y.shape[1] / SR:.2f} s")
    if "--stems" in sys.argv:
        for k, s in stems.items():
            save(out.with_name(f"stem_{k}.wav"), s[:, : int(DUR * SR)] * 0.5)
        out.with_name("events.json").write_text(json.dumps(sorted(events)))
