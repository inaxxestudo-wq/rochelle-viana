(() => {
'use strict';
const I = window.IMOVEIS, raiz = document.documentElement, $ = (s, p = document) => p.querySelector(s), $$ = (s, p = document) => [...p.querySelectorAll(s)];
const calmo = matchMedia('(prefers-reduced-motion:reduce)').matches;
const esc = t => String(t ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const din = v => v.toLocaleString('pt-BR', { style: 'currency', currency: 'BRL', maximumFractionDigits: 0 });
const num = v => v.toLocaleString('pt-BR', { maximumFractionDigits: 1 });
const curto = v => v >= 1e6 ? 'R$ ' + num(v / 1e6) + ' mi' : 'R$ ' + num(v / 1e3) + ' mil';
const TIPO = { apartamento: 'Apartamento', studio: 'Studio', cobertura: 'Cobertura', casa: 'Casa' };
const SIT = { lancamento: 'Na planta', 'em obras': 'Em obras' };
const estagio = i => i.situacao === 'lancamento' ? 'e-planta' : 'e-obra';
/* meses contados desde o ano zero, para comparar datas sem fuso */
const mes = t => { const [a, m] = t.split('-'); return a * 12 + +m - 1; };
const nomeMes = n => 'jan fev mar abr mai jun jul ago set out nov dez'.split(' ')[n % 12] + '/' + Math.floor(n / 12);
const agora = new Date(), HOJE = agora.getFullYear() * 12 + agora.getMonth(), FIM = Math.max(HOJE + 12, ...I.filter(i => i.entrega_em).map(i => mes(i.entrega_em)));
const sitTxt = i => SIT[i.situacao] + (i.entrega_texto ? `, entrega em ${i.entrega_texto}, a confirmar` : i.entrega ? ', entrega em ' + i.entrega : ', entrega sem data publicada');
/* no cartão, só o ano: as datas completas ficam na ficha */
const sitCurta = i => { const a = (i.entrega_texto || i.entrega || '').match(/\d{4}/g), s = a && [...new Set(a)]; return `${SIT[i.situacao]}, ${!s ? 'sem data' : i.entrega_texto ? `entrega em ${s.join(' ou ')}, a confirmar` : 'entrega em ' + i.entrega}`; };
const plural = (n, s, p) => n + ' ' + (n === 1 ? s : p);
const m2 = i => i.preco && i.area_m2 && !i.area_incerta ? i.preco / i.area_m2 : null;
const faixa = (a, b, u = '') => a == null ? null : (b && b !== a ? num(a) + ' a ' + num(b) : num(a)) + u;
const preco = i => !i.preco ? 'Preço sob consulta' : (i.preco_a_partir_de ? '<small>A partir de </small>' : '') + din(i.preco);
const precoTxt = i => !i.preco ? 'preço sob consulta' : (i.preco_a_partir_de ? 'a partir de ' : '') + din(i.preco);
const quartos = i => i.quartos === 0 ? (i.quartos_max ? 'Studio a ' + i.quartos_max : 'Studio') : faixa(i.quartos, i.quartos_max);
const linha = i => [TIPO[i.tipo], faixa(i.area_m2, i.area_max_m2, ' m²'), i.quartos ? quartos(i) + ((i.quartos_max || i.quartos) === 1 ? ' quarto' : ' quartos') : null].filter(Boolean).join(', ');
const por = id => I.find(i => i.id === id);

/* ---------- desenho dos prédios: cada imóvel ganha uma fachada própria, sempre a mesma ---------- */
function sorte(txt) { let h = 2166136261; for (const c of txt) h = Math.imul(h ^ c.charCodeAt(0), 16777619); return () => { h = Math.imul(h ^ h >>> 15, 2246822507); h = Math.imul(h ^ h >>> 13, 3266489909); return ((h ^= h >>> 16) >>> 0) / 4294967296; }; }
const andaresDe = i => i.tipo === 'casa' ? 2 : Math.max(5, Math.min(30, i.andares || { studio: 17, cobertura: 21, apartamento: 19 }[i.tipo] + Math.floor(sorte(i.id + 'a')() * 11) - 5));
const alturaDe = i => i.tipo === 'casa' ? 25 : Math.round(36 + (andaresDe(i) - 5) / 25 * 64);
function predio(i, estica, classe = '') {
  const r = sorte(i.id), n = andaresDe(i), casa = i.tipo === 'casa', F = 12, C = 14;
  const cols = casa ? 7 : i.tipo === 'studio' ? 5 : 5 + Math.floor(r() * 2), modo = Math.floor(r() * 4), lado = casa ? 0 : 11;
  const larg = cols * C, recuo = !casa && (modo === 3 || i.tipo === 'cobertura') ? Math.max(2, Math.round(n * .22)) : 0;
  const topo = casa ? 10 : 20, W = larg + lado + 6, H = topo + n * F + 14, b = H - 14;
  let corpo = '', laje = '', vid = '', luz = ['', '', ''], verde = '';
  const ret = (x, y, w, h) => `M${+x.toFixed(1)} ${+y.toFixed(1)}h${+w.toFixed(1)}v${+h.toFixed(1)}h${-+w.toFixed(1)}z`;
  const yR = topo + recuo * F, xR = recuo ? C : 0;
  corpo += ret(3, yR, larg, H - yR); let lat = lado ? ret(3 + larg, yR + 4, lado, H - yR - 4) : '';
  if (recuo) { corpo += ret(3 + xR, topo, larg - xR, recuo * F); lat += ret(3 + larg, topo + 4, lado, recuo * F); verde += ret(4, yR - 4, C - 2, 4); }
  if (casa) { laje += ret(0, topo - 4, W, 4) + ret(0, topo + F - 1, W * .62, 3); verde += `M${W - 13} ${H}v-20a8 9 0 1 1 5 0v20z`; }
  else { laje += ret(3 + xR + C, topo - 9, larg - xR - 2 * C, 9); if (modo === 1) laje += ret(3 + larg * .5, 2, 1.6, topo - 9); }
  for (let a = 0; a < n; a++) {
    const y = topo + a * F, ini = a < recuo ? 1 : 0;
    if (modo === 1 && !casa) laje += ret(a < recuo ? 1 + xR : 1, y + F - 3, larg - (a < recuo ? xR : 0) + 4, 2.4);
    for (let c = ini; c < cols; c++) {
      let x = 3 + c * C + 2.6, w = C - 5.2, h = F - 5, yy = y + 2.4;
      if (modo === 0 && c % 2 === 0 && c + 1 < cols) w = C - 2.6;
      if (modo === 0 && c % 2) { x -= 0; w = C - 5.2; }
      if (modo === 1) { x = 3 + c * C + .8; w = C - 1.6; h = F - 5.4; yy = y + 1.8; }
      if (modo === 2) { h = F - 1.6; yy = y + .8; w = C - 7; x += 1; }
      if (casa && a && c === 3) { h = F + 1; }
      const q = ret(x, yy, w, h); vid += q; if (r() < .58) luz[Math.floor(r() * 3)] += q;
    }
  }
  if (modo === 2 && !casa) for (let c = 1; c < cols; c++) laje += ret(3 + c * C - .7, c === 1 && recuo ? yR : topo, 1.4, H - topo);
  if (!casa) { laje += ret(1, b, larg + lado + 3, 2.6); vid += ret(3 + C, b + 5, larg - 2 * C, 9); luz[0] += ret(3 + 2 * C, b + 5, larg - 4 * C, 9); }
  /* guindaste: só aparece no desenho de obra */
  const gx = 3 + larg * .66, gt = topo - 34, grua = casa ? '' : `M${gx} ${topo}V${gt}M${gx - 15} ${gt + 6}H${gx + 30}M${gx} ${gt}L${gx + 30} ${gt + 6}M${gx} ${gt}L${gx - 15} ${gt + 6}M${gx + 23} ${gt + 6}V${gt + 19}`;
  const razao = estica ? 'none' : 'xMidYMax meet';
  return `<svg class="${classe}" viewBox="0 0 ${W} ${H}" preserveAspectRatio="${razao}" aria-hidden="true"><path class="p-lado" d="${lat}"/><path class="p-frente" d="${corpo}"/><path class="p-vidro" d="${vid}"/>${luz.map(l => `<path class="p-luz" d="${l}"/>`).join('')}<path class="p-laje" d="${laje}"/>${verde ? `<path class="p-verde" d="${verde}"/>` : ''}${grua ? `<path class="p-grua" d="${grua}"/>` : ''}</svg>`;
}
/* desenho de hoje atrás e prédio pronto na frente, revelado de baixo para cima */
const dupla = i => predio(i, false, estagio(i)) + predio(i, false, 'e-pronto');
const CEUS = [['#aab2bd', '#e8ddc4'], ['#8b96a5', '#d5e3dd'], ['#bbc0c7', '#f1d6b5'], ['#818d9c', '#eccfae'], ['#b2b8c0', '#dfe9de']];
const ceu = i => { const c = CEUS[Math.floor(sorte(i.id + 'c')() * CEUS.length)]; return `--c1:${c[0]};--c2:${c[1]}`; };

/* ---------- estado ---------- */
const L = [3e5, 5e5, 7e5, 9e5, 12e5, 16e5, 22e5, 3e6, 45e5, Infinity];
const f = { bairro: new Set(), tipo: new Set(), sit: new Set(), ent: 0, quartos: 0, min: 0, max: L.length - 1, ordem: 'menor' };
const passa = (i, sem) => (sem === 'bairro' || !f.bairro.size || f.bairro.has(i.bairro)) && (sem === 'tipo' || !f.tipo.size || f.tipo.has(i.tipo)) && (sem === 'sit' || !f.sit.size || f.sit.has(i.situacao))
  && (sem === 'ent' || !f.ent || (i.entrega_em && +i.entrega_em.slice(0, 4) <= f.ent)) && (sem === 'quartos' || !f.quartos || (i.quartos_max ?? i.quartos ?? 0) >= f.quartos) && (sem === 'preco' || (!i.preco ? f.max === L.length - 1 && !f.min : i.preco >= L[f.min] && i.preco <= L[f.max]));
const ORD = { entrega: (a, b) => (a.entrega_em || '9').localeCompare(b.entrega_em || '9') || (a.preco || 9e12) - (b.preco || 9e12), menor: (a, b) => (a.preco || 9e12) - (b.preco || 9e12), maior: (a, b) => (b.preco || 0) - (a.preco || 0), area: (a, b) => (b.area_m2 || 0) - (a.area_m2 || 0), metro: (a, b) => (m2(a) || 9e9) - (m2(b) || 9e9) };
let sel = [], visiveis = [...I];

/* ---------- abertura: a mesma maquete em sete horas do dia ---------- */
{
  const cx = $('.luzes'), sol = $('#sol'), HS = ['7h', '9h', '11h', '13h', '15h', '16h20', '17h20'], base = $('img', cx), fotos = []; fotos[5] = base;
  const CEUD = [['#ecd9bd', '#d9dde2'], ['#e3e2dc', '#d6dbe1'], ['#e1e4e8', '#d3d9e0'], ['#e2e6ea', '#d3d9e0'], ['#e8e6df', '#d5dae0'], ['#f0dfc2', '#d9dbdf'], ['#eac79c', '#c9c6c9']];
  const mostra = k => { if (!fotos[k]?.complete) return; fotos.forEach((e, n) => e.classList.toggle('on', n === k)); $('#sol-valor').textContent = HS[k]; sol.setAttribute('aria-valuetext', HS[k]); const m = $('.maquete'); m.style.setProperty('--m1', CEUD[k][0]); m.style.setProperty('--m2', CEUD[k][1]); m.style.setProperty('--px', 10 + k * 13 + '%'); };
  let tocou = false; sol.addEventListener('input', () => { tocou = true; pede().then(() => mostra(+sol.value)); });
  let espera; const pede = () => espera ??= Promise.all(HS.map((_, k) => k === 5 ? 0 : new Promise(ok => { const e = new Image(); e.alt = ''; e.sizes = base.sizes; e.srcset = `maquetes/luz-${k}-p.webp 760w, maquetes/luz-${k}.webp 1240w`; e.src = `maquetes/luz-${k}.webp`; e.onload = e.onerror = ok; fotos[k] = e; cx.append(e); })));
  mostra(5);
  /* o dia passa uma vez, da manhã à tarde, só se ninguém mexer; com pouca internet ou menos movimento, fica parada */
  if (!calmo && !navigator.connection?.saveData) addEventListener('load', () => setTimeout(() => pede().then(() => { let k = 0; const anda = () => { if (tocou || k > 5) return; sol.value = k; mostra(k++); setTimeout(anda, 1100); }; anda(); }), 1200));
}

/* ---------- linha da cidade ---------- */
const cidade = $('.cidade'), torres = $('#torres'), etiqueta = $('.etiqueta');
/* prédios altos e baixos alternados, para a linha da cidade ter desenho */
const emLinha = [...I].sort((a, b) => a.lng - b.lng || 0);
torres.innerHTML = emLinha.map(i => `<li><button class="torre" data-id="${esc(i.id)}" style="--h:${alturaDe(i)}%" aria-label="${esc(`${i.nome}, ${i.bairro}, ${precoTxt(i)}. ${sitTxt(i)}. Ver imóvel`)}">${predio(i, true)}</button></li>`).join('');
const mostraEtq = b => { const i = por(b.dataset.id), r = b.getBoundingClientRect(), c = cidade.getBoundingClientRect(); etiqueta.innerHTML = `<b>${esc(i.nome)}</b>${esc(i.bairro)}<br>${preco(i)}<br>${esc(sitTxt(i))}`; etiqueta.style.translate = `${Math.max(12, Math.min(c.width - 222, r.left - c.left + r.width / 2 - 105))}px ${r.top - c.top - etiqueta.offsetHeight - 12}px`; etiqueta.classList.add('on'); };
torres.addEventListener('pointerover', e => { const b = e.target.closest('.torre'); if (b && e.pointerType === 'mouse') mostraEtq(b); });
torres.addEventListener('pointerout', () => etiqueta.classList.remove('on'));
torres.addEventListener('focusin', e => { if (e.target.matches(':focus-visible')) mostraEtq(e.target); });
torres.addEventListener('focusout', () => etiqueta.classList.remove('on'));

/* luz: cada linha é uma hora do dia, com as cores do céu, dos prédios e do mar */
const HORAS = [
  [4.5, '#20242a', '#3b4046', '#6d6770', '#2f3339', '#262a2f', '#3e4247', '#31363d', '#1c2026', '#e9ebed', '#8b8576', 1],
  [5.3, '#4b5158', '#7d7682', '#eda97f', '#40444a', '#32363b', '#63666b', '#5e6267', '#2f343a', '#ffdf9e', '#b89f80', 1],
  [6.0, '#97a2b1', '#f0cba4', '#fce3b4', '#6a6e74', '#55585d', '#b2b8bf', '#7f8996', '#484e56', '#fff0c4', '#ead9b4', .95],
  [9, '#a2aebe', '#d5d9de', '#eef2e2', '#8a919a', '#74787d', '#d8dbdf', '#748193', '#434a54', '#fffbe6', '#f1e4c3', .95],
  [14, '#9ba9bb', '#cdd2d9', '#e8f0e6', '#9097a0', '#797c81', '#dbdee1', '#767d87', '#404852', '#fffdf0', '#f3e7c8', .95],
  [16.8, '#98a1ac', '#f3cfa0', '#f9d18f', '#777a7d', '#61656a', '#c4c7cb', '#868c94', '#484e56', '#ffe3a0', '#ecd3a0', .95],
  [17.7, '#545960', '#97707a', '#f0a36c', '#3e4247', '#313439', '#676a6d', '#6b6f76', '#343940', '#ffc27a', '#b8937a', 1],
  [18.6, '#23282e', '#40454b', '#6b5f70', '#2d3136', '#23262b', '#3d4045', '#32373d', '#1c2026', '#e3e5e8', '#75705f', 1],
  [20, '#181b20', '#282d33', '#363b42', '#292d32', '#202327', '#373a3f', '#292e35', '#191d22', '#e7eaed', '#5c5a50', 1]];
const CHAVES = ['--ceu-1', '--ceu-2', '--ceu-3', '--predio', '--lado', '--vidro', '--mar-a', '--mar-b', '--astro', '--areia'];
const rgb = h => [1, 3, 5].map(k => parseInt(h.substr(k, 2), 16)), mist = (a, b, t) => rgb(a).map((v, k) => Math.round(v + (rgb(b)[k] - v) * t));
const lum = c => { const [r, g, b] = c.map(v => (v /= 255) <= .03928 ? v / 12.92 : ((v + .055) / 1.055) ** 2.4); return .2126 * r + .7152 * g + .0722 * b; };
/* o ponto mais alto do sol fica sempre abaixo do texto, em qualquer largura */
let topoSol = 14;
const medeSol = () => { const c = cidade.getBoundingClientRect(), t = $('.cidade-texto', cidade).getBoundingClientRect(); topoSol = Math.min(70, (t.bottom - c.top + $('.sol', cidade).offsetWidth / 2 + 16) / c.height * 100); };
medeSol();
function luz(h) {
  let k = HORAS.findIndex(l => l[0] >= h); if (k < 1) k = 1;
  const a = HORAS[k - 1], b = HORAS[k], t = Math.max(0, Math.min(1, (h - a[0]) / (b[0] - a[0])));
  const cor = CHAVES.map((c, n) => { const v = mist(a[n + 1], b[n + 1], t); cidade.style.setProperty(c, `rgb(${v})`); return v; });
  cidade.style.setProperty('--aceso', a[11] + (b[11] - a[11]) * t);
  const l1 = lum(cor[0]), l2 = lum(cor[1]), pior = (l) => Math.min(...[l1, (l1 + l2) / 2].map(x => (Math.max(l, x) + .05) / (Math.min(l, x) + .05)));
  cidade.style.setProperty('--texto-ceu', pior(1) > pior(.02) ? '#fff' : '#161a1e');
  const dia = h >= 5 && h <= 18, p = dia ? (h - 5) / 13 : h < 5 ? .82 : .54 + (h - 18) / 12;
  cidade.style.setProperty('--sx', 6 + 88 * p + '%'); cidade.style.setProperty('--sy', dia ? 76 - Math.sin(p * Math.PI) * (76 - topoSol) + '%' : Math.max(51, topoSol) + '%');
}
/* linha do tempo: na data de entrega prevista, o desenho vira prédio pronto. O céu vai do amanhecer à noite. */
const marcador = $('#tempo'), saida = $('#tempo-valor'), contaProntos = $('.prontos');
marcador.min = HOJE; marcador.max = FIM;
function tempo(m) {
  const p = (m - HOJE) / (FIM - HOJE), alvo = Math.round(m); luz(6 + 13 * p); let n = 0;
  $$('.torre').forEach(t => { const i = por(t.dataset.id), ok = i.entrega_em && mes(i.entrega_em) <= alvo; n += ok ? 1 : 0; t.classList.toggle('e-pronto', !!ok); t.classList.toggle(estagio(i), !ok); });
  saida.textContent = alvo === HOJE ? 'Hoje' : nomeMes(alvo); const tx = n ? `${n} de ${I.length} com entrega prevista até aqui` : 'Nenhuma entrega prevista até aqui';
  marcador.setAttribute('aria-valuetext', `${saida.textContent}, ${tx}`); contaProntos.textContent = tx;
}
{ const o = new ResizeObserver(() => { medeSol(); tempo(+marcador.value); }); o.observe(cidade); o.observe($('.cidade-texto', cidade)); }
let mexeu = false; marcador.addEventListener('input', () => { mexeu = true; tempo(+marcador.value); });
const REPOUSO = Math.round(HOJE + (FIM - HOJE) * .5);
if (calmo) { marcador.value = REPOUSO; tempo(REPOUSO); }
else { marcador.value = HOJE; tempo(HOJE); let ini; const vigia = new IntersectionObserver(v => { if (v.some(e => e.isIntersecting)) { vigia.disconnect(); requestAnimationFrame(anda); } }, { threshold: .35 }); vigia.observe(cidade); const anda = t => { if (mexeu) return; ini ??= t + 900; const p = Math.max(0, Math.min(1, (t - ini) / 4200)), s = p * p * (3 - 2 * p), v = HOJE + (REPOUSO - HOJE) * s; marcador.value = Math.round(v); tempo(v); if (p < 1) requestAnimationFrame(anda); }; }

/* ---------- filtros ---------- */
const form = $('.filtros'), conta = (campo, chave, v) => I.filter(i => passa(i, campo) && i[chave] === v).length;
const opcoes = (el, campo, chave, nomes, valores) => { el.innerHTML = valores.map(v => `<label><input type="checkbox" value="${esc(v)}" data-campo="${campo}">${esc(nomes ? nomes[v] : v)}<span></span></label>`).join(''); };
opcoes($('#p-bairro'), 'bairro', 'bairro', null, [...new Set(I.map(i => i.bairro))].sort((a, b) => a.localeCompare(b, 'pt')));
opcoes($('#p-tipo'), 'tipo', 'tipo', TIPO, Object.keys(TIPO).filter(t => I.some(i => i.tipo === t)));
opcoes($('#p-sit'), 'sit', 'situacao', SIT, Object.keys(SIT).filter(t => I.some(i => i.situacao === t)));
const anos = [...new Set(I.filter(i => i.entrega_em).map(i => +i.entrega_em.slice(0, 4)))].sort();
$('#p-ent').innerHTML = `<label><input type="radio" name="entrega" value="0" checked>Qualquer data</label>` + anos.slice(0, -1).map(a => `<label><input type="radio" name="entrega" value="${a}">Até ${a}<span></span></label>`).join('');
$('#barras').innerHTML = L.slice(0, -1).map((v, k) => { const n = I.filter(i => i.preco >= v && (i.preco < L[k + 1])).length; return `<i style="height:${Math.max(3, n / Math.max(...L.slice(0, -1).map((w, j) => I.filter(i => i.preco >= w && i.preco < L[j + 1]).length)) * 100)}%"></i>`; }).join('');
const pMin = $('#p-min'), pMax = $('#p-max'); [pMin, pMax].forEach(e => e.max = L.length - 1); pMax.value = L.length - 1;
form.addEventListener('submit', e => e.preventDefault());
form.addEventListener('input', e => {
  const t = e.target;
  if (t.dataset.campo) f[t.dataset.campo][t.checked ? 'add' : 'delete'](t.value);
  if (t.name === 'quartos') f.quartos = +t.value;
  if (t.name === 'entrega') f.ent = +t.value;
  if (t === pMin) pMin.value = Math.min(+pMin.value, +pMax.value - 1);
  if (t === pMax) pMax.value = Math.max(+pMax.value, +pMin.value + 1);
  f.min = +pMin.value; f.max = +pMax.value; aplica();
});
$('#ordem').addEventListener('change', e => { f.ordem = e.target.value; aplica(); });
const campos = $$('.campo'), estreita = matchMedia('(max-width:900px)');
campos.forEach(c => c.addEventListener('toggle', () => { if (c.open && !estreita.matches) campos.forEach(o => o !== c && (o.open = false)); }));
document.addEventListener('click', e => { if (!estreita.matches && !e.target.closest('.campo')) campos.forEach(c => c.open = false); });
const folhaF = v => { form.classList.toggle('aberto', v); document.body.style.overflow = v ? 'hidden' : ''; $$('body>*').forEach(e => { if (!e.contains(form) && e.tagName !== 'SCRIPT') e.inert = v; }); $$('.abre,.cidade,.lista,.lugar,.contato').forEach(e => e.inert = v); if (v) $('.f-fechar').focus(); else $('.f-abrir').focus({ preventScroll: true }); acerta(v && form); };
$('.f-abrir').onclick = () => folhaF(true); $('.f-fechar').onclick = () => folhaF(false); $('.f-ver').onclick = () => { folhaF(false); $('#imoveis').scrollIntoView(); };
estreita.addEventListener('change', () => form.classList.contains('aberto') && folhaF(false));
document.addEventListener('keydown', e => { if (e.key !== 'Escape') return; if (form.classList.contains('aberto')) folhaF(false); const a = campos.find(c => c.open); if (a && !estreita.matches) { a.open = false; $('summary', a).focus(); } });
function limpa() { f.bairro.clear(); f.tipo.clear(); f.sit.clear(); f.ent = 0; $('input[name=entrega][value="0"]').checked = true; f.quartos = 0; f.min = 0; f.max = L.length - 1; $$('input[type=checkbox]', form).forEach(c => c.checked = false); $('input[name=quartos][value="0"]').checked = true; pMin.value = 0; pMax.value = L.length - 1; aplica(); }
document.addEventListener('click', e => e.target.closest('[data-limpa]') && limpa());

/* ---------- lista ---------- */
const grade = $('#grade'), cartoes = new Map();
const MARCADOR = '<svg viewBox="0 0 20 20" aria-hidden="true"><path d="M5 3h10v14l-5-4-5 4z"/></svg>';
const foto = (i, alt = '') => i.planta ? `<img src="maquetes/${esc(i.id)}.webp" alt="${esc(alt)}" loading="lazy" decoding="async">` : predio(i, false, estagio(i));
grade.innerHTML = I.map(i => `<li class="imovel" data-id="${esc(i.id)}"><div class="imovel-ceu${i.foto ? ' com-foto' : ''}">${i.foto ? `<img src="fotos/${esc(i.id)}.webp" alt="" width="640" height="640" loading="lazy" decoding="async">` : foto(i)}</div>
<div class="imovel-dados"><h3><button data-abre="${esc(i.id)}">${esc(i.nome)}</button></h3><p>${esc(i.bairro)}</p><p class="preco">${preco(i)}</p><p>${esc(linha(i))}</p><p class="quando">${esc(sitCurta(i))}</p></div>
<button class="guardar" data-guarda="${esc(i.id)}" aria-pressed="false">${MARCADOR}<span class="so-leitor">Guardar</span><span class="so-leitor"> ${esc(i.nome)}</span></button></li>`).join('');
$$('.imovel', grade).forEach(c => cartoes.set(c.dataset.id, c));
const rotulo = (id, base, ativo, txt) => { const c = $('#' + id); c.classList.toggle('usado', ativo); $('summary', c).textContent = ativo ? txt : base; };
const lista = (s, n) => s.size === 1 ? (n ? n[[...s][0]] : [...s][0]) : null;
function aplica(primeira) {
  const antes = new Map(); if (!primeira && !calmo) cartoes.forEach((c, id) => { if (!c.hidden) antes.set(id, c.getBoundingClientRect()); });
  visiveis = I.filter(i => passa(i)).sort(ORD[f.ordem]);
  const ids = new Set(visiveis.map(i => i.id));
  cartoes.forEach((c, id) => c.hidden = !ids.has(id)); visiveis.forEach(i => grade.append(cartoes.get(i.id)));
  if (!primeira && !calmo) visiveis.forEach(i => { const c = cartoes.get(i.id), a = antes.get(i.id), d = c.getBoundingClientRect(); if (d.top > innerHeight * 1.6) return; if (a) { const x = a.left - d.left, y = a.top - d.top; if (x || y) c.animate([{ translate: `${x}px ${y}px` }, { translate: '0 0' }], { duration: 620, easing: 'cubic-bezier(.22,.8,.24,1)' }); } else c.animate([{ opacity: 0, scale: .94 }, { opacity: 1, scale: 1 }], { duration: 480, easing: 'ease-out' }); });
  const ativo = visiveis.length < I.length, n = visiveis.length;
  $$('.torre').forEach(t => { const d = ids.has(t.dataset.id); t.classList.toggle('fora', !d); t.classList.toggle('acesa', d); });
  $$('.ponto').forEach(p => p.classList.toggle('fora', !ids.has(p.dataset.id)));
  $('#vazio').hidden = n > 0; $('.lista h2').textContent = n ? (ativo ? plural(n, 'imóvel combina', 'imóveis combinam') : `Os ${n} imóveis`) : 'Nada com esses filtros';
  $('.conta').textContent = `${n} de ${I.length} imóveis`; $('.f-ver').textContent = n ? 'Ver ' + plural(n, 'imóvel', 'imóveis') : 'Nenhum imóvel com esses filtros';
  const usados = [f.bairro.size, f.tipo.size, f.sit.size, f.ent, f.quartos, f.min || f.max < L.length - 1].filter(Boolean).length;
  $('.f-abrir').innerHTML = `<span>${usados ? `Filtros (${usados})` : 'Filtrar imóveis'}</span><span>${n} de ${I.length}</span>`; $('.f-limpa').hidden = !usados;
  $('#hero-ver').textContent = ativo && n ? 'Ver ' + plural(n, 'imóvel', 'imóveis') : 'Ver os imóveis';
  rotulo('f-bairro', 'Bairro', f.bairro.size, lista(f.bairro) || f.bairro.size + ' bairros');
  rotulo('f-tipo', 'Tipo', f.tipo.size, lista(f.tipo, TIPO) || f.tipo.size + ' tipos'); rotulo('f-sit', 'Situação', f.sit.size, lista(f.sit, SIT) || f.sit.size + ' situações');
  rotulo('f-ent', 'Entrega', f.ent, 'Entrega até ' + f.ent);
  rotulo('f-quartos', 'Quartos', f.quartos, f.quartos + (f.quartos === 1 ? ' quarto ou mais' : ' quartos ou mais'));
  const de = curto(L[f.min]), ate = f.max === L.length - 1 ? 'sem limite' : curto(L[f.max]); $('#fx-min').textContent = de; $('#fx-max').textContent = ate;
  rotulo('f-preco', 'Preço', f.min || f.max < L.length - 1, f.max === L.length - 1 ? 'Desde ' + de : !f.min ? 'Até ' + ate : `${de} a ${ate}`);
  pMin.setAttribute('aria-valuetext', de); pMax.setAttribute('aria-valuetext', ate); $$('#barras i').forEach((b, k) => b.classList.toggle('on', k >= f.min && k < f.max));
  $$('input[name=entrega]', form).forEach(c => { const s = $('span', c.parentElement); if (s) s.textContent = I.filter(i => passa(i, 'ent') && i.entrega_em && +i.entrega_em.slice(0, 4) <= +c.value).length; });
  $$('input[data-campo]', form).forEach(c => c.parentElement.querySelector('span').textContent = conta(c.dataset.campo, c.dataset.campo === 'sit' ? 'situacao' : c.dataset.campo, c.value));
}

/* ---------- mapa esquemático ---------- */
const COSTA = [[-38.62, -3.684], [-38.575, -3.700], [-38.545, -3.712], [-38.53, -3.716], [-38.512, -3.7185], [-38.505, -3.7215], [-38.497, -3.7235], [-38.489, -3.7245], [-38.483, -3.7225], [-38.4785, -3.7165], [-38.4765, -3.7085], [-38.47, -3.7055], [-38.462, -3.712], [-38.456, -3.722], [-38.448, -3.737], [-38.44, -3.755], [-38.425, -3.785], [-38.4, -3.83]];
const caixaMapa = $('#mapa'), noMapa = I.filter(i => i.lat && i.lng);
function mapa(foco) {
  const la = noMapa.map(i => i.lat), lo = noMapa.map(i => i.lng); let x0 = Math.min(...lo) - .014, x1 = Math.max(...lo) + .014, y1 = Math.max(Math.max(...la) + .012, -3.708), y0 = Math.min(...la) - .012;
  if (foco) { x0 = foco.lng - .021; x1 = foco.lng + .021; y0 = foco.lat - .019; y1 = foco.lat + .019; }
  const W = foco ? 1000 : Math.max(380, Math.min(1000, caixaMapa.clientWidth || 1000));
  /* o mapa não passa de uma altura confortável: sobra vira mais cidade dos lados */
  if (!foco) { const larg = (y1 - y0) / (W < 600 ? 1.25 : .74), falta = larg - (x1 - x0); if (falta > 0) { x0 -= falta / 2; x1 += falta / 2; } }
  const e = W / (x1 - x0), H = Math.max(foco ? 620 : W * .62, (y1 - y0) * e), X = l => ((l - x0) * e).toFixed(1), Y = l => ((y1 - l) * e).toFixed(1);
  const c = COSTA.map(p => [+X(p[0]), +Y(p[1])]); let d = `M${c[0]}`; for (let k = 1; k < c.length - 1; k++) d += `Q${c[k]} ${(c[k][0] + c[k + 1][0]) / 2},${(c[k][1] + c[k + 1][1]) / 2}`; d += `L${c.at(-1)}`;
  /* o nome fica colado aos pontos do bairro; se não couber sem confundir com o vizinho, não aparece */
  const R = foco ? 17 : W < 600 ? 8 : 10, corpo = foco ? 21 : 12.5, postos = [], pts = noMapa.map(i => [+X(i.lng), +Y(i.lat), i.bairro]);
  const nomes = [...new Set(noMapa.map(i => i.bairro))].map(b => {
    const l = b.length * corpo * .54 + 6, a = corpo + 2;
    for (const [px, py] of pts.filter(p => p[2] === b)) for (const [x, y] of [[px, py + R + a], [px, py - R - 7], [px + R + 6 + l / 2, py + 4], [px - R - 6 - l / 2, py + 4]]) {
      if (x - l / 2 < 4 || x + l / 2 > W - 4) continue;
      if (pts.some(p => Math.abs(p[0] - x) < l / 2 + R && p[1] > y - a - R + 3 && p[1] < y + R + 1) || postos.some(p => Math.abs(p[0] - x) < (p[2] + l) / 2 && Math.abs(p[1] - y) < a)) continue;
      postos.push([x, y, l]); return `<text class="m-nome" x="${x.toFixed(1)}" y="${y.toFixed(1)}" style="font-size:${corpo}px">${esc(b)}</text>`;
    }
    return '';
  }).join('');
  const ps = (foco ? [...noMapa.filter(i => i !== foco), foco] : noMapa).map(i => `<g class="ponto${foco ? (i === foco ? ' on' : ' viz') : ''}" data-id="${esc(i.id)}" ${foco ? '' : `role="button" tabindex="0" aria-label="${esc(i.nome + ', ' + i.bairro)}"`}><circle class="alvo" cx="${X(i.lng)}" cy="${Y(i.lat)}" r="22"/><circle class="miolo" cx="${X(i.lng)}" cy="${Y(i.lat)}" r="${foco && i !== foco ? 10 : R}"/></g>`).join('');
  return `<svg class="mapa" viewBox="0 0 ${W} ${H.toFixed(0)}" preserveAspectRatio="xMidYMid slice" ${foco ? `role="img" aria-label="Posição aproximada em ${esc(foco.bairro)}"` : 'role="group" aria-label="Mapa esquemático dos imóveis"'}><rect class="m-mar" width="100%" height="100%"/>${[26, 58, 98].map(o => `<path class="m-onda" d="${d}" transform="translate(${o * .5} ${-o})"/>`).join('')}<path class="m-terra" d="${d}L${c.at(-1)[0]} ${H + 900}L${c[0][0]} ${H + 900}z"/>${nomes}${ps}</svg>`;
}
const ficha = $('.ficha'); let largMapa = 0;
const fazMapa = () => { const w = caixaMapa.clientWidth; if (Math.abs(w - largMapa) < 40) return; largMapa = w; caixaMapa.innerHTML = noMapa.length ? mapa() : ''; const v = new Set(visiveis.map(i => i.id)); $$('.ponto', caixaMapa).forEach(p => p.classList.toggle('fora', !v.has(p.dataset.id))); };
fazMapa(); addEventListener('resize', fazMapa);
const marcaPonto = id => { const i = por(id); $$('.ponto', caixaMapa).forEach(p => p.classList.toggle('on', p.dataset.id === id)); ficha.innerHTML = `${foto(i)}<div><b>${esc(i.nome)}</b>${esc(i.bairro)}. ${esc(precoTxt(i).replace(/^./, c => c.toUpperCase()))}<br><button class="bt bt-sol" data-abre="${esc(id)}">Ver imóvel</button></div>`; };
marcaPonto('the-dream' in Object.fromEntries(noMapa.map(i => [i.id, 1])) ? 'the-dream' : noMapa[0].id);
caixaMapa.addEventListener('pointerover', e => { const p = e.target.closest('.ponto'); if (p) marcaPonto(p.dataset.id); });
caixaMapa.addEventListener('focusin', e => { const p = e.target.closest('.ponto'); if (p) marcaPonto(p.dataset.id); });
caixaMapa.addEventListener('click', e => { const p = e.target.closest('.ponto'); if (p) marcaPonto(p.dataset.id); });
caixaMapa.addEventListener('keydown', e => { const p = e.target.closest('.ponto'); if (p && (e.key === 'Enter' || e.key === ' ')) { e.preventDefault(); abre(p.dataset.id); } });

/* ---------- apresentação ---------- */
const ap = $('.apresenta'); let atual, fila = [];
const fato = (v, t) => v == null || v === '' ? '' : `<div><dt>${t}</dt><dd>${v}</dd></div>`;
const cena = n => { $$('.cena', ap).forEach(c => { c.classList.toggle('on', c.dataset.cena === n); if (n === 'fachada' && c.dataset.cena === n) c.classList.add('ergue'); }); $$('[data-ver]', ap).forEach(b => b.setAttribute('aria-pressed', b.dataset.ver === n)); };
const falta = n => { const a = Math.floor(n / 12), m = n % 12; return [a && plural(a, 'ano', 'anos'), m && plural(m, 'mês', 'meses')].filter(Boolean).join(' e '); };
const CHAVE = '<svg viewBox="0 0 20 20" aria-hidden="true"><circle cx="6.6" cy="10" r="3.4"/><path d="M10 10h7.2M14.2 10v3M17 10v2.2"/></svg>';
function prazo(i) {
  const obra = i.obra_percentual == null ? '' : `<div class="obra"><p><span>Obra concluída</span><b>${num(i.obra_percentual)}%</b></p><div class="trilho" aria-hidden="true"><i style="--v:${Math.max(1.5, i.obra_percentual)}%"></i></div><p class="miudo">Informado ${i.obra_fonte_url ? `pela <a href="${esc(i.obra_fonte_url)}" target="_blank" rel="noopener nofollow">construtora</a>` : 'pela fonte'}${i.obra_percentual_em ? ' em ' + nomeMes(mes(i.obra_percentual_em)) : ''}.</p></div>`;
  const caixa = (valor, texto, resto = '') => `<section class="leitura"><h3>Entrega prevista</h3><p class="leitura-valor">${valor}</p><p class="leitura-texto">${texto}</p>${resto}${obra}</section>`;
  if (i.entrega_texto) return caixa(esc(i.entrega_texto.replace(/^./, c => c.toUpperCase())), i.entrega_texto.includes(' ou ') ? 'A construtora não confirma uma data única. Pergunte à Rochelle a previsão atual.' : 'A data vem de um portal de imóveis, sem confirmação da construtora. Pergunte à Rochelle a previsão atual.');
  if (!i.entrega_em) return caixa('A confirmar', 'Pergunte a previsão à Rochelle.');
  const e = mes(i.entrega_em), fim = Math.floor(FIM / 12) * 12 + 12, pc = n => (n - HOJE) / (fim - HOJE) * 100;
  if (e <= HOJE) return caixa(esc(i.entrega), 'Essa data já chegou. Confirme se o prédio foi entregue.');
  const antes = I.filter(o => o !== i && o.entrega_em && mes(o.entrega_em) < e).length, anos = [];
  for (let a = Math.floor(HOJE / 12); a * 12 < fim; a++) {
    const x = Math.max(HOJE, a * 12), y = a * 12 + 12, cheio = Math.max(0, Math.min(1, (e + 1 - x) / (y - x)));
    anos.push(`<li style="flex-grow:${y - x}"><i style="--v:${cheio * 100}%;--n:${anos.length}"></i>${pc(y) - pc(x) > 8 ? `<span>${a}</span>` : ''}</li>`);
  }
  return caixa(`${esc(i.entrega)} <small>daqui a ${falta(e - HOJE)}</small>`, antes ? `${plural(antes, 'imóvel da página fica pronto', 'imóveis da página ficam prontos')} antes deste.` : 'Nenhum outro imóvel da página fica pronto antes deste.',
    `<div class="anos" aria-hidden="true"><ul>${anos.join('')}</ul><b style="left:${Math.min(100, pc(e + 1)).toFixed(1)}%">${CHAVE}</b></div>`);
}
/* cada barra é um imóvel, do menor para o maior preço por m²; a dourada é o imóvel aberto */
const DICA_METRO = 'Cada barra é um imóvel. Passe ou toque para ver qual.';
function precoMetro(i) {
  const v = m2(i), g = I.filter(m2).sort((a, b) => m2(a) - m2(b)); if (!v || g.length < 3) return '';
  const k = g.indexOf(i), mx = m2(g.at(-1)), media = g.reduce((t, o) => t + m2(o), 0) / g.length, resto = g.length - 1;
  const texto = k === 0 ? 'É o menor preço por m² da página.' : k === resto ? 'É o maior preço por m² da página.' : v <= media ? `Mais barato que ${resto - k} dos outros ${resto} imóveis.` : `Mais caro que ${k} dos outros ${resto} imóveis.`;
  return `<section class="leitura"><h3>Preço por m²</h3><p class="leitura-valor">${din(v)}</p><p class="leitura-texto">${texto}</p>
  <div class="metros" aria-hidden="true"><div class="metros-barras">${g.map((o, n) => `<span data-metro="${esc(o.id)}"${o === i ? ' class="este"' : ''}><i style="--v:${(m2(o) / mx * 100).toFixed(1)}%;--n:${n}"></i></span>`).join('')}<em style="bottom:${(media / mx * 100).toFixed(1)}%"><span>Média ${din(media)}</span></em></div><p class="metros-nome miudo">${DICA_METRO}</p></div></section>`;
}
/* fotos das áreas comuns: areas/<id>/<n>-p.webp (miniatura) e areas/<id>/<n>.webp (grande) */
const MOSTRA = 7;
const areas = i => { const a = i.areas; return !a?.length ? '' : `<section class="areas" aria-labelledby="ar-t"><h3 id="ar-t">Áreas comuns</h3><ul>${a.map((n, k) => `<li${k >= MOSTRA ? ' hidden' : ''}><button data-area="${k}" aria-label="Ampliar: ${esc(n)}"><img src="areas/${esc(i.id)}/${k + 1}-p.webp"${k ? '' : ` srcset="areas/${esc(i.id)}/1-p.webp 420w, areas/${esc(i.id)}/1.webp 1280w" sizes="(max-width:859px) 92vw, 42vw"`} alt="" width="420" height="315" loading="lazy" decoding="async"><span>${esc(n)}</span></button></li>`).join('')}</ul>${a.length > MOSTRA ? `<button class="link" data-mais-areas>Ver as ${a.length} fotos</button>` : ''}<p class="areas-nota">Imagens de divulgação do projeto. O prédio pronto pode ter diferenças.</p></section>`; };
function monta(id) {
  const i = por(id); atual = id; const pos = fila.indexOf(id), a = Math.round(i.area_m2 || 0), col = Math.ceil(Math.sqrt(a * 1.25));
  const palco = $('.palco', ap); palco.style = ceu(i);
  palco.innerHTML = `${i.planta ? `<div class="cena cena-maquete on" data-cena="planta"><button data-planta="${esc(id)}" aria-label="Abrir a planta em 3D">${foto(i)}</button></div>` : ''}<div class="cena cena-predio${i.planta ? '' : ' on ergue'}" data-cena="fachada" style="--h:${i.tipo === 'casa' ? 46 : alturaDe(i)}%"><span class="astro"></span>${dupla(i)}</div>
  ${a ? `<div class="cena cena-area" data-cena="tamanho"><div class="piso" aria-hidden="true" style="--col:${col};--larg:${Math.min(620, 250 + a * 2)}px;--passo:${(1100 / a).toFixed(2)}ms">${Array.from({ length: a }, (_, n) => `<i style="--n:${n}"></i>`).join('')}</div><p><strong>${num(i.area_m2)} m²</strong>Cada quadrado vale 1 m².${i.area_max_m2 && i.area_max_m2 !== i.area_m2 ? ` Há unidades de até ${num(i.area_max_m2)} m².` : ''}</p></div>` : ''}
  ${i.lat ? `<div class="cena cena-lugar" data-cena="lugar">${mapa(i)}</div>` : ''}
  <div class="cena-botoes" role="group" aria-label="O que mostrar">${i.planta ? '<button data-ver="planta" aria-pressed="true">Planta</button>' : ''}<button data-ver="fachada" aria-pressed="${!i.planta}">Prédio</button>${a ? '<button data-ver="tamanho" aria-pressed="false">Tamanho</button>' : ''}${i.lat ? '<button data-ver="lugar" aria-pressed="false">Lugar</button>' : ''}</div>`;
  if (i.tipo === 'casa') $('[data-ver=fachada]', ap).textContent = 'Casa';
  $('.posicao', ap).textContent = `${pos + 1} de ${fila.length}`; $$('.passo', ap).forEach(b => b.hidden = fila.length < 2);
  const g = sel.includes(id), corpo = $('.folha-corpo', ap);
  corpo.innerHTML = `<h2 tabindex="-1" id="ap-nome">${esc(i.nome)}</h2><p class="onde">${esc([i.endereco, i.bairro].filter(Boolean).join(', '))}</p><p class="preco">${preco(i)}</p>${i.resumo ? `<p class="resumo">${esc(i.resumo)}</p>` : ''}
  <dl class="fatos">${fato(faixa(i.area_m2, i.area_max_m2, ' m²'), 'Área')}${fato(quartos(i), (i.quartos_max || i.quartos) === 1 && i.quartos ? 'Quarto' : 'Quartos')}${fato(i.suites ? faixa(i.suites, i.suites_max) : null, i.suites === 1 && !i.suites_max ? 'Suíte' : 'Suítes')}${fato(i.banheiros, i.banheiros === 1 ? 'Banheiro' : 'Banheiros')}${fato(i.vagas, i.vagas === 1 ? 'Vaga' : 'Vagas')}${fato(i.andares, 'Andares')}${fato(SIT[i.situacao], 'Situação')}</dl>
  ${i.preco_consulta || i.entrega_texto ? `<p class="alerta">${i.preco_consulta ? 'A construtora ainda não publicou o preço. ' : ''}${i.entrega_texto ? 'Data de entrega a confirmar.' : ''}</p>` : ''}
  <div class="acoes"><button class="link" data-guarda="${esc(id)}" aria-pressed="${g}">${g ? 'Guardado' : 'Guardar'}</button><button class="link" data-envia="${esc(id)}">Enviar este imóvel</button></div>
  ${areas(i)}<div class="leituras">${prazo(i)}${precoMetro(i)}</div>
  ${i.lazer?.length ? `<h3>No condomínio</h3><p>${esc(i.lazer.join(', ').replace(/^./, c => c.toUpperCase()))}.</p>` : ''}${i.perto?.length ? `<h3>Por perto</h3><ul>${i.perto.map(p => `<li>${esc(p)}</li>`).join('')}</ul>` : ''}
  <p class="fonte">${i.nota ? `<strong>Atenção:</strong> ${esc(i.nota)}<br>` : ''}${i.construtora ? `Construtora: ${esc(i.construtora)}. ` : ''}${i.registro ? `Registro de incorporação informado: ${esc(i.registro)}. ` : 'Registro de incorporação: a confirmar. '}Dados de <a href="${esc(i.fonte_url)}" target="_blank" rel="noopener nofollow">${esc(i.fonte_nome)}</a>, consultados em ${i.consultado_em.split('-').reverse().join('/')}. ${i.obra_fonte_url && i.obra_fonte_url !== i.fonte_url ? `Situação da obra conferida no <a href="${esc(i.obra_fonte_url)}" target="_blank" rel="noopener nofollow">site da construtora</a>. ` : ''}Preço, disponibilidade e entrega podem ter mudado. ${i.maps_url ? `<a href="${esc(i.maps_url)}" target="_blank" rel="noopener">Abrir no Google Maps</a>. ` : ''}O desenho é uma ilustração: fachada e número de andares podem ser diferentes, e ele não mostra o andamento da obra.</p>
  <div class="barra">${i.planta ? `<button class="bt bt-sol" data-planta="${esc(id)}">Ver planta em 3D</button>` : ''}<button class="bt" data-visita="${esc(id)}">WhatsApp</button></div>`;
  $('.folha', ap).scrollTop = 0; ap.scrollTop = 0;
}
function abre(id, conjunto) { fila = (conjunto || (visiveis.some(i => i.id === id) ? visiveis.map(i => i.id) : I.map(i => i.id))); monta(id); if (!ap.open) { ap.showModal(); document.body.style.overflow = 'hidden'; acerta(ap); } $('#ap-nome').focus({ preventScroll: true }); }
const passo = d => abre(fila[(fila.indexOf(atual) + d + fila.length) % fila.length], fila);
const mostraMetro = e => { const c = $('.metros-nome', ap), b = e.target.closest?.('[data-metro]'); if (!c) return; $$('.metros .viu', ap).forEach(x => x.classList.remove('viu')); if (!b) { c.textContent = DICA_METRO; return; } b.classList.add('viu'); const o = por(b.dataset.metro); c.innerHTML = `<b>${esc(o.nome)}</b>, ${esc(o.bairro)}: ${din(m2(o))}`; };
ap.addEventListener('pointerover', mostraMetro); ap.addEventListener('pointerdown', mostraMetro);
ap.addEventListener('close', () => { document.body.style.overflow = ''; });
ap.addEventListener('keydown', e => { if (e.key === 'ArrowRight') passo(1); if (e.key === 'ArrowLeft') passo(-1); });

/* ---------- fotos das áreas comuns em tela cheia ---------- */
const visor = $('.visor'), trilho = $('.visor-trilho'); let areaAtual = 0;
function pintaArea(k) {
  areaAtual = k; const s = [...trilho.children], n = por(atual).areas;
  s.forEach((f, x) => { const m = $('img', f); if (Math.abs(x - k) < 2 && !m.src) { m.onload = () => f.classList.add('veio'); m.onerror = () => f.classList.add('falhou'); m.src = m.dataset.src; } f.inert = x !== k; });
  $('#vi-t').textContent = n[k]; $('.visor-conta').textContent = `${k + 1} de ${n.length}`;
  $('[data-anda="-1"]', visor).disabled = !k; $('[data-anda="1"]', visor).disabled = k === n.length - 1;
  /* botão desativado perde o foco, e as setas do teclado parariam de responder */
  if (!visor.contains(document.activeElement) || document.activeElement.disabled) $('#vi-t').focus({ preventScroll: true });
}
const vaiArea = (k, ja) => { const f = trilho.children[k]; if (!f) return; pintaArea(k); trilho.scrollTo({ left: k * trilho.clientWidth, behavior: ja || calmo ? 'instant' : 'smooth' }); };
function abreArea(k) {
  const i = por(atual);
  trilho.innerHTML = i.areas.map((n, x) => `<figure><img data-src="areas/${esc(i.id)}/${x + 1}.webp" alt="${esc(n)}, ${esc(i.nome)}" decoding="async"></figure>`).join('');
  visor.showModal(); acerta(visor); vaiArea(k, true); $('#vi-t').focus({ preventScroll: true });
}
/* o dedo rola o trilho; quando ele para, o nome e a contagem acompanham */
let paraTrilho; trilho.addEventListener('scroll', () => { clearTimeout(paraTrilho); paraTrilho = setTimeout(() => { const k = Math.round(trilho.scrollLeft / trilho.clientWidth); if (visor.open && k !== areaAtual) pintaArea(k); }, 90); }, { passive: true });
addEventListener('resize', () => { if (visor.open) vaiArea(areaAtual, true); });
visor.addEventListener('keydown', e => { const d = { ArrowRight: 1, ArrowLeft: -1 }[e.key]; if (d) { e.preventDefault(); vaiArea(areaAtual + d); } });
visor.addEventListener('close', () => { trilho.innerHTML = ''; });

/* ---------- planta interativa: só carrega quando alguém abre ---------- */
const dp = $('.caixa-planta'), corpoP = $('.planta-corpo'); let modelo, pedidoP = 0;
/* No celular a planta toma a tela inteira. */
const TELA_CEL = matchMedia('(max-width:859px),(max-height:500px) and (max-width:1000px)'), vp = $('meta[name=viewport]'), vpAntes = vp.content;
const titulo = n => { const [a, ...r] = n.split(', '); if (!TELA_CEL.matches) return $('#pl-t').textContent = n; $('#pl-t').innerHTML = `<span>${esc(a)}</span>${r.length ? `<span class="pl-d">${esc(r.join(', '))}</span>` : ''}`; };
const montaPlanta = (id, estado = {}) => { corpoP.innerHTML = ''; titulo(PLANTAS[id].nome || por(id).nome); const c = $('.caixa-topo', dp); c.removeAttribute('style'); c.classList.remove('no-escuro'); modelo = PlantaInterativa.monta(corpoP, PLANTAS[id], TELA_CEL.matches ? { celular: true, cabecalho: c, ...estado } : estado); modelo.id = id; };
/* Voltar do celular: cada camada aberta (ficha, planta, comparar, pedido, filtros) vale um passo no histórico.
   `pilha` são as camadas abertas, da de baixo para a de cima; `nivel` é em que passo o histórico está.
   Quem abre ou fecha chama `acerta`, que iguala os dois. No computador nada entra no histórico.
   O passo de baixo fica em 'manual' para o voltar não mexer na rolagem; o de cima, em 'auto', para recarregar no mesmo lugar. */
let pilha = [], nivel = history.state?.camada || 0, indo = false;
const aberta = c => c === form ? form.classList.contains('aberto') : c.open, fechaCamada = c => c === form ? folhaF(false) : c.close();
function acerta(nova) {
  pilha = pilha.filter(c => c !== nova && aberta(c)); if (nova) pilha.push(nova);
  if (indo) return;
  if (pilha.length < nivel) { indo = true; history.go(pilha.length - nivel); }
  else if (TELA_CEL.matches) while (nivel < pilha.length) { history.scrollRestoration = 'manual'; history.pushState({ camada: ++nivel }, ''); history.scrollRestoration = 'auto'; }
}
addEventListener('popstate', e => {
  const antes = nivel, nosso = indo; nivel = e.state?.camada || 0; indo = true;
  if (!nosso && nivel < antes) while (pilha.length > nivel) fechaCamada(pilha.pop());
  indo = false; acerta(); setTimeout(() => { history.scrollRestoration = 'auto'; }, 300);
});
$$('dialog').forEach(d => d.addEventListener('close', () => acerta()));
TELA_CEL.addEventListener('change', () => acerta());
/* página recarregada com uma camada aberta: ela volta fechada, então o passo sobra */
addEventListener('load', () => setTimeout(acerta));
TELA_CEL.addEventListener('change', () => { if (!dp.open || !modelo) return; const { id } = modelo, e = modelo.estado(); modelo.desmonta(); montaPlanta(id, e); if (e.comodo) modelo.escolhe(e.comodo); });
const carrega = (tag, props) => new Promise((ok, erro) => { const e = Object.assign(document.createElement(tag), props); e.onload = ok; e.onerror = () => { e.remove(); erro(); }; document.head.append(e); });
async function abrePlanta(id) {
  const i = por(id), vez = ++pedidoP;
  if (TELA_CEL.matches) vp.content = vpAntes + ',viewport-fit=cover';
  titulo(i.nome); corpoP.innerHTML = '<p>Abrindo a planta.</p>'; dp.showModal(); acerta(dp); $('#pl-t').focus({ preventScroll: true });
  try {
    if (!window.PlantaInterativa) await Promise.all([carrega('link', { rel: 'stylesheet', href: 'planta/planta-interativa.css' }), carrega('script', { src: 'planta/planta-interativa.js' })]);
    if (!window.PLANTAS?.[id]) await carrega('script', { src: `planta/${encodeURIComponent(id)}.js` });
    if (vez !== pedidoP || !dp.open) return;
    montaPlanta(id);
  } catch { if (vez === pedidoP) corpoP.innerHTML = '<p>A planta não abriu. Confira a internet, feche e tente de novo.</p>'; }
}
dp.addEventListener('close', () => { pedidoP++; modelo?.desmonta(); modelo = null; corpoP.innerHTML = ''; vp.content = vpAntes; });

/* ---------- seleção, comparação e pedido ---------- */
const bandeja = $('.bandeja'), cmp = $('#comparar'), ped = $('#pedido');
function avisa(t) { $('.recado-curto')?.remove(); const e = document.createElement('p'); e.className = 'recado-curto'; e.setAttribute('role', 'status'); e.textContent = t; ($('dialog[open]:last-of-type') || document.body).append(e); setTimeout(() => e.remove(), 3200); }
const guardaLocal = () => { try { localStorage.setItem('rochelle-viana', sel.join()); } catch { } };
function pintaSel() {
  torres.style.setProperty('--n', I.length); $$('[data-guarda]:not(.tira)').forEach(b => { const g = sel.includes(b.dataset.guarda); b.setAttribute('aria-pressed', g); ($('span', b) || b).textContent = g ? 'Guardado' : 'Guardar'; });
  bandeja.hidden = !sel.length; $('p', bandeja).textContent = plural(sel.length, 'imóvel guardado', 'imóveis guardados'); $('[data-comparar]', bandeja).textContent = sel.length > 1 ? 'Comparar' : 'Ver';
}
function tabela(recebida) {
  const g = sel.map(por), ms = g.map(m2), menorP = Math.min(...g.map(i => i.preco || Infinity)), menorM = Math.min(...ms.filter(Boolean)), so = g.length > 1;
  $('#cmp-t').textContent = recebida ? 'Imóveis escolhidos para você' : 'Imóveis guardados';
  const li = (t, fn) => `<tr role="row"><th scope="row" role="rowheader">${t}</th>${g.map((i, k) => `<td role="cell">${fn(i, k) ?? 'Não informado'}</td>`).join('')}</tr>`;
  $('.rola', cmp).innerHTML = `<table class="comparar" role="table" style="--n:${g.length}"><thead role="rowgroup"><tr role="row"><td role="cell"></td>${g.map(i => `<th scope="col" role="columnheader"><button data-abre="${esc(i.id)}">${foto(i)}<span>${esc(i.nome)}</span></button></th>`).join('')}</tr></thead><tbody role="rowgroup">${li('Bairro', i => esc(i.bairro))}${li('Preço', i => `<span class="${so && i.preco && i.preco === menorP ? 'melhor' : ''}">${esc(precoTxt(i).replace(/^./, c => c.toUpperCase())).replace(/R\$\s?[\d.]+/, '<span class="valor">$&</span>')}</span>`)}${li('Área', i => faixa(i.area_m2, i.area_max_m2, ' m²'))}${li('Preço por m²', (i, k) => ms[k] ? `<span class="${so && ms[k] === menorM ? 'melhor' : ''}">${din(ms[k])}</span>` : null)}${li('Quartos', quartos)}${li('Suítes', i => i.suites)}${li('Vagas', i => i.vagas)}${li('Situação', i => SIT[i.situacao])}${li('Entrega prevista', i => i.entrega_texto ? esc(i.entrega_texto) + ', a confirmar' : i.entrega && esc(i.entrega))}${li('<span class="so-leitor">Ações</span>', i => `<button class="link tira" data-guarda="${esc(i.id)}">Tirar</button>`)}</tbody></table>`;
}
const link = ids => location.href.split('#')[0] + '#selecao=' + ids.join();
/* no celular abre a folha de compartilhar; no computador copia o link */
async function envia(ids) { const url = link(ids), um = ids.length === 1 && por(ids[0]); if (TELA_CEL.matches && navigator.share) { try { await navigator.share({ title: um ? um.nome : 'Imóveis em Fortaleza', text: um ? `${um.nome}, ${um.bairro}: ${precoTxt(um)}` : 'Imóveis escolhidos para você', url }); } catch (e) { if (e.name !== 'AbortError') copia(url, 'Link copiado'); } return; } copia(url, 'Link copiado'); }
async function copia(t, ok) { try { await navigator.clipboard.writeText(t); avisa(ok); } catch { prompt('Copie o texto abaixo:', t); } }
const nome = $('#ped-nome'); let pedidos = [];
const mensagem = () => `Olá, Rochelle! ${nome.value.trim() ? `Sou ${nome.value.trim()}. ` : ''}Tenho interesse em:\n${pedidos.map(i => `${i.nome}, ${i.bairro} (${precoTxt(i)})`).join('\n')}\nPode me passar as unidades disponíveis e as condições de pagamento?`;
const recado = () => { $('.recado', ped).textContent = mensagem(); };
nome.addEventListener('input', recado);
const abrePedido = ids => { pedidos = ids.map(por); recado(); ped.showModal(); acerta(ped); };
$('#ped-envia').onclick = () => { const z = document.body.dataset.whatsapp; if (z) open(`https://wa.me/${z}?text=${encodeURIComponent(mensagem())}`, '_blank', 'noopener'); else copia(mensagem(), 'Mensagem copiada'); };
if (document.body.dataset.whatsapp) { $('#ped-envia').textContent = 'Abrir no WhatsApp'; $('#ped-nota').hidden = true; }

/* avisa que há mais colunas ao lado só quando a tabela não cabe */
const vigiaRola = new ResizeObserver(() => { const r = $('.rola', cmp); $('.arraste', cmp).hidden = r.scrollWidth <= r.clientWidth + 1; });
vigiaRola.observe($('.rola', cmp));
const abreSel = recebida => { tabela(recebida); cmp.showModal(); $('.rola', cmp).scrollTop = 0; $('#cmp-t').focus({ preventScroll: true }); acerta(cmp); };
document.addEventListener('click', e => {
  const t = e.target, d = k => t.closest(`[data-${k}]`); let b;
  if (b = d('guarda')) { const id = b.dataset.guarda; if (sel.includes(id)) sel = sel.filter(x => x !== id); else if (sel.length === 4) return avisa('Dá para guardar até 4 imóveis'); else sel.push(id); guardaLocal(); pintaSel(); if (cmp.open) sel.length ? tabela() : cmp.close(); return; }
  if (b = d('abre')) { const da = b.closest('#comparar'); if (da) cmp.close(); return abre(b.dataset.abre, da ? sel : null); }
  if (b = t.closest('.torre')) return abre(b.dataset.id);
  if (b = d('ver')) return cena(b.dataset.ver);
  if (b = d('passo')) return passo(+b.dataset.passo);
  if (b = d('area')) return abreArea(+b.dataset.area);
  if (b = d('anda')) return vaiArea(areaAtual + +b.dataset.anda);
  if (b = d('mais-areas')) { const o = $$('.areas li[hidden]', ap); o.forEach(l => l.hidden = false); b.remove(); return $('button', o[0]).focus({ preventScroll: true }); }
  if (b = d('planta')) return abrePlanta(b.dataset.planta);
  if (b = d('visita')) return abrePedido(b.dataset.visita ? [b.dataset.visita] : sel);
  if (d('comparar')) return abreSel();
  if (b = d('envia')) return envia([b.dataset.envia]);
  if (d('copia')) return envia(sel);
  if (d('fecha')) return t.closest('dialog').close();
  if (t.matches('dialog.caixa')) { const r = t.getBoundingClientRect(); if (e.clientX < r.left || e.clientX > r.right || e.clientY < r.top || e.clientY > r.bottom) t.close(); }
});
/* link recebido: um imóvel abre a ficha dele; vários abrem a comparação */
let recebidos = []; if (location.hash.startsWith('#selecao=')) { try { recebidos = [...new Set(decodeURIComponent(location.hash.slice(9)).split(','))].filter(por).slice(0, 4); } catch { } }
if (recebidos.length > 1) sel = recebidos;
else try { sel = (localStorage.getItem('rochelle-viana') || '').split(',').filter(por).slice(0, 4); } catch { }
aplica(true); pintaSel();
if (recebidos.length > 1) abreSel(true); else if (recebidos.length) abre(recebidos[0], recebidos);
})();
