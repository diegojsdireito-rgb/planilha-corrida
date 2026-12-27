"""Junta os quadros de pose.cjs em WebP animado (e um parado, para quem reduz movimento) em jogos/arte/."""
import sys, glob, os  # uso: montar.py <pasta dos quadros> [poses…]
from PIL import Image
D = sys.argv[1]; saida = os.path.join(os.path.dirname(os.path.abspath(__file__)), '../../../jogos/arte')
POSES = {'parada': ('parada', None, 300), 'acenar': ('acenar', None, 143), 'dancar': ('dancar', None, 150), 'correr': ('correr', None, 53), 'surpresa': ('pular', [0, 1, 2, 2, 2, 2, 8, 9], 130)}
for nome, (clipe, ordem, ms) in POSES.items():
    if len(sys.argv) > 2 and nome not in sys.argv[2:]: continue
    fs = sorted(glob.glob(f'{D}/{clipe}-*.png')); fs = [fs[i] for i in ordem] if ordem else fs
    q = [Image.open(f).crop((0, 52, 600, 768)).resize((340, 406), Image.LANCZOS) for f in fs]
    q[0].save(f'{saida}/antonella-{nome}.webp', save_all=True, append_images=q[1:], duration=ms, loop=0, quality=72, method=6)
    q[2].save(f'{saida}/antonella-{nome}-parado.webp', quality=78, method=6)
