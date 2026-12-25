// Caderneta (GDD 14.5): o prédio da frente no índice, uma página por freguês, o calendário de carimbos e um desenho da Lívia no fim.
// É memória, não manual: só aparece o que a loja já viu acontecer.
import { FREGUESES } from '../contratos/fregueses.js';
import { reais, numeroDe } from '../comum/util.js';
import { PRODUTOS } from '../contratos/produtos.js';
import { el, desenho, botao } from './dom.js';
import { mercadoria, carimbo } from './icones.js';
import { retrato, recorte, menina } from './retrato.js';
import { T, FESTA, LEMBRANCAS, DIAS_DO_JOGO, CARIMBOS, costume } from './textos.js';

const PAGINAS = 19;   // 0 prédio, 1..16 fregueses, 17 calendário, 18 desenho
const nivel = v => v >= 6 ? 3 : v >= 3 ? 2 : v >= 1 ? 1 : 0;
const CORTINA = ['#B8574F', '#5E86A8', '#6F9A6B', '#B98A4A', '#8D6FA8', '#4F9A94', '#C27A93', '#7D7364'];

/** A janela da pessoa: cortina fechada, luz fraca, acesa com um objeto, acesa com ela. */
function janela(n, v) {
  const k = nivel(v), f = FREGUESES[n], cor = CORTINA[(n * 3) % 8], luz = ['#3B3A48', '#A8803F', '#FFD98A', '#FFE3A1'][k];
  const objeto = `<g transform="translate(24 41) scale(.44)">${mercadoria(f.costume.pao ? 'pao' : f.costume.itens[0] || 'frios')}</g>`.replace('<svg ', '<svg width="48" height="48" ');
  const pessoa = k === 3 ? `<svg x="9" y="10" width="42" height="56" viewBox="4 14 82 110">${retrato(f.aparencia, { feliz: 1 }).replace(/^<svg[^>]*>|<\/svg>$/g, '').replace(/<rect width="90"[^>]*>|<path d="M0 0h90[^>]*>/g, '')}</svg>` : '';
  const c = k === 0 ? 'M6 6h48v60H6Z' : k === 1 ? 'M6 6h20c0 24-3 44-8 60H6ZM54 6H34c0 24 3 44 8 60h12Z' : 'M6 6h12c0 20-3 32-12 40ZM54 6H42c0 20 3 32 12 40Z';
  return `<svg viewBox="0 0 60 74" fill="none" stroke="#2A1C16" stroke-width="2.2" stroke-linejoin="round" stroke-linecap="round"><rect x="6" y="6" width="48" height="60" fill="${luz}"/>${k < 3 ? '<path d="M30 6v60M6 34h48" stroke-width="1.6" opacity=".6"/>' : ''}${pessoa}<path d="${c}" fill="${cor}"/>${k === 0 ? '<path d="M16 8v56M26 8v56M36 8v56M46 8v56" stroke-width="1.2" opacity=".45"/>' : ''}<rect x="6" y="6" width="48" height="60"/>${k === 2 ? objeto : ''}<path d="M2 66h56v6H2Z" fill="#E9DFC9"/></svg>`;
}
/** Vínculo em pauzinhos, como quem conta na folha: quatro em pé e um atravessado. */
function riscos(v) {
  let d = '', s = ''; for (let i = 0; i < 6; i++) { const cheio = i < v, x = i < 5 ? 8 + i * 10 : 66, l = i === 4 ? 'M3 25 46 6' : `M${x} ${5 + (i * 3) % 4}l${(i % 3) - 1} 21`; if (cheio) d += l; else s += l; }
  return `<svg viewBox="0 0 74 32" fill="none" stroke-width="3.4" stroke-linecap="round"><path d="${s}" stroke="#2A1C16" opacity=".14"/><path d="${d}" stroke="#1F3FA8"/></svg>`;
}
/** Desenho de giz de cera; ganha gente e festa conforme a rua cresce. */
function giz(s, acesas) {
  const g = (d, cor, l = 4.5) => `<path d="${d}" stroke="${cor}" stroke-width="${l}"/>`, boneco = (x, y, cor, cab, e = 1) => `<g transform="translate(${x} ${y}) scale(${e})">${g('M0-26a9 9 0 1 0 .1 0M-3-18l0 0M4-18l0 0M-4-13c2 3 6 3 8 0', '#3A1C0E', 2.6)}${g('M-10-24c-2-10 22-10 20 1M-9-27l-5 5M9-27l5 5', cab, 5)}${g('M0-7 -9 14H9ZM-3-2l-3 14M2-2l3 14', cor)}${g('M-5-2-16-8M5-2 16-8M-4 14v11M4 14v11', '#3A1C0E', 2.8)}</g>`;
  const festa = FESTA.filter(f => s.cofrinho >= f.v).length;
  return `<svg viewBox="0 0 300 300" fill="none" stroke-linecap="round" stroke-linejoin="round" class="giz">${g('M12 262c60-6 190 4 276-2M20 268c80-4 170 4 262-1', '#3FA35A', 5)}${g('M60 258V130h176v128M56 130l92-46 94 46Z', '#D8182B', 5)}${g('M68 140h160M70 149h158M69 158h158', '#D8182B', 3)}${g('M126 258v-70h46v70', '#1F3FA8')}${g('M80 184h30v28H80ZM190 184h30v28h-30Z', '#F58A1F')}${g('M246 44a18 18 0 1 0 .1 0M246 30v-14M270 60l14 4M224 48l-12-6M262 32l10-12', '#FFB400', 5)}<text x="148" y="118" font-family="'Baloo 2'" font-weight="800" font-size="24" text-anchor="middle" fill="#D8182B" transform="rotate(-3 148 118)">MIX</text>
${boneco(40, 236, '#A5E3A6', '#3A1C0E', 1.05)}${boneco(262, 242, '#FF6FA5', '#6A3C1E', .8)}${boneco(150, 232, '#1E1F25', '#2C170D', 1.25)}${Array.from({ length: Math.min(8, acesas) }, (_, i) => boneco(92 + i * 17 + (i > 2 ? 26 : 0), 262 - (i % 2) * 5, CORTINA[i], '#6B4226', .52)).join('')}
${festa > 0 ? g('M10 60c40 26 80 26 120 4M130 64c40 20 60 16 90 2', '#8D6FA8', 3) + [24, 48, 72, 98, 150, 180, 205].map((x, i) => g(`M${x} ${74 - (i % 3) * 2}l0 6`, ['#D8182B', '#FFB400', '#1FA6D9'][i % 3], 8)).join('') : ''}${festa > 3 ? [[20, 170, '#D8182B'], [284, 150, '#1FA6D9'], [274, 176, '#FFB400']].map(([x, y, c]) => g(`M${x} ${y}a9 11 0 1 0 .1 0M${x} ${y + 22}c4 8-4 14 0 22`, String(c), 3.4)).join('') : ''}${g('M178 60c-3-6-11-3-8 3 2 4 8 8 8 8s7-4 8-8c2-6-6-9-8-3Z', '#FF4F9E', 4)}
<text x="150" y="292" font-family="'Baloo 2'" font-weight="800" font-size="19" text-anchor="middle" fill="#1F3FA8" transform="rotate(-2 150 292)">Lívia e Cecilia</text></svg>`;
}

/** @param {any} ctx */
export function fazCaderneta(ctx) {
  const { salvar, som } = ctx, s = salvar.le(), fregueses = s.fregueses, larga = () => innerWidth >= 760 && innerWidth > innerHeight * 1.05;
  const vinculo = n => fregueses[n] ? fregueses[n].v : 0, visto = n => !!(fregueses[n] && fregueses[n].visitas > 0);
  const acesas = Object.keys(FREGUESES).map(Number).filter(n => vinculo(n) >= 1).length;
  const mao = (texto, semente = texto) => { const n = el('span', 'a-mao'); n.setAttribute('aria-label', texto); const h = numeroDe(semente); for (const [i, p] of texto.split(' ').entries()) { const w = el('span', '', p + ' '); w.style.transform = `translateY(${((h >> (i % 8)) & 3) - 1.5}px)`; w.setAttribute('aria-hidden', 'true'); n.append(w); } return n; };

  function predio() {
    const grade = el('div', 'predio');
    for (let n = 1; n <= 16; n++) { const b = botao({ classe: 'janela', rotulo: visto(n) ? FREGUESES[n].nome : 'Alguém que ainda não veio', ao: () => abre(n) }); b.append(desenho(janela(n, vinculo(n)))); grade.append(b); }
    return el('div', 'folha', el('h2', '', 'A rua da frente'), el('div', 'predio-corpo', grade, el('div', 'predio-porta')), el('p', 'resumo', mao(acesas ? `${acesas} de 16 janelas acesas` : 'Todas as janelas apagadas... por enquanto')));
  }
  function pessoa(n) {
    const f = FREGUESES[n], x = fregueses[n], veio = visto(n);
    const foto = el('div', 'foto', desenho(veio ? retrato(f.aparencia, { feliz: Math.min(1, .2 + x.v * .16) }) : recorte()), el('i', 'fita'));
    const topo = el('div', 'pessoa-topo', foto, el('div', 'pessoa-lado', desenho(janela(n, vinculo(n)), 'janelinha'), veio ? desenho(riscos(x.v), 'riscos') : null));
    if (veio) { const r = /** @type {any} */ (topo.querySelector('.riscos')); r.setAttribute('role', 'img'); r.setAttribute('aria-hidden', 'false'); r.setAttribute('aria-label', `Amizade: ${x.v} de 6`); }
    const folha = el('div', 'folha', topo, el('h2', '', veio ? f.nome : 'Quem será?'));
    if (!veio) { folha.append(el('p', 'nota-lapis', 'Mora na frente. Ainda não apareceu na loja.')); return folha; }
    const pede = costume(f.costume, x.sabe);
    if (pede.length) folha.append(el('ul', 'costume', ...pede.map(([item, texto]) => el('li', '', desenho(mercadoria(item)), mao(texto, texto + n)))));
    const notas = [], l = x.lembra[0];
    if (l) { const [q, dia] = l, falta = /^faltou:(.+)$/.exec(q); notas.push(`Dia ${dia}: ` + (falta ? `faltou ${PRODUTOS[falta[1]] ? PRODUTOS[falta[1]].nome.toLowerCase() : falta[1]}` : (LEMBRANCAS[q] || '').toLowerCase())); }
    if (x.sabe.includes('conversa')) notas.push('Adora conversar com ' + f.conversa.map(k => FREGUESES[k].nome).join(' e '));
    if (x.presente && f.presente) notas.push('Deu de presente: ' + f.presente.nome.toLowerCase());
    notas.push(x.visitas === 1 ? 'Veio uma vez' : `Já veio ${x.visitas} vezes`);
    folha.append(el('ul', 'notas', ...notas.map(t => el('li', '', mao(t, t + n)))));
    return folha;
  }
  function calendario() {
    const dias = el('ol', 'dias');
    for (let d = 1; d <= DIAS_DO_JOGO; d++) { const x = s.dias[d], c = el('li', d === s.dia ? 'hoje' : '', String(d)); if (x) { c.append(desenho(carimbo(x.carimbo, ''))); c.setAttribute('aria-label', `Dia ${d}: ${CARIMBOS[x.carimbo]}, ${reais(x.venda)}`); } if (d === DIAS_DO_JOGO) c.classList.add('festa'); dias.append(c); }
    const falta = FESTA.find(f => s.cofrinho < f.v);
    return el('div', 'folha', el('h2', '', 'Os dias'), dias,
      el('div', 'cofre plano', desenho(mercadoria('porquinho')), el('div', 'cofre-lado', el('b', '', reais(s.cofrinho)), el('ul', 'metas', ...FESTA.map(f => el('li', s.cofrinho >= f.v ? 'feito' : f === falta ? 'agora' : '', el('span', '', f.nome), el('span', '', reais(f.v))))))),
      s.qualquer ? el('p', 'resumo', mao(`Um dia qualquer: ${reais(s.qualquer.venda)}`)) : null);
  }
  const rabisco = () => el('div', 'folha folha-giz', desenho(giz(s, acesas)));
  const faz = i => i < 0 || i >= PAGINAS ? null : i === 0 ? predio() : i <= 16 ? pessoa(i) : i === 17 ? calendario() : rabisco();

  let dupla = larga(), i = 0, vira = 0;
  const esq = el('div', 'pagina esq'), dir = el('div', 'pagina dir'), espiral = el('div', 'espiral'), livro = el('div', 'livro', esq, espiral, dir);
  const antes = botao({ classe: 'redondo passa', rotulo: 'Página anterior', ao: () => passa(-1) }), depois = botao({ classe: 'redondo passa', rotulo: 'Próxima página', ao: () => passa(1) });
  antes.append(desenho('<svg viewBox="0 0 24 24"><path d="M15 4 7 12l8 8" fill="none" stroke="#2A1C16" stroke-width="3.4" stroke-linecap="round" stroke-linejoin="round"/></svg>')); depois.append(desenho('<svg viewBox="0 0 24 24"><path d="m9 4 8 8-8 8" fill="none" stroke="#2A1C16" stroke-width="3.4" stroke-linecap="round" stroke-linejoin="round"/></svg>'));
  const volta = botao({ classe: 'redondo volta', icone: 'voltar', rotulo: T.voltar, ao: () => i ? abre(0) : ctx.volta() }), onde = el('p', 'onde'); onde.setAttribute('aria-live', 'polite');
  const no = el('div', 'centro caderneta', livro, el('div', 'pe', volta, antes, onde, depois));

  /** Em duas páginas, o prédio e o calendário abrem juntos: é o resumo inteiro numa olhada. */
  function poe() {
    livro.classList.toggle('dupla', dupla);
    if (dupla) { const par = i === 0 ? [0, 17] : [1 + Math.floor((i - 1) / 2) * 2, 2 + Math.floor((i - 1) / 2) * 2]; if (i > 16) { par[0] = 18; par[1] = -1; } esq.replaceChildren(faz(par[0]) || ''); dir.replaceChildren(faz(par[1]) || el('div', 'folha')); esq.hidden = false; } else { esq.hidden = true; dir.replaceChildren(faz(i)); }
    antes.disabled = i === 0; depois.disabled = i >= PAGINAS - 1;
    onde.textContent = i === 0 ? 'Índice' : i <= 16 ? `${i} de 16` : i === 17 ? 'Calendário' : 'Fim';
    const rolo = dir.querySelector('.folha'); if (rolo) rolo.scrollTop = 0;
  }
  function abre(n) {
    if (n === i || n < 0 || n >= PAGINAS) return;
    const lado = n > i ? 1 : -1; i = n; som.toca('papel:' + (vira++ & 1), { vol: .7 });
    if (ctx.calmo() || !dir.animate) { poe(); return; }
    const folha = lado > 0 ? dir : dupla ? esq : dir;
    folha.animate([{ transform: 'none', opacity: 1 }, { transform: `perspective(1400px) rotateY(${lado > 0 ? -70 : 70}deg)`, opacity: .4 }], { duration: 120, easing: 'ease-in' }).onfinish = () => { poe(); folha.animate([{ transform: `perspective(1400px) rotateY(${lado > 0 ? 50 : -50}deg)`, opacity: .4 }, { transform: 'none', opacity: 1 }], { duration: 150, easing: 'ease-out' }); };
  }
  function passa(k) { let n = i + k; if (dupla) { n = i === 0 ? (k > 0 ? 1 : 0) : i > 16 ? 15 : (1 + Math.floor((i - 1) / 2) * 2) + k * 2; if (n < 0) n = 0; if (n === 17) n = 18; } abre(Math.max(0, Math.min(PAGINAS - 1, n))); }

  // passar com o dedo
  let x0 = 0, y0 = 0, dedo = -1;
  livro.addEventListener('pointerdown', ev => { dedo = ev.pointerId; x0 = ev.clientX; y0 = ev.clientY; });
  livro.addEventListener('pointerup', ev => { if (ev.pointerId !== dedo) return; dedo = -1; const dx = ev.clientX - x0; if (Math.abs(dx) > 44 && Math.abs(dx) > Math.abs(ev.clientY - y0) * 1.4) passa(dx < 0 ? 1 : -1); });
  no.addEventListener('keydown', ev => { if (ev.key === 'ArrowRight' || ev.key === 'ArrowLeft') { ev.preventDefault(); passa(ev.key === 'ArrowRight' ? 1 : -1); } });
  poe();
  return { no, foco: volta, nome: T.caderneta, tamanho() { if (larga() !== dupla) { dupla = !dupla; poe(); } }, volta() { if (i) { abre(0); return true; } return false; } };
}
