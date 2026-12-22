'use strict';
/* Dados do jogo: lutadores, atributos, golpes especiais e campeonato. */

const ORDER = ['EL', 'MI', 'MA', 'TI', 'TU', 'SU', 'VO', 'PO'];

/* spd = velocidade, pow = força, def = resistência, tec = técnica (1 a 5) */
const FIGHTERS = {
  EL: { name: 'ELETRODO', win: 'Eletrodo', desc: 'Resiste ao vento, mas deixa escória.', bal: 0.91, spd: 3, pow: 4, def: 4, tec: 2, col: [214, 74, 40],
    sp: { name: 'CHOQUE DE ELETRODO', cost: 45, kind: 'dash', dmg: 15, dist: 2.3, time: .46, hitAt: .16 } },
  MI: { name: 'MIG', win: 'MIG', desc: 'Arame contínuo, gás inerte e muita velocidade.', bal: 1.03, spd: 4, pow: 3, def: 2, tec: 4, col: [52, 168, 226],
    sp: { name: 'RAJADA DE ARAME', cost: 50, kind: 'volley', dmg: 5, n: 3, speed: 8.5, time: .75 } },
  MA: { name: 'MAG', win: 'MAG', desc: 'Gás ativo, mais barato, ótimo para aço.', bal: 1.1, spd: 4, pow: 4, def: 3, tec: 2, col: [50, 150, 74],
    sp: { name: 'GÁS ATIVO', cost: 35, kind: 'buff', dur: 6, dmgMul: 1.5, spdMul: 1.25, time: .5 } },
  TI: { name: 'TIG', win: 'TIG', desc: 'Tungstênio, argônio e acabamento perfeito.', bal: 0.84, spd: 4, pow: 3, def: 2, tec: 5, col: [232, 192, 62],
    sp: { name: 'PONTA DE TUNGSTÊNIO', cost: 45, kind: 'dash', dmg: 17, dist: 1.9, time: .36, hitAt: .13, pierce: .5 } },
  TU: { name: 'ARAME TUBULAR', win: 'Arame Tubular', desc: 'Fluxo por dentro, deposita bastante.', bal: 0.98, spd: 3, pow: 4, def: 4, tec: 2, col: [244, 154, 30],
    sp: { name: 'FLUXO INTERNO', cost: 50, kind: 'armor', dur: 4, takeMul: .6, heal: 8, time: .5 } },
  SU: { name: 'ARCO SUBMERSO', win: 'Arco Submerso', desc: 'Trabalho pesado, escondido e muito rápido.', bal: 1.05, spd: 1, pow: 5, def: 5, tec: 1, col: [112, 124, 142],
    sp: { name: 'PÓ DE FLUXO', cost: 60, kind: 'wave', dmg: 22, speed: 3.4, time: .8 } },
  VO: { name: 'OXIGÁS', win: 'Oxigás', desc: 'Chama de acetileno e oxigênio. Sem tomada.', bal: 1.03, spd: 2, pow: 3, def: 3, tec: 3, col: [150, 108, 64],
    sp: { name: 'CHAMA DO MAÇARICO', cost: 50, kind: 'flame', dmg: 18, range: 1.9, time: .85, burn: 3 } },
  PO: { name: 'SOLDA A PONTO', win: 'Solda a Ponto', desc: 'Prende chapas de carro em menos de um segundo.', bal: 1.03, spd: 4, pow: 3, def: 3, tec: 3, col: [40, 112, 214],
    sp: { name: 'APERTO DE PONTO', cost: 50, kind: 'grab', dmg: 14, range: 1.3, stun: .9, time: .62 } }
};

const STAGES = [
  { name: 'QUARTAS DE FINAL', line: 'f_q', ai: .25 },
  { name: 'SEMIFINAL', line: 'f_s', ai: .45 },
  { name: 'GRANDE FINAL', line: 'f_f', ai: .65 }
];

/* notas da solda */
const GRADES = [
  { min: 92, g: 'S', col: [255, 214, 90], line: 'g_S' },
  { min: 80, g: 'A', col: [120, 235, 140], line: 'g_A' },
  { min: 66, g: 'B', col: [110, 200, 255], line: 'g_B' },
  { min: 50, g: 'C', col: [255, 170, 80], line: 'g_C' },
  { min: 0, g: 'D', col: [240, 90, 80], line: 'g_D' }
];
function gradeOf(total) { for (const g of GRADES) if (total >= g.min) return g; return GRADES[GRADES.length - 1]; }

/* nomes e cores das falas */
const SPK_NAME = { M: 'MESTRE SOLDADOR', Z: 'ZECA', A: 'ÁRBITRO', EL: 'ELETRODO', MI: 'MIG', MA: 'MAG', TI: 'TIG', TU: 'ARAME TUBULAR', SU: 'ARCO SUBMERSO', VO: 'VOVÔ OXIGÁS', PO: 'SOLDA A PONTO', J: 'JUÍZES', IN: 'INSPETOR', CH: 'CHEFE DA OBRA' };
const SPK_COL = { M: [150, 70, 10], Z: [30, 120, 60], A: [60, 60, 70], EL: [170, 60, 30], MI: [30, 120, 170], MA: [30, 110, 60], TI: [150, 120, 40], TU: [190, 110, 20], SU: [80, 90, 110], VO: [120, 90, 60], PO: [40, 90, 170], J: [60, 60, 70], IN: [150, 140, 20], CH: [90, 90, 120] };
const SPK_ACT = { M: 'M', Z: 'Z', A: 'A', EL: 'EL', MI: 'MI', MA: 'MA', TI: 'TI', TU: 'TU', SU: 'SU', VO: 'VO', PO: 'PO', J: 'J1', IN: 'IN', CH: 'CH' };

/* parâmetros de luta derivados dos atributos */
function fighterStats(key) {
  const f = FIGHTERS[key];
  return {
    walk: 1.4 + .38 * f.spd,
    hp: (84 + 6 * f.def) * (f.bal || 1),
    dmg: (.85 + .075 * f.pow) * (f.bal || 1),
    tempo: 1.25 - .09 * f.spd,            // multiplica a duração dos golpes (menor = mais rápido)
    gain: .7 + .15 * f.tec                // ganho de energia do especial
  };
}
