import numpy as np, wave, sys, json
SR=44100
def make(path,T,chords,arp,pops,clicks,low,chimes,dings,bpm=96,arp_start=4.2):
    n=int(SR*T); t=np.arange(n)/SR; out=np.zeros(n)
    mid=lambda m:440*2**((m-69)/12)
    def note(f,start,dur,amp,decay=None,attack=0.01,harm=(1,)):
        i0=int(start*SR); i1=min(n,i0+int(dur*SR))
        if i0>=n or i1<=i0: return
        tt=np.arange(i1-i0)/SR
        w=sum(np.sin(2*np.pi*f*h*tt)/h for h in harm)
        env=np.minimum(1,tt/attack)
        env*=np.exp(-tt/decay) if decay else np.clip((dur-tt)/0.8,0,1)
        out[i0:i1]+=amp*w*env
    seg=T/len(chords)
    for ci,ch in enumerate(chords):
        for m in ch:
            for det in (-0.12,0.12):
                note(mid(m)*2**(det/12),ci*seg-0.4 if ci else 0,seg+0.8,0.035,attack=1.2)
    step=60/bpm/2; k=0; tm=arp_start
    while tm<T-2:
        ci=min(len(arp)-1,int(tm/seg)); m=arp[ci][[0,1,2,3,2,1][k%6]]+12
        note(mid(m),tm,0.5,0.05,decay=0.18,attack=0.004,harm=(1,2)); tm+=step; k+=1
    for s in pops: note(720,s,0.25,0.16,decay=0.05,attack=0.002,harm=(1,2))
    for s in clicks: note(520,s,0.2,0.2,decay=0.04,attack=0.002,harm=(1,3))
    for s in low: note(196,s,0.5,0.14,decay=0.2,attack=0.005,harm=(1,2))
    for s in chimes:
        for f,d in [(1318,0),(1760,.12),(2093,.25)]: note(f,s+d,0.9,0.16,decay=0.28,attack=0.003)
    for s in dings:
        for f,d in [(1046,0),(1568,.12)]: note(f,s+d,0.9,0.15,decay=0.3,attack=0.003)
    out*=np.clip(t/1.0,0,1)*np.clip((T-t)/2.0,0,1)
    out=out/np.max(np.abs(out))*0.6
    d=(np.stack([out,out],1)*32767).astype('<i2')
    with wave.open(path,'wb') as w:
        w.setnchannels(2); w.setsampwidth(2); w.setframerate(SR); w.writeframes(d.tobytes())
