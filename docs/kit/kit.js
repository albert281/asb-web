// Ayudas del kit: devuelven HTML (cadenas) y mantienen en marcha los mandos. Sin dependencias.
const HW = {
  esc: (t) => String(t).replace(/[&<>"']/g, (c) => '&#' + c.charCodeAt(0) + ';'),
  num: (v, d = 0) => v.toLocaleString('es-ES', { minimumFractionDigits: d, maximumFractionDigits: d, useGrouping: 'always' }),
  // DSEG7 no tiene coma ni simbolos: los decimales van con punto y la unidad, fuera, en otra fuente
  seg(t) { const s = HW.esc(String(t).replace(',', '.')); return `<span class="seg" data-f="${s.replace(/\d/g, '8')}">${s}</span>`; },
  ponSeg(el, t) { const s = String(t).replace(',', '.'); el.textContent = s; el.dataset.f = s.replace(/\d/g, '8'); },

  sonido: true,
  clic(f = 1500) {                       // golpe mecanico corto; f mas baja = pieza mas pesada. Solo desde un gesto del usuario
    if (!HW.sonido) return;
    try {
      const A = HW.ac = HW.ac || new (window.AudioContext || window.webkitAudioContext)(); if (A.state === 'suspended') A.resume();
      const o = A.createOscillator(), g = A.createGain(), t = A.currentTime;
      o.type = 'square'; o.frequency.setValueAtTime(f, t); o.frequency.exponentialRampToValueAtTime(f / 8, t + .03);
      g.gain.setValueAtTime(.14, t); g.gain.exponentialRampToValueAtTime(.0001, t + .04);
      o.connect(g); g.connect(A.destination); o.start(t); o.stop(t + .05);
    } catch (e) {}
  },

  tornillos: () => ['si', 'sd', 'ii', 'id'].map((c) => `<span class="tornillo ${c}" aria-hidden="true"></span>`).join(''),
  palanca: (id, nombre, on) => `<div style="display:flex;flex-direction:column;align-items:center;gap:2px;min-width:82px"><button class="palanca" id="${id}" aria-label="${HW.esc(nombre)}" aria-pressed="${!!on}"></button><span class="etiqueta" style="position:relative;display:flex;align-items:center;gap:9px;font-size:12px"><span class="led${on ? ' on' : ''}" id="${id}-led"></span>${HW.esc(nombre)}</span></div>`,

  // Perilla continua o por pasos. barrido = grados totales; d = diametro en px
  perilla({ id, nombre, min = 0, max = 100, paso = 1, valor = min, barrido = 270, d = 132, negra = false }) {
    return `<div class="perilla${negra ? ' negra' : ''}" data-barrido="${barrido}" style="--d:${d}px;--a:${HW.ang(valor, min, max, barrido)}"><i></i><input id="${id}" type="range" min="${min}" max="${max}" step="${paso}" value="${valor}" aria-label="${HW.esc(nombre)}"></div>`;
  },
  ang: (v, min, max, barrido) => (-barrido / 2 + barrido * (v - min) / (max - min)).toFixed(1) + 'deg',
  fader({ id, nombre, min = 0, max = 100, paso = 1, valor = min }) {
    const r = Array.from({ length: 16 }, (_, i) => { const y = (25 + i * 10).toFixed(1), g = i % 5 === 0; return [[g ? 3 : 9, 17], [39, g ? 53 : 47]].map(([a, b]) => `<line x1="${a}" x2="${b}" y1="${y}" y2="${y}" stroke="currentColor" stroke-width="${g ? 1.2 : .7}"/>`).join(''); }).join('');
    return `<div class="fader" style="--v:${(valor - min) / (max - min)}"><svg aria-hidden="true" width="56" height="200">${r}</svg><input id="${id}" type="range" min="${min}" max="${max}" step="${paso}" value="${valor}" aria-label="${HW.esc(nombre)}"></div>`;
  },

  // Esfera de medidor. Pivote en (150,214), arco de radio 152, recorrido de -40 a 40 grados
  medidor({ id, min = 0, max = 100, mayor = 20, menor = 5, rojo = null, rotulo = '', pie = '' }) {
    const P = (v, r) => { const a = (-40 + 80 * (v - min) / (max - min)) * Math.PI / 180; return [150 + r * Math.sin(a), 214 - r * Math.cos(a)].map((x) => x.toFixed(1)); };
    const arco = (a, b, r) => `M${P(a, r).join(' ')}A${r} ${r} 0 0 1 ${P(b, r).join(' ')}`, N = '#1d1a14', R = '#a8321f', tope = rojo ?? max;
    let s = `<path d="${arco(min, tope, 152)}" fill="none" stroke="${N}" stroke-width="1.1"/>`;
    if (rojo != null) s += `<path d="${arco(rojo, max, 149.5)}" fill="none" stroke="${R}" stroke-width="6"/>`;
    for (let k = 0; min + k * menor <= max + 1e-9; k++) {
      const v = min + k * menor, g = Math.abs((v - min) / mayor % 1) < 1e-6, c = rojo != null && v > rojo ? R : N, [x, y] = P(v, 152), [X, Y] = P(v, g ? 165 : 159);
      s += `<line x1="${x}" y1="${y}" x2="${X}" y2="${Y}" stroke="${c}" stroke-width="${g ? 1.7 : .9}"/>`;
      if (g) { const [a, b] = P(v, 172); s += `<text x="${a}" y="${b}" transform="rotate(${(-40 + 80 * (v - min) / (max - min)).toFixed(1)} ${a} ${b})" text-anchor="middle" font-size="13" font-weight="600" fill="${c}">${HW.num(v, v % 1 ? 1 : 0)}</text>`; }
    }
    return `<div class="medidor" id="${id}" role="img" data-min="${min}" data-max="${max}"><div><svg aria-hidden="true" width="300" height="212" viewBox="0 0 300 212">${s}<text x="150" y="112" text-anchor="middle" font-size="13" font-weight="500" fill="${N}">${HW.esc(rotulo)}</text></svg><u></u><i></i></div><footer>${pie}</footer></div>`;
  },
  aguja(el, v) { const a = +el.dataset.min, b = +el.dataset.max, t = Math.max(0, Math.min(1.033, (v - a) / (b - a))); el.style.setProperty('--a', (-40 + 80 * t).toFixed(2) + 'deg'); },
  // Coloca un range desde codigo (al reiniciar, por ejemplo) y mueve tambien su pieza
  pon(input, v) { input.value = v; HW.mueve(input); },
  mueve(r) {
    const p = r.parentElement, a = +r.min, b = +r.max;
    if (p.matches('.perilla')) p.style.setProperty('--a', HW.ang(+r.value, a, b, +p.dataset.barrido));
    if (p.matches('.fader')) p.style.setProperty('--v', (r.value - a) / (b - a));
  }
};
document.addEventListener('input', (e) => { if (e.target.matches('.perilla input,.fader input')) HW.mueve(e.target); });
