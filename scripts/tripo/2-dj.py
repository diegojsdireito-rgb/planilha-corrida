"""Passo 2 do DJ: a malha já vem em T, com os braços livres; aqui só se marcam as regiões e se
acerta a cor da pele (o Tripo entrega um laranja forte).

Uso: python3 2-dj.py <pasta de trabalho>
"""
import sys
import numpy as np
from PIL import Image, ImageDraw
from scipy.ndimage import distance_transform_edt

pasta = sys.argv[1]
le = lambda n, t, k: np.fromfile(f'{pasta}/{n}.bin', t).reshape(-1, k)
P, N, U, I = le('mP', 'f4', 3), le('mN', 'f4', 3), le('mU', 'f4', 2), le('mI', 'u4', 3)
P[:, 1] -= P[:, 1].min()
LADO = 2048
T = np.asarray(Image.open(f'{pasta}/base.jpg').convert('RGB').resize((LADO, LADO), Image.LANCZOS)).astype('f4')
C = P[I].mean(1); X = np.abs(C[:, 0])
def area(faces):
    quadro = Image.new('L', (LADO, LADO)); d = ImageDraw.Draw(quadro)
    for tri in (U[I[faces]] % 1) * LADO: d.polygon([tuple(x) for x in tri], fill=255, outline=255)
    return np.asarray(quadro) > 0

# cor mediana de cada face
B = np.array([[1, 1, 1], [4, 1, 1], [1, 4, 1], [1, 1, 4]], 'f4'); B /= B.sum(1, keepdims=True)
uv = np.einsum('kv,fvd->fkd', B, U[I]) % 1; cor = np.median(T[(uv[..., 1] * (LADO - 1)).astype(int), (uv[..., 0] * (LADO - 1)).astype(int)], 1)
gola = C[:, 1] - (.845 - .55 * C[:, 2]) # a gola sobe do peito para a nuca
ehPele = (cor[:, 0] > cor[:, 2] * 1.6) & (cor[:, 0] > 105)
cabeca = (gola > .003) & (X < .075)
preto = (C[:, 1] > .5) & (X < .383) & ~cabeca & ~(ehPele & ((X < .06) | (X > .366)))
preto |= (C[:, 1] > .465) & (C[:, 1] <= .5) & (cor.mean(1) < 95)
calca = (C[:, 1] < .505) & ~preto & (C[:, 1] > .092)
calca |= (C[:, 1] <= .092) & (C[:, 1] > .045) & (cor.mean(1) > 135) & (C[:, 2] < .03) # a barra, sem o tênis

# pele: do laranja para um tom natural, guardando sombras e o rosado do rosto; a calça perde um pouco do amarelo
zona = area(cabeca | (X > .36) | (ehPele & (C[:, 1] > .75))).astype('f4')
quanto = np.clip((T[..., 0] - T[..., 2] - 35) / 60, 0, 1) * np.clip((T[..., 0] - 70) / 60, 0, 1) * zona
alvo = np.stack([T[..., 0] * .93, T[..., 1] * .76 + T[..., 0] * .24, T[..., 2] * .62 + T[..., 0] * .31], -1)
T += (alvo - T) * quanto[..., None]
bege = area(calca).astype('f4')[..., None]; cinza = T.mean(-1, keepdims=True); T += bege * ((T * .72 + cinza * .28) * 1.03 - T)
usado = area(np.ones(len(I), bool)); _, (iy, ix) = distance_transform_edt(~usado, return_indices=True); T = T[iy, ix]

# regiões: 1 cabeça; 2 mãos, pescoço e tênis; 5 jaqueta e polo e 6 calça (malhas separadas, para o jogo acertar a luz de cada uma)
R = np.full(len(I), 2, 'u1'); R[cabeca] = 1; R[preto] = 5; R[calca] = 6
print('faces', {int(k): int((R == k).sum()) for k in np.unique(R)})
for n, a in (('sP', P), ('sN', N), ('sU', U), ('sI', I), ('sR', R)): a.tofile(f'{pasta}/{n}.bin')
Image.fromarray(T.clip(0, 255).astype('u1')).save(f'{pasta}/atlas.png')
