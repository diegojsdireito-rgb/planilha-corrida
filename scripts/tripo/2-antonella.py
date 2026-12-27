"""Passo 2: separa o que o Tripo fundiu (mãos/quadril, cabelo/corpo), tapa os buracos e repinta o atlas.

Entrada (do passo 1): mP/mU/mN/mI.bin (malha média) e base.jpg.  Saída: sP/sU/sN/sI/sR.bin e atlas.png.
Unidades do arquivo original: altura 1, pés em y = 0, frente para +Z; o lado esquerdo dela é +X.
Uso: python3 2-antonella.py <pasta de trabalho>
"""
import sys
import numpy as np
import scipy.sparse as sp
import scipy.sparse.csgraph as cg
import scipy.sparse.linalg as sl
from PIL import Image, ImageDraw
from scipy.ndimage import distance_transform_edt
from scipy.spatial import cKDTree

PASTA = sys.argv[1].rstrip('/') + '/'
TAM = 2048
CABELO, PELE, TRONCO, BRACO_E, BRACO_D = range(5)  # tronco inclui calça e tênis; braço inclui a mão

P = np.fromfile(PASTA + 'mP.bin', 'f4').reshape(-1, 3).astype('f8')
U = np.fromfile(PASTA + 'mU.bin', 'f4').reshape(-1, 2).astype('f8')
N = np.fromfile(PASTA + 'mN.bin', 'f4').reshape(-1, 3).astype('f8')
I = np.fromfile(PASTA + 'mI.bin', 'u4').reshape(-1, 3).astype(int)
base = np.asarray(Image.open(PASTA + 'base.jpg').convert('RGB').resize((TAM, TAM), Image.BOX)).astype('f8')

# ---------- vértices soldados (sem as costuras de UV), cor e normal por vértice ----------
_, rep, inv = np.unique(np.round(P * 1e6).astype('i8'), axis=0, return_index=True, return_inverse=True)
inv = inv.ravel(); n = len(rep); Q = P[rep]
F = inv[I]
boas = (F[:, 0] != F[:, 1]) & (F[:, 1] != F[:, 2]) & (F[:, 0] != F[:, 2])
I = I[boas]; F = F[boas]; nf = len(F)
corV = base[(U[:, 1] * TAM).astype(int).clip(0, TAM - 1), (U[:, 0] * TAM).astype(int).clip(0, TAM - 1)]
cc = np.zeros((n, 3)); np.add.at(cc, inv, corV); cc /= np.bincount(inv)[:, None]
fn = np.cross(Q[F[:, 1]] - Q[F[:, 0]], Q[F[:, 2]] - Q[F[:, 0]])
vn = np.zeros((n, 3))
for k in range(3): np.add.at(vn, F[:, k], fn)
e = np.unique(np.sort(np.vstack([F[:, [0, 1]], F[:, [1, 2]], F[:, [2, 0]]]), 1), axis=0)
A = sp.coo_matrix((np.ones(len(e)), (e[:, 0], e[:, 1])), (n, n)).tocsr(); A = A + A.T
D = sp.diags(1 / np.asarray(A.sum(1)).ravel()) @ A
unit = lambda v: v / (np.linalg.norm(v, axis=-1, keepdims=True) + 1e-15)
vn = unit(vn)
for _ in range(3): vn = D @ vn + vn * .5
vn = unit(vn)

# ---------- sementes por cor e posição ----------
r, g, b = cc.T; x, y, z = Q.T; ax = np.abs(x); lum = cc.mean(1)
sem = np.full(n, -1)
def s(m, k): sem[m] = k
sat = (cc.max(1) - cc.min(1)) / np.maximum(cc.max(1), 1)
azul = (b > r * 1.25) & (b > g * 1.15)
magenta = (r > 1.6 * g) & (b > 1.15 * g) & (r > 60) & (r > 1.2 * b)
marrom = (r > b * 1.12) & (lum < 62) & (sat < .6)
pele = (r > 1.55 * b) & (r > 95) & (r - b > 50) & (r > 1.2 * g)
claro = (lum > 120) & (sat < .33)
s((z < -.075) & (y > .5) & (ax < .12), CABELO); s(y > .93, CABELO); s((z < -.045) & (y > .68), CABELO)
s(z < -.10, CABELO); s((z < -.075) & (y > .432), CABELO)
s(marrom & (x < -.05) & (y > .54) & (y < .8) & (z > .045), CABELO)
s(marrom & (x < -.095) & (y > .68), CABELO); s(marrom & (x > .1) & (y > .7) & (z < .02), CABELO); s(marrom & (y > .89), CABELO)
s(pele & (y > .7) & (z > -.01) & (ax < .13) & ~((x < -.085) & (y > .84) & (z < .06)), PELE)
s((x < -.1) & (y > .84), CABELO); s((x > .1) & (y > .86), CABELO); s((y > .735) & (y < .9) & (ax < .075) & (z > .03), PELE)
s((ax < .045) & (y > .42) & (y < .64) & (z > 0), TRONCO); s(y < .41, TRONCO); s(claro & (ax < .1) & (y < .66) & (y > .49) & (z > 0), TRONCO)
s(magenta & (y < .71) & (y > .5) & (x > .03) & (z > 0), TRONCO); s(azul & (ax < .07) & (y > .6) & (y < .71) & (z > .02), TRONCO)
s(azul & (y < .435) & (ax < .095), TRONCO); s((z < -.045) & (z > -.066) & (lum > 45) & (y > .425) & (y < .455) & (ax < .085), TRONCO)
for lado, k in ((1, BRACO_E), (-1, BRACO_D)):
    s((x * lado > .125) & (y > .5) & (y < .57), k); s(azul & (x * lado > .112) & (y < .68) & (y > .5) & (z < .075) & (z > -.05), k)
    s(pele & (g > 1.25 * b) & (r > 1.75 * b) & (y < .492) & (y > .42) & (x * lado > .055), k)
    s((r < 1.5 * b) & (lum > 75) & (ax < .106) & (y < .5) & (y > .41) & (sat < .36), TRONCO)
    s((g < 1.12 * b) & (r > 1.2 * b) & (lum > 62) & (z < 0) & (z > -.065) & (ax < .095) & (y < .47) & (y > .41), TRONCO)
    s((x * lado > .14) & (y < .52), k)

# ---------- passeio aleatório: a fronteira cai nos vincos côncavos e nas trocas de cor ----------
comp = np.linalg.norm(Q[e[:, 0]] - Q[e[:, 1]], axis=1)
dn = ((vn[e[:, 1]] - vn[e[:, 0]]) * (Q[e[:, 1]] - Q[e[:, 0]])).sum(1) / np.maximum(comp, 1e-6)
dc = np.linalg.norm(np.log((cc[e[:, 0]] + 12) / (cc[e[:, 1]] + 12)), axis=1)
w = (np.exp(-(dc / .25) ** 2) * np.exp(-np.maximum(0, -dn / .35) * 2) + 1e-4) * np.minimum(3, .002 / np.maximum(comp, 2e-4))
def laplaciano(w):
    W = sp.coo_matrix((w, (e[:, 0], e[:, 1])), (n, n)).tocsr(); W = W + W.T
    return (sp.diags(np.asarray(W.sum(1)).ravel()) - W).tocsr()
def harmonico(Lp, livre, valor, tol=1e-5):
    """Preenche os vértices livres com a média suave dos vizinhos fixos."""
    L = Lp[livre][:, livre]; M = sp.diags(1 / np.maximum(L.diagonal(), 1e-12)); saida = valor.copy(); B = -Lp[livre][:, ~livre] @ valor[~livre]
    for k in range(valor.shape[1]): saida[livre, k] = sl.cg(L, B[:, k], x0=valor[livre, k], rtol=tol, maxiter=4000, M=M)[0]
    return saida
Lp = laplaciano(w)
prob = harmonico(Lp, sem < 0, np.eye(5)[np.maximum(sem, 0)] * (sem >= 0)[:, None])

# ---------- rótulo por face, sem ilhas ----------
ar = np.vstack([F[:, [0, 1]], F[:, [1, 2]], F[:, [2, 0]]]); fa_ = np.tile(np.arange(nf), 3)
ch = np.sort(ar, 1); ch = ch[:, 0] * n + ch[:, 1]; o = np.argsort(ch, kind='stable'); par = np.where(ch[o][1:] == ch[o][:-1])[0]
fa, fb, ea = fa_[o[par]], fa_[o[par + 1]], ar[o[par]]
pf = prob[F].mean(1); viz = sp.coo_matrix((np.ones(len(fa)), (fa, fb)), (nf, nf)).tocsr(); viz = viz + viz.T
S = pf.copy()
for _ in range(6): S = .5 * pf + .5 * (viz @ S) / 3
rot = S.argmax(1)
m = rot[fa] == rot[fb]; c, l = cg.connected_components(sp.coo_matrix((np.ones(m.sum()), (fa[m], fb[m])), (nf, nf)), False)
tamanho = np.bincount(l); dono = np.zeros(c, int); dono[l] = rot; manter = np.zeros(c, bool)
for k in range(5):
    q = np.where(dono == k)[0]; manter[q[tamanho[q].argmax()]] = True
rot[~manter[l]] = -1
while (rot < 0).any():
    H = np.zeros((nf, 5))
    for a, b2 in ((fa, fb), (fb, fa)):
        m = (rot[a] < 0) & (rot[b2] >= 0); np.add.at(H, (a[m], rot[b2[m]]), 1)
    q = H.sum(1) > 0; rot[q] = H[q].argmax(1)
print('faces por região', np.bincount(rot))

# ---------- corte: cabelo/corpo e mão/quadril (o ombro, o pescoço e o couro cabeludo seguem inteiros) ----------
meio = Q[ea].mean(1); la, lb = np.minimum(rot[fa], rot[fb]), np.maximum(rot[fa], rot[fb])
corte = (la == CABELO) & (lb >= TRONCO)
corte |= (la == CABELO) & (lb == PELE) & (meio[:, 1] < .755)
corte |= (la == TRONCO) & (lb >= BRACO_E) & (meio[:, 1] < .53)
cid = np.arange(nf * 3).reshape(nf, 3)
canto = lambda face, v: cid[face, (F[face] == v[:, None]).argmax(1)]
nc = ~corte
i1 = np.concatenate([canto(fa[nc], ea[nc, j]) for j in (0, 1)]); i2 = np.concatenate([canto(fb[nc], ea[nc, j]) for j in (0, 1)])
c, l = cg.connected_components(sp.coo_matrix((np.ones(len(i1)), (i1, i2)), (nf * 3, nf * 3)), False)
G = l.reshape(nf, 3); de = np.zeros(c, int); de[G.ravel()] = F.ravel(); V = Q[de]; VN = vn[de]
E = np.vstack([G[:, [0, 1]], G[:, [1, 2]], G[:, [2, 0]]]); ff = np.tile(np.arange(nf), 3)
ch = np.sort(E, 1).astype('i8'); ch = ch[:, 0] * c + ch[:, 1]; _, ix, ct = np.unique(ch, return_index=True, return_counts=True)
prox = {}; de_quem = {}
for a in ix[ct == 1]: prox[E[a, 1]] = E[a, 0]; de_quem[E[a, 1]] = rot[ff[a]]
lacos = []; vistos = set()
for ini in prox:
    L = []; v = ini
    while v not in vistos: vistos.add(v); L.append(v); v = prox[v]
    if L: lacos.append(L)

# a linha do corte vira uma curva lisa (os dentes dos triângulos apareceriam nas mãos e na blusa)
for L in lacos:
    if len(L) < 12: continue
    q = np.array([de_quem[v] == CABELO for v in L]); fixo = q | np.roll(q, 1) | np.roll(q, -1); p = V[L].copy()
    for _ in range(12 if not q.any() else 4): p = np.where(fixo[:, None], p, .5 * p + .25 * (np.roll(p, 1, 0) + np.roll(p, -1, 0)))
    V[L] = p

# ---------- cores limpas por vértice: tira o que o Tripo borrou ----------
# Cada peça (manga, mão, blusa, calça) tem o seu campo de cor: os vértices ruins são refeitos a partir
# dos bons da mesma peça, puxados de leve para a cor dela. Os da linha do corte são sempre refeitos.
conta = np.zeros((n, 5)); np.add.at(conta, F.ravel(), np.eye(5)[np.repeat(rot, 3)]); rv = conta.argmax(1); em = conta > 0
liso = laplaciano(1 / np.maximum(comp, 2e-4) * .002)
borda_mao = np.unique([de[v] for L in lacos for v in L if .4 < V[v][1] < .52 and de_quem[v] >= TRONCO])
perto_corte = cKDTree(Q[borda_mao]).query(Q)[0]
barra_y = lambda z_: np.clip(.4345 + (.078 - z_) * .21, .4345, .456)  # altura da barra da blusa, que sobe para trás
plano_pulso = np.where(x > 0, 1, -1) * -.6 * (x - np.where(x > 0, .14, -.14)) - .65 * (y - .478) + .35 * z
braco = em[:, BRACO_E] | em[:, BRACO_D]; tronco = em[:, TRONCO]
e_mao = braco & (y < .5) & ((plano_pulso > .02) | ((r > 1.5 * b) & (r > 70) & (plano_pulso > -.01)))
e_ombro = tronco & (x < -.085) & (y > .57)  # ombro direito, embaixo do cabelo: também é manga
manga = (braco & ~e_mao) | e_ombro
fio_solto = manga & (r > b * 1.12) & (lum < 80) & (lum > 14) & (x < 0) & (z > 0) & (y > .53)  # mechas finas coladas na manga
e_calca = tronco & (y < barra_y(z)) & ~((lum > 110) & (r > b)); blusa = tronco & ~e_calca & ~e_ombro
numero = (y > .478) & (ax < .062)
def crescer(m, dentro, vezes, corte_):
    for _ in range(vezes): m = dentro & (m | ((D @ m.astype(float)) > corte_))
    return m
PECAS = {  # quem é a peça, o que está ruim nela, cor de referência
    'manga': (manga, crescer(manga & ~fio_solto & ((lum > 66) | (lum < 30) | ((sat < .25) & (lum > 40)) | (b < r)), manga & ~fio_solto, 4, .12), [40, 38, 92]),
    'mao': (e_mao, crescer(e_mao & ((perto_corte < .007) | ((g < b * 1.18) & (lum > 85)) | (lum < 108)), e_mao, 2, .2), [226, 146, 96]),
    'blusa': (blusa, (blusa & (lum < 75) & (z < .012) & (y < .6) & (y > .44) & (ax < .11) & ~(r > 1.45 * g)) | crescer(blusa & ~numero & (y < .51) & (ax > .035) & (((r > 1.42 * b) & (g > b)) | (lum < 95) | (perto_corte < .012)), blusa & ~numero & (y < .51) & (ax > .035), 2, .2), [224, 197, 185]),
    'calca': (tronco & (y < .47) & (y > .4), tronco & (y < .47) & (y > .4) & ((perto_corte < .012) | (y > barra_y(z) - .004)), [42, 36, 66]),
}
limpa, refeito = {}, {}
for peca, (m, ruim, puxa) in PECAS.items():
    q = m & ~ruim; W = sp.diags(m.astype(float)); W = W @ (sp.diags(liso.diagonal()) - liso) @ W; fr = .03
    Lm = (sp.diags(np.asarray(W.sum(1)).ravel() + fr) - W).tocsr(); Mz = Lm[ruim][:, ruim]; pre = sp.diags(1 / Mz.diagonal()); campo = cc.copy()
    for k in range(3): campo[ruim, k] = sl.cg(Mz, -Lm[ruim][:, q] @ cc[q, k] + fr * puxa[k], x0=np.full(ruim.sum(), float(puxa[k])), rtol=1e-5, maxiter=4000, M=pre)[0]
    limpa[peca] = campo; refeito[peca] = ruim.astype(float)
# 4. cabelo: luminância de fundo (sem os fios) em cada ponto, contínua por cima das costuras do atlas
fundo = lum.copy(); ehc = rv == CABELO; Mh = sp.diags(ehc.astype(float)); K = Mh @ A @ Mh; den = np.asarray(K.sum(1)).ravel()
for _ in range(120): fundo = np.where(den > 0, .3 * fundo + .7 * (K @ fundo) / np.maximum(den, 1), fundo)

# ---------- quem pinta cada texel ----------
def rasterizar(uv, tris):
    img = Image.new('I', (TAM, TAM), 0); d = ImageDraw.Draw(img); px = uv * TAM - .5
    for k, t in enumerate(px[tris]): d.polygon([(t[0, 0], t[0, 1]), (t[1, 0], t[1, 1]), (t[2, 0], t[2, 1])], fill=k + 1)
    ids = np.asarray(img); cheio = ids > 0
    viz = distance_transform_edt(~cheio, return_distances=True, return_indices=True)
    return ids - 1, cheio, viz
ids, cheio, (dist, (iy, ix_)) = rasterizar(U, I)
face = ids[iy, ix_]; gy, gx = np.mgrid[0:TAM, 0:TAM]; pt = np.stack([gx + .5, gy + .5], -1) / TAM
t0, t1, t2 = (U[I[face, k]] for k in range(3)); d1, d2, dp = t1 - t0, t2 - t0, pt - t0
det = d1[..., 0] * d2[..., 1] - d1[..., 1] * d2[..., 0]; det = np.where(np.abs(det) < 1e-14, 1e-14, det)
b1 = ((dp[..., 0] * d2[..., 1] - dp[..., 1] * d2[..., 0]) / det).clip(0, 1); b2 = ((d1[..., 0] * dp[..., 1] - d1[..., 1] * dp[..., 0]) / det).clip(0, 1)
b0 = (1 - b1 - b2).clip(0, 1); soma = b0 + b1 + b2; bar = np.stack([b0, b1, b2], -1) / soma[..., None]
no = lambda val: (val[F[face]] * (bar if val.ndim == 1 else bar[..., None])).sum(2)
R = rot[face]; T = base.copy(); pos = no(Q); L = T.mean(-1)

# cabelo: mesmos fios, na paleta castanho-escura da frente
alvo = np.array([[0, 6, 2, 2], [10, 18, 7, 5], [20, 34, 15, 11], [30, 47, 24, 19], [40, 58, 33, 28], [50, 71, 42, 36], [60, 83, 52, 44], [70, 95, 62, 53], [80, 106, 71, 62], [100, 130, 90, 78], [255, 150, 110, 95]], 'f8')
fd = no(fundo); teto = np.where(fd < 26, fd, 26 + 8 * np.tanh((fd - 26) / 40)); fio = (L / np.maximum(fd, 4)).clip(.3, 2.2)
nl = teto * fio ** (1 + .7 * np.clip((fd - 40) / 60, 0, 1)); nl = np.where(nl > 45, 45 + 30 * np.tanh((nl - 45) / 30), nl)
cab = np.stack([np.interp(nl, alvo[:, 0], alvo[:, k]) for k in (1, 2, 3)], -1)
mexa = (R == CABELO); T[mexa] = cab[mexa]
# mechas finas que ficaram coladas na manga e na blusa: só as pontas esbranquiçadas escurecem
# manchas: usa a cor limpa onde o vértice foi refeito
mao_t = no(e_mao.astype(float)) > .5; ombro_t = no(e_ombro.astype(float)) > .5; rente = no((perto_corte < .012).astype(float)) > .3; acima = pos[..., 1] > barra_y(pos[..., 2])
for peca, onde in (('manga', ((R >= BRACO_E) & ~mao_t) | ((R == TRONCO) & ombro_t)), ('mao', (R >= BRACO_E) & mao_t), ('blusa', (R == TRONCO) & ~ombro_t & acima), ('calca', (R == TRONCO) & ~acima & rente)):
    a = np.where(onde, np.minimum(1, no(refeito[peca]) * 1.5), 0)
    if peca == 'manga': a = np.where((pos[..., 1] < .5) & (T[..., 0] > 1.45 * T[..., 2]) & (L > 55), 0, a)  # não pinga azul na mão
    if peca == 'blusa': a = np.where((pos[..., 1] < .47) & ~rente, a * ((L - 38) / 30).clip(0, 1) * ((T[..., 0] - T[..., 2]) / 8).clip(0, 1), a)  # longe do corte, a sombra da barra fica
    T = T * (1 - a[..., None]) + no(limpa[peca]) * a[..., None]
# estrelas das mangas: cinco pontas, projetadas de lado
def estrela(dy, dz, raio, giro=0.):
    ang = np.arctan2(dz, dy) + giro; rr = np.hypot(dy, dz) / raio; s_ = np.pi / 5; a_ = np.abs((ang + s_) % (2 * s_) - s_)
    ri = .47; px, py = rr * np.cos(a_), rr * np.sin(a_); ex, ey = ri * np.cos(s_), ri * np.sin(s_)  # aresta (1,0)-(ex,ey)
    return ((px - 1) * ey - py * (ex - 1)) / np.hypot(ey, ex - 1) * raio  # < 0 dentro
nor = no(vn)
for lado, k in ((1, BRACO_E), (-1, BRACO_D)):
    dd = estrela(pos[..., 1] - .6, pos[..., 2] + .022, .027, .12 * lado); q = (R == k) & (nor[..., 0] * lado > .1) & (pos[..., 0] * lado > .125)
    a = np.where(q, (.5 - dd / .0009).clip(0, 1), 0)[..., None]; T = T * (1 - a) + np.array([238, 238, 240]) * a
# tênis: as peças lilás da lateral viram azul-marinho médio, com o relevo preservado
rr_, gg_, bb_ = T[..., 0], T[..., 1], T[..., 2]; L = T.mean(-1)
no_pe = (R == TRONCO) & (pos[..., 1] > .043) & (pos[..., 1] < .125) & (np.abs(pos[..., 0]) > .1)
lilas = no_pe & (bb_ > rr_ * 1.0) & (bb_ > gg_ * 1.05) & (L > 45)
mv = Image.fromarray((lilas * 255).astype('u1')); from PIL import ImageFilter
lil = np.asarray(mv.filter(ImageFilter.GaussianBlur(2))) / 255; lil = np.where(no_pe, lil, 0)[..., None]
azulp = np.stack([L * .40, L * .40, L * .62], -1) + np.array([6, 6, 12]); T = T * (1 - lil) + azulp * lil

# o azul-marinho do Tripo puxa para o roxo: volta para o tom do desenho
AZUL = np.array([.84, 1.14, 1.12])
def marinho(cor):
    m_ = ((cor[..., 2] / np.maximum(1, np.maximum(cor[..., 0], cor[..., 1])) - 1.12) / .15).clip(0, 1) * ((130 - cor.mean(-1)) / 40).clip(0, 1); return cor * (1 + (AZUL - 1) * m_[..., None])
T = np.where((R != CABELO)[..., None] & (R != PELE)[..., None], marinho(T), T)

# ---------- remendos ----------
livres = distance_transform_edt(~cheio); novosV, novosN, novosU, novosF, novosR = [], [], [], [], []; nb = c
def ladrilho(lado):
    """Acha um quadrado livre no atlas (entre as ilhas) e o reserva."""
    global livres, cheio
    j = livres.argmax(); yy, xx = np.unravel_index(j, livres.shape); m_ = min(lado, int(livres[yy, xx] * .66)); cheio = cheio.copy(); cheio[yy - m_ - 2:yy + m_ + 3, xx - m_ - 2:xx + m_ + 3] = True
    livres = distance_transform_edt(~cheio); return xx, yy, m_
def cor_do_remendo(p, quem):
    navy = np.array([33., 31., 66.]); creme = np.array([196., 168., 156.]); pele_ = np.array([224., 144., 98.])
    if quem == 'mao': return np.tile(pele_, (len(p), 1))
    if quem == 'manga': return np.tile(navy, (len(p), 1))
    if quem == 'costas':
        t = np.clip((np.abs(p[:, 0]) - .072) / .008, 0, 1) * np.clip((p[:, 1] - .545) / .01, 0, 1); gola = np.clip((p[:, 1] - .675) / .012, 0, 1); t = np.maximum(t, gola)[:, None]
        cs = creme * 1.08 * (1 - t) + navy * t; escuro = (np.clip((p[:, 1] - .60) / .03, 0, 1) * np.clip((.08 - np.abs(p[:, 0])) / .01, 0, 1))[:, None]; return cs * (1 - escuro) + np.array([24., 14., 14.]) * escuro  # lá em cima só aparece por frestas do cabelo
    t = np.clip((p[:, 1] - barra_y(p[:, 2])) / .0025, 0, 1)[:, None]; return np.array([225., 198., 186.]) * t + np.array([42., 36., 66.]) * (1 - t)
def remendar(borda, quem, corda=None, aneis=10, bojo=0., rumo=None):
    global nb
    p = V[borda]; m0 = len(borda); extra = 0
    if corda is not None: p = np.vstack([p, corda]); extra = len(corda)
    k = len(p); cen = p.mean(0); res = aneis
    # malha polar: anel 0 = borda, anel j com raio 1 - j/aneis, e o centro
    idx = lambda j, i: j * k + (i % k); total = aneis * k + 1; li, co, va = [], [], []; dth = 2 * np.pi / k
    for j in range(aneis):
        rj = 1 - j / aneis; ii = np.arange(k); wa = (1 / aneis) / (max(rj, .05) * dth); li += [idx(j, ii)]; co += [idx(j, ii + 1)]; va += [np.full(k, wa)]
        wr = (rj - .5 / aneis) * dth * aneis; li += [idx(j, ii)]; co += [idx(j + 1, ii) if j + 1 < aneis else np.full(k, aneis * k)]; va += [np.full(k, wr)]
    li, co, va = map(np.concatenate, (li, co, va)); W = sp.coo_matrix((va, (li, co)), (total, total)).tocsr(); W = W + W.T; Lx = (sp.diags(np.asarray(W.sum(1)).ravel()) - W).tocsc()
    livre = np.arange(total) >= k; sol = np.zeros((total, 3)); sol[:k] = p; lu = sl.splu(Lx[livre][:, livre]); sol[livre] = lu.solve(-Lx[livre][:, ~livre] @ p)
    raio = np.concatenate([np.full(k, 1 - j / aneis) for j in range(aneis)] + [[0.]])
    # normais: da borda (suavizadas) para dentro
    nb_ = VN[borda] if corda is None else np.vstack([VN[borda], np.tile([0, 0, -1.], (extra, 1))])
    for _ in range(12): nb_ = unit(np.roll(nb_, 1, 0) + nb_ + np.roll(nb_, -1, 0))
    nn = np.zeros((total, 3)); nn[:k] = nb_; nn[livre] = lu.solve(-Lx[livre][:, ~livre] @ nb_); nn = unit(nn)
    if bojo: tam_ = np.linalg.norm(p - cen, axis=1).mean(); sol += (nn if rumo is None else np.array(rumo)) * (bojo * tam_ * (1 - raio ** 2))[:, None]
    # ladrilho do atlas
    xx, yy, m_ = ladrilho(150 if quem == 'costas' else 60); ang = np.concatenate([np.arange(k) * dth] * aneis + [[0.]])
    uv = np.stack([xx + .5 + np.cos(ang) * raio * (m_ - 2), yy + .5 + np.sin(ang) * raio * (m_ - 2)], -1)
    dentro = cor_do_remendo(sol, quem); fonte = {'mao': 'mao', 'manga': 'manga'}.get(quem, 'blusa'); bc = np.vstack([limpa[fonte][de[borda]]] + ([dentro[m0:k]] if extra else []))
    if quem == 'costas': bc = dentro[:k] * .92
    for _ in range(6): bc = (np.roll(bc, 1, 0) + bc + np.roll(bc, -1, 0)) / 3
    if quem == 'costas': mist = .0
    else: mist = .5
    f_ = np.clip((raio - .72) / .28, 0, 1)[:, None] ** 1.5; bv = np.vstack([np.tile(bc, (aneis, 1)), bc.mean(0)[None]]); cores = dentro * (1 - f_) + bv * f_
    if quem in ('quadril', 'blusa'): cores = np.zeros((total, 3)); cores[:k] = bc; cores[livre] = lu.solve(-Lx[livre][:, ~livre] @ bc); t = np.clip((cen[1] + .03 - sol[:, 1]) / .02, 0, 1)[:, None] * (quem == 'quadril'); cores = cores * (1 - t) + dentro * t  # continua a cor da borda; junto à barra, blusa e calça
    elif mist: cores = cores * .75 + .25 * bc.mean(0)
    cores = marinho(cores); sb = np.arange(-m_, m_ + 1); YY, XX = np.meshgrid(sb, sb, indexing='ij'); rq = np.hypot(XX, YY) / (m_ - 2); tq = (np.arctan2(YY, XX) % (2 * np.pi)) / dth; jq = ((1 - rq) * aneis).clip(0, aneis - 1).astype(int); T[yy - m_:yy + m_ + 1, xx - m_:xx + m_ + 1] = cores[(jq * k + tq.astype(int) % k)]
    bl = Image.fromarray(T[yy - m_:yy + m_ + 1, xx - m_:xx + m_ + 1].clip(0, 255).astype('u1')).filter(ImageFilter.GaussianBlur(1.2)); T[yy - m_:yy + m_ + 1, xx - m_:xx + m_ + 1] = np.asarray(bl)
    f2 = []
    for j in range(aneis):
        ii = np.arange(k)
        if j + 1 < aneis: f2 += [np.stack([idx(j, ii), idx(j, ii + 1), idx(j + 1, ii)], 1), np.stack([idx(j, ii + 1), idx(j + 1, ii + 1), idx(j + 1, ii)], 1)]
        else: f2 += [np.stack([idx(j, ii), idx(j, ii + 1), np.full(k, aneis * k)], 1)]
    f2 = np.vstack(f2); quem_r = {'mao': BRACO_E if cen[0] > 0 else BRACO_D, 'manga': BRACO_D}.get(quem, TRONCO)
    novosV.append(sol); novosN.append(nn); novosU.append(uv / TAM); novosF.append(f2 + sum(map(len, novosV[:-1]))); novosR.append(np.full(len(f2), quem_r + 10))  # +10: é remendo
for L in lacos:
    q = np.array([de_quem[v] for v in L])
    if (q == CABELO).all(): continue  # por dentro o cabelo é material de duas faces: não precisa tampa
    if (q == CABELO).any():
        i0 = next(i for i in range(len(L)) if q[i] != CABELO and q[i - 1] == CABELO); L = L[i0:] + L[:i0]; q = np.roll(q, -i0)
        fim = len(q) - np.argmax(q[::-1] != CABELO); corpo = L[:fim + 1] if fim < len(L) else L; assert (q[:fim] != CABELO).all(), 'laço do cabelo em mais de dois trechos'
        a0, a1 = V[corpo[-1]], V[corpo[0]]; t = np.linspace(0, 1, 42)[1:-1, None]; corda = a0 * (1 - t) + a1 * t; corda[:, 2] -= .012 * np.sin(np.pi * t[:, 0])
        print('costas: pontas', a0.round(3), a1.round(3), len(corpo)); remendar(corpo, 'costas', corda, aneis=16, bojo=.0)
    elif len(L) < 60 and not (q >= BRACO_E).all(): remendar(L, 'blusa', aneis=4)
    else: remendar(L, 'quadril' if q[0] == TRONCO else ('manga' if V[L][:, 1].mean() > .55 else 'mao'), aneis=8, bojo=.12 if q[0] == TRONCO else .22, rumo=None if q[0] == TRONCO or V[L][:, 1].mean() > .55 else [-.93 * np.sign(V[L][:, 0].mean()), 0, -.35])
print('remendos', len(novosV), 'faces', sum(map(len, novosF)))

# ---------- grava: vértices por (canto cortado, vértice com UV) ----------
ch = G.ravel().astype('i8') * len(P) + I.ravel(); uq, prim, volta = np.unique(ch, return_index=True, return_inverse=True)
sP = V[G.ravel()[prim]]; sU = U[I.ravel()[prim]].copy()
# na linha do corte os dois lados dividem os mesmos texels: cada lado recua uns texels para dentro da sua peça
centro = np.repeat(U[I].mean(1), 3, axis=0); mc = np.zeros((len(prim), 2)); np.add.at(mc, volta.ravel(), centro); mc /= np.bincount(volta.ravel())[:, None]
na_borda = np.zeros(c, bool); na_borda[[v for L in lacos for v in L]] = True; q = na_borda[G.ravel()[prim]]; rumo_ = mc[q] - sU[q]; mod = np.linalg.norm(rumo_, axis=1, keepdims=True); sU[q] += rumo_ / np.maximum(mod, 1e-9) * np.minimum(mod * .9, 3 / TAM)
sN = N[I.ravel()[prim]]; sF = volta.reshape(-1, 3)
sP = np.vstack([sP] + novosV); sU = np.vstack([sU] + novosU); sN = np.vstack([sN] + novosN); sF = np.vstack([sF, np.vstack(novosF) + len(prim)]); sR = np.concatenate([rot] + novosR)
# normais em volta das mãos: sem o vinco dos dedos na blusa, e contínuas entre a malha e o remendo
grupo = np.zeros(len(sP), int); grupo[sF.ravel()] = np.repeat(np.where(np.isin(sR % 10, (TRONCO,)), 1, np.where(sR % 10 >= BRACO_E, 2, 0)), 3)
alvo_n = np.where((grupo == 1) & (cKDTree(Q[borda_mao]).query(sP)[0] < .016) & (sP[:, 1] > .42) | ((np.arange(len(sP)) >= len(prim)) & (grupo > 0) & (sP[:, 1] < .5)))[0]
novo_n = sN.copy()
for g_, raio_ in ((1, .014), (2, .006)):
    a_ = alvo_n[grupo[alvo_n] == g_]; fonte_ = np.where((grupo == g_) & (np.abs(sP[:, 1] - .46) < .07))[0]; viz_ = cKDTree(sP[fonte_]).query_ball_point(sP[a_], raio_)
    for i_, v_ in zip(a_, viz_): novo_n[i_] = sN[fonte_[v_]].mean(0)
sN = unit(novo_n)
sP.astype('f4').tofile(PASTA + 'sP.bin'); sU.astype('f4').tofile(PASTA + 'sU.bin'); sN.astype('f4').tofile(PASTA + 'sN.bin'); sF.astype('u4').tofile(PASTA + 'sI.bin'); sR.astype('u1').tofile(PASTA + 'sR.bin')
Image.fromarray(T.clip(0, 255).round().astype('u1')).save(PASTA + 'atlas.png')
print('faces', len(sF), 'vértices', len(sP))
