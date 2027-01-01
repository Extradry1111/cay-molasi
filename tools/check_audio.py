"""Слушает озвучку распознавалкой и перезаписывает то, что она не поняла."""
import sys;sys.argv.append('lib')
from audio import *
import sherpa_onnx as s,soundfile as sf
w=D+'/sherpa-onnx-whisper-small/small-'
rec=s.OfflineRecognizer.from_whisper(encoder=w+'encoder.int8.onnx',decoder=w+'decoder.int8.onnx',tokens=w+'tokens.txt',language='tr',num_threads=2)
n=lambda t:re.sub(r'\s+',' ',re.sub(r'[^\w ]','',t.replace('I','ı').replace('İ','i').lower())).strip()
def sc(t,y,r):
  st=rec.create_stream();st.accept_waveform(r,np.asarray(y,dtype=np.float32));rec.decode_stream(st)
  return difflib.SequenceMatcher(None,n(t).replace(' ',''),n(st.result.text).replace(' ','')).ratio(),st.result.text
low=[]
for t,(v,sp) in jobs.items():
  if len(t)<14: continue
  a=subprocess.run(['ffmpeg','-loglevel','error','-i',O+h(t)+'.mp3','-f','f32le','-ar','16000','-ac','1','-'],capture_output=True).stdout
  q,x=sc(t,np.frombuffer(a,'<f4'),16000)
  if q>=.82: continue
  best=(q,x,None)
  for vv in (v,'AB'[v=='A']):
    for sd in (1,2):
      y,r=syn(t,vv,sp*.95,sd);q2,x2=sc(t,y,r)
      if q2>best[0]+.05: best=(q2,x2,(y,r))
  if best[2]: save(t,*best[2])
  low.append((round(q,2),round(best[0],2),t,best[1]))
print(len(low));[print(*l,sep=' | ') for l in sorted(low,key=lambda l:l[1])[:40]]
