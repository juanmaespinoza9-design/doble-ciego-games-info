/* El corazón de la portada: partículas en 3D que laten, giran con el cursor y estallan como fuegos
   artificiales al hacer clic, para volver a armarse después. Adaptado del fondo animado del juego
   (motor/base.js). Sin este archivo, o con movimiento reducido, queda la imagen fija de la portada. */
(() => {
  const media = document.querySelector('.hero--film .hero__media');
  const img = media && media.querySelector(':scope > img');
  if (!media || !img || matchMedia('(prefers-reduced-motion: reduce)').matches) return;
  const fondo = new Image();
  fondo.onload = iniciar;
  fondo.src = 'img/portada-fondo.jpg';

  function iniciar() {
    const c = document.createElement('canvas');
    c.className = 'corazon';
    c.setAttribute('aria-hidden', 'true');
    media.insertBefore(c, img.nextSibling);
    const x = c.getContext('2d');
    const over = media.querySelector('.hero__over');
    const chico = innerWidth < 640;

    /* puntos sobre la superficie (x²+9/4y²+z²−1)³ − x²z³ − 9/80y²z³ = 0 */
    const P = [], N = chico ? 1500 : 2600, TONOS = [45, 350, 190, 280, 120, 20];
    for (let n = 0; P.length < N && n < 1200000; n++) {
      const a = Math.random() * 3 - 1.5, b = Math.random() * 3 - 1.5, d = Math.random() * 3 - 1.5, q = a * a + 2.25 * b * b + d * d - 1;
      if (Math.abs(q * q * q - a * a * d * d * d - 0.1125 * b * b * d * d * d) < 0.03)
        P.push({ a, b, d, oro: Math.random() < 0.12, ex: 0, ey: 0, vx: 0, vy: 0, h: TONOS[P.length % TONOS.length] });
    }
    const polvo = Array.from({ length: chico ? 30 : 60 }, () => ({ x: Math.random(), y: Math.random(), v: 0.00025 + Math.random() * 0.0007, s: 0.6 + Math.random() * 2, f: Math.random() * 6.28, a: Math.random() < 0.25 }));

    let W = 0, H = 0, dpr = 1, cx = 0, cy = 0, R0 = 1, ancho = true, pieY = 0, pieAmp = 0;
    const medir = () => {
      dpr = Math.min(devicePixelRatio || 1, 1.5);
      W = media.clientWidth; H = media.clientHeight;
      c.width = W * dpr; c.height = H * dpr;
      ancho = W >= 900;
      const libre = ancho ? H : Math.max(120, H - (over ? over.offsetHeight : 0));
      cx = ancho ? W * 0.71 : W * 0.5;
      cy = ancho ? H * 0.45 : libre * 0.5;
      R0 = ancho ? Math.min(W * 0.19, H * 0.3) : Math.min(W * 0.36, libre * 0.38);
      pieY = ancho ? H * 0.9 : libre * 1.02; pieAmp = ancho ? H * 0.11 : libre * 0.1;
    };
    const g = (p, m, s) => Math.exp(-((p - m) * (p - m)) / (s * s));
    const latido = p => g(p, 0.12, 0.05) + 0.55 * g(p, 0.36, 0.07);
    const onda = p => 0.12 * g(p, 0.2, 0.035) - 0.15 * g(p, 0.37, 0.012) + g(p, 0.4, 0.014) - 0.25 * g(p, 0.435, 0.014) + 0.28 * g(p, 0.66, 0.06);

    /* estado: giro que suma el usuario, inclinación hacia el cursor, y el estallido */
    let giro = 0, vGiro = 0, incl = 0, inclObj = 0, estalla = 0, tEst = 0, golpe = 0;
    let raf = null, visible = true, pausado = false;

    function cuadro(ms) {
      raf = null;
      const t = ms / 1000, per = 1.05, fase = (t / per) % 1;
      x.setTransform(dpr, 0, 0, dpr, 0, 0); x.globalCompositeOperation = 'source-over';
      { const k = Math.max(W / fondo.naturalWidth, H / fondo.naturalHeight), fw = fondo.naturalWidth * k, fh = fondo.naturalHeight * k; x.drawImage(fondo, (W - fw) / 2, (H - fh) / 2, fw, fh); }
      x.globalCompositeOperation = 'lighter';
      for (const q of polvo) {
        q.y -= q.v; if (q.y < -0.02) { q.y = 1.02; q.x = Math.random(); }
        const al = 0.18 + 0.3 * (0.5 + 0.5 * Math.sin(t * 1.3 + q.f));
        x.fillStyle = q.a ? `rgba(255,217,138,${al.toFixed(2)})` : `rgba(150,185,255,${al.toFixed(2)})`;
        x.beginPath(); x.arc((q.x + 0.012 * Math.sin(t * 0.4 + q.f)) * W, q.y * H, q.s, 0, 6.283); x.fill();
      }
      /* trazo de electrocardiograma al pie */
      const by = pieY, amp = pieAmp, cur = ((t / (per * 4)) % 1) * W; x.lineCap = 'round';
      for (let px = 0; px < W; px += 5) {
        const dd = ((cur - px) + W) % W, al = Math.max(0, 1 - dd / (W * 0.8)) * 0.9; if (al <= 0.01) continue;
        const y0 = by - onda(((px / W) * 4) % 1) * amp, y1 = by - onda((((px + 5) / W) * 4) % 1) * amp;
        x.strokeStyle = `rgba(255,60,90,${(al * 0.25).toFixed(3)})`; x.lineWidth = 9; x.beginPath(); x.moveTo(px, y0); x.lineTo(px + 5, y1); x.stroke();
        x.strokeStyle = `rgba(255,170,180,${al.toFixed(3)})`; x.lineWidth = 2.2; x.beginPath(); x.moveTo(px, y0); x.lineTo(px + 5, y1); x.stroke();
      }
      /* el corazón */
      giro += vGiro; vGiro *= 0.94; incl += (inclObj - incl) * 0.08; golpe *= 0.9;
      const lat = latido(fase), R = R0 * (1 + 0.08 * lat + 0.25 * golpe);
      const an = Math.sin(t * 0.55) * 0.75 + giro, co = Math.cos(an), si = Math.sin(an);
      const dt = estalla ? t - tEst : 0, vuelve = estalla && dt > 1.7;
      const brillo = estalla && !vuelve ? Math.max(0.25, 1 - dt / 2.2) : 1;
      const halo = x.createRadialGradient(cx, cy, 0, cx, cy, R * 2.2);
      halo.addColorStop(0, `rgba(200,16,46,${((0.28 + 0.2 * lat) * (estalla ? 0.4 : 1)).toFixed(3)})`); halo.addColorStop(1, 'rgba(200,16,46,0)');
      x.fillStyle = halo; x.fillRect(cx - R * 2.2, cy - R * 2.2, R * 4.4, R * 4.4);
      let lejos = 0;
      for (let i = 0; i < P.length; i++) {
        const p = P[i], xr = p.a * co - p.b * si, yr = p.a * si + p.b * co, k = 3.4 / (3.4 + yr), cerca = (1.2 - yr) / 2.4;
        const hx = cx + xr * R * k, hy = cy - (p.d - 0.1 + incl * yr * 0.35) * R * k;
        const tam = (1 + 2.6 * cerca) * (1 + lat * 0.5) * (ancho ? 1 : 0.8), al = (0.2 + 0.8 * cerca) * (ancho ? 1 : 0.6);
        if (estalla) {
          if (vuelve) { p.ex *= 0.9; p.ey *= 0.9; p.vx = p.vy = 0; }
          else { p.vx *= 0.985; p.vy = p.vy * 0.985 + 0.05; p.ex += p.vx; p.ey += p.vy; }
          lejos = Math.max(lejos, Math.abs(p.ex) + Math.abs(p.ey));
          const sx = hx + p.ex, sy = hy + p.ey;
          if (!vuelve) {
            x.strokeStyle = `hsla(${p.h},100%,${(55 + 25 * brillo) | 0}%,${(brillo * (0.35 + 0.65 * cerca)).toFixed(2)})`;
            x.lineWidth = 1 + 1.8 * brillo; x.beginPath(); x.moveTo(sx - p.vx * 2.2, sy - p.vy * 2.2); x.lineTo(sx, sy); x.stroke();
            continue;
          }
          x.fillStyle = `hsla(${p.h},100%,70%,${al.toFixed(3)})`; x.fillRect(sx - tam / 2, sy - tam / 2, tam, tam);
          continue;
        }
        x.fillStyle = p.oro ? `rgba(255,217,138,${al.toFixed(3)})` : `rgba(255,${(50 + 110 * lat * cerca) | 0},${(80 + 40 * cerca) | 0},${al.toFixed(3)})`;
        x.fillRect(hx - tam / 2, hy - tam / 2, tam, tam);
      }
      if (vuelve && lejos < 1.5) { estalla = 0; for (const p of P) p.ex = p.ey = 0; golpe = 1; }
      x.globalCompositeOperation = 'source-over';
      andar();
    }
    const andar = () => { if (!raf && visible && !pausado && !document.hidden) raf = requestAnimationFrame(cuadro); };

    function estallar() {
      if (estalla) return;
      estalla = 1; tEst = performance.now() / 1000;
      const f = R0 / 150;
      for (const p of P) {
        const a = Math.random() * 6.283, v = (Math.random() < 0.33 ? 0.55 : 1) * (2 + Math.random() * 6.5) * f;
        p.vx = Math.cos(a) * v * 1.15; p.vy = Math.sin(a) * v - 1.2 * f;
        p.h = TONOS[(Math.random() * TONOS.length) | 0];
      }
      andar();
    }

    /* cursor: sobre el corazón gira con el arrastre y se inclina hacia donde está el puntero */
    const pos = e => { const r = media.getBoundingClientRect(); return [e.clientX - r.left, e.clientY - r.top]; };
    const encima = (px, py) => Math.hypot(px - cx, py - cy) < R0 * 1.25;
    let baja = null;
    media.addEventListener('pointermove', e => {
      const [px, py] = pos(e), en = encima(px, py);
      media.style.cursor = baja ? 'grabbing' : en ? 'grab' : '';
      inclObj = Math.max(-1, Math.min(1, (py - cy) / (R0 * 2)));
      if (baja && e.pointerType === 'mouse') { const dx = px - baja.x; vGiro = dx * 0.006; baja.x = px; baja.mov += Math.abs(dx); }
      else if (e.pointerType === 'mouse' && !estalla) vGiro += ((px - cx) / W) * 0.0016;
    });
    media.addEventListener('pointerleave', () => { inclObj = 0; baja = null; media.style.cursor = ''; });
    media.addEventListener('pointerdown', e => { const [px, py] = pos(e); if (encima(px, py) && !e.target.closest('a, button')) baja = { x: px, y: py, mov: 0, t: e.pointerType }; });
    media.addEventListener('pointerup', e => {
      if (!baja) return;
      const [px, py] = pos(e), quieto = baja.mov < 6 && Math.hypot(px - baja.x, py - baja.y) < 12;
      baja = null; media.style.cursor = '';
      if (quieto && encima(px, py)) estallar();
    });
    media.addEventListener('pointercancel', () => { baja = null; });

    /* el disco de pausa del sistema (algo que se mueve solo más de 5 segundos necesita uno) */
    const PAUSA = '<svg viewBox="0 0 16 16" aria-hidden="true"><rect x="4.25" y="3.25" width="2.75" height="9.5" rx="0.9"/><rect x="9" y="3.25" width="2.75" height="9.5" rx="0.9"/></svg>';
    const SIGUE = '<svg viewBox="0 0 16 16" aria-hidden="true"><path d="M5.25 3.7v8.6c0 .62.68 1 1.2.66l6.5-4.3c.47-.31.47-1 0-1.32l-6.5-4.3c-.52-.34-1.2.04-1.2.66Z"/></svg>';
    const b = document.createElement('button');
    b.type = 'button'; b.className = 'loop-pause corazon-pausa';
    const rotulo = () => { const l = pausado ? 'Reanudar la animación' : 'Pausar la animación'; b.innerHTML = pausado ? SIGUE : PAUSA; b.setAttribute('aria-label', l); b.title = l; b.setAttribute('aria-pressed', String(pausado)); };
    b.addEventListener('click', () => { pausado = !pausado; rotulo(); andar(); });
    rotulo(); media.append(b);

    new ResizeObserver(() => { medir(); andar(); }).observe(media);
    new IntersectionObserver(es => { visible = es[0].isIntersecting; andar(); }).observe(media);
    document.addEventListener('visibilitychange', andar);
    medir(); andar();
  }
})();
