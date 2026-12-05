import numpy as np, wave
SR=44100; T=43.0; n=int(SR*T); t=np.arange(n)/SR
out=np.zeros(n)
def note(f,start,dur,amp,decay=None,attack=0.01,harm=(1,)):
    i0=int(start*SR); L=int(dur*SR); i1=min(n,i0+L)
    if i0>=n: return
    tt=np.arange(i1-i0)/SR
    w=sum(np.sin(2*np.pi*f*h*tt)/h for h in harm)
    env=np.minimum(1,tt/attack)
    env*=np.exp(-tt/decay) if decay else np.clip((dur-tt)/0.8,0,1)
    out[i0:i1]+=amp*w*env
mid=lambda m:440*2**((m-69)/12)
# warm pad: C maj7 -> A min7 -> F maj7 -> G sus, ~10.75s each
chords=[[48,55,64,71],[45,52,60,67],[41,48,57,64],[43,50,60,65]]
seg=T/4
for ci,ch in enumerate(chords):
    for m in ch:
        for det in (-0.12,0.12):
            f=mid(m)*2**(det/12)
            note(f,ci*seg-0.4 if ci else 0,seg+0.8,0.035,attack=1.2)
# gentle pluck arpeggio from 4.2s
arp=[[60,64,67,71],[57,60,64,67],[53,57,60,64],[55,59,62,65]]
step=60/96/2
k=0
tm=4.2
while tm<41:
    ci=min(3,int(tm/seg)); m=arp[ci][[0,1,2,3,2,1][k%6]]+12
    note(mid(m),tm,0.5,0.05,decay=0.18,attack=0.004,harm=(1,2))
    tm+=step; k+=1
# sfx
def pop(s,f=880,a=0.16): note(mid(f) if f<200 else f,s,0.25,a,decay=0.05,attack=0.002,harm=(1,2))
for s in [0.2,5.2,6.2,8.6,13.2,14.6,16.4,23.4,24.4,27.6,28.8,33.7,34.7,38.0]: pop(s,720)
note(520,7.55,0.2,0.2,decay=0.04,attack=0.002,harm=(1,3))          # approve click
pop(7.2,640)
note(196,20.8,0.5,0.14,decay=0.2,attack=0.005,harm=(1,2))           # overdue low tone
for f,s in [(1318,22.8),(1760,22.92),(2093,23.05)]: note(f,s,0.9,0.16,decay=0.28,attack=0.003)  # paid chime
for f,s in [(1046,39.4),(1568,39.52)]: note(f,s,0.9,0.15,decay=0.3,attack=0.003)  # CTA ding
# master fades + normalise
out*=np.clip(t/1.0,0,1)*np.clip((T-t)/2.0,0,1)
out=out/np.max(np.abs(out))*0.6
st=np.stack([out,out],1)
d=(st*32767).astype('<i2')
with wave.open('/home/user/Fettle-Automation-Studio/reels/invoice-chaser/audio/soundtrack.wav','wb') as w:
    w.setnchannels(2); w.setsampwidth(2); w.setframerate(SR); w.writeframes(d.tobytes())
print('ok')
