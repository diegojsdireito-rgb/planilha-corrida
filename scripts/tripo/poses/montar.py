"""Junta os quadros de pose.cjs em WebP animado (e um parado, para quem reduz movimento) em jogos/arte/."""
import sys, glob, os  # uso: montar.py <pasta dos quadros> [poses…]
from PIL import Image
D = sys.argv[1]; saida = os.path.join(os.path.dirname(os.path.abspath(__file__)), '../../../jogos/arte')
# quadro a quadro, em milissegundos; na parada, o quadro de olhos fechados passa rápido
POSES = {'parada': [140 if i in (6, 16) else 300 for i in range(20)], 'acenar': 143, 'dancar': 150, 'correr': 53, 'surpresa': [130] * 3 + [260] * 3 + [130] * 2}
for nome, ms in POSES.items():
    if len(sys.argv) > 2 and nome not in sys.argv[2:]: continue
    fs = sorted(glob.glob(f'{D}/{nome}-*.png'))
    q = [Image.open(f).crop((0, 52, 600, 768)).resize((340, 406), Image.LANCZOS) for f in fs]
    q[0].save(f'{saida}/antonella-{nome}.webp', save_all=True, append_images=q[1:], duration=ms, loop=0, quality=72, method=4)
    q[3].save(f'{saida}/antonella-{nome}-parado.webp', quality=78, method=6)
