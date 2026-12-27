"""Passo 2 do DJ: a malha já vem em T, com os braços livres; aqui só se marcam as regiões e se
prepara o atlas (o punho prateado da jaqueta fica da cor do couro).

Uso: python3 2-dj.py <pasta de trabalho>
"""
import sys
import numpy as np
from PIL import Image, ImageDraw, ImageFilter
from scipy.ndimage import binary_dilation, distance_transform_edt

pasta = sys.argv[1]
PINTAR_PUNHO = False  # False: o punho esquerdo continua prateado, como no arquivo do Tripo
le = lambda n, t, k: np.fromfile(f'{pasta}/{n}.bin', t).reshape(-1, k)
P, N, U, I = le('mP', 'f4', 3), le('mN', 'f4', 3), le('mU', 'f4', 2), le('mI', 'u4', 3)
P[:, 1] -= P[:, 1].min()
LADO = 2048
T = np.asarray(Image.open(f'{pasta}/base.jpg').convert('RGB').resize((LADO, LADO), Image.LANCZOS)).astype('f4')

if PINTAR_PUNHO:
    C = P[I].mean(1)
    perto = np.flatnonzero((C[:, 0] > .383) & (C[:, 0] < .432))
    # rasteriza essas faces no atlas
    quadro = Image.new('L', (LADO, LADO)); d = ImageDraw.Draw(quadro)
    for f in perto: d.polygon([tuple(x) for x in (U[I[f]] % 1) * LADO], fill=255, outline=255)
    zona = np.asarray(quadro.filter(ImageFilter.MaxFilter(5))) > 0
    satur = T.max(-1) - T.min(-1); lum = T.mean(-1)
    pele = (T[..., 0] > T[..., 2] * 1.25) & (lum > 85)
    punho = zona & ~pele
    couro = np.median(T[zona & (lum < 45)], 0)
    # guarda as dobras (claro e escuro), bem suaves, no tom do couro
    relevo = (lum - 110) / 145
    T[punho] = (couro * (1 + .35 * relevo.clip(-1, 1))[..., None])[punho]
    print('punho', int(punho.sum()), 'texels, couro', couro.round())

# lascas claras perdidas na jaqueta e na polo (ficavam como risquinhos): cor do tecido vizinho
C = P[I].mean(1); X = np.abs(C[:, 0])
tecido = (C[:, 1] > .475) & (X < .38) & ~((C[:, 1] > .755) & (X < .09))
quadro = Image.new('L', (LADO, LADO)); d = ImageDraw.Draw(quadro)
for tri in (U[I[tecido]] % 1) * LADO: d.polygon([tuple(x) for x in tri], fill=255, outline=255)
pano = np.asarray(quadro) > 0; claro = pano & (np.asarray(Image.fromarray((T.mean(-1) > 72).astype('u1') * 255).filter(ImageFilter.MaxFilter(3))) > 0)
_, (iy, ix) = distance_transform_edt(~(pano & ~claro), return_indices=True); T = np.where(claro[..., None], T[iy, ix], T); print('lascas', int(claro.sum()))

# roupa preta (jaqueta e polo) e calça, pela posição e pela cor média de cada face
B = np.array([[1, 1, 1], [4, 1, 1], [1, 4, 1], [1, 1, 4]], 'f4'); B /= B.sum(1, keepdims=True)
uv = np.einsum('kv,fvd->fkd', B, U[I]) % 1; cor = np.median(T[(uv[..., 1] * (LADO - 1)).astype(int), (uv[..., 0] * (LADO - 1)).astype(int)], 1)
luz = cor.mean(1); gola = C[:, 1] - (.8226 - .626 * C[:, 2])
ehPele = (cor[:, 0] > cor[:, 2] * 1.35) & (luz > 62)
preto = tecido | ((C[:, 1] > .44) & (X < .432) & ((gola < .012) | (X > .085)) & (luz < 70) & ~ehPele)
calca = (C[:, 1] < .475) & (C[:, 1] > .06) & (luz > 115) & ~preto
# no meio da perna só existe calça: as faces escuras ali são tinta da jaqueta vazada no atlas (viravam riscos pretos)
meio = (C[:, 1] < .441) & (C[:, 1] > .1); calca |= meio; preto &= ~meio; print('calça escura', int((meio & (luz < 95)).sum()))

# fora das ilhas de textura, a cor da ilha mais próxima. Nas bordas entre a calça clara e a roupa preta, cada
# lado fica com a sua cor: de longe, uma vazava na outra como risquinhos
def area(faces):
    quadro = Image.new('L', (LADO, LADO)); d = ImageDraw.Draw(quadro)
    for tri in (U[I[faces]] % 1) * LADO: d.polygon([tuple(x) for x in tri], fill=255, outline=255)
    return np.asarray(quadro) > 0
def pinta(onde, fonte):
    global T
    _, (iy, ix) = distance_transform_edt(~fonte, return_indices=True); T = np.where(onde[..., None], T[iy, ix], T)
usado = area(np.ones(len(I), bool)); pinta(~usado, usado)
ac, ap = area(calca), area(preto); lum = T.mean(-1)
pinta(ac & (binary_dilation(lum < 95, iterations=2)), ac & ~binary_dilation(lum < 95, iterations=2) & ~ap)
pinta(ap & ~ac & (binary_dilation(lum > 72, iterations=1)), ap & ~ac & ~binary_dilation(lum > 72, iterations=1))

# a calça aparece mais que a jaqueta de costas: na borda das ilhas do meio da perna, a cor clara ganha
am = binary_dilation(area(meio), iterations=2); lum = T.mean(-1); escuro = binary_dilation(lum < 95, iterations=1)
pinta(am & escuro, ac & ~escuro)

# regiões: 1 pele, cabelo e barba da cabeça; 2 o resto; 5 jaqueta e polo e 6 calça (malhas separadas, para o jogo acertar a luz de cada uma)
R = np.full(len(I), 2, 'u1'); C = P[I].mean(1)
R[(C[:, 1] > .8226 - .626 * C[:, 2]) & (np.abs(C[:, 0]) < .075)] = 1
R[preto] = 5; R[calca] = 6
for n, a in (('sP', P), ('sN', N), ('sU', U), ('sI', I), ('sR', R)): a.tofile(f'{pasta}/{n}.bin')
Image.fromarray(T.clip(0, 255).astype('u1')).save(f'{pasta}/atlas.png')
