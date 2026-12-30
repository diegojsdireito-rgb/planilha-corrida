import numpy as np, onnxruntime as ort, re, espeakng_loader
from phonemizer.backend.espeak.wrapper import EspeakWrapper
EspeakWrapper.set_library(espeakng_loader.get_library_path())
try: EspeakWrapper.set_data_path(espeakng_loader.get_data_path())
except AttributeError: EspeakWrapper.data_path=espeakng_loader.get_data_path()
from misaki import espeak
G=espeak.EspeakG2P(language='pt-br'); D='kokoro-multi-lang-v1_0/'
TK={}
for l in open(D+'tokens.txt',encoding='utf8'):
    l=l.rstrip('\n'); a,b=l.rsplit(' ',1); TK[a if a else ' ']=int(b)
V=np.fromfile(D+'voices.bin',dtype=np.float32).reshape(-1,510,256)
o=ort.SessionOptions(); o.intra_op_num_threads=2; S=ort.InferenceSession(D+'model.onnx',o)
VOZ={'dora':42,'alex':43,'santa':44}
def fala(txt,voz,vel=1.0):
    ph=G(txt); ph=ph if isinstance(ph,str) else ph[0]; falta={c for c in ph if c not in TK}
    if falta: print('sem símbolo',falta,txt)
    t=[TK[c] for c in ph if c in TK]; st=V[VOZ[voz],min(509,len(t))][None]
    n=[i.name for i in S.get_inputs()]; return S.run(None,{n[0]:np.array([[0,*t,0]],dtype=np.int64),n[1]:st,n[2]:np.array([vel],dtype=np.float32)})[0].ravel(),ph
if __name__=='__main__':
    import soundfile as sf
    for v in VOZ:
        a,ph=fala('Gaivota, contrato fechado! O guindaste vai carregar doze caixas de frutas geladas.',v); sf.write(f'am-{v}.wav',a,24000); print(v,len(a)/24000,ph)
