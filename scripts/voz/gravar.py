# Grava as frases de falas.mjs com a voz neural Kokoro (licença Apache 2.0), em português do Brasil.
# Uso, na pasta do modelo kokoro-multi-lang-v1_0:  python gravar.py falas.json pasta parte partes
# (cria pasta/<número>.mp3) e depois  python gravar.py falas.json pasta juntar saida  (saida.bin e saida.json)
import json, os, subprocess, sys, hashlib
import numpy as np
lista = json.load(open(sys.argv[1], encoding='utf8')); pasta = sys.argv[2]; os.makedirs(pasta, exist_ok=True)
arq = lambda q: os.path.join(pasta, hashlib.md5((q['v'] + q['l']).encode()).hexdigest()[:16] + '.mp3')
if sys.argv[3] == 'juntar':
    ind = {}; tudo = b''; onde = {}
    for q in lista:
        a = arq(q)
        if a not in onde: d = open(a, 'rb').read(); onde[a] = [len(tudo), len(d)]; tudo += d
        ind[q['t']] = onde[a]
    if sys.argv[4].endswith('.voz'): # arquivo único: tamanho da lista, a lista e os sons
        j = json.dumps(ind, ensure_ascii=False, separators=(',', ':')).encode(); os.makedirs(os.path.dirname(sys.argv[4]), exist_ok=True); open(sys.argv[4], 'wb').write(len(j).to_bytes(4, 'little') + j + tudo); print(sys.argv[4], len(lista), len(tudo)); sys.exit()
    open(sys.argv[4] + '.bin', 'wb').write(tudo); json.dump(ind, open(sys.argv[4] + '.json', 'w', encoding='utf8'), ensure_ascii=False, separators=(',', ':')); print(len(lista), len(tudo)); sys.exit()
from kokoro import fala
k, n = int(sys.argv[3]), int(sys.argv[4]); VEL = {'alex': 1.04, 'dora': 1.0, 'santa': 1.0}
for q in lista[k::n]:
    a = arq(q)
    if os.path.exists(a): continue
    x, _ = fala(q['l'], q['v'], VEL[q['v']]); x = np.asarray(x, dtype=np.float32)
    alto = np.where(np.abs(x) > 0.012)[0]; x = x[max(0, alto[0] - 700):alto[-1] + 1900] # tira o silêncio das pontas
    j = np.abs(x) > 0.02; x = x * (0.13 / max(1e-4, np.sqrt(np.mean(x[j] ** 2)))); p = np.abs(x).max(); x = np.tanh(x * 1.0) if p > 0.95 else x
    x[:120] *= np.linspace(0, 1, 120); x[-600:] *= np.linspace(1, 0, 600)
    subprocess.run(['ffmpeg', '-loglevel', 'error', '-y', '-f', 'f32le', '-ar', '24000', '-ac', '1', '-i', '-', '-b:a', os.environ.get('BIT', '40k'), '-write_xing', '0', a], input=x.astype(np.float32).tobytes(), check=True)
