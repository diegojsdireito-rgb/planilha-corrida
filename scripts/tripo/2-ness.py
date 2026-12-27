"""Passo 2 da Ness: a malha já vem em T; aqui se separam cabelo, roupa preta e o resto e se acerta a
cor da pele (o Tripo entrega um laranja forte).

Uso: python3 2-ness.py <pasta de trabalho>
"""
import sys
import numpy as np
from PIL import Image, ImageDraw
from scipy.ndimage import distance_transform_edt
from scipy.sparse import coo_matrix, diags

pasta = sys.argv[1]
le = lambda n, t, k: np.fromfile(f'{pasta}/{n}.bin', t).reshape(-1, k)
P, N, U, I = le('mP', 'f4', 3), le('mN', 'f4', 3), le('mU', 'f4', 2), le('mI', 'u4', 3)
P[:, 1] -= P[:, 1].min()
LADO = 2048
T = np.asarray(Image.open(f'{pasta}/base.jpg').convert('RGB').resize((LADO, LADO), Image.LANCZOS)).astype('f4')
C = P[I].mean(1); X = np.abs(C[:, 0]); Y = C[:, 1]; Z = C[:, 2]
def area(faces):
    quadro = Image.new('L', (LADO, LADO)); d = ImageDraw.Draw(quadro)
    for tri in (U[I[faces]] % 1) * LADO: d.polygon([tuple(x) for x in tri], fill=255, outline=255)
    return np.asarray(quadro) > 0

B = np.array([[1, 1, 1], [4, 1, 1], [1, 4, 1], [1, 1, 4]], 'f4'); B /= B.sum(1, keepdims=True)
uv = np.einsum('kv,fvd->fkd', B, U[I]) % 1; cor = np.median(T[(uv[..., 1] * (LADO - 1)).astype(int), (uv[..., 0] * (LADO - 1)).astype(int)], 1)
r, g, b = cor.T; luz = cor.mean(1)
pele = (r > 150) & (g > 80) & (r > b * 1.35) & (((Y > .8) & (Z > -.02) & (X < .08)) | ((X > .335) & (Y > .7)))

# votos de cor, espalhados pela superfície para o contorno ficar liso
_, sold = np.unique(P.round(5), axis=0, return_inverse=True); F = sold.reshape(-1)[I]; n = F.max() + 1; m = len(I)
inc = coo_matrix((np.ones(3 * m, 'f4'), (np.repeat(np.arange(m), 3), F.reshape(-1))), (m, n)).tocsr()
vf = diags(1 / np.maximum(np.asarray(inc.sum(0)).ravel(), 1)) @ inc.T
def alisa(v, vezes):
    v = v.astype('f4')
    for _ in range(vezes): v = inc @ (vf @ v) / 3
    return v
zona = (Y > .6) & (X < .125)
marrom = np.where(zona, np.clip((100 - r) / 14, -1, 1) * np.where((r - b > 14) & (r > 36), 1, -1), -1)
cabelo = (alisa(marrom, 14) > 0) & zona & ~pele
cabelo |= (Y > .825) & ~pele & ~((Z > .035) & (X < .06) & (Y < .925)) # do queixo para cima, o que não é rosto é cabelo (e os óculos na cabeça)
# ilhas soltas: fica só o que está ligado ao cabelo do alto da cabeça
from scipy.sparse.csgraph import connected_components
sub = np.flatnonzero(cabelo); k, rot = connected_components((inc[sub] @ inc[sub].T), directed=False); tam = np.bincount(rot); cabelo[:] = False; cabelo[sub[np.isin(rot, np.flatnonzero(tam > 3000))]] = True
preto = ~cabelo & ~pele & (alisa((luz < 44) & (r - b < 26), 4) > .5) & (Y < .83)
print('faces: cabelo', cabelo.sum(), 'preto', preto.sum(), 'pele', pele.sum())

# pele: do laranja para um tom natural, guardando sombras, o batom e o rosado do rosto
z = area(pele | ((Y > .815) & (Y < .96) & ~cabelo) | (X > .335)).astype('f4')
quanto = np.clip((T[..., 0] - T[..., 2] - 35) / 60, 0, 1) * np.clip((T[..., 0] - 80) / 60, 0, 1) * z
alvo = np.stack([T[..., 0] * .96, T[..., 1] * .8 + T[..., 0] * .2, T[..., 2] * .66 + T[..., 0] * .27], -1)
T += (alvo - T) * quanto[..., None]
usado = area(np.ones(m, bool)); _, (iy, ix) = distance_transform_edt(~usado, return_indices=True); T = T[iy, ix]

# regiões: 0 cabelo; 1 pele; 2 jaqueta, tênis e o resto; 5 gola, calça e bolsa pretas
R = np.full(m, 2, 'u1'); R[pele] = 1; R[preto] = 5; R[cabelo] = 0
for nome, a in (('sP', P), ('sN', N), ('sU', U), ('sI', I), ('sR', R)): a.tofile(f'{pasta}/{nome}.bin')
Image.fromarray(T.clip(0, 255).astype('u1')).save(f'{pasta}/atlas.png')
