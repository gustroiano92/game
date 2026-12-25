// Voz do modo da Lívia (GDD 17.3): fala do aparelho em português do Brasil. Sem voz instalada, cala; os desenhos bastam.
/** @import {Fala} from '../contratos/tipos.js' */

/** A música abaixa enquanto isto for verdade. */
export const voz = { falando: false };

/** Vozes boas primeiro: as "natural/enhanced" e as conhecidas de cada sistema; por fim, qualquer uma pt-BR. */
const PREFERIDAS = [/natural|neural|enhanced|premium|aprimorad/i, /luciana|francisca|camila|vit[oó]ria|google/i];

/** @returns {Fala} */
export function criaFala() {
  const s = typeof speechSynthesis === 'undefined' ? null : speechSynthesis;
  /** @type {SpeechSynthesisVoice|null} */ let escolhida = null;
  /** Guardada fora: sem referência, o Chrome recolhe a fala no meio. @type {SpeechSynthesisUtterance|null} */ let atual = null;
  let relogio = 0, vigia = 0;

  function escolhe() {
    let vs = []; try { vs = s.getVoices(); } catch { /* alguns navegadores embutidos recusam */ }
    const br = vs.filter(v => /^pt[-_]br/i.test(v.lang));
    escolhida = PREFERIDAS.map(p => br.find(v => p.test(v.name))).find(Boolean) || br.find(v => v.default) || br[0] || null;
  }
  if (s) {
    escolhe();
    if (s.addEventListener) s.addEventListener('voiceschanged', escolhe); else s.onvoiceschanged = escolhe;
    // o iPhone só libera a voz se a primeira fala nascer de um toque
    const solta = () => { try { const u = new SpeechSynthesisUtterance(' '); u.volume = 0; s.speak(u); } catch { /* sem voz */ } escolhe(); };
    addEventListener('pointerup', solta, { once: true, capture: true });
    addEventListener('pagehide', () => { try { s.cancel(); } catch { /* já fechou */ } });
  }
  function fim() { voz.falando = false; clearTimeout(vigia); }

  return {
    diz(texto, { corta = true } = {}) {
      if (!s || !escolhida || !texto) return;
      if (!corta && voz.falando) return;
      const u = new SpeechSynthesisUtterance(texto);
      u.voice = escolhida; u.lang = 'pt-BR'; u.rate = .95; u.pitch = 1.15; u.volume = 1;
      u.onend = u.onerror = () => { if (atual === u) fim(); };
      atual = u;
      clearTimeout(relogio); clearTimeout(vigia);
      const vai = () => { voz.falando = true; try { s.resume(); s.speak(u); } catch { fim(); } vigia = window.setTimeout(fim, 900 + texto.length * 130); };
      // cancelar e falar no mesmo instante engole a frase no Safari
      if (s.speaking || s.pending) { s.cancel(); relogio = window.setTimeout(vai, 60); } else vai();
    },
    cala() { clearTimeout(relogio); if (s) { try { s.cancel(); } catch { /* nada a calar */ } } fim(); },
    temVoz: () => !!escolhida,
  };
}
