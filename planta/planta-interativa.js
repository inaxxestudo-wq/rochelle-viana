/* PlantaInterativa: planta que se levanta em maquete 3D, com sol calculado. Sem dependências.
   PlantaInterativa.monta(elemento, dados, opcoes) · desmonta(elemento) · confere(dados) */
(function (raiz) {
'use strict';
const PI = Math.PI, GR = PI / 180, CORTE = 1.45, LAT = -3.73, LON = -38.5, FUSO = -3;
const MESES = ['Janeiro', 'Fevereiro', 'Março', 'Abril', 'Maio', 'Junho', 'Julho', 'Agosto', 'Setembro', 'Outubro', 'Novembro', 'Dezembro'];
const AVISO = '<b>Uma prévia para imaginar o espaço.</b> Este modelo foi redesenhado a partir da planta divulgada pela construtora e não é uma cópia exata do imóvel. Medidas, acabamentos, móveis e vista podem mudar na unidade pronta.';
const AVISO_SOL = 'O sol é calculado para Fortaleza, no dia 15 do mês e na hora escolhidos. Prédios vizinhos, outras partes do prédio, nuvens e o andar não entram na conta.';
const SEM_MEDIDAS = { // planta publicada sem largura e comprimento: o visitante precisa saber
  total: 'A planta não traz as medidas dos cômodos. As que aparecem aqui são aproximadas.',
  areas: 'A planta só traz a área dos cômodos. Larguras e comprimentos são aproximados.',
};
const CURTO = { total: 'As medidas dos cômodos são aproximadas.', areas: 'Larguras e comprimentos são aproximados.' }; // as mesmas frases, para o rodapé do celular
const AVISO_TESTE = 'Apartamento fictício, criado só para testar o modelo. Não corresponde a nenhum imóvel.';
const CONVITE = '<p>Toque num cômodo para ver as medidas.</p>';
const lim = (v, a, b) => Math.max(a, Math.min(b, v)), mix = (a, b, t) => a + (b - a) * t;
const suave = t => t < .5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2;
const num = (v, c = 2) => v.toLocaleString('pt-BR', { minimumFractionDigits: c, maximumFractionDigits: c });
const esc = s => String(s == null ? '' : s).replace(/[&<>"']/g, c => '&#' + c.charCodeAt(0) + ';');

/* ---------- geometria no plano ---------- */
const area = p => Math.abs(p.reduce((s, a, i) => { const b = p[(i + 1) % p.length]; return s + a[0] * b[1] - b[0] * a[1]; }, 0)) / 2;
const caixa = p => { const x = p.map(a => a[0]), y = p.map(a => a[1]); return [Math.min(...x), Math.min(...y), Math.max(...x), Math.max(...y)]; };
const dentro = (x, y, p) => { let d = false; for (let i = 0, j = p.length - 1; i < p.length; j = i++) { const a = p[i], b = p[j]; if ((a[1] > y) !== (b[1] > y) && x < (b[0] - a[0]) * (y - a[1]) / (b[1] - a[1]) + a[0]) d = !d; } return d; };
const retangular = p => { const c = caixa(p); return area(p) / ((c[2] - c[0]) * (c[3] - c[1])) > .985; };
function triangula(p) { // corte de orelhas
  const cruz = (a, b, c) => (b[0] - a[0]) * (c[1] - a[1]) - (b[1] - a[1]) * (c[0] - a[0]);
  let s = 0; p.forEach((a, i) => { const b = p[(i + 1) % p.length]; s += a[0] * b[1] - b[0] * a[1]; });
  const v = s > 0 ? p.slice() : p.slice().reverse(), t = [];
  for (let g = 0; v.length > 3 && g < 999; g++) {
    let achou = false;
    for (let i = 0; i < v.length; i++) {
      const a = v[(i + v.length - 1) % v.length], b = v[i], c = v[(i + 1) % v.length], k = cruz(a, b, c);
      if (Math.abs(k) < 1e-9) { v.splice(i, 1); achou = true; break; }
      if (k < 0 || v.some(q => q !== a && q !== b && q !== c && cruz(a, b, q) >= 0 && cruz(b, c, q) >= 0 && cruz(c, a, q) >= 0)) continue;
      t.push([a, b, c]); v.splice(i, 1); achou = true; break;
    }
    if (!achou) break;
  }
  if (v.length === 3) t.push(v);
  return t;
}

/* ---------- leitura dos dados: paredes com vãos ---------- */
function prepara(d) {
  const problemas = [], paredes = d.paredes.map((w, i) => {
    const dx = w.ate[0] - w.de[0], dy = w.ate[1] - w.de[1], L = Math.hypot(dx, dy);
    return { ...w, i, L, u: [dx / L, dy / L], esp: w.esp || .1, vaos: [] };
  });
  for (const w of paredes) [w.e0, w.e1] = [w.de, w.ate].map(p => Math.max(0, ...paredes.filter(o => o !== w && Math.abs(o.u[0] * w.u[0] + o.u[1] * w.u[1]) < .9).map(o => { const rx = p[0] - o.de[0], ry = p[1] - o.de[1], s = rx * o.u[0] + ry * o.u[1]; return s > -.02 && s < o.L + .02 && Math.abs(rx * o.u[1] - ry * o.u[0]) < .03 ? o.esp / 2 : 0; })));
  const encaixa = (o, tipo) => {
    let m = null, dist = 1e9, s = 0;
    for (const w of paredes) {
      const rx = o.em[0] - w.de[0], ry = o.em[1] - w.de[1], t = rx * w.u[0] + ry * w.u[1], q = Math.abs(rx * w.u[1] - ry * w.u[0]);
      if (t > -.05 && t < w.L + .05 && q < dist) { dist = q; m = w; s = t; }
    }
    if (!m || dist > .3) { problemas.push(`${tipo} em (${o.em}) está longe de qualquer parede`); return null; }
    const v = { ...o, classe: tipo, a: s - o.largura / 2, b: s + o.largura / 2, parede: m };
    if (v.a < -.001 || v.b > m.L + .001) problemas.push(`${tipo} em (${o.em}) passa da ponta da parede`);
    if (m.vaos.some(x => x.a < v.b - .01 && x.b > v.a + .01)) problemas.push(`${tipo} em (${o.em}) encosta em outro vão`);
    m.vaos.push(v); return v;
  };
  const portas = (d.portas || []).map(p => encaixa(p, 'porta')).filter(Boolean);
  const janelas = (d.janelas || []).map(j => encaixa(j, 'janela')).filter(Boolean);
  for (const w of paredes) w.vaos.sort((a, b) => a.a - b.a);
  for (const v of [...portas, ...janelas]) {
    if (v.classe === 'porta') { v.y0 = 0; v.y1 = v.altura || 2.1; }
    else if (v.tipo === 'porta-vidro') { v.y0 = 0; v.y1 = v.altura || 2.2; }
    else if (v.tipo === 'alta') { v.y0 = v.peitoril || 1.5; v.y1 = v.y0 + (v.altura || .6); }
    else { v.y0 = v.peitoril || 1; v.y1 = v.y0 + (v.altura || 1.2); }
  }
  const comodos = d.comodos.map(c => {
    const b = caixa(c.contorno), r = retangular(c.contorno), A = area(c.contorno);
    const mEsc = !!c.medidas, aEsc = c.area != null;
    const med = c.medidas || (r ? [b[2] - b[0], b[3] - b[1]] : null);
    return { ...c, b, reto: r, A, med, mEsc, aEsc,
      txtMed: med ? `${mEsc ? '' : 'cerca de '}${num(med[0])} × ${num(med[1])} m` : '',
      txtArea: aEsc ? `${num(c.area)} m²` : `cerca de ${num(A, 1)} m²`,
      nota: c.nota || (mEsc && aEsc ? 'Medidas e área escritas na planta' : mEsc ? 'Medidas escritas na planta; área aproximada' : aEsc ? `Área escrita na planta${med ? '; medidas aproximadas' : ''}` : med ? 'Medidas e área aproximadas' : 'Área aproximada'),
      centro: c.rotulo || meio(c.contorno) };
  });
  const pd = d.pe_direito || 2.6, pilares = (d.pilares || []).map(([a, b, c, e]) => ({ x: (a + c) / 2, z: (b + e) / 2, u: [1, 0], hl: Math.abs(c - a) / 2, ht: Math.abs(e - b) / 2, y0: 0, y1: pd, pula: [], t0: 0, t1: 0 }));
  return { paredes, pilares, portas, janelas, comodos, problemas, pd, lim: caixa([...d.paredes.flatMap(w => [w.de, w.ate]), ...(d.pilares || []).flatMap(q => [[q[0], q[1]], [q[2], q[3]]])]) };
}
function alarga(p, d) { const s = Math.sign(p.reduce((t, a, i) => { const b = p[(i + 1) % p.length]; return t + a[0] * b[1] - b[0] * a[1]; }, 0)), n = p.length, nl = (a, b) => { const l = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1; return [(b[1] - a[1]) / l * s, -(b[0] - a[0]) / l * s]; };
  return p.map((a, i) => { const m = nl(p[(i + n - 1) % n], a), q = nl(a, p[(i + 1) % n]), k = d / Math.max(.35, 1 + m[0] * q[0] + m[1] * q[1]); return [a[0] + (m[0] + q[0]) * k, a[1] + (m[1] + q[1]) * k]; }); }
function meio(p) { const b = caixa(p), c = [(b[0] + b[2]) / 2, (b[1] + b[3]) / 2]; if (dentro(c[0], c[1], p)) return c; let m = null, k = -1; for (const t of triangula(p)) { const a = area(t); if (a > k) { k = a; m = [(t[0][0] + t[1][0] + t[2][0]) / 3, (t[0][1] + t[1][1] + t[2][1]) / 3]; } } return m; }
const comodoEm = (P, x, y) => P.comodos.findIndex(c => dentro(x, y, c.contorno));

/* Porta de entrada dá para o corredor do prédio: não deixa sol entrar. */
function daParaFora(P, v) { if (v.classe !== 'porta') return false; const w = v.parede, s = (v.a + v.b) / 2, x = w.de[0] + w.u[0] * s, y = w.de[1] + w.u[1] * s, k = w.esp / 2 + .15; return [1, -1].some(l => comodoEm(P, x - w.u[1] * k * l, y + w.u[0] * k * l) < 0); }
/* Blocos de parede com altura inteira: servem para a sombra e para saber onde o sol entra. */
function blocos(P) {
  const r = [], add = (w, a, b, y0, y1, pula = []) => { if (b - a > .001 && y1 - y0 > .001) { const s = (a + b) / 2; r.push({ x: w.de[0] + w.u[0] * s, z: w.de[1] + w.u[1] * s, u: w.u, hl: (b - a) / 2, ht: w.esp / 2, y0, y1, w, pula, t0: a < 0 ? .03 : 0, t1: b > w.L ? .03 : 0 }); } };
  for (const w of P.paredes) {
    if (w.tipo === 'guarda-corpo') continue;
    const H = w.altura || P.pd; let s = -w.e0;
    for (const v of w.vaos) { add(w, s, v.a, 0, H, s > 0 ? [1, 3] : [1]); add(w, v.a, v.b, 0, v.y0, [1, 3]); add(w, v.a, v.b, Math.min(v.y1, H), H, [1, 3]); if (daParaFora(P, v)) { add(w, v.a, v.b, 0, v.y1); r[r.length - 1].oculto = true; } s = v.b; }
    add(w, s, w.L + w.e1, 0, H, s > 0 ? [3] : []);
  }
  return r.concat(P.pilares);
}

/* Paredes em blocos e lajes do andar de cima: é o que barra o sol. */
function comTeto(P) { P.blocos = blocos(P); P.cobertos = [...P.pilares.map(q => [[q.x - q.hl, q.z - q.ht], [q.x + q.hl, q.z - q.ht], [q.x + q.hl, q.z + q.ht], [q.x - q.hl, q.z + q.ht]]), ...P.comodos.filter(c => !c.descoberto).map(c => c.contorno), ...P.paredes.filter(w => w.tipo !== 'guarda-corpo').map(w => { const e = w.esp / 2, a = [w.de[0] - w.u[0] * e, w.de[1] - w.u[1] * e], b = [w.ate[0] + w.u[0] * e, w.ate[1] + w.u[1] * e], n = [-w.u[1] * e, w.u[0] * e]; return [[a[0] + n[0], a[1] + n[1]], [b[0] + n[0], b[1] + n[1]], [b[0] - n[0], b[1] - n[1]], [a[0] - n[0], a[1] - n[1]]]; })]; return P; }

/* ---------- sol ---------- */
function sol(mes, hora, diaDoMes = 15) { // direção em Fortaleza (UTC-3, sem horário de verão): fórmulas da calculadora solar da NOAA, com equação do tempo
  const T = (Date.UTC(2026, mes, diaDoMes) / 864e5 + 2440587.5 + (hora - FUSO) / 24 - 2451545) / 36525, sen = a => Math.sin(a * GR), cos = a => Math.cos(a * GR);
  const L = 280.46646 + T * (36000.76983 + T * .0003032), M = 357.52911 + T * (35999.05029 - .0001537 * T), ex = .016708634 - T * .000042037;
  const cen = sen(M) * (1.914602 - T * .004817) + sen(2 * M) * (.019993 - .000101 * T) + sen(3 * M) * .000289, om = 125.04 - 1934.136 * T;
  const lam = L + cen - .00569 - .00478 * sen(om), obl = 23 + (26 + (21.448 - T * 46.815) / 60) / 60 + .00256 * cos(om), dec = Math.asin(sen(obl) * sen(lam)), y = Math.tan(obl * GR / 2) ** 2;
  const eq = 4 / GR * (y * sen(2 * L) - 2 * ex * sen(M) + 4 * ex * y * sen(M) * cos(2 * L) - .5 * y * y * sen(4 * L) - 1.25 * ex * ex * sen(2 * M));
  const ha = ((hora * 60 + eq + 4 * LON - 60 * FUSO) / 4 - 180) * GR, la = LAT * GR;
  const alt = Math.asin(Math.sin(la) * Math.sin(dec) + Math.cos(la) * Math.cos(dec) * Math.cos(ha));
  const az = Math.atan2(-Math.sin(ha) * Math.cos(dec), Math.cos(la) * Math.sin(dec) - Math.sin(la) * Math.cos(dec) * Math.cos(ha));
  return { alt, az: (az + 2 * PI) % (2 * PI) };
}
function dirSol(s, norte) { const n = norte * GR, N = [Math.sin(n), -Math.cos(n)], L = [Math.cos(n), Math.sin(n)], c = Math.cos(s.alt); return [c * (Math.sin(s.az) * L[0] + Math.cos(s.az) * N[0]), Math.sin(s.alt), c * (Math.sin(s.az) * L[1] + Math.cos(s.az) * N[1])]; }
function banhados(P, B, dir) { // cômodos em que o sol direto chega
  if (dir[1] < .035) return [];
  const barra = (x, y, z) => {
    const t = (P.pd - y) / dir[1], cx = x + dir[0] * t, cz = z + dir[2] * t;
    if (P.cobertos.some(c => dentro(cx, cz, c))) return true;
    return B.some(b => { // raio contra caixa orientada
      const rx = x - b.x, rz = z - b.z, o = [rx * b.u[0] + rz * b.u[1], y - (b.y0 + b.y1) / 2, -rx * b.u[1] + rz * b.u[0]], v = [dir[0] * b.u[0] + dir[2] * b.u[1], dir[1], -dir[0] * b.u[1] + dir[2] * b.u[0]], h = [b.hl, (b.y1 - b.y0) / 2, b.ht];
      let a = 0, f = 1e9;
      for (let i = 0; i < 3; i++) { if (Math.abs(v[i]) < 1e-9) { if (Math.abs(o[i]) > h[i]) return false; continue; } let p = (-h[i] - o[i]) / v[i], q = (h[i] - o[i]) / v[i]; if (p > q) [p, q] = [q, p]; a = Math.max(a, p); f = Math.min(f, q); if (a > f) return false; }
      return true;
    });
  };
  return P.comodos.filter(c => { let n = 0, tot = 0; for (let x = c.b[0] + .12; x < c.b[2]; x += .22) for (let z = c.b[1] + .12; z < c.b[3]; z += .22) if (dentro(x, z, c.contorno)) for (const y of [.02, .8]) { tot++; if (!barra(x, y, z)) n++; } return n > Math.max(3, tot * .04); }); // uma nesga de luz não conta
}

/* ---------- malha ---------- */
const lin = h => [1, 3, 5].map(i => Math.pow(parseInt(h.substr(i, 2), 16) / 255, 2.2));
const COR = Object.fromEntries(Object.entries({ parede: '#f5f1e8', tinta: '#2a2f35', madeira: '#c79c6e', ceramica: '#dde2dd', deck: '#a98058', laje: '#d9d5c9', roupa: '#eef0ea', manta: '#686d74', estofado: '#8a9099', estofado2: '#777e88', nogueira: '#9a6d45', clara: '#d3b48c', louca: '#fafaf6', pedra: '#c4c9c5', metal: '#a3a5a8', escuro: '#33363b', sol: '#f0b545', verde: '#4d8160', verde2: '#65996f', tapete: '#e9dfc9', vidro: '#b6bec9' }).map(([k, v]) => [k, lin(v)]));
const MAT = { liso: 0, madeira: 1, ceramica: 2, deck: 3, topo: 4, linha: 5, vidro: 6 };
class Malha {
  constructor() { this.v = []; }
  p(a, n, c, m, r) { this.v.push(a[0], a[1], a[2], n[0], n[1], n[2], c[0], c[1], c[2], m, r); }
  t(a, b, c, n, cor, m = 0, r = -1) { this.p(a, n, cor, m, r); this.p(b, n, cor, m, r); this.p(c, n, cor, m, r); }
  q(a, b, c, d, n, cor, m, r) { this.t(a, b, c, n, cor, m, r); this.t(a, c, d, n, cor, m, r); }
  poli(p, y, cor, m, r) { for (const t of triangula(p)) this.t(...t.map(a => [a[0], y, a[1]]), [0, 1, 0], cor, m, r); }
  /* contorno convexo levantado de y0 a y1, com quina suave */
  prisma(o, y0, y1, cor, { chanfro = 0, topo = cor, mTopo = 0, pula = [] } = {}) {
    const n = o.length, cx = o.reduce((s, a) => s + a[0], 0) / n, cz = o.reduce((s, a) => s + a[1], 0) / n;
    const nl = o.map((a, i) => { const b = o[(i + 1) % n], l = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1; let k = [(b[1] - a[1]) / l, -(b[0] - a[0]) / l]; if (k[0] * ((a[0] + b[0]) / 2 - cx) + k[1] * ((a[1] + b[1]) / 2 - cz) < 0) k = [-k[0], -k[1]]; return k; });
    const nv = nl.map((k, i) => { const j = nl[(i + n - 1) % n], s = [k[0] + j[0], k[1] + j[1]], l = Math.hypot(s[0], s[1]) || 1; return [s[0] / l, s[1] / l]; });
    const dentroDe = o.map((a, i) => [a[0] - nv[i][0] * chanfro, a[1] - nv[i][1] * chanfro]), yc = y1 - chanfro;
    for (let i = 0; i < n; i++) {
      if (pula.includes(i)) continue;
      const j = (i + 1) % n, a = o[i], b = o[j], N = n > 6, na = N ? nv[i] : nl[i], nb = N ? nv[j] : nl[i], A = [na[0], 0, na[1]], B = [nb[0], 0, nb[1]];
      this.p([a[0], y0, a[1]], A, cor, 0, -1); this.p([b[0], y0, b[1]], B, cor, 0, -1); this.p([b[0], yc, b[1]], B, cor, 0, -1);
      this.p([a[0], y0, a[1]], A, cor, 0, -1); this.p([b[0], yc, b[1]], B, cor, 0, -1); this.p([a[0], yc, a[1]], A, cor, 0, -1);
      if (chanfro) { const c = dentroDe[i], d = dentroDe[j], C = [na[0] * .7, .7, na[1] * .7], D = [nb[0] * .7, .7, nb[1] * .7];
        this.p([a[0], yc, a[1]], C, cor, 0, -1); this.p([b[0], yc, b[1]], D, cor, 0, -1); this.p([d[0], y1, d[1]], D, cor, 0, -1);
        this.p([a[0], yc, a[1]], C, cor, 0, -1); this.p([d[0], y1, d[1]], D, cor, 0, -1); this.p([c[0], y1, c[1]], C, cor, 0, -1); }
    }
    for (let i = 1; i < n - 1; i++) this.t([dentroDe[0][0], y1, dentroDe[0][1]], [dentroDe[i][0], y1, dentroDe[i][1]], [dentroDe[i + 1][0], y1, dentroDe[i + 1][1]], [0, 1, 0], topo, mTopo);
  }
  linha(a, b) { // traço de largura constante na tela: o shader abre os dois lados
    const l = Math.hypot(b[0] - a[0], b[1] - a[1]); if (l < 1e-4) return;
    const n = [-(b[1] - a[1]) / l, 0, (b[0] - a[0]) / l], m = n.map(x => -x), y = .06, c = [1, 1, 1], A = [a[0], y, a[1]], B = [b[0], y, b[1]];
    for (const [q, k] of [[A, n], [B, n], [B, m], [A, n], [B, m], [A, m]]) this.p(q, k, c, 5, -1);
  }
  volta(o) { o.forEach((a, i) => this.linha(a, o[(i + 1) % o.length])); }
  get dados() { return new Float32Array(this.v); }
}
const arredondado = (x, z, w, d, r) => { r = Math.min(r, w / 2, d / 2); if (r < .004) return [[x - w / 2, z - d / 2], [x + w / 2, z - d / 2], [x + w / 2, z + d / 2], [x - w / 2, z + d / 2]]; const o = [], k = r > .15 ? 7 : 3; [[1, -1, -90], [1, 1, 0], [-1, 1, 90], [-1, -1, 180]].forEach(([sx, sz, g]) => { for (let i = 0; i <= k; i++) { const a = (g + 90 * i / k) * GR; o.push([x + sx * (w / 2 - r) + Math.cos(a) * r, z + sz * (d / 2 - r) + Math.sin(a) * r]); } }); return o.filter((a, i) => { const b = o[(i + 1) % o.length]; return Math.hypot(a[0] - b[0], a[1] - b[1]) > 1e-4; }); };

/* ---------- móveis: medidas em metros, costas em -z ---------- */
const PADRAO = { 'cama-casal': [1.4, 1.95], 'cama-solteiro': [.9, 1.9], criado: [.45, .4], 'guarda-roupa': [1.8, .6], sofa: [2, .9], poltrona: [.75, .75], tapete: [2, 1.4], 'mesa-centro': [.8, .5], 'rack-tv': [1.6, .4], 'mesa-jantar': [1.2, .8], escrivaninha: [1.2, .5], cadeira: [.44, .46], 'bancada-cozinha': [2, .6], bancada: [1.5, .6], geladeira: [.65, .65], 'maquina-lavar': [.6, .6], tanque: [.5, .5], vaso: [.38, .64], pia: [.6, .45], box: [.9, .9], planta: [.45, .45], 'mesa-redonda': [.8, .8], condensadora: [.45, .45], aparador: [1.2, .4], 'painel-tv': [1.2, .06], armario: [1, .4] };
function movel(M, L, S, f) {
  const [w, d] = f.tam || PADRAO[f.tipo] || [.6, .6], g = (f.gira || 0) * GR, cg = Math.cos(g), sg = Math.sin(g), H = CORTE - .04;
  const leva = o => o.map(([x, z]) => [f.em[0] + x * cg - z * sg, f.em[1] + x * sg + z * cg]);
  const b = (x, z, bw, bd, y0, y1, c, r = .02, ch = .012, traco = true) => { if (y0 >= H) return; const o = leva(arredondado(x, z, bw, bd, r)); M.prisma(o, y0, Math.min(y1, H), COR[c], { chanfro: Math.min(ch, (Math.min(y1, H) - y0) / 2) }); if (traco) L.volta(o); };
  const risco = (x1, z1, x2, z2) => { const o = leva([[x1, z1], [x2, z2]]); L.linha(o[0], o[1]); };
  const cadeira = (x, z, giro) => { const c = Math.cos(giro), s = Math.sin(giro), p = (dx, dz, a, e, y0, y1, cor, r, t) => { const v = Math.abs(s) > .5; b(x + dx * c - dz * s, z + dx * s + dz * c, v ? e : a, v ? a : e, y0, y1, cor, r, .01, t); }; p(0, 0, .42, .42, .4, .46, 'clara', .06, true); p(0, -.2, .4, .05, .46, .84, 'nogueira', .02, true); for (const i of [-1, 1]) for (const j of [-1, 1]) p(i * .17, j * .17, .035, .035, 0, .4, 'nogueira', 0, false); };
  const t = f.tipo;
  if (t.startsWith('cama')) {
    const casal = t === 'cama-casal';
    b(0, .02, w, d - .04, .06, .28, 'clara', .03, .01); b(0, -d / 2 + .03, w + .06, .06, 0, 1, 'nogueira', .02);
    b(0, .04, w - .04, d - .1, .28, .5, 'roupa', .07, .05, false); b(0, d * .16, w, d * .64, .3, .55, 'manta', .07, .05);
    b(0, -d * .13, w + .005, .2, .32, .565, 'roupa', .05, .04);
    for (const s of casal ? [-1, 1] : [0]) b(s * w * .24, -d / 2 + .3, casal ? w * .42 : w * .72, .36, .5, .63, 'louca', .1, .05);
  } else if (t === 'sofa' || t === 'poltrona') {
    const br = t === 'sofa' ? .16 : .11, n = t === 'sofa' ? Math.max(1, Math.round(w / .85)) : 1, iw = w - 2 * br;
    b(0, 0, w, d, .06, .3, 'estofado2', .06, .02); b(0, -d / 2 + .11, w, .22, .3, .8, 'estofado2', .08, .05);
    for (const s of [-1, 1]) b(s * (w / 2 - br / 2), .02, br, d - .04, .3, .6, 'estofado2', .06, .04);
    for (let i = 0; i < n; i++) { const x = -iw / 2 + iw / n * (i + .5); b(x, .11, iw / n - .015, d - .26, .3, .46, 'estofado', .06, .04); b(x, -d / 2 + .28, iw / n - .03, .14, .46, .78, 'estofado', .06, .05, false); }
    if (t === 'sofa') b(-iw / 2 + .2, -.06, .36, .13, .46, .78, 'sol', .06, .05, false);
  } else if (t === 'tapete') { b(0, 0, w, d, .008, .022, 'tapete', .02, 0); }
  else if (t === 'mesa-centro') { b(0, 0, w, d, .3, .35, 'nogueira', .12, .01); b(0, 0, w * .5, d * .5, .02, .3, 'escuro', .08, 0, false); }
  else if (t === 'rack-tv') { b(0, 0, w, d, .1, .45, 'clara', .02); b(0, -d / 2 + .07, w * .78, .04, .56, 1.2, 'escuro', .01); b(0, -d / 2 + .08, .24, .08, .45, .56, 'escuro', 0, 0, false); b(w * .36, .04, .16, .16, .45, .6, 'louca', .08, .02); }
  else if (t === 'mesa-jantar') {
    const lug = f.lugares || 4, cab = lug > 4 && lug % 4 ? 2 : 0, lado = (lug - cab) / 2;
    for (let i = 0; i < lado; i++) { const x = -w / 2 + w / lado * (i + .5); cadeira(x, -d / 2 - .1, 0); cadeira(x, d / 2 + .1, PI); }
    if (cab) { cadeira(-w / 2 - .1, 0, -PI / 2); cadeira(w / 2 + .1, 0, PI / 2); }
    b(0, 0, w, d, .7, .75, 'nogueira', .08, .012); b(0, 0, w * .4, d * .3, .03, .7, 'nogueira', .06, 0, false); b(0, 0, .2, .2, .75, .88, 'louca', .1, .03);
  } else if (t === 'mesa-redonda') { const n = f.lugares || 0; for (let i = 0; i < n; i++) { const a = i / n * 2 * PI, r = w / 2 + .1; b(Math.cos(a) * r, Math.sin(a) * r, .42, .42, .02, .46, 'clara', .2, .02); } b(0, 0, w, d, .7, .75, 'nogueira', 1, .012); b(0, 0, .12, .12, .02, .7, 'escuro', .06, 0, false); b(0, 0, .16, .16, .75, .86, 'louca', .08, .03);
  } else if (t === 'condensadora') { b(0, 0, w, d, .06, .75, 'louca', .06, .02); b(0, 0, w * .7, d * .7, .75, .765, 'escuro', 1, 0); }
  else if (t === 'aparador') b(0, 0, w, d, .08, f.altura || .8, 'clara', .02);
  else if (t === 'painel-tv') b(0, 0, w, d, .75, 1.35, 'escuro', .01);
  else if (t === 'armario') { b(0, 0, w, d, 0, 2.2, 'clara', .01, 0); }
  else if (t === 'escrivaninha') { b(0, 0, w, d, .71, .75, 'clara', .02); for (const s of [-1, 1]) b(s * (w / 2 - .03), 0, .04, d - .06, 0, .71, 'clara', 0, 0, false); b(0, -d * .18, .5, .03, .82, 1.12, 'escuro', .01); b(0, -d * .18, .16, .12, .75, .82, 'escuro', 0, 0, false); cadeira(0, d / 2 + .12, PI); }
  else if (t === 'cadeira') cadeira(0, 0, 0);
  else if (t === 'criado') { b(0, 0, w, d, .08, .5, 'clara', .02); b(0, 0, .16, .16, .5, .74, 'sol', .08, .03); }
  else if (t === 'guarda-roupa') { b(0, 0, w, d, 0, 2.2, 'clara', .01, 0); risco(-w / 2, 0, w / 2, 0); const n = Math.max(2, Math.round(w / .5)); for (let i = 1; i < n; i++) b(-w / 2 + w / n * i, d / 2, .01, .012, .06, 2.2, 'nogueira', 0, 0, false); }
  else if (t === 'bancada-cozinha' || t === 'bancada') {
    b(0, .02, w, d - .04, .1, .86, 'louca', 0, 0, false); b(0, 0, w, d, .86, .9, 'pedra', .01, .006);
    if (t === 'bancada-cozinha') { b(-w * .27, 0, .52, .38, .895, .906, 'metal', .06, 0); b(-w * .27, -d / 2 + .08, .03, .03, .9, 1.16, 'metal', .015, 0, false); b(w * .26, 0, .56, .46, .9, .912, 'escuro', .02, 0); for (const i of [-1, 1]) for (const j of [-1, 1]) b(w * .26 + i * .14, j * .11, .15, .15, .912, .925, 'metal', .075, 0); }
  } else if (t === 'geladeira') { b(0, 0, w, d, .03, 1.85, 'metal', .03, 0); b(0, d / 2 + .005, w - .02, .02, .06, 1.85, 'pedra', 0, 0, false); }
  else if (t === 'maquina-lavar') { b(0, 0, w, d, .02, .87, 'louca', .03, .012); b(0, .03, w * .62, d * .62, .87, .885, 'metal', w * .31, 0); }
  else if (t === 'tanque') { b(0, 0, w, d, .3, .86, 'louca', .05, .015); b(0, .03, w - .14, d - .18, .862, .867, 'pedra', .05, 0); }
  else if (t === 'vaso') { b(0, -d / 2 + .09, w, .18, .36, .78, 'louca', .03, .02); b(0, .08, w - .02, d - .2, .06, .4, 'louca', .17, .03); b(0, .1, w * .6, d * .5, .4, .408, 'pedra', .11, 0); }
  else if (t === 'pia') { b(0, 0, w, d, .5, .84, 'clara', .01, 0, false); b(0, 0, w, d, .84, .88, 'pedra', .01, .006); b(0, .02, Math.min(.42, w * .75), d * .62, .88, .97, 'louca', .12, .03); }
  else if (t === 'box') { b(0, 0, w, d, .005, .03, 'pedra', 0, 0); risco(-w / 2, d / 2, w / 2, d / 2); const o = leva([[-w / 2, d / 2], [w / 2, d / 2]]); S.q([o[0][0], .03, o[0][1]], [o[1][0], .03, o[1][1]], [o[1][0], H, o[1][1]], [o[0][0], H, o[0][1]], [0, 1, 0], COR.vidro, 6, -1); b(0, 0, .1, .1, .03, .035, 'metal', .05, 0); }
  else if (t === 'planta') { b(0, 0, w * .62, d * .62, 0, .36, 'louca', 1, .02); [[0, 0, .8, .36, .78, 'verde'], [.09, .06, .6, .6, .98, 'verde2'], [-.09, -.05, .5, .7, 1.12, 'verde']].forEach(([x, z, k, a, c, cor], i) => b(x * w * 2, z * d * 2, w * k, d * k, a, c, cor, 1, .09, !i)); }
  else b(0, 0, w, d, 0, f.altura || .75, 'clara', .02);
}

function constroi(P, d) {
  const M = new Malha, F = new Malha, L = new Malha, LF = new Malha, V = new Malha, VF = new Malha, S = new Malha, B = P.blocos;
  const ret = b => { const [ux, uz] = b.u, q = (s, t) => [b.x + ux * s * b.hl - uz * t * b.ht, b.z + uz * s * b.hl + ux * t * b.ht]; return [q(-1, -1), q(1, -1), q(1, 1), q(-1, 1)]; };
  for (const w of P.paredes) { const k = (w.L + w.e1 - w.e0) / 2, o = ret({ x: w.de[0] + w.u[0] * k, z: w.de[1] + w.u[1] * k, u: w.u, hl: (w.L + w.e0 + w.e1) / 2, ht: w.esp / 2 }); M.prisma(o, -.16, 0, COR.laje); }
  P.comodos.forEach((c, i) => { M.poli(alarga(c.contorno, .06), 0, COR[c.piso] || COR.ceramica, MAT[c.piso] || 0, -1); M.poli(c.contorno, .004, COR[c.piso] || COR.ceramica, MAT[c.piso] || 0, i); c.contorno.forEach((a, k) => { const b = c.contorno[(k + 1) % c.contorno.length]; M.q([a[0], -.16, a[1]], [b[0], -.16, b[1]], [b[0], .003, b[1]], [a[0], .003, a[1]], [0, 0, 1], COR.laje, 0, -1); }); });
  /* Trechos da face a-c (olhando para n) que não ficam dentro de outro bloco: o que está escondido não é desenhado. */
  const visiveis = (a, c, n, b, y1) => {
    const L0 = Math.hypot(c[0] - a[0], c[1] - a[1]), d0 = [(c[0] - a[0]) / L0, (c[1] - a[1]) / L0], x0 = a[0] + n[0] * .006, z0 = a[1] + n[1] * .006; let r = [[0, L0]];
    for (const q of B) {
      if (q === b || q.oculto || q.y0 > b.y0 + .001 || Math.min(q.y1, CORTE) < y1 - .001) continue;
      let t0 = 0, t1 = L0; const rx = x0 - q.x, rz = z0 - q.z;
      for (const [o, v, m] of [[rx * q.u[0] + rz * q.u[1], d0[0] * q.u[0] + d0[1] * q.u[1], q.hl], [-rx * q.u[1] + rz * q.u[0], -d0[0] * q.u[1] + d0[1] * q.u[0], q.ht]]) {
        if (Math.abs(v) < 1e-6) { if (Math.abs(o) > m) t1 = -1; } else { const e = (-m - o) / v, g = (m - o) / v; t0 = Math.max(t0, Math.min(e, g)); t1 = Math.min(t1, Math.max(e, g)); }
      }
      if (t1 - t0 < .008) continue; const i0 = t0 > .001 ? t0 + .003 : t0, i1 = t1 < L0 - .001 ? t1 - .003 : t1;
      r = r.flatMap(([e, g]) => i1 <= e || i0 >= g ? [[e, g]] : [[e, i0], [i1, g]].filter(([k, l]) => l - k > .004));
    }
    return r.map(([e, g]) => [[a[0] + d0[0] * e, a[1] + d0[1] * e], [a[0] + d0[0] * g, a[1] + d0[1] * g]]);
  };
  const parede = (b, y1) => {
    const [ux, uz] = b.u, cor = COR.parede, pt = (l, k) => [b.x + ux * l - uz * k, b.z + uz * l + ux * k];
    const face = (a0, c0, n) => { for (const [a, c] of visiveis(a0, c0, n, b, y1)) M.q([a[0], b.y0, a[1]], [c[0], b.y0, c[1]], [c[0], y1, c[1]], [a[0], y1, a[1]], [n[0], 0, n[1]], cor, 0, -1); };
    for (const k of [-1, 1]) face(pt(-b.hl, k * b.ht), pt(b.hl, k * b.ht), [-uz * k, ux * k]);
    for (const [k, i] of [[-1, 3], [1, 1]]) if (!b.pula.includes(i)) face(pt(k * b.hl, -b.ht), pt(k * b.hl, b.ht), [ux * k, uz * k]);
    const inteira = b.y1 >= CORTE; M.poli(ret(b), y1 + .004, inteira ? COR.tinta : cor, inteira ? 4 : 0, -1);
  };
  for (const b of P.pilares) M.prisma(ret(b), -.16, 0, COR.laje);
  for (const b of B) { const alto = Math.min(b.y1, CORTE); if (b.y0 < CORTE && !b.oculto) parede(b, alto); const k = (b.t0 - b.t1) / 2; S.prisma(ret({ ...b, x: b.x + b.u[0] * k, z: b.z + b.u[1] * k, hl: b.hl - (b.t0 + b.t1) / 2 }), b.y0, b.y1, COR.parede); }
  for (const c of P.cobertos) { S.poli(c, P.pd, COR.laje, 0, -1); S.poli(c, P.pd + .1, COR.laje, 0, -1); }
  for (const w of P.paredes) {
    const em = (s, t = 0) => [w.de[0] + w.u[0] * s - w.u[1] * t, w.de[1] + w.u[1] * s + w.u[0] * t], h = w.esp / 2;
    const vidro = (a, b, y0, y1) => { const p = em(a), q = em(b); V.q([p[0], y0, p[1]], [q[0], y0, q[1]], [q[0], y1, q[1]], [p[0], y1, p[1]], [-w.u[1], 0, w.u[0]], COR.vidro, 6, -1); };
    const peca = (a, b, y0, y1, e, cor) => M.prisma(ret({ x: em((a + b) / 2)[0], z: em((a + b) / 2)[1], u: w.u, hl: (b - a) / 2, ht: e }), y0, y1, COR[cor]);
    if (w.tipo === 'guarda-corpo') { vidro(0, w.L, .06, w.altura || 1.1); peca(0, w.L, (w.altura || 1.1) - .04, w.altura || 1.1, .025, 'escuro'); peca(0, w.L, .02, .08, .03, 'escuro'); L.linha(em(0, h), em(w.L, h)); L.linha(em(0, -h), em(w.L, -h)); continue; }
    if (w.altura) L.volta([em(0, h), em(w.L, h), em(w.L, -h), em(0, -h)]);
    for (const v of w.vaos) {
      if (v.y0 < CORTE) for (const [s, k] of [[v.a, 1], [v.b, -1]]) { const p = em(s, h), q = em(s, -h), y1 = Math.min(v.y1, CORTE); M.q([p[0], v.y0, p[1]], [q[0], v.y0, q[1]], [q[0], y1, q[1]], [p[0], y1, p[1]], [w.u[0] * k, 0, w.u[1] * k], COR.parede, 0, -1); }
      if (v.classe === 'janela') {
        const y1 = Math.min(v.y1, CORTE); L.volta([em(v.a, h), em(v.b, h), em(v.b, -h), em(v.a, -h)]); L.linha(em(v.a), em(v.b));
        if (v.y0 < CORTE) { const n = Math.max(2, Math.round((v.b - v.a) / .8)); vidro(v.a, v.b, v.y0, y1); peca(v.a, v.b, v.y0, v.y0 + .035, .035, 'escuro'); for (let i = 0; i <= n; i++) { const s = mix(v.a + .015, v.b - .015, i / n); peca(s - .015, s + .015, v.y0, y1, .02, 'escuro'); } }
      } else if (v.abre && v.tipo !== 'vao' && v.tipo !== 'correr') {
        const A = em(v.a), Z = em(v.b), dA = Math.hypot(A[0] - v.abre[0], A[1] - v.abre[1]), dZ = Math.hypot(Z[0] - v.abre[0], Z[1] - v.abre[1]);
        const ini = dA < dZ, lado = Math.sign((v.abre[0] - w.de[0]) * -w.u[1] + (v.abre[1] - w.de[1]) * w.u[0]) || 1, s0 = ini ? v.a : v.b, r = v.b - v.a, p0 = em(s0, lado * h), p1 = em(s0, lado * (h + r - .02)), dir = ini ? 1 : -1;
        const ang = 78 * GR, ponta = em(s0 + dir * Math.cos(ang) * r, lado * (h + Math.sin(ang) * r));
        const lx = ponta[0] - p0[0], lz = ponta[1] - p0[1], ll = Math.hypot(lx, lz);
        M.prisma(ret({ x: (p0[0] + ponta[0]) / 2, z: (p0[1] + ponta[1]) / 2, u: [lx / ll, lz / ll], hl: ll / 2, ht: .018 }), .01, Math.min(v.y1, CORTE) - .02, COR.clara);
        L.linha(p0, p1); let ant = p1; for (let i = 1; i <= 14; i++) { const a = PI / 2 * (1 - i / 14), q = em(s0 + dir * Math.cos(a) * r, lado * (h + Math.sin(a) * r)); L.linha(ant, q); ant = q; }
      } else { L.linha(em(v.a, h), em(v.b, h)); L.linha(em(v.a, -h), em(v.b, -h)); if (v.tipo === 'correr' && v.abre) { // folha encostada na parede, do lado e na ponta em que ela corre
        const lado = Math.sign((v.abre[0] - w.de[0]) * -w.u[1] + (v.abre[1] - w.de[1]) * w.u[0]) || 1, s = (v.abre[0] - w.de[0]) * w.u[0] + (v.abre[1] - w.de[1]) * w.u[1] < (v.a + v.b) / 2 ? v.a - (v.b - v.a) * .4 : v.b + (v.b - v.a) * .4, c = em(s, lado * (h + .035)), q = { x: c[0], z: c[1], u: w.u, hl: (v.b - v.a) / 2, ht: .02 };
        M.prisma(ret(q), .01, CORTE - .03, COR.clara); L.volta(ret(q)); } }
    }
  }
  for (const f of d.moveis || []) movel(F, LF, VF, f);
  return { M, F, L, LF, V, VF, S };
}

/* Mapa de luz do piso: R = cantos mais escuros, G = claridade que vem das janelas, B = sombra do prédio no chão. */
function assa(P, d) {
  const folga = 1.5, k = 14, [x0, y0, x1, y1] = P.lim, ox = x0 - folga, oy = y0 - folga, W = Math.ceil((x1 - x0 + 2 * folga) * k), H = Math.ceil((y1 - y0 + 2 * folga) * k);
  const a = new Float32Array(W * H), m = new Float32Array(W * H), s = new Float32Array(W * H), g = new Float32Array(W * H);
  const noRet = (x, z, b, f = 0) => { const rx = x - b.x, rz = z - b.z; return Math.abs(rx * b.u[0] + rz * b.u[1]) < b.hl + f && Math.abs(-rx * b.u[1] + rz * b.u[0]) < b.ht + f; };
  const alto = P.blocos.filter(b => b.y0 === 0 && b.y1 > 1 && !b.oculto), mv = (d.moveis || []).filter(f => !/tapete|box/.test(f.tipo)).map(f => { const t = f.tam || PADRAO[f.tipo] || [.6, .6], c = (f.gira || 0) * GR; return { x: f.em[0], z: f.em[1], u: [Math.cos(c), Math.sin(c)], hl: t[0] / 2, ht: t[1] / 2 }; });
  const luz = P.janelas.map(v => { const w = v.parede, c = [w.de[0] + w.u[0] * (v.a + v.b) / 2, w.de[1] + w.u[1] * (v.a + v.b) / 2], n = [-w.u[1], w.u[0]]; return [1, -1].map(l => { const p = [c[0] + n[0] * l * .3, c[1] + n[1] * l * .3], i = comodoEm(P, p[0], p[1]); return i < 0 || P.comodos[i].externo ? null : { c, n: [n[0] * l, n[1] * l], i, f: (v.b - v.a) * Math.min(1.4, v.y1 - v.y0) }; }); }).flat().filter(Boolean);
  for (let j = 0; j < H; j++) for (let i = 0; i < W; i++) {
    const x = ox + (i + .5) / k, z = oy + (j + .5) / k, q = j * W + i, c = comodoEm(P, x, z), par = alto.some(b => noRet(x, z, b));
    a[q] = par ? 1 : 0; m[q] = mv.some(b => noRet(x, z, b, -.03)) ? 1 : 0; s[q] = c >= 0 || par ? 1 : 0;
    if (c >= 0) { if (P.comodos[c].externo) g[q] = 1; else for (const l of luz) if (l.i === c) { const rx = x - l.c[0], rz = z - l.c[1], D = Math.hypot(rx, rz, .8), f = Math.max(0, (rx * l.n[0] + rz * l.n[1] + .25) / D); g[q] += l.f * f / (D * D) * .55; } }
  }
  const borra = (o, r, n) => { let e = o; for (let v = 0; v < n; v++) for (const [dx, dy] of [[1, 0], [0, 1]]) { const t = new Float32Array(W * H); for (let j = 0; j < H; j++) for (let i = 0; i < W; i++) { let z = 0; for (let u = -r; u <= r; u++) z += e[lim(j + dy * u, 0, H - 1) * W + lim(i + dx * u, 0, W - 1)]; t[j * W + i] = z / (2 * r + 1); } e = t; } return e; };
  const A = borra(a, 3, 2), Mv = borra(m, 2, 2), G = borra(g, 1, 1), C = borra(s, 9, 2), px = new Uint8Array(W * H * 4);
  for (let q = 0; q < W * H; q++) { px[q * 4] = 255 * lim(A[q] * 1.1, 0, 1); px[q * 4 + 1] = 255 * lim(G[q], 0, 1); px[q * 4 + 2] = 255 * C[q]; px[q * 4 + 3] = 255 * Mv[q]; }
  return { px, W, H, ox, oy, tx: W / k, ty: H / k };
}

/* ---------- matrizes (coluna a coluna) ---------- */
const vezes = (a, b) => { const r = new Float32Array(16); for (let c = 0; c < 4; c++) for (let l = 0; l < 4; l++) for (let k = 0; k < 4; k++) r[c * 4 + l] += a[k * 4 + l] * b[c * 4 + k]; return r; };
const ponto = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
const vista = (r, u, f, o) => new Float32Array([r[0], u[0], -f[0], 0, r[1], u[1], -f[1], 0, r[2], u[2], -f[2], 0, -ponto(r, o), -ponto(u, o), ponto(f, o), 1]);

const VS = `#version 300 es
layout(location=0)in vec3 p;layout(location=1)in vec3 n;layout(location=2)in vec3 c;layout(location=3)in float m;layout(location=4)in float r;
uniform mat4 VP,LVP;uniform float ergue,traco;out vec3 P,N,C;flat out float Mt,Rm;out vec4 Lp;
void main(){vec3 q=p;N=n;if(m>4.5&&m<5.5)q+=n*traco;else if(p.y>.03)q.y=p.y*mix(.02,1.,ergue);P=p;C=c;Mt=m;Rm=r;Lp=LVP*vec4(p+n*.018,1.);gl_Position=VP*vec4(q,1.);}`;
const FS = `#version 300 es
precision highp float;precision highp sampler2DShadow;
in vec3 P,N,C;flat in float Mt,Rm;in vec4 Lp;out vec4 o;
uniform float ergue,forca,escolhido,comMovel,noite,neutro;uniform vec3 sol,corSol,corCeu,corPlano,corMarca,olho;uniform vec4 mapa;uniform sampler2D base;uniform sampler2DShadow sombra;
float h(vec2 a){return fract(sin(dot(a,vec2(12.98,78.23)))*43758.5);}
float junta(float x,float l){float f=fwidth(x)+1e-5,d=abs(fract(x-.5)-.5);return (1.-smoothstep(l,l+f*1.5,d))*clamp(l*3./f,0.,1.);}
void main(){int m=int(Mt+.5);vec3 n=normalize(N);
 if(m==5){float a=.92*(1.-smoothstep(.0,.45,ergue));if(a<.01)discard;o=vec4(vec3(a),a);return;}
 vec3 b=C;
 if(m==1){float l=P.z/.14,i=floor(l),x=P.x/1.3+h(vec2(i,3.));b*=.88+.2*h(vec2(i,floor(x)))+.05*sin(P.x*9.+h(vec2(i,1.))*40.+sin(P.x*31.)*.6);b*=1.-.42*max(junta(l,.012),junta(x,.0016));}
 if(m==2){vec2 g=(P.xz-mapa.xy)/.6;b*=.97+.05*h(floor(g));b*=1.-.2*max(junta(g.x,.004),junta(g.y,.004));}
 if(m==3){float l=P.x/.12,i=floor(l);b*=.88+.2*h(vec2(i,7.));b*=1.-.5*junta(l,.03);}
 vec2 uv=(P.xz+(abs(n.y)<.5?n.xz*.09:vec2(0.))-mapa.xy)/mapa.zw;vec4 t=texture(base,uv);
 float baixo=1.-smoothstep(0.,1.1,P.y);
 float cant=1.-(abs(n.y)<.5?.12:.62)*t.r*mix(.35,1.,baixo)-(P.y<.03&&n.y>.5?.5*t.a*comMovel:0.);
 float d=max(dot(n,sol),0.),s=1.;
 if(d>0.&&forca>.001){vec3 q=Lp.xyz/Lp.w*.5+.5;if(q.x>0.&&q.x<1.&&q.y>0.&&q.y<1.&&q.z<1.){s=0.;vec2 e=1./vec2(textureSize(sombra,0));for(int i=-1;i<=1;i++)for(int j=-1;j<=1;j++)s+=texture(sombra,vec3(q.xy+vec2(i,j)*e*1.1,q.z-.0012));s/=9.;}}
 vec3 amb=corCeu*(.84+.16*n.y)*mix(1.,.8+.6*t.g,1.-neutro);
 vec3 lampada=vec3(1.,.72,.42)*noite*(.62+.2*n.y);
 vec3 l=(amb+lampada)*cant*(m==0&&abs(n.y)<.5?.9+.12*n.x*.6+.06*n.z:1.)+corSol*forca*d*s;
 vec3 v=b*l;if(m==4)v=mix(C*(.8+.5*corCeu),vec3(.16,.33,.38),noite);
 if(m==6){float a=.2*smoothstep(.2,1.,ergue);vec3 k=pow(mix(vec3(.7,.88,.9),vec3(1.,.82,.5),noite*.5),vec3(.4545));o=vec4(k*a,a);return;}
 v=v/(1.+max(v-.72,0.)*.9);
 vec3 pl=corPlano;if(m==4)pl=vec3(.86,.93,.92);if(m==1||m==2||m==3)pl*=1.;
 float e=smoothstep(0.,.7,ergue);v=mix(pl,v,e);
 if(Rm>-.5&&abs(Rm-escolhido)<.5)v=mix(v,corMarca*mix(.75,mix(1.,.6,noite)*(.75+.5*s*d),e),mix(.42,.5,e));
 o=vec4(pow(clamp(v,0.,1.),vec3(.4545)),1.);}`;
const VSS = `#version 300 es
layout(location=0)in vec3 p;uniform mat4 VP;void main(){gl_Position=VP*vec4(p,1.);}`;
const FSS = `#version 300 es
precision mediump float;void main(){}`;
const VSC = `#version 300 es
layout(location=0)in vec3 p;uniform mat4 VP;out vec3 P;void main(){P=p;gl_Position=VP*vec4(p,1.);}`;
const FSC = `#version 300 es
precision highp float;in vec3 P;out vec4 o;uniform sampler2D base;uniform vec4 mapa;uniform float ergue;void main(){float a=texture(base,(P.xz-mapa.xy)/mapa.zw).b;a=a*a*.42*ergue;o=vec4(vec3(.02,.12,.15)*a,a);}`;

/* ---------- pintor WebGL ---------- */
class Pintor {
  constructor(tela, P, d) {
    const gl = this.gl = tela.getContext('webgl2', { alpha: true, antialias: true, premultipliedAlpha: true }); if (!gl) throw Error('sem WebGL2');
    this.tela = tela; this.P = P;
    const prog = (v, f) => { const p = gl.createProgram(); for (const [t, s] of [[gl.VERTEX_SHADER, v], [gl.FRAGMENT_SHADER, f]]) { const h = gl.createShader(t); gl.shaderSource(h, s); gl.compileShader(h); if (!gl.getShaderParameter(h, gl.COMPILE_STATUS) && !gl.isContextLost()) throw Error(gl.getShaderInfoLog(h)); gl.attachShader(p, h); } gl.linkProgram(p); const u = {}; for (let i = 0, n = gl.getProgramParameter(p, gl.ACTIVE_UNIFORMS) || 0; i < n; i++) { const a = gl.getActiveUniform(p, i); u[a.name] = gl.getUniformLocation(p, a.name); } return { p, u }; };
    this.cena = prog(VS, FS); this.som = prog(VSS, FSS); this.chao = prog(VSC, FSC);
    const g = constroi(P, d); this.m = {};
    for (const k in g) { const a = g[k].dados, vao = gl.createVertexArray(); gl.bindVertexArray(vao); gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer()); gl.bufferData(gl.ARRAY_BUFFER, a, gl.STATIC_DRAW); [[3, 0], [3, 12], [3, 24], [1, 36], [1, 40]].forEach(([n, o], i) => { gl.enableVertexAttribArray(i); gl.vertexAttribPointer(i, n, gl.FLOAT, false, 44, o); }); this.m[k] = { vao, n: a.length / 11 }; }
    const b = this.b = assa(P, d), y = -.17, [X0, Z0, X1, Z1] = [b.ox, b.oy, b.ox + b.tx, b.oy + b.ty], vq = gl.createVertexArray(); gl.bindVertexArray(vq); gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer()); gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([X0, y, Z0, X1, y, Z0, X1, y, Z1, X0, y, Z0, X1, y, Z1, X0, y, Z1]), gl.STATIC_DRAW); gl.enableVertexAttribArray(0); gl.vertexAttribPointer(0, 3, gl.FLOAT, false, 0, 0); this.quad = vq;
    this.tb = gl.createTexture(); gl.bindTexture(gl.TEXTURE_2D, this.tb); gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, b.W, b.H, 0, gl.RGBA, gl.UNSIGNED_BYTE, b.px); for (const [k, v] of [[gl.TEXTURE_MIN_FILTER, gl.LINEAR], [gl.TEXTURE_MAG_FILTER, gl.LINEAR], [gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE], [gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE]]) gl.texParameteri(gl.TEXTURE_2D, k, v);
    const T = this.T = Math.min(2048, gl.getParameter(gl.MAX_TEXTURE_SIZE)); this.ts = gl.createTexture(); gl.bindTexture(gl.TEXTURE_2D, this.ts); gl.texImage2D(gl.TEXTURE_2D, 0, gl.DEPTH_COMPONENT24, T, T, 0, gl.DEPTH_COMPONENT, gl.UNSIGNED_INT, null);
    for (const [k, v] of [[gl.TEXTURE_MIN_FILTER, gl.LINEAR], [gl.TEXTURE_MAG_FILTER, gl.LINEAR], [gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE], [gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE], [gl.TEXTURE_COMPARE_MODE, gl.COMPARE_REF_TO_TEXTURE], [gl.TEXTURE_COMPARE_FUNC, gl.LEQUAL]]) gl.texParameteri(gl.TEXTURE_2D, k, v);
    this.fb = gl.createFramebuffer(); gl.bindFramebuffer(gl.FRAMEBUFFER, this.fb); gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.DEPTH_ATTACHMENT, gl.TEXTURE_2D, this.ts, 0); gl.drawBuffers([gl.NONE]); gl.readBuffer(gl.NONE); gl.bindFramebuffer(gl.FRAMEBUFFER, null);
    gl.enable(gl.DEPTH_TEST); gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA); gl.clearColor(0, 0, 0, 0);
  }
  desenha(nome) { const m = this.m[nome]; if (!m.n) return; this.gl.bindVertexArray(m.vao); this.gl.drawArrays(this.gl.TRIANGLES, 0, m.n); }
  luz(dir) { // câmera do sol, enquadrando o apartamento inteiro
    const [x0, z0, x1, z1] = this.P.lim, c = [(x0 + x1) / 2, 1.2, (z0 + z1) / 2], R = Math.hypot(x1 - x0, z1 - z0, 3) / 2 + .4, f = dir.map(v => -v), l = Math.hypot(f[2], f[0]) || 1, r = [-f[2] / l, 0, f[0] / l], u = [r[1] * f[2] - r[2] * f[1], r[2] * f[0] - r[0] * f[2], r[0] * f[1] - r[1] * f[0]], o = c.map((v, i) => v + dir[i] * R);
    return vezes(new Float32Array([1 / R, 0, 0, 0, 0, 1 / R, 0, 0, 0, 0, -1 / R, 0, 0, 0, -1, 1]), vista(r, u, f, o));
  }
  pinta(e) {
    const gl = this.gl; if (gl.isContextLost()) return;
    const LVP = this.luz(e.dir), chave = [...e.dir, e.moveis, e.neutro].join();
    if (chave !== this.chave) {
      this.chave = chave; gl.bindFramebuffer(gl.FRAMEBUFFER, this.fb); gl.viewport(0, 0, this.T, this.T); gl.clear(gl.DEPTH_BUFFER_BIT); gl.useProgram(this.som.p); gl.uniformMatrix4fv(this.som.u.VP, false, LVP); gl.enable(gl.POLYGON_OFFSET_FILL); gl.polygonOffset(1.5, 2);
      this.desenha(e.neutro ? 'M' : 'S'); if (e.moveis) this.desenha('F'); gl.disable(gl.POLYGON_OFFSET_FILL); gl.bindFramebuffer(gl.FRAMEBUFFER, null);
    }
    gl.viewport(0, 0, this.tela.width, this.tela.height); gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT);
    gl.activeTexture(gl.TEXTURE0); gl.bindTexture(gl.TEXTURE_2D, this.tb); gl.activeTexture(gl.TEXTURE1); gl.bindTexture(gl.TEXTURE_2D, this.ts);
    const mapa = [this.b.ox, this.b.oy, this.b.tx, this.b.ty];
    gl.enable(gl.BLEND); gl.depthMask(false); gl.useProgram(this.chao.p); gl.uniformMatrix4fv(this.chao.u.VP, false, e.VP); gl.uniform4fv(this.chao.u.mapa, mapa); gl.uniform1i(this.chao.u.base, 0); gl.uniform1f(this.chao.u.ergue, e.ergue); gl.bindVertexArray(this.quad); gl.drawArrays(gl.TRIANGLES, 0, 6); gl.depthMask(true); gl.disable(gl.BLEND);
    const u = this.cena.u; gl.useProgram(this.cena.p); gl.uniformMatrix4fv(u.VP, false, e.VP); gl.uniformMatrix4fv(u.LVP, false, LVP); gl.uniform1i(u.base, 0); gl.uniform1i(u.sombra, 1); gl.uniform4fv(u.mapa, mapa);
    for (const k of ['ergue', 'traco', 'forca', 'escolhido', 'noite']) gl.uniform1f(u[k], e[k]); gl.uniform1f(u.comMovel, e.moveis ? 1 : 0); gl.uniform1f(u.neutro, e.neutro ? 1 : 0);
    gl.uniform3fv(u.sol, e.dir); for (const k of ['corSol', 'corCeu', 'corPlano', 'corMarca']) gl.uniform3fv(u[k], e[k]);
    this.desenha('M'); if (e.moveis) this.desenha('F');
    gl.enable(gl.BLEND); gl.depthMask(false); this.desenha('L'); if (e.moveis) this.desenha('LF'); this.desenha('V'); if (e.moveis) this.desenha('VF'); gl.depthMask(true); gl.disable(gl.BLEND);
  }
  fim() { const x = this.gl.getExtension('WEBGL_lose_context'); if (x) x.loseContext(); }
}

/* Desenho reserva, para aparelhos sem WebGL. */
function planoSVG(P) {
  const [x0, y0, x1, y1] = P.lim, f = .5, pt = p => p.map(a => a.join()).join(' ');
  return `<svg class="pi-reserva" viewBox="${x0 - f} ${y0 - f} ${x1 - x0 + 2 * f} ${y1 - y0 + 2 * f}" aria-hidden="true">${P.comodos.map((c, i) => `<polygon data-c="${i}" points="${pt(c.contorno)}"/>`).join('')}${P.blocos.filter(b => b.y1 >= CORTE && b.y0 < CORTE && !b.oculto).map(b => `<line x1="${b.x - b.u[0] * b.hl}" y1="${b.z - b.u[1] * b.hl}" x2="${b.x + b.u[0] * b.hl}" y2="${b.z + b.u[1] * b.hl}" stroke-width="${b.ht * 2}"/>`).join('')}${P.comodos.map(c => `<text x="${c.centro[0]}" y="${c.centro[1]}">${esc(c.nome)}</text>`).join('')}</svg>`;
}

/* ---------- componente ---------- */
const IC = { esq: 'M4 9a8 8 0 1 1-1 5M4 3v6h6', dir: 'M20 9a8 8 0 1 0 1 5M20 3v6h-6', mais: 'M12 5v14M5 12h14', menos: 'M5 12h14', quadro: 'M4 9V4h5M20 9V4h-5M4 15v5h5M20 15v5h-5', antes: 'M15 5l-7 7 7 7', depois: 'M9 5l7 7-7 7', ajustes: 'M4 8h9M19 8h1M4 16h1M11 16h9M16 5.5v5M8 13.5v5', toca: 'M8 5.5v13l10.5-6.5z', para: 'M8.5 6v12M15.5 6v12' };
const ic = k => `<svg viewBox="0 0 24 24" aria-hidden="true"><path d="${IC[k]}"/></svg>`;
const vivos = new Map; let serie = 0;

function monta(el, d, op = {}) {
  desmonta(el);
  const cel = !!op.celular, id = 'pi' + (++serie), P = comTeto(prepara(d));
  const temNorte = typeof d.norte === 'number', calmo = matchMedia('(prefers-reduced-motion: reduce)'), fim = new AbortController, sinal = { signal: fim.signal };
  const totalMoveis = (d.moveis || []).length, agora = new Date().getMonth(), fonte = d.fonte;
  el.classList.add('pi'); const extra = [d.outra_tipologia && esc(d.outra_tipologia), SEM_MEDIDAS[d.sem_medidas]].filter(Boolean).join(' '); el.classList.toggle('pi-extra', !!extra); el.classList.toggle('pi-outra', !!d.outra_tipologia); if (op.toque === 'livre' || cel) el.classList.add('pi-livre'); el.classList.toggle('pi-cel', cel);
  const curto = [esc(d.outra_tipologia_curta || d.outra_tipologia || ''), CURTO[d.sem_medidas]].filter(Boolean).join(' ');
  /* Celular: uma tela só. O desenho ocupa tudo, e o painel de baixo troca de conteúdo em vez de empilhar. */
  const telaCel = () => `<div class="pi-palco">
    <canvas class="pi-tela" tabindex="0" role="application" aria-label="Planta interativa: ${esc(d.nome)}" aria-describedby="${id}-ajuda"></canvas>
    <svg class="pi-cotas" aria-hidden="true"></svg><div class="pi-nomes" aria-hidden="true"></div>
    <p class="pi-dica" aria-hidden="true">Arraste para girar. Dois dedos aproximam.</p>
    <div class="pi-modo" role="group" aria-label="Modo de ver"><button type="button" data-modo="0" aria-pressed="true">Planta</button><button type="button" data-modo="1" aria-pressed="false">Em 3D</button></div>
    ${temNorte ? '<div class="pi-norte" aria-hidden="true"><svg viewBox="0 0 48 48"><path d="M24 3l6 9H18z"/></svg><span>N</span></div>' : ''}
    <button type="button" class="pi-abre-ajustes" aria-expanded="false" aria-controls="${id}-aj" aria-label="Girar, aproximar${totalMoveis ? ' e móveis' : ''}">${ic('ajustes')}</button>
    <div class="pi-ajustes" id="${id}-aj" hidden><div class="pi-botoes" role="group" aria-label="Mover o modelo"><button type="button" data-faz="esq" aria-label="Girar para a esquerda">${ic('esq')}</button><button type="button" data-faz="dir" aria-label="Girar para a direita">${ic('dir')}</button><button type="button" data-faz="mais" aria-label="Aproximar">${ic('mais')}</button><button type="button" data-faz="menos" aria-label="Afastar">${ic('menos')}</button><button type="button" data-faz="quadro" aria-label="Ver o apartamento inteiro">${ic('quadro')}</button></div>${totalMoveis ? '<label class="pi-chave"><input type="checkbox" role="switch" checked><span>Móveis em escala</span></label>' : ''}</div></div>
  <div class="pi-painel"><div class="pi-abas" role="tablist" aria-label="Conteúdo do painel">${[['comodos', 'Cômodos'], ['luz', 'Luz'], ['sobre', 'Sobre']].map(([k, n], i) => `<button type="button" role="tab" id="${id}-a-${k}" aria-controls="${id}-p-${k}" data-aba="${k}" aria-selected="${!i}" tabindex="${i ? -1 : 0}">${n}</button>`).join('')}</div>
    <div class="pi-conteudo">
    <section role="tabpanel" id="${id}-p-comodos" aria-labelledby="${id}-a-comodos" data-painel="comodos"><div class="pi-ficha"><div class="pi-cartao" role="status"></div><div class="pi-passos"><button type="button" data-passa="-1" aria-label="Cômodo anterior">${ic('antes')}</button><button type="button" data-passa="1" aria-label="Próximo cômodo">${ic('depois')}</button></div></div>
      <div class="pi-fita" role="group" aria-label="Escolher cômodo">${P.comodos.map((c, i) => `<button type="button" data-c="${i}" aria-pressed="false">${esc(c.nome)}</button>`).join('')}</div></section>
    <section role="tabpanel" id="${id}-p-luz" aria-labelledby="${id}-a-luz" data-painel="luz" hidden tabindex="0">${temNorte ? `<div class="pi-hora"><div class="pi-linha"><button type="button" class="pi-toca" aria-label="Ver o dia passar">${ic('toca')}</button><label for="${id}-h" class="pi-oculto">Hora do dia</label><output for="${id}-h"></output><label for="${id}-m" class="pi-oculto">Mês</label><select id="${id}-m">${MESES.map((m, i) => `<option value="${i}"${i === (op.mes ?? agora) ? ' selected' : ''}>${m}</option>`).join('')}</select></div><input id="${id}-h" type="range" min="5.5" max="19.5" step=".25" value="${op.hora || 7.5}"><p><span class="pi-bate" aria-live="polite"></span>${d.norte_deduzido ? ' <b>Orientação deduzida pela rua.</b>' : ''}</p></div>` : '<p class="pi-neutra"><b>Luz neutra.</b> Não achamos informação segura sobre o lado para onde este apartamento está virado. Por isso a luz do modelo é neutra e não mostra onde o sol bate.</p>'}</section>
    <section role="tabpanel" id="${id}-p-sobre" aria-labelledby="${id}-a-sobre" data-painel="sobre" hidden tabindex="0"><p class="pi-aviso">${d.ficticio ? AVISO_TESTE : (fonte && fonte.portal ? AVISO.replace('divulgada pela construtora', 'publicada em um portal de imóveis') : AVISO) + (extra ? ` <b>${extra}</b>` : '')}</p>
      <div class="pi-avisos"><p>“Cerca de” indica medida aproximada, tirada do desenho, e não um número escrito na planta.${totalMoveis ? ' Os móveis são sugestão e não fazem parte do imóvel.' : ''}${temNorte ? ' A altura das janelas é aproximada, e isso muda um pouco até onde o sol entra.' : ''}</p>${temNorte && d.norte_origem && !d.ficticio ? `<p>Posição do sol: ${esc(d.norte_origem)}</p>` : ''}${d.observacao ? `<p>${esc(d.observacao)}</p>` : ''}${fonte && /^https?:/.test(fonte.url) ? `<p>Planta original: <a href="${esc(fonte.url)}" target="_blank" rel="noopener noreferrer">${esc(fonte.nome)}</a>${fonte.consultado_em ? `, consultada em ${esc(fonte.consultado_em.split('-').reverse().join('/'))}` : ''}.</p>` : ''}${temNorte ? `<p>${AVISO_SOL}</p>` : ''}</div>
      <div class="pi-lista"><h3>Todas as medidas</h3>${d.area_privativa ? `<p>Área privativa: ${num(d.area_privativa, d.area_privativa % 1 ? 2 : 0)} m²</p>` : ''}<ul>${P.comodos.map((c, i) => `<li><button type="button" data-c="${i}" aria-pressed="false"><b>${esc(c.nome)}</b><span>${c.txtMed ? c.txtMed + '<br>' : ''}${c.txtArea}${c.nota && d.comodos[i].nota ? `</span><small>${esc(c.nota)}</small>` : '</span>'}</button></li>`).join('')}</ul></div>
      <p id="${id}-ajuda" class="pi-ajuda">Arraste para girar. Aproxime com dois dedos ou com os botões. No teclado: setas giram, + e − aproximam, 0 mostra tudo.</p></section></div>
    <button type="button" class="pi-rodape" data-aba="sobre">${d.ficticio ? AVISO_TESTE : `Prévia: o imóvel pronto pode ser diferente.`} <u>Ler<i> aviso</i></u>${curto ? ` <b>${curto}</b>` : ''}</button></div>`;
  el.innerHTML = cel ? telaCel() : `<div class="pi-palco">
    <canvas class="pi-tela" tabindex="0" role="application" aria-label="Planta interativa: ${esc(d.nome)}" aria-describedby="${id}-ajuda"></canvas>
    <svg class="pi-cotas" aria-hidden="true"></svg><div class="pi-nomes" aria-hidden="true"></div>
    <div class="pi-modo" role="group" aria-label="Modo de ver"><button type="button" data-modo="0" aria-pressed="true">Planta</button><button type="button" data-modo="1" aria-pressed="false">Em 3D</button></div>
    ${temNorte ? '<div class="pi-norte" aria-hidden="true"><svg viewBox="0 0 48 48"><path d="M24 3l6 9H18z"/></svg><span>N</span></div>' : ''}
    <div class="pi-botoes" role="group" aria-label="Mover o modelo"><button type="button" data-faz="esq" aria-label="Girar para a esquerda">${ic('esq')}</button><button type="button" data-faz="dir" aria-label="Girar para a direita">${ic('dir')}</button><button type="button" data-faz="mais" aria-label="Aproximar">${ic('mais')}</button><button type="button" data-faz="menos" aria-label="Afastar">${ic('menos')}</button><button type="button" data-faz="quadro" aria-label="Ver o apartamento inteiro">${ic('quadro')}</button></div></div>
  <p class="pi-aviso${extra ? ' pi-longo' : ''}">${d.ficticio ? AVISO_TESTE : (fonte && fonte.portal ? AVISO.replace('divulgada pela construtora', 'publicada em um portal de imóveis') : AVISO) + (extra ? ` <b>${extra}</b>` : '')}</p>
  <div class="pi-cartao" role="status"></div>
  <div class="pi-lado"><div class="pi-controles">
    ${temNorte ? `<div class="pi-hora"><div class="pi-linha"><label for="${id}-h">Luz do dia</label><output for="${id}-h"></output></div><input id="${id}-h" type="range" min="5.5" max="19.5" step=".25" value="${op.hora || 7.5}"><div class="pi-linha"><label for="${id}-m">Mês</label><select id="${id}-m">${MESES.map((m, i) => `<option value="${i}"${i === (op.mes ?? agora) ? ' selected' : ''}>${m}</option>`).join('')}</select></div><p class="pi-bate" aria-live="polite"></p>${d.norte_deduzido ? '<p class="pi-nota"><b>Orientação deduzida pela rua.</b></p>' : ''}<p class="pi-nota">${AVISO_SOL}</p></div>` : '<p class="pi-nota">Não achamos informação segura sobre o lado para onde este apartamento está virado. Por isso a luz do modelo é neutra e não mostra onde o sol bate.</p>'}
    ${totalMoveis ? `<label class="pi-chave"><input type="checkbox" role="switch" checked><span>Móveis em escala</span></label>` : ''}</div>
    <div class="pi-lista"><h3>Cômodos</h3>${d.area_privativa ? `<p>Área privativa: ${num(d.area_privativa, d.area_privativa % 1 ? 2 : 0)} m²</p>` : ''}<ul>${P.comodos.map((c, i) => `<li><button type="button" data-c="${i}" aria-pressed="false"><b>${esc(c.nome)}</b><span>${c.txtMed ? c.txtMed + '<br>' : ''}${c.txtArea}${c.nota && d.comodos[i].nota ? `</span><small>${esc(c.nota)}</small>` : '</span>'}</button></li>`).join('')}</ul></div>
    <div class="pi-avisos"><p>“Cerca de” indica medida aproximada, tirada do desenho, e não um número escrito na planta.${totalMoveis ? ' Os móveis são sugestão e não fazem parte do imóvel.' : ''}${temNorte ? ' A altura das janelas é aproximada, e isso muda um pouco até onde o sol entra.' : ''}</p>${temNorte && d.norte_origem && !d.ficticio ? `<p>Posição do sol: ${esc(d.norte_origem)}</p>` : ''}${d.observacao ? `<p>${esc(d.observacao)}</p>` : ''}${fonte && /^https?:/.test(fonte.url) ? `<p>Planta original: <a href="${esc(fonte.url)}" target="_blank" rel="noopener noreferrer">${esc(fonte.nome)}</a>${fonte.consultado_em ? `, consultada em ${esc(fonte.consultado_em.split('-').reverse().join('/'))}` : ''}.</p>` : ''}
    <p id="${id}-ajuda" class="pi-ajuda">Arraste para girar. Aproxime com dois dedos ou com os botões. No teclado: setas giram, + e − aproximam, 0 mostra tudo.</p></div></div>`;
  const $ = s => el.querySelector(s), $$ = s => [...el.querySelectorAll(s)], palco = $('.pi-palco'), tela = $('.pi-tela'), cotas = $('.pi-cotas'), nomes = $('.pi-nomes'), cartao = $('.pi-cartao');
  const convite = cel ? `<b>Toque num cômodo</b><span>${d.area_privativa ? `Área privativa: ${num(d.area_privativa, d.area_privativa % 1 ? 2 : 0)} m².` : 'As medidas aparecem aqui.'}</span>` : CONVITE;
  cartao.innerHTML = convite; nomes.innerHTML = P.comodos.map(c => `<span>${esc(c.curto || c.nome)}</span>`).join(''); const rot = [...nomes.children];

  let subiu = 0, sobe = 0, sobeDe = { v: 0, t: 0 }, folga = { l: 35, r: 35, t: 75, b: 75 }, estreito = false; // espaço do palco ocupado por botões, em px
  const [x0, z0, x1, z1] = P.lim, C = [(x0 + x1) / 2, .4, (z0 + z1) / 2], FOV = Math.tan(13 * GR);
  let W = 1, H = 1, base = 0, girou = false, suja = 0, morto = false, pintor = null, VP = null, escolhido = -1, modo = 0, anim = null, luzAnim = null;
  const cam = { yaw: 0, pitch: PI / 2, zoom: 1, ax: C[0], az: C[2], ergue: 0 }, luz = { hora: temNorte ? +(op.hora || 7.5) : 10, mes: op.mes ?? agora, moveis: totalMoveis > 0 };
  const eixos = (yaw = cam.yaw, pitch = cam.pitch) => { const s = Math.sin(yaw), c = Math.cos(yaw), sp = Math.sin(pitch), cp = Math.cos(pitch), r = [c, 0, -s], f = [-cp * s, -sp, -cp * c]; return { r, f, u: [r[1] * f[2] - r[2] * f[1], r[2] * f[0] - r[0] * f[2], r[0] * f[1] - r[1] * f[0]] }; };
  const enquadra = (yaw, pitch) => { // distância e deslocamento para o apartamento ocupar o centro do palco
    const { r, u, f } = eixos(yaw, pitch), fb = folga.b + subiu, mx = 1 - (folga.l + folga.r) / W, my = Math.max(.12, 1 - (folga.t + fb) / H); let D = 24, s;
    for (let k = 0; k < 6; k++) { s = [9, -9, 9, -9]; for (const x of [x0 - .1, x1 + .1]) for (const z of [z0 - .1, z1 + .1]) for (const y of [0, CORTE * cam.ergue]) { const v = [x - C[0], y - C[1], z - C[2]], p = D + ponto(v, f), a = ponto(v, r) / p / (FOV * W / H), b = ponto(v, u) / p / FOV; s = [Math.min(s[0], a), Math.max(s[1], a), Math.min(s[2], b), Math.max(s[3], b)]; } D *= Math.max((s[1] - s[0]) / 2 / mx, (s[3] - s[2]) / 2 / my); }
    return { D, sx: (s[0] + s[1]) / 2, sy: (s[2] + s[3]) / 2, lx: -(folga.l - folga.r) / W, ly: -(fb - folga.t) / H };
  };
  const pede = () => { if (!suja && !morto) suja = requestAnimationFrame(quadro); };
  function projeta(x, y, z) { const m = VP, w = m[3] * x + m[7] * y + m[11] * z + m[15]; return [(m[0] * x + m[4] * y + m[8] * z + m[12]) / w * W / 2 + W / 2, H / 2 - (m[1] * x + m[5] * y + m[9] * z + m[13]) / w * H / 2]; }
  function noChao(px, py) { const { r, u, f } = eixos(), a = (px / W * 2 - 1 + cam.sx) * FOV * W / H, b = (1 - py / H * 2 + cam.sy) * FOV, v = f.map((k, i) => k + r[i] * a + u[i] * b), o = cam.olho, t = -o[1] / v[1]; return [o[0] + v[0] * t, o[2] + v[2] * t]; }

  function estadoLuz(hora = luz.hora) {
    if (!temNorte) return { dir: [-.45, .78, .43], forca: 1.05, corSol: [1, .96, .9], corCeu: [.72, .73, .74], noite: 0, neutro: true, dia: 1 };
    const s = sol(luz.mes, hora), g = s.alt / GR, q = lim((g + 1) / 9, 0, 1), dia = lim((g + 8) / 16, 0, 1), quente = lim(1 - g / 32, 0, 1), noite = lim((3 - g) / 9, 0, 1), dir = dirSol({ az: s.az, alt: Math.max(s.alt, .02) }, d.norte);
    return { dir, forca: q * mix(2, 1.8, quente), corSol: [1, mix(.94, .66, quente), mix(.84, .36, quente)], corCeu: [mix(.1, .93, dia), mix(.14, .92, dia), mix(.2, .9, dia)], noite, neutro: false, dia, quente };
  }
  let contou = 0, tocando = 0, ceu = [166, 176, 188], diaDe = -1, faixa = '';
  function topo() { // título sobre o céu: letra clara no escuro, escura no claro
    if (!op.cabecalho) return; const c = cam.ergue > .5 ? ceu : [74, 80, 88], L = ponto([.2126, .7152, .0722], c.map(v => Math.pow(v / 255, 2.2))), claro = L < .3, k = claro && L > .1 ? m2(c, [38, 42, 47], .45) : c, t = k.map(Math.round).join();
    if (t !== faixa) { faixa = t; op.cabecalho.style.setProperty('--pi-faixa', t); op.cabecalho.classList.toggle('no-escuro', claro); }
  }
  function aplicaLuz() {
    const e = cam.luz = estadoLuz(), m = (a, b, t) => `rgb(${a.map((v, i) => Math.round(mix(v, b[i], t)))})`, dourado = e => temNorte ? e.quente * lim(e.dia * 1.6, 0, 1) : 0, dour = dourado(e), alto = e => m2(m2([42, 47, 54], [190, 199, 210], e.dia), [166, 176, 188], dourado(e));
    ceu = alto(e); topo();
    if (cel && temNorte && diaDe !== luz.mes) { diaDe = luz.mes; el.style.setProperty('--pi-dia', [...Array(15)].map((_, i) => { const e = estadoLuz(5.5 + i); return m(alto(e), [247, 196, 120], dourado(e) * .8); }).join()); } // o trilho da hora mostra o céu daquele mês
    palco.style.setProperty('--pi-ceu', m(m2([42, 47, 54], [190, 199, 210], e.dia), [166, 176, 188], dour)); palco.style.setProperty('--pi-ceu2', m(m2([70, 77, 86], [231, 240, 236], e.dia), [247, 213, 164], dour));
    if (!temNorte) return;
    const hq = Math.round(luz.hora * 4) / 4, h = Math.floor(hq), mi = Math.round((hq - h) * 60), t = `${h}h${mi ? String(mi).padStart(2, '0') : ''}`; $('.pi-hora output').textContent = t; $('.pi-hora input').setAttribute('aria-valuetext', t);
    const conta = () => { const alto = sol(luz.mes, luz.hora).alt, bc = banhados(P, P.blocos, e.dir), b = cel ? bc.map(c => c.curto || c.nome).filter((n, i, a) => a.indexOf(n) === i) : bc.map(c => c.nome); inst.sol = bc.map(c => c.nome); $('.pi-bate').textContent = alto < -.0145 ? (luz.hora < 12 ? 'O sol ainda não nasceu.' : 'O sol já se pôs.') : alto < .035 ? 'O sol está rente ao horizonte.' : b.length ? `Sol direto: ${b.length > 1 ? b.slice(0, -1).join(', ') + ' e ' : ''}${b[b.length - 1]}.` : 'Sem sol direto dentro do apartamento.'; };
    clearTimeout(luzAnim); if (tocando && performance.now() - contou > 300) { conta(); contou = performance.now(); } else luzAnim = setTimeout(conta, 160);
  }
  function m2(a, b, t) { return a.map((v, i) => mix(v, b[i], t)); }

  function quadro(agora) {
    suja = 0; if (morto) return;
    if (anim) { const k = anim.dur ? lim((agora - anim.t0) / anim.dur, 0, 1) : 1, s = suave(k); for (const n in anim.para) cam[n] = mix(anim.de[n], anim.para[n], s); if (k < 1) pede(); else anim = null; }
    if (subiu !== sobe) { const k = calmo.matches ? 1 : lim((agora - sobeDe.t) / 420, 0, 1); subiu = k < 1 ? mix(sobeDe.v, sobe, 1 - (1 - k) ** 3) : sobe; if (k < 1) pede(); } // painel mais alto: o desenho sobe junto
    const { r, u, f } = eixos(), q = enquadra(cam.yaw, cam.pitch), D = q.D / cam.zoom, alvo = [cam.ax, C[1], cam.az]; cam.olho = alvo.map((v, i) => v - f[i] * D);
    const kz = cel ? 1 : cam.zoom; cam.sx = q.sx / cam.zoom + q.lx / kz; cam.sy = q.sy / cam.zoom + q.ly / kz; // no celular o centro é sempre o da área livre
    const n = Math.max(.2, D - 14), l = D + 16, a = W / H, pr = new Float32Array([1 / (FOV * a), 0, 0, 0, 0, 1 / FOV, 0, 0, cam.sx, cam.sy, -(l + n) / (l - n), -1, 0, 0, -2 * l * n / (l - n), 0]);
    VP = vezes(pr, vista(r, u, f, cam.olho)); cam.D = D; const mpp = 2 * FOV * D / H;
    palco.style.setProperty('--pi-e', cam.ergue.toFixed(3)); palco.classList.toggle('pi-em3d', cam.ergue > .5); topo();
    if (pintor) pintor.pinta({ VP, ergue: cam.ergue, traco: mpp * .62, escolhido, moveis: luz.moveis, corPlano: lin('#3a424c'), corMarca: COR.sol, ...cam.luz });
    rotulos(); const ns = $('.pi-norte svg'); if (ns) ns.style.rotate = `${d.norte + cam.yaw / GR}deg`;
  }
  function rotulos() { // em tela estreita, só o nome do cômodo tocado; os outros aparecem ao ampliar
    const pr = palco.getBoundingClientRect(), caixas = $$(cel ? '.pi-modo,.pi-abre-ajustes,.pi-ajustes:not([hidden]),.pi-norte' : '.pi-modo,.pi-botoes,.pi-norte,.pi-cartao').map(e => { const r = e.getBoundingClientRect(); return [r.left - pr.left, r.top - pr.top, r.right - pr.left, r.bottom - pr.top]; }), y = .02 + cam.ergue * .25, ordem = P.comodos.map((c, i) => i).sort((a, b) => (b === escolhido) - (a === escolhido) || P.comodos[b].A - P.comodos[a].A);
    for (const i of ordem) { const c = P.comodos[i], e = rot[i], w = e._w || (e._w = e.offsetWidth), h = 24, fixo = estreito && i === escolhido, p = projeta(c.centro[0], y, c.centro[1]); if (fixo && cam.zoom < 1.3) { p[0] = lim(p[0], w / 2 + 6, W - w / 2 - 6); p[1] = lim(p[1], folga.t + 8, H - folga.b - 8); } const q = [p[0] - w / 2 - 3, p[1] - h / 2, p[0] + w / 2 + 3, p[1] + h / 2]; const some = !(fixo && cam.zoom < 1.3) && (q[0] < 4 || q[2] > W - 4 || q[1] < 4 || q[3] > H - 4 || (cel && q[1] < folga.t) || caixas.some(b => q[0] < b[2] && q[2] > b[0] && q[1] < b[3] && q[3] > b[1]) || (estreito && i !== escolhido && cam.zoom < 1.3)); if (!some) caixas.push(q); e.classList.toggle('some', some); e.classList.toggle('on', i === escolhido); e.style.transform = `translate(${p[0].toFixed(1)}px,${p[1].toFixed(1)}px) translate(-50%,-50%)`; }
    const c = P.comodos[escolhido], marcas = []; let s = '';
    if (c && c.med && c.reto) { // cotas do cômodo escolhido, nos lados voltados para quem olha
      const [a, b, x, z] = c.b, yy = .03, o = cam.olho, m = .16, zz = o[2] > (b + z) / 2 ? z - m : b + m, xx = o[0] > (a + x) / 2 ? x - m : a + m;
      const linha = (p, q, v) => { const l = Math.hypot(q[0] - p[0], q[1] - p[1]); if (l < 34) return; const n = [-(q[1] - p[1]) / l * 5, (q[0] - p[0]) / l * 5], t = (c.mEsc ? '' : '≈ ') + num(v) + ' m'; let g = Math.atan2(q[1] - p[1], q[0] - p[0]) / GR; if (g > 90) g -= 180; if (g < -90) g += 180; const mx = (p[0] + q[0]) / 2, my = (p[1] + q[1]) / 2; s += `<path d="M${p}L${q}M${p[0] - n[0]} ${p[1] - n[1]}L${p[0] + n[0]} ${p[1] + n[1]}M${q[0] - n[0]} ${q[1] - n[1]}L${q[0] + n[0]} ${q[1] + n[1]}"/>`; if (l > 62) { const r = g * GR, a = t.length * 3.9 + 3; marcas.push([mx, my, Math.abs(Math.cos(r)) * a + Math.abs(Math.sin(r)) * 10, Math.abs(Math.sin(r)) * a + Math.abs(Math.cos(r)) * 10]); s += `<g transform="translate(${mx} ${my}) rotate(${g})"><rect x="${-t.length * 3.9 - 3}" y="-10" width="${t.length * 7.8 + 6}" height="20" rx="3"/><text y="5">${t}</text></g>`; } };
      linha(projeta(a + .03, yy, zz), projeta(x - .03, yy, zz), c.med[0]); linha(projeta(xx, yy, b + .03), projeta(xx, yy, z - .03), c.med[1]);
    }
    cotas.innerHTML = s;
    if (cel && marcas.length) { // no celular, o nome sai de cima da medida
      const e = rot[escolhido], m = e.style.transform.match(/-?[\d.]+/g).map(Number), w = e._w / 2 + 3, livre = y => !marcas.some(b => m[0] - w < b[0] + b[2] && m[0] + w > b[0] - b[2] && y - 13 < b[1] + b[3] && y + 13 > b[1] - b[3]), y = [0, -28, 28, -50, 50, -72].map(k => m[1] + k).find(y => y > folga.t + 8 && y < H - folga.b && livre(y));
      if (y != null) e.style.transform = `translate(${m[0]}px,${y}px) translate(-50%,-50%)`;
    }
  }
  function vai(para, dur = 1100) { anim = { de: { ...cam }, para, t0: performance.now(), dur: calmo.matches ? 0 : dur }; pede(); }
  const perto = y => base + Math.round((y - base) / (2 * PI)) * 2 * PI;
  const inteiro = () => ({ zoom: 1, ax: C[0], az: C[2] });
  const foco = () => { const c = cel && P.comodos[escolhido]; if (!c) return inteiro(); const b = c.b, z = lim(.62 / Math.max((b[2] - b[0]) / (x1 - x0), (b[3] - b[1]) / (z1 - z0)), 1, 1.9), t = lim((z - 1) / .5, 0, 1); return { zoom: z, ax: mix(C[0], (b[0] + b[2]) / 2, t), az: mix(C[2], (b[1] + b[3]) / 2, t) }; }; // no celular a câmera chega perto do cômodo
  const alturaCel = () => (escolhido < 0 ? 52 : 64) * GR; // de perto, mais de cima, para a parede não esconder o piso
  function mostra(m, pula, cam2 = foco(), dur = 1500) { modo = m; $$('.pi-modo button').forEach(b => b.setAttribute('aria-pressed', String(+b.dataset.modo === m))); vai(m ? { ergue: 1, pitch: cel ? alturaCel() : 50 * GR, yaw: perto(cam.yaw) + (estreito ? .3 : .5), ...cam2 } : { ergue: 0, pitch: PI / 2, yaw: perto(cam.yaw), ...cam2 }, pula ? 0 : dur); girou = false; }
  function escolhe(i, foca) {
    escolhido = i === escolhido ? -1 : i; const c = P.comodos[escolhido];
    $$('.pi-lista button,.pi-fita button').forEach(b => b.setAttribute('aria-pressed', String(+b.dataset.c === escolhido))); $$('.pi-reserva polygon').forEach(p => p.classList.toggle('on', +p.dataset.c === escolhido));
    cartao.innerHTML = c ? cel ? `<b>${esc(c.nome)}</b><span>${[c.txtMed, c.txtArea].filter(Boolean).map(t => `<i>${t}</i>`).join(' ')}</span>${d.comodos[escolhido].nota ? `<small>${esc(c.nota)}</small>` : ''}` : `<b>${esc(c.nome)}</b><span>${[c.txtMed, c.txtArea].filter(Boolean).join('<br>')}</span><small>${esc(c.nota)}</small>` : convite; pede();
    if (cel) {
      if (c) { aba('comodos'); const b = $(`.pi-fita [data-c="${escolhido}"]`), f = b.parentNode; f.scrollTo({ left: b.offsetLeft - (f.clientWidth - b.offsetWidth) / 2, behavior: calmo.matches ? 'auto' : 'smooth' }); }
      cartao.scrollTop = 0; semDica(); el.style.setProperty('--pi-mais', '0px'); el.style.setProperty('--pi-mais', Math.min(120, Math.max(0, cartao.scrollHeight - cartao.clientHeight)) + 'px'); medePainel(); /* observação longa: o painel cresce em vez de cortar o texto */ vai({ ...(anim ? anim.para : {}), ...foco(), ...(modo && !girou ? { pitch: alturaCel() } : {}) }, 800);
    }
    if (c && op.aoEscolher) op.aoEscolher(c.id, c);
  }
  const gira = (a, p = 0) => { girou = true; const y = (anim && anim.para.yaw != null ? anim.para.yaw : cam.yaw) + a; vai({ ...(anim ? anim.para : {}), yaw: y, ...(p ? { pitch: lim(cam.pitch + p, 22 * GR, PI / 2) } : {}) }, 350); };
  const aproxima = k => vai({ ...(anim ? anim.para : {}), zoom: lim((anim && anim.para.zoom || cam.zoom) * k, 1, 5), ...(cam.zoom * k <= 1 ? { ax: C[0], az: C[2] } : {}) }, 300);
  const prende = () => { const s = cam.zoom > 1.01; cam.ax = s ? lim(cam.ax, x0, x1) : C[0]; cam.az = s ? lim(cam.az, z0, z1) : C[2]; };
  const desliza = (dx, dy) => { const { r, u } = eixos(), k = 2 * FOV * cam.D / H, l = Math.hypot(u[0], u[2]) || 1, sp = Math.max(.35, Math.sin(cam.pitch)); cam.ax -= r[0] * dx * k - u[0] / l * dy * k / sp; cam.az -= r[2] * dx * k - u[2] / l * dy * k / sp; prende(); };

  /* painel do celular */
  let abrindo = 0;
  const semDica = () => { const e = $('.pi-dica'); if (e) e.classList.add('foi'); };
  const mudaHora = h => { luz.hora = h; $('.pi-hora input').value = h; aplicaLuz(); pede(); };
  function paraDia() { if (!tocando) return; cancelAnimationFrame(tocando); tocando = 0; mudaHora(Math.round(luz.hora * 4) / 4); const b = $('.pi-toca'); if (b) { $('.pi-bate').setAttribute('aria-live', 'polite'); b.innerHTML = ic('toca'); b.setAttribute('aria-label', 'Ver o dia passar'); } }
  function tocaDia() { // o sol percorre o dia uma vez
    if (tocando) return paraDia(); const de = luz.hora > 17.25 ? 5.5 : luz.hora, t0 = performance.now(), b = $('.pi-toca'); $('.pi-bate').setAttribute('aria-live', 'off'); b.innerHTML = ic('para'); b.setAttribute('aria-label', 'Parar');
    const anda = t => { const h = de + Math.max(0, t - t0) / 800; if (h >= 18.5) { mudaHora(18.5); return paraDia(); } mudaHora(h); tocando = requestAnimationFrame(anda); }; tocando = requestAnimationFrame(anda);
  }
  function aba(k) {
    if (!cel) return; const era = $('[role=tab][aria-selected=true]').dataset.aba; if (era === k) return;
    $$('[role=tab]').forEach(b => { const s = b.dataset.aba === k; b.setAttribute('aria-selected', String(s)); b.tabIndex = s ? 0 : -1; }); $$('[data-painel]').forEach(p => { p.hidden = p.dataset.painel !== k; p.scrollTop = 0; });
    el.style.setProperty('--pi-mais', '0px'); el.classList.toggle('pi-alto', k === 'sobre'); el.classList.toggle('pi-naluz', k === 'luz'); if (k !== 'luz') paraDia(); if (k !== 'comodos') semDica(); ajustes(false); medePainel();
    if (k === 'luz' && pintor) { if (escolhido >= 0) escolhe(escolhido); if (temNorte && !modo) mostra(1); else vai({ ...(anim ? anim.para : {}), ...inteiro() }, 600); }
  }
  const tapado = () => $('.pi-painel').offsetLeft >= palco.offsetWidth ? 0 : Math.max(0, palco.offsetTop + palco.offsetHeight - $('.pi-painel').offsetTop); // quanto o painel aberto cobre do desenho
  function medePainel() { sobeDe = { v: subiu, t: performance.now() }; sobe = tapado(); folga.b = sobe && el.classList.contains('pi-alto') ? 14 : 66; if (!sobe && !cam.D) subiu = 0; pede(); }
  function ajustes(abre) { const b = $('.pi-abre-ajustes'), c = $('.pi-ajustes'); c.hidden = !abre; b.setAttribute('aria-expanded', String(abre)); pede(); }
  if (cel) {
    el.addEventListener('click', e => { const b = e.target.closest('button'); if (!b) return; if (b.dataset.aba) { aba(b.dataset.aba); if (b.classList.contains('pi-rodape')) { const p = $('[data-painel=sobre]'); p.scrollTop = 0; p.focus({ preventScroll: true }); } } else if (b.dataset.passa) { const n = P.comodos.length; escolhe(escolhido < 0 ? (b.dataset.passa > 0 ? 0 : n - 1) : (escolhido + +b.dataset.passa + n) % n); } else if (b.classList.contains('pi-toca')) tocaDia(); else if (b.classList.contains('pi-abre-ajustes')) ajustes($('.pi-ajustes').hidden); }, sinal);
    $('.pi-abas').addEventListener('keydown', e => { const t = $$('[role=tab]').filter(b => b.offsetParent), i = t.indexOf(document.activeElement), k = { ArrowRight: i + 1, ArrowLeft: i - 1, Home: 0, End: t.length - 1 }[e.key]; if (k == null) return; e.preventDefault(); const b = t[(k + t.length) % t.length]; aba(b.dataset.aba); b.focus(); }, sinal);
    $('.pi-ajustes').addEventListener('keydown', e => { if (e.key === 'Escape') { e.preventDefault(); e.stopPropagation(); ajustes(false); $('.pi-abre-ajustes').focus(); } }, sinal);
    tela.addEventListener('pointerdown', () => { semDica(); ajustes(false); }, sinal);
  }

  /* gestos */
  let nasce = 0; const dedos = new Map; let toque = null, ativo = false;
  const par = () => { const [a, b] = [...dedos.values()]; return { x: (a[0] + b[0]) / 2, y: (a[1] + b[1]) / 2, d: Math.hypot(a[0] - b[0], a[1] - b[1]), g: Math.atan2(b[1] - a[1], b[0] - a[0]) }; };
  tela.addEventListener('pointerdown', e => { try { tela.setPointerCapture(e.pointerId); } catch (_) {} ativo = true; dedos.set(e.pointerId, [e.clientX, e.clientY]); toque = dedos.size === 1 ? { x: e.clientX, y: e.clientY, andou: 0, pan: e.button === 2 || e.shiftKey } : { ...par(), andou: 99, dois: true }; }, sinal);
  tela.addEventListener('pointermove', e => {
    const a = dedos.get(e.pointerId); if (!a || !toque) return; const dx = e.clientX - a[0], dy = e.clientY - a[1]; dedos.set(e.pointerId, [e.clientX, e.clientY]);
    if (dedos.size === 2) { const n = par(); let g = n.g - toque.g; g = Math.atan2(Math.sin(g), Math.cos(g)); anim = null; cam.zoom = lim(cam.zoom * n.d / (toque.d || 1), 1, 5); cam.yaw += g; desliza(n.x - toque.x, n.y - toque.y); toque = { ...toque, ...n }; girou = true; return pede(); }
    toque.andou += Math.abs(dx) + Math.abs(dy); if (toque.andou < 6) return; anim = null; tela.classList.add('pega');
    if (toque.pan) desliza(dx, dy); else { cam.yaw -= dx * .0075; if (modo) cam.pitch = lim(cam.pitch + dy * .005, 22 * GR, PI / 2); girou = true; } pede();
  }, sinal);
  const solta = e => { const era = dedos.delete(e.pointerId); if (!dedos.size) tela.classList.remove('pega'); if (era && toque && !toque.dois && toque.andou < 6 && e.type === 'pointerup') { const r = tela.getBoundingClientRect(), p = noChao((e.clientX - r.left) * W / r.width, (e.clientY - r.top) * H / r.height), i = comodoEm(P, p[0], p[1]); if (i >= 0) escolhe(i); else if (escolhido >= 0) escolhe(escolhido); } if (dedos.size === 1) { const q = [...dedos.values()][0]; toque = { x: q[0], y: q[1], andou: 99 }; } else if (!dedos.size) toque = null; };
  for (const t of ['pointerup', 'pointercancel']) tela.addEventListener(t, solta, sinal);
  tela.addEventListener('pointerleave', () => { if (!dedos.size) ativo = false; }, sinal);
  tela.addEventListener('contextmenu', e => e.preventDefault(), sinal);
  tela.addEventListener('wheel', e => { if (!ativo && !e.ctrlKey) return; const z = lim(cam.zoom * Math.exp(-e.deltaY * (e.ctrlKey ? .01 : .0014)), 1, 5); if (z === cam.zoom && !e.ctrlKey) return; e.preventDefault(); anim = null; cam.zoom = z; prende(); pede(); }, { passive: false, signal: fim.signal });
  tela.addEventListener('keydown', e => { if (e.ctrlKey || e.metaKey || e.altKey) return; const f = { ArrowLeft: () => gira(-.26), ArrowRight: () => gira(.26), ArrowUp: () => modo && gira(0, .16), ArrowDown: () => modo && gira(0, -.16), '+': () => aproxima(1.25), '=': () => aproxima(1.25), '-': () => aproxima(.8), 0: () => mostra(modo, false, inteiro()) }[e.key]; if (f) { e.preventDefault(); f(); } else if (e.key === 'Escape' && escolhido >= 0) { e.preventDefault(); e.stopPropagation(); escolhe(escolhido); } }, sinal);
  el.addEventListener('click', e => { const b = e.target.closest('button,polygon'); if (!b) return; if (b.dataset.modo) mostra(+b.dataset.modo); else if (b.dataset.c) escolhe(+b.dataset.c); else if (b.dataset.faz) ({ esq: () => gira(-PI / 6), dir: () => gira(PI / 6), mais: () => aproxima(1.35), menos: () => aproxima(1 / 1.35), quadro: () => mostra(modo, false, inteiro()) })[b.dataset.faz](); }, sinal);
  if (temNorte) { $('.pi-hora input').addEventListener('input', e => { paraDia(); clearTimeout(abrindo); cancelAnimationFrame(nasce); luz.hora = +e.target.value; aplicaLuz(); if (!modo) mostra(1); pede(); }, sinal); $('.pi-hora select').addEventListener('change', e => { luz.mes = +e.target.value; aplicaLuz(); if (!modo) mostra(1); pede(); }, sinal); }
  const chave = $('.pi-chave input'); if (chave) chave.addEventListener('change', () => { luz.moveis = chave.checked; pede(); }, sinal);

  /* tamanho */
  function mede() { const r = palco.getBoundingClientRect(), w = Math.round(palco.clientWidth || r.width), h = Math.round(palco.clientHeight || r.height); if (!w || !h) return; const k = Math.min(2, devicePixelRatio || 1); W = w; H = h; if (tela.width !== Math.round(w * k) || tela.height !== Math.round(h * k)) { tela.width = Math.round(w * k); tela.height = Math.round(h * k); } cotas.setAttribute('viewBox', `0 0 ${w} ${h}`); rot.forEach(e => e._w = 0);
    estreito = w < 480;
    if (cel) { const cab = op.cabecalho ? op.cabecalho.getBoundingClientRect().bottom - r.top - 4 : 8; folga = { l: 14, r: 14, t: Math.max(8, cab), b: el.classList.contains('pi-alto') && tapado() ? 14 : 66 }; sobe = subiu = tapado(); }
    else if (estreito) { const q = $('.pi-modo').getBoundingClientRect(), g = $('.pi-botoes').getBoundingClientRect(); folga = { l: 8, r: 8, t: q.bottom - r.top + 6, b: r.bottom - g.top + 6 }; } else { const l = Math.min(70, w * .13) / 2; folga = { l, r: l, t: 75, b: 75 }; }
    const lw = estreito || cel ? w - folga.l - folga.r : w, lh = estreito || cel ? h - folga.t - folga.b : h, nb = (lh > lw * 1.02) !== (z1 - z0 > x1 - x0) && Math.max(lh / lw, lw / lh) > 1.02 ? PI / 2 : 0; if (nb !== base) { if (!girou) { cam.yaw += nb - base; if (anim && anim.para.yaw != null) { anim.para.yaw += nb - base; anim.de.yaw += nb - base; } } base = nb; }
    if (suja) cancelAnimationFrame(suja); suja = 0; quadro(performance.now()); }
  const ro = new ResizeObserver(mede);
  const inst = { modo: m => mostra(m === '3d' || m === 1 ? 1 : 0), escolhe: c => { const i = P.comodos.findIndex(x => x.id === c); if (i >= 0 && i !== escolhido) escolhe(i); }, desmonta: () => desmonta(el), problemas: P.problemas, cam, sol: [],
    estado: () => ({ modo: modo ? '3d' : 'planta', hora: luz.hora, mes: luz.mes, comodo: escolhido < 0 ? null : P.comodos[escolhido].id }),
    _fim() { morto = true; cancelAnimationFrame(tocando); cancelAnimationFrame(nasce); clearTimeout(abrindo); fim.abort(); ro.disconnect(); cancelAnimationFrame(suja); clearTimeout(luzAnim); if (pintor) pintor.fim(); el.innerHTML = ''; el.classList.remove('pi', 'pi-livre', 'pi-simples', 'pi-extra', 'pi-outra', 'pi-cel', 'pi-alto', 'pi-naluz'); } };
  aplicaLuz();
  const simples = () => { pintor = null; el.classList.add('pi-simples'); tela.remove(); palco.insertAdjacentHTML('afterbegin', planoSVG(P)); $(cel ? '[data-painel=sobre]' : '.pi-lado').insertAdjacentHTML('afterbegin', '<p class="pi-nota">Este aparelho não mostra o modelo em 3D. A planta e a lista de cômodos continuam disponíveis.</p>'); };
  try { if (op.sem3d) throw Error('pedido'); pintor = new Pintor(tela, P, d); tela.addEventListener('webglcontextlost', e => e.preventDefault(), sinal); tela.addEventListener('webglcontextrestored', () => { try { pintor = new Pintor(tela, P, d); pede(); } catch (_) { simples(); } }, sinal); } catch (e) { if (!op.sem3d) console.info('PlantaInterativa: desenho simples.', e.message); simples(); }
  if (pintor) { mede(); ro.observe(palco); if (op.modo === '3d') mostra(1, true);
    else if (cel && op.modo !== 'planta') { if (calmo.matches) mostra(1, true); else { // abertura: a planta aparece, se levanta e o sol nasce junto
      const hora = luz.hora; if (temNorte) mudaHora(5.75);
      abrindo = setTimeout(() => { if (girou || modo) return temNorte && mudaHora(hora); mostra(1, false, foco(), 2100); if (temNorte) { const t0 = performance.now(), anda = t => { const k = lim((t - t0) / 2300, 0, 1); mudaHora(k < 1 ? mix(5.75, hora, suave(k)) : hora); if (k < 1) nasce = requestAnimationFrame(anda); }; nasce = requestAnimationFrame(anda); } }, 650); } } }
  vivos.set(el, inst); return inst;
}
function desmonta(el) { if (el) { const i = vivos.get(el); if (i) { i._fim(); vivos.delete(el); } } else for (const k of [...vivos.keys()]) desmonta(k); }

/* Confere um arquivo de dados antes de usar. Devolve a lista de problemas (vazia = tudo certo). */
function confere(d) {
  if (!d || !d.paredes || !d.comodos) return ['faltam paredes ou cômodos'];
  const P = prepara(d), r = P.problemas, ids = new Set;
  if (!d.ficticio && !(d.fonte && /^https?:/.test(d.fonte.url))) r.push('falta a fonte com link');
  if (d.norte != null && !d.norte_origem) r.push('norte informado sem dizer de onde veio (norte_origem)');
  P.comodos.forEach((c, i) => {
    if (ids.has(c.id)) r.push(`id repetido: ${c.id}`); ids.add(c.id);
    if (c.medidas && c.reto) { const w = c.b[2] - c.b[0], h = c.b[3] - c.b[1]; if (Math.abs(w - c.medidas[0]) > .06 * w + .02 || Math.abs(h - c.medidas[1]) > .06 * h + .02) r.push(`${c.nome}: desenho ${num(w)} × ${num(h)}, planta ${num(c.medidas[0])} × ${num(c.medidas[1])}`); }
    if (c.area != null && !d.area_com_paredes && Math.abs(c.A - c.area) > .08 * c.area) r.push(`${c.nome}: desenho ${num(c.A)} m², planta ${num(c.area)} m²`);
    if (!dentro(c.centro[0], c.centro[1], c.contorno)) r.push(`${c.nome}: rótulo fora do cômodo`);
    for (let x = c.b[0] + .1; x < c.b[2]; x += .2) for (let y = c.b[1] + .1; y < c.b[3]; y += .2) if (dentro(x, y, c.contorno)) { const o = P.comodos.findIndex((k, j) => j !== i && dentro(x, y, k.contorno)); if (o > i) { r.push(`${c.nome} e ${P.comodos[o].nome} se sobrepõem`); x = 1e9; break; } }
  });
  for (const f of d.moveis || []) {
    if (!PADRAO[f.tipo]) r.push(`móvel desconhecido: ${f.tipo}`);
    const t = f.tam || PADRAO[f.tipo] || [.6, .6], g = (f.gira || 0) * GR, em = comodoEm(P, f.em[0], f.em[1]);
    if (em < 0) { r.push(`${f.tipo} em (${f.em}) está fora dos cômodos`); continue; }
    for (const [a, b] of [[-1, -1], [1, -1], [1, 1], [-1, 1]]) { const x = a * (t[0] / 2 - .03), y = b * (t[1] / 2 - .03), px = f.em[0] + x * Math.cos(g) - y * Math.sin(g), py = f.em[1] + x * Math.sin(g) + y * Math.cos(g); if ([.2, .4, .6, .8, 1].some(k => comodoEm(P, mix(f.em[0], px, k), mix(f.em[1], py, k)) < 0)) { r.push(`${f.tipo} em (${f.em}) atravessa a parede de ${P.comodos[em].nome}`); break; } }
  }
  const soma = P.comodos.filter(c => !c.externo).reduce((s, c) => s + c.A, 0); if (d.area_privativa && (soma > d.area_privativa * 1.03 || soma < d.area_privativa * .7)) r.push(`cômodos somam ${num(soma)} m²; área privativa ${num(d.area_privativa)} m²`);
  return r;
}
raiz.PlantaInterativa = { monta, desmonta, confere, _sol: sol, _dirSol: dirSol, _banhados: (d, mes, hora, dia) => { const P = comTeto(prepara(d)); return banhados(P, P.blocos, dirSol(sol(mes, hora, dia), d.norte)).map(c => c.nome); }, moveis: Object.keys(PADRAO) };
})(typeof window === 'undefined' ? globalThis : window);
