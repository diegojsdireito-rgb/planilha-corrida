"""Pinta as expressões sobre a foto de frente do rosto (frente.cjs) e junta tudo numa folha 4x2 em jogos/modelos/.
Precisa de opencv-python-headless, numpy e pillow. Uso: montar.py antonella|dj|ness foto.png   Células: 0 meio fechado, 1 fechado, 2 olhos felizes, 3 olhos arregalados,
4 olhos tristes, 5 sorriso aberto, 6 boca de susto, 7 boca triste. O alfa diz onde cada uma cobre o rosto."""
import sys, os
import numpy as np, cv2
quem, foto = sys.argv[1:3]
B = cv2.imread(foto).astype(np.float32); H, W = B.shape[:2]; Y, X = np.mgrid[0:H, 0:W].astype(np.float32)
SS = 4
def mascara(pts, borda=0):
    m = np.zeros((H, W), np.uint8); cv2.fillPoly(m, [np.int32(np.array(pts) * 16)], 255, cv2.LINE_AA, 4)
    if borda: m = cv2.dilate(m, cv2.getStructuringElement(cv2.MORPH_ELLIPSE, (2 * borda + 1,) * 2))
    return m.astype(np.float32) / 255
def macia(m, s): return cv2.GaussianBlur(m, (0, 0), s)
def mix(a, b, m): return a + (b - a) * m[..., None]
def pele(img, m):
    """preenche a máscara com a pele em volta (membrana de Laplace)"""
    k = m > 0.02; ys, xs = np.where(k); y0, y1, x0, x1 = ys.min() - 2, ys.max() + 3, xs.min() - 2, xs.max() + 3
    r = cv2.inpaint(img[y0:y1, x0:x1].clip(0, 255).astype(np.uint8), (k[y0:y1, x0:x1] * 255).astype(np.uint8), 5, cv2.INPAINT_TELEA).astype(np.float32); kk = k[y0:y1, x0:x1][..., None]
    for _ in range(2500): r = np.where(kk, cv2.blur(r, (3, 3), borderType=cv2.BORDER_REPLICATE), r)
    out = img.copy(); out[y0:y1, x0:x1] = r; return out
def bezier(p, n=60):
    t = np.linspace(0, 1, n)[:, None]; a, b, c = [np.array(q, float) for q in p]; return a * (1 - t) ** 2 + 2 * b * t * (1 - t) + c * t ** 2
def traco(img, pts, larg, cor, s=0.9):
    """risco que afina nas pontas"""
    m = np.zeros((H * SS // 2, W * SS // 2), np.uint8); f = SS // 2
    for i, (x, y) in enumerate(pts): cv2.circle(m, (int(x * f * 16), int(y * f * 16)), int(max(0.3, larg(i / (len(pts) - 1))) * f * 16), 255, -1, cv2.LINE_AA, 4)
    m = macia(cv2.resize(m, (W, H), interpolation=cv2.INTER_AREA).astype(np.float32) / 255, s); return mix(img, np.array(cor, np.float32), m)
def puxar(img, pontos):
    """deforma: cada (x, y, dx, dy, raio x, raio y) leva a pele junto"""
    dx = np.zeros((H, W), np.float32); dy = dx.copy()
    for x, y, a, b, rx, ry in pontos: g = np.exp(-((X - x) / rx) ** 2 - ((Y - y) / ry) ** 2); dx += a * g; dy += b * g
    return cv2.remap(img, X - dx, Y - dy, cv2.INTER_CUBIC, borderMode=cv2.BORDER_REPLICATE)
def area(x0, y0, x1, y1, s=9): m = np.zeros((H, W), np.float32); m[y0:y1, x0:x1] = 1; return macia(m, s)
def muda(img, onde, s=3):
    """alfa só onde a pintura mudou alguma coisa"""
    d = np.abs(img - B).max(2); k = cv2.dilate((d > 3).astype(np.uint8), np.ones((9, 9), np.uint8)); k = cv2.morphologyEx(k, cv2.MORPH_CLOSE, np.ones((21, 21), np.uint8)); return macia(k.astype(np.float32), s) * onde
C = [None] * 8
if quem == 'antonella':
    CILIO = (18, 14, 24)
    # contorno de cada olho, com os cílios de cima: canto de fora, canto de dentro
    olhos = [dict(p=[(180, 520), (184, 478), (205, 452), (240, 432), (290, 428), (335, 446), (362, 485), (376, 535), (368, 556), (330, 582), (280, 590), (230, 584), (198, 550)], fora=(192, 520), dentro=(368, 541), l=-1),
             dict(p=[(718, 462), (704, 436), (664, 416), (620, 405), (570, 410), (530, 438), (510, 490), (508, 530), (524, 552), (570, 563), (620, 556), (668, 528), (704, 492)], fora=(703, 478), dentro=(518, 526), l=1)]
    lisa = B
    for o in olhos: o['m'] = mascara(o['p'], 5); lisa = pele(lisa, o['m'])
    onde_olho = area(165, 395, 735, 605, 4)
    def palpebra(queda, abre=0.0):
        """queda: quanto a linha dos cílios desce no meio; abre: mostra o olho original abaixo da linha"""
        img = lisa.copy()
        for o in olhos:
            f, d = np.array(o['fora'], float), np.array(o['dentro'], float); meio = (f + d) / 2
            c = bezier([f, (meio[0] + o['l'] * 6, meio[1] + queda * 2), d]); topo = bezier([f + (0, -26), (meio[0], meio[1] - 150), d + (0, -20)])
            img = traco(img, topo, lambda t: 2.2 * np.sin(np.pi * t) ** .7, (70, 105, 175), 2.2) if not abre else img  # dobra da pálpebra
            volume = np.exp(-(((X - meio[0]) / 70) ** 2 + ((Y - meio[1] + 28 - queda * .6) / 26) ** 2)); img = img + volume[..., None] * np.array([6, 9, 10], np.float32)
            if abre:
                ordem = c[np.argsort(c[:, 0])]; linha = np.interp(X[0], ordem[:, 0], ordem[:, 1]); img = mix(img, B, macia((Y > linha[None, :]).astype(np.float32), 0.8) * o['m'] * (Y > 0))
            img = traco(img, c, lambda t: 1.2 + 5.2 * np.sin(np.pi * min(1, (1 - t) * .82 + .1)) ** .8, CILIO)
            for t, comp in ((.02, 17), (.1, 18), (.19, 16), (.29, 13)):  # cílios do canto de fora
                p = c[int(t * 59)]; dirx = o['l'] * (1 - t * 1.6); s = 1 if queda > -8 else -1
                img = traco(img, bezier([p, p + (dirx * comp * .6, s * comp * .32), p + (dirx * comp, (s * .2 if s > 0 else -.55) * comp)], 24), lambda u: 2.6 * (1 - u) + .4, CILIO)
        return img
    C[0] = (palpebra(-14, 1), onde_olho); C[1] = (palpebra(34), onde_olho); C[2] = (palpebra(-34), onde_olho)
    sobr = [(275, 385, 1), (600, 358, -1)]
    # felizes: as sobrancelhas sobem um pouco também
    C[2] = (puxar(C[2][0], [(270, 378, 0, -9, 95, 34), (605, 352, 0, -9, 95, 34)]), area(150, 325, 750, 605, 5))
    aberto = B
    for cx, cy in ((282, 512), (608, 490)):
        r = np.exp(-(((X - cx) / 120) ** 2 + ((Y - cy) / 92) ** 2) ** 2); k = 1 - .13 * r; aberto = cv2.remap(aberto, cx + (X - cx) * k, cy + (Y - cy) * k, cv2.INTER_CUBIC)
    C[3] = (puxar(aberto, [(270, 375, 0, -24, 105, 42), (605, 350, 0, -24, 105, 42)]), area(150, 310, 750, 620, 5))
    meio = mix(B, palpebra(-46, 1), np.ones((H, W), np.float32))
    C[4] = (puxar(meio, [(345, 382, 0, -26, 60, 40), (512, 365, 0, -26, 60, 40), (205, 400, 4, 10, 45, 30), (675, 368, -4, 10, 45, 30)]), area(150, 320, 750, 605, 5))
    # bocas
    onde_boca = area(270, 640, 640, 850, 6)
    semboca = pele(B, mascara([(318, 712), (400, 712), (460, 706), (530, 704), (590, 682), (596, 696), (560, 728), (500, 758), (440, 764), (380, 750), (322, 730)], 5))
    def boca(cima, baixo, dentes=True, lingua=True, larg=6):
        img = semboca; cont = np.vstack([cima, baixo[::-1]]); m = macia(mascara(cont), .9)
        img = traco(img, baixo + (0, larg * 1.1), lambda t: 1 + larg * 1.35 * np.sin(np.pi * t) ** .8, (92, 112, 214), 1.6); img = traco(img, cima - (0, 2), lambda t: 1.2 + larg * .55 * np.sin(np.pi * t) ** .7, (78, 92, 190), 1.4)
        den = np.zeros_like(B) + np.array([38, 24, 84], np.float32); cx, by = cont[:, 0].mean(), baixo[:, 1].max()
        if lingua: den = mix(den, np.array([108, 104, 214], np.float32), macia(((((X - cx) / (np.ptp(cont[:, 0]) * .3)) ** 2 + ((Y - by - 4) / (np.ptp(cont[:, 1]) * .36)) ** 2) < 1).astype(np.float32), 2.5))
        if dentes:
            c = cima[np.argsort(cima[:, 0])]; l = np.interp(X[0], c[:, 0], c[:, 1])[None, :]; u = np.clip((X - c[0, 0]) / np.ptp(c[:, 0]), 0, 1); alt = 21 * np.sin(np.pi * u) ** .55
            den = mix(den, np.array([236, 243, 250], np.float32), macia(((Y - l) < alt).astype(np.float32), 1.1)); den = mix(den, np.array([70, 60, 120], np.float32), np.exp(-np.clip(Y - l, 0, 99) / 3.5) * .45)
        return mix(img, den, m)
    sorri = boca(bezier([(322, 708), (462, 748), (592, 684)]), bezier([(322, 708), (472, 868), (592, 684)]))
    for x, y, l in ((315, 703, -1), (599, 679, 1)): sorri = traco(sorri, bezier([(x + l * 1, y - 9), (x + l * 7, y), (x + l * 1, y + 10)], 20), lambda t: 2.4 * np.sin(np.pi * t), (62, 96, 178), 1.5)
    C[5] = (sorri, onde_boca)
    a = np.linspace(np.pi, 2 * np.pi, 60); o = lambda s: np.stack([456 + 31 * np.cos(a), 738 + s * 36 * np.sin(a)], 1)
    C[6] = (boca(o(1), o(-1), dentes=False, larg=6), onde_boca)
    C[7] = (puxar(B, [(330, 722, 14, 26, 48, 34), (580, 696, -14, 34, 48, 34), (455, 738, 0, -12, 60, 34)]), onde_boca)
elif quem == 'ness':
    # Ness: rosto um pouco virado no arquivo (o olho da esquerda da foto é mais estreito); foto com y=1.4756
    CILIO = (18, 16, 26); D = np.array([0, 100.])
    olhos = [dict(p=[(177, 366), (180, 340), (192, 326), (225, 322), (250, 328), (275, 345), (294, 372), (293, 388), (270, 395), (245, 405), (215, 406), (200, 392), (190, 376)], fora=(182, 358), dentro=(291, 380), l=-1, r=(42, 30)),
             dict(p=[(388, 374), (395, 345), (405, 318), (420, 305), (450, 302), (485, 306), (508, 325), (515, 338), (540, 336), (520, 352), (506, 362), (490, 380), (450, 392), (415, 386)], fora=(512, 346), dentro=(392, 370), l=1, r=(50, 32))]
    lisa = B
    for o in olhos: o['m'] = mascara(np.array(o['p']) + D, 3); lisa = pele(lisa, o['m'])
    onde_olho = area(163, 385, 560, 520, 4)
    def palpebra(queda, abre=False):
        img = lisa.copy()
        for o in olhos:
            f, d = np.array(o['fora']) + D, np.array(o['dentro']) + D; meio = (f + d) / 2
            c = bezier([f, (meio[0] + o['l'] * 4, meio[1] + queda * 2), d])
            if abre:
                k = c[np.argsort(c[:, 0])]; linha = np.interp(X[0], k[:, 0], k[:, 1]); img = mix(img, B, macia((Y > linha[None, :]).astype(np.float32), .8) * o['m'])
            else: img = traco(img, bezier([f + (0, -16), (meio[0], meio[1] - 88), d + (0, -14)]), lambda t: 1.6 * np.sin(np.pi * t) ** .7, (78, 108, 170), 1.8)
            volume = np.exp(-(((X - meio[0]) / o['r'][0]) ** 2 + ((Y - meio[1] + 18 - queda * .6) / 17) ** 2)); img = img + volume[..., None] * np.array([6, 9, 10], np.float32)
            img = traco(img, c, lambda t: .9 + 3.6 * np.sin(np.pi * min(1, (1 - t) * .82 + .1)) ** .8, CILIO)
            for t, comp in ((.02, 13), (.11, 12), (.21, 10)):
                p = c[int(t * 59)]; dirx = o['l'] * (1 - t * 1.6) * (.6 if o['l'] < 0 else 1); s = 1 if queda > -8 else -1
                img = traco(img, bezier([p, p + (dirx * comp * .6, s * comp * .32), p + (dirx * comp, (s * .2 if s > 0 else -.55) * comp)], 24), lambda u: 1.8 * (1 - u) + .3, CILIO)
        return img
    onde_cima = area(163, 325, 566, 520, 4); sobe = lambda img, v, k: puxar(img, [(218, 377, 0, v, 62 * k, 26), (450, 355, 0, v, 85 * k, 28)])
    C[0] = (palpebra(-11, True), onde_olho); C[1] = (palpebra(20), onde_olho); C[2] = (sobe(palpebra(-23), -6, 1), onde_cima)
    aberto = B
    for cx, cy, rx in ((236, 464, 66), (452, 450, 78)):
        g = np.exp(-(((X - cx) / rx) ** 2 + ((Y - cy) / 58) ** 2) ** 2); k = 1 - .12 * g; aberto = cv2.remap(aberto, cx + (X - cx) * k, cy + (Y - cy) * k, cv2.INTER_CUBIC)
    C[3] = (sobe(aberto, -15, 1.1), area(163, 312, 575, 525, 5))
    C[4] = (puxar(palpebra(-27, True), [(262, 398, 0, -15, 34, 26), (372, 390, 0, -17, 40, 28), (190, 372, 2, 7, 26, 22), (525, 362, -3, 9, 40, 24)]), onde_cima)
    # bocas: no arquivo ela faz biquinho; o sorriso e o susto são pintados por cima da pele lisa
    onde_boca = area(240, 635, 445, 755, 6)
    semboca = pele(B, mascara(np.array([(276, 588), (290, 565), (303, 552), (345, 550), (375, 566), (402, 576), (400, 584), (386, 595), (375, 612), (345, 628), (312, 630), (298, 605)]) + D, 4))
    def boca(cima, baixo, dentes, larg):
        cont = np.vstack([cima, baixo[::-1]]); m = macia(mascara(cont), .8); cx, by = cont[:, 0].mean(), baixo[:, 1].max()
        img = traco(semboca, baixo + (0, larg * .9), lambda t: .8 + larg * 1.3 * np.sin(np.pi * t) ** .8, (124, 134, 220), 1.4); img = traco(img, cima - (0, larg * .5), lambda t: .8 + larg * .85 * np.sin(np.pi * t) ** .7, (108, 118, 204), 1.3)
        den = np.zeros_like(B) + np.array([40, 26, 86], np.float32); den = mix(den, np.array([112, 108, 212], np.float32), macia(((((X - cx) / (np.ptp(cont[:, 0]) * .3)) ** 2 + ((Y - by - 3) / (np.ptp(cont[:, 1]) * .34)) ** 2) < 1).astype(np.float32), 2))
        if dentes:
            c = cima[np.argsort(cima[:, 0])]; l = np.interp(X[0], c[:, 0], c[:, 1])[None, :]; u = np.clip((X - c[0, 0]) / np.ptp(c[:, 0]), 0, 1)
            den = mix(den, np.array([232, 240, 248], np.float32), macia(((Y - l) < 15 * np.sin(np.pi * u) ** .55).astype(np.float32), 1)); den = mix(den, np.array([70, 60, 120], np.float32), np.exp(-np.clip(Y - l, 0, 99) / 2.6) * .4)
        return mix(img, den, m)
    P3 = lambda *p: bezier([np.array(q) + D for q in p])
    sorri = boca(P3((268, 578), (334, 604), (414, 568)), P3((268, 578), (340, 662), (414, 568)), True, 4.4)
    for x, y, l in ((264, 676, -1), (418, 666, 1)): sorri = traco(sorri, bezier([(x, y - 7), (x + l * 5, y), (x, y + 8)], 20), lambda t: 1.7 * np.sin(np.pi * t), (84, 112, 184), 1.3)
    C[5] = (sorri, onde_boca)
    a = np.linspace(np.pi, 2 * np.pi, 60); arco = lambda s: np.stack([336 + 21 * np.cos(a), 692 + s * 24 * np.sin(a)], 1)
    C[6] = (boca(arco(1), arco(-1), False, 4.6), onde_boca)
    C[7] = (puxar(B, [(288, 690, 5, 14, 28, 22), (388, 682, -7, 17, 30, 22), (336, 690, 0, -5, 34, 20)]), onde_boca)
else:
    # DJ: os óculos escondem os olhos; muda a boca
    limpo = B; onde = area(235, 490, 640, 720, 9)
    def fala(gap, larg, cantos, dentes):
        """abre os lábios: tudo abaixo da linha da boca desce, e o vão mostra dentes e o fundo"""
        cx, cy = 436, 561; u = np.clip(1 - ((X - cx) / larg) ** 2, 0, 1) ** .8; desce = gap * u * np.where(Y > cy, np.exp(-np.clip(Y - cy - gap, 0, 999) / 60), 0)
        src = np.where(Y > cy + gap * u, Y - desce, np.minimum(Y, cy)); img = cv2.remap(limpo, X, src.astype(np.float32), cv2.INTER_CUBIC)
        vao = macia(((Y > cy) & (Y < cy + gap * u)).astype(np.float32), 1.3); den = np.zeros_like(B) + np.array([28, 22, 52], np.float32)
        if dentes: den = mix(den, np.array([192, 206, 216], np.float32), macia(((Y - cy) < gap * .66 * np.sqrt(u)).astype(np.float32), 1.2)); den = mix(den, np.array([50, 45, 80], np.float32), np.exp(-np.clip(Y - cy, 0, 99) / 3) * .6)
        return puxar(mix(img, den, vao), cantos)
    nada = (limpo, onde)
    for i in range(5): C[i] = nada
    C[5] = (fala(20, 88, [(338, 556, -14, -17, 50, 42), (534, 556, 14, -17, 50, 42)], True), onde)
    C[6] = (fala(36, 50, [(345, 561, 18, 0, 42, 46), (527, 561, -18, 0, 42, 46)], False), onde)
    C[7] = (puxar(limpo, [(340, 556, 6, 16, 44, 36), (532, 556, -6, 16, 44, 36), (436, 558, 0, -6, 45, 30)]), onde)
L = 384; folha = np.zeros((L * 2, L * 4, 4), np.uint8)
for i, (img, onde) in enumerate(C):
    al = muda(img, onde); rgba = np.dstack([img.clip(0, 255), al.clip(0, 1) * 255])[300:900, 150:750]
    folha[i // 4 * L:i // 4 * L + L, i % 4 * L:i % 4 * L + L] = cv2.resize(rgba, (L, L), interpolation=cv2.INTER_AREA).astype(np.uint8)
from PIL import Image
saida = os.path.join(os.path.dirname(os.path.abspath(__file__)), f'../../../jogos/modelos/rosto-{quem}.webp')
Image.fromarray(cv2.cvtColor(folha, cv2.COLOR_BGRA2RGBA)).save(saida, quality=88, method=6, exact=True); print(saida, os.path.getsize(saida))
# prova para conferir a olho
prova = np.hstack([mix(B, img, muda(img, o))[290:900, 140:760] for img, o in C]); n = prova.shape[1] // 2
cv2.imwrite(os.path.splitext(foto)[0] + '-prova.jpg', cv2.resize(np.vstack([prova[:, :n], prova[:, n:]]), None, fx=.7, fy=.7, interpolation=cv2.INTER_AREA))
