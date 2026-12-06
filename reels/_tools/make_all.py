import sys; import os; sys.path.insert(0,os.path.dirname(os.path.abspath(__file__)))
from synth import make
import os; R=os.path.join(os.path.dirname(os.path.abspath(__file__)),'..')+'/'
# Reel 2: D maj7 / B m7 / G maj7 / A sus
make(R+'enquiry-reply/soundtrack.wav',39,
  [[50,57,66,73],[47,54,62,69],[43,50,59,66],[45,52,62,67]],
  [[62,66,69,73],[59,62,66,69],[55,59,62,66],[57,62,64,69]],
  pops=[0.2,5.0,8.6,12.2,16.6,22.8,24.0,29.0,29.9,33.8],
  clicks=[16.2],low=[],chimes=[],dings=[35.2],bpm=92)
# Reel 3: F maj7 / D m7 / Bb maj7 / C
make(R+'five-things/soundtrack.wav',35,
  [[41,48,57,64],[38,45,53,60],[46,53,62,69],[48,55,64,67]],
  [[53,57,60,64],[50,53,57,60],[58,62,65,69],[48,52,55,60]],
  pops=[0.2,5.0,8.6,12.2,15.8,19.4,24.8,29.5],
  clicks=[],low=[],chimes=[19.4],dings=[30.9],bpm=100)
print('audio ok')
