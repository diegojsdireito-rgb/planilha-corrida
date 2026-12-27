// Contas usadas pelo exportador e pela configuração de cada personagem.
import * as T from '../../jogos/vendor/three.module.min.js';

export const V = (...a) => new T.Vector3(...a);
export const suave = (a, b, x) => { const t = Math.min(1, Math.max(0, (x - a) / (b - a))); return t * t * (3 - 2 * t); };
const quadro = (d, n) => { const a = d.clone().normalize(); const b = n.clone().addScaledVector(a, -n.dot(a)).normalize(); return new T.Matrix4().makeBasis(a, b, a.clone().cross(b)); };
export const giro = (d0, n0, d1, n1) => new T.Quaternion().setFromRotationMatrix(quadro(d1, n1).multiply(quadro(d0, n0).transpose()));
