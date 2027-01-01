"""Озвучивает content/days.json в public/a/*.mp3. Голоса Piper fettah и fahrettin (CC0)."""
import json,numpy as np,subprocess,os,sys,re,difflib
from piper import PiperVoice,SynthesisConfig
H=os.path.dirname(os.path.abspath(__file__));D=os.environ.get('VOICES','/home/claude/tts')
O=H+'/../public/a/';os.makedirs(O,exist_ok=True)
V={k:PiperVoice.load(f'{D}/vits-piper-tr_TR-{v}-medium/tr_TR-{v}-medium.onnx') for k,v in dict(A='fettah',B='fahrettin').items()}
def h(t):
  x=2166136261
  for b in t.encode():x=((x^b)*16777619)&0xffffffff
  return f'{x:08x}'
jobs={}
for i,d in enumerate(json.load(open(H+'/../content/days.json'))):
  for j,w in enumerate(d['w']):
    v='AB'[(i+j)%2]
    jobs.setdefault(w[0],(v,.85)); jobs.setdefault(re.sub(r'[\[\]]','',w[2]),(v,.9))
  for j,g in enumerate(d['g']): jobs.setdefault(g[0].replace('___',g[1]),('AB'[(i+j+1)%2],.9))
  for s in d['s']: jobs.setdefault(s[1],(s[0],.95))
  jobs.setdefault(d['p'][0],('AB'[i%2],.9))
  for q in d['q']: jobs.setdefault(q[0],('A',.9))
keep={h(t)+'.mp3' for t in jobs}; assert len(keep)==len(jobs)
for f in os.listdir(O):
  if f not in keep: os.remove(O+f)
def syn(t,v,s,seed=0):
  c=list(V[v].synthesize(t,SynthesisConfig(length_scale=1/s,**({'noise_scale':.4+.1*seed,'noise_w_scale':.5} if seed else {}))))
  return np.concatenate([k.audio_float_array for k in c]),c[0].sample_rate
def save(t,y,r):
  y=np.concatenate([np.zeros(int(r*.06)),y,np.zeros(int(r*.15))]).astype('<f4')
  subprocess.run(['ffmpeg','-y','-loglevel','error','-f','f32le','-ar',str(r),'-ac','1','-i','-','-af','loudnorm=I=-17:TP=-2','-ar','24000','-b:a','48k',O+h(t)+'.mp3'],input=y.tobytes(),check=True)
if len(sys.argv)<2:
  for t,(v,s) in jobs.items():
    if not os.path.exists(O+h(t)+'.mp3'): save(t,*syn(t,v,s))
  print(len(jobs),'clips')
