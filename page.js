{
  const $ = (i) => document.getElementById(i), D = JSON.parse($('data').textContent), root = document.documentElement;
  const calm = matchMedia('(prefers-reduced-motion: reduce)'), upright = matchMedia('(max-aspect-ratio: 1/1)'), narrow = matchMedia('(max-width: 760px)');
  const cinema = $('cinema'), room = $('room'), tv = $('tv'), station = $('station'), other = $('other'), wait = (ms) => new Promise((r) => setTimeout(r, ms));

  // ------------------------------------------------------------------ the light
  // The room was computed once. What its lamps give, and what the left, the middle and the
  // right of the television give, are four pictures: here they are added up, with the colours
  // of what the television shows. (film/kit/room.js does the same for the films.)
  let gl, tell, sheets = [], now = D.stills.home.slice(), aim = now.slice(), look = '', ready = false, view = null;
  const shader = `precision highp float; varying vec2 u; uniform sampler2D a, b, c, d; uniform vec4 v; uniform vec3 l, m, r; uniform vec2 s;
    vec3 on(sampler2D t, float top) { return pow(texture2D(t, clamp(v.xy + u * v.zw, 0., 1.)).rgb, vec3(2.4)) * top; }
    void main() { vec3 x = on(a, 4.) + l * on(b, 1.) + m * on(c, 1.) + r * on(d, 1.); x = clamp(x * (2.51 * x + .03) / (x * (2.43 * x + .59) + .14), 0., 1.);
      x = mix(x * 12.92, 1.055 * pow(max(x, 1e-5), vec3(1. / 2.4)) - .055, step(.0031308, x)); float g = fract(sin(dot(gl_FragCoord.xy, vec2(12.9898, 78.233))) * 43758.5453) - .5; gl_FragColor = vec4(x + g / 200., 1.); }`;
  const start = () => {
    gl = $('light').getContext('webgl', { alpha: false, antialias: false, powerPreference: 'low-power' }); if (!gl) return;
    const p = gl.createProgram(), part = (k, s) => { const x = gl.createShader(k); gl.shaderSource(x, s); gl.compileShader(x); gl.attachShader(p, x); };
    part(gl.VERTEX_SHADER, 'attribute vec2 p; varying vec2 u; void main() { u = vec2(p.x + 1., 1. - p.y) / 2.; gl_Position = vec4(p, 0., 1.); }'); part(gl.FRAGMENT_SHADER, shader);
    gl.linkProgram(p); if (!gl.getProgramParameter(p, gl.LINK_STATUS)) { gl = null; return; }
    gl.useProgram(p); gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer()); gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW); gl.enableVertexAttribArray(0); gl.vertexAttribPointer(gl.getAttribLocation(p, 'p'), 2, gl.FLOAT, false, 0, 0);
    tell = (n) => gl.getUniformLocation(p, n); ['a', 'b', 'c', 'd'].forEach((n, i) => gl.uniform1i(tell(n), i));
    sheets = [0, 1, 2, 3].map((n) => { const t = gl.createTexture(); gl.activeTexture(gl.TEXTURE0 + n); gl.bindTexture(gl.TEXTURE_2D, t); for (const [a, b] of [[gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE], [gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE], [gl.TEXTURE_MIN_FILTER, gl.LINEAR], [gl.TEXTURE_MAG_FILTER, gl.LINEAR]]) gl.texParameteri(gl.TEXTURE_2D, a, b); return t; });
  };
  const dull = () => { ready = false; look = ''; $('light').classList.remove('on'); }; // the picture of the room is under it
  $('light').addEventListener('webglcontextlost', (e) => { e.preventDefault(); dull(); }); $('light').addEventListener('webglcontextrestored', () => { start(); place(); });
  const picture = async (src) => { const a = await fetch(src); if (!a.ok) throw Error(src); const i = new Image(), u = URL.createObjectURL(await a.blob()); i.src = u; await i.decode(); URL.revokeObjectURL(u); return i; };
  const furnish = async (k) => { // the four pictures of a shape of the room
    if (!gl || look === k) return; dull(); look = k;
    try { const l = await Promise.all(['lamps', 'left', 'middle', 'right'].map((n) => picture(`media/room-${k}-${n}.webp`))); if (look !== k) return;
    l.forEach((i, n) => { gl.activeTexture(gl.TEXTURE0 + n); gl.bindTexture(gl.TEXTURE_2D, sheets[n]); gl.pixelStorei(gl.UNPACK_COLORSPACE_CONVERSION_WEBGL, gl.NONE); gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGB, gl.RGB, gl.UNSIGNED_BYTE, i); });
    ready = true; paint(); $('light').classList.add('on'); } catch { if (look === k) dull(); }
  };
  const paint = () => { if (!ready || !view) return; gl.uniform4f(tell('v'), ...view); [['l', 0], ['m', 3], ['r', 6]].forEach(([n, i]) => gl.uniform3f(tell(n), now[i] / 1000, now[i + 1] / 1000, now[i + 2] / 1000)); gl.drawArrays(gl.TRIANGLES, 0, 3); };

  // ------------------------------------------------------------- where things are
  // One unit is a pixel of the television's 1920 x 1080. The television stands under what is
  // written on the wall, as large as the window allows.
  const tops = [...document.querySelectorAll('.say')]; let W = 0, H = 0, F = 0, k = 1, box = {};
  const place = () => {
    const small = innerWidth < 760 && upright.matches, side = innerHeight <= 560 && !upright.matches, shape = D.room[upright.matches ? 'tall' : 'wide']; W = root.clientWidth; H = $('top').offsetHeight; F = room.offsetHeight;
    const high = side ? 58 : Math.max(...tops.map((s) => s.offsetTop + s.offsetHeight)) + (small ? 26 : 30), under = side ? 64 : small ? 126 : Math.max(120, H * 0.235), w = Math.round(Math.max(200, W / shape.w * 1920, Math.min(small ? W - 32 : side ? W * 0.47 : W * 0.66, ((H - high - under) * 16) / 9)));
    k = w / 1920; const edge = Math.max(5, 17 * k), h = Math.round(w * 9 / 16), x = Math.round(side ? W - w - 26 : (W - w) / 2), y = Math.round(high + Math.max(0, (H - high - under - h) * 0.3)); box = { x, y, w, h, edge };
    Object.assign(tv.style, { left: `${x - edge}px`, top: `${y - edge}px`, width: `${w + 2 * edge}px`, height: `${h + 2 * edge}px`, borderRadius: `${edge + 3}px` }); for (const e of [station, other]) Object.assign(e.style, { left: `${edge}px`, top: `${edge}px`, width: `${w}px`, height: `${h}px`, borderRadius: '3px' });
    const gap = 320 * k, below = y + h + edge; Object.assign($('places').style, small ? { left: '16px', right: '16px', top: `${below + 4}px`, height: `${Math.min(H - below - 12, gap + 104)}px`, width: '' } : side ? { left: `${x}px`, width: `${w}px`, top: `${below + 8}px`, height: '44px', right: '' } : { left: `${(W - Math.max(w + 2 * edge, Math.min(W - 48, 720))) / 2}px`, width: `${Math.max(w + 2 * edge, Math.min(W - 48, 720))}px`, top: `${below + Math.max(8, (Math.min(gap, H - below) - 44) / 2 - 4)}px`, height: '44px', right: '' });
    view = [(-x / k - shape.x) / shape.w, (-y / k - shape.y) / shape.h, W / k / shape.w, F / k / shape.h];
    const c = $('light'), s = Math.min(devicePixelRatio || 1, 2); room.style.width = `${W}px`; if (gl) { c.width = Math.round(W * s); c.height = Math.round(F * s); gl.viewport(0, 0, c.width, c.height); }
    room.style.backgroundImage = `url(media/room-${upright.matches ? 'tall' : 'wide'}.webp)`; room.style.backgroundSize = `${shape.w * k}px ${shape.h * k}px`; room.style.backgroundPosition = `${x + shape.x * k}px ${y + shape.y * k}px`;
    furnish(upright.matches ? 'tall' : 'wide'); paint();
  };

  // --------------------------------------------------- what the television shows
  let shown = 'station', seen = true, at = -1;
  const show = (what) => { if (shown === what) return; shown = what; if (what !== 'station') other.src = `media/${what}.webp`; other.classList.toggle('on', what !== 'station'); run(); };
  const given = () => { if (shown !== 'station') return D.stills[shown.replace('in-', '')]; const n = D.light.length / 9, f = (station.currentTime / D.long) * n, i = Math.floor(f) % n, j = (i + 1) % n, t = f - Math.floor(f); return now.map((_, z) => D.light[i * 9 + z] * (1 - t) + D.light[j * 9 + z] * t); };
  const told = () => { track.style.setProperty('--p', station.currentTime / D.long); const t = station.currentTime + 0.25; let i = D.places.length - 1; while (i > 0 && D.places[i].t > t) i--; if (i === at) return; at = i; const p = D.places[i], b = document.createElement('b'); b.textContent = p.name; $('told').replaceChildren(b, p.told); [...$('dots').querySelectorAll('button')].forEach((d, n) => d.setAttribute('aria-pressed', n === i)); };
  let going = 0, last = 0;
  const tick = (time) => { going = 0; if (!seen) return; const dt = Math.min(0.1, (time - last) / 1000); last = time; aim = given(); const ease = 1 - Math.exp(-dt * (shown === 'station' ? 12 : 5)); let far = 0; now = now.map((v, i) => { far = Math.max(far, Math.abs(aim[i] - v)); return v + (aim[i] - v) * ease; }); if (far > 0.4) paint(); told(); going = requestAnimationFrame(tick); };
  const run = () => { if (seen && !going) going = requestAnimationFrame(tick); if (seen && shown === 'station' && !resting && (asked || !calm.matches) && !cinema.open) station.play().catch(() => {}); else station.pause(); };
  for (const [i, p] of D.places.entries()) { const b = document.createElement('button'), d = document.createElement('i'); b.type = 'button'; b.title = p.name; b.setAttribute('aria-label', p.name); d.style.setProperty('--c', p.c); b.style.left = `${(p.t / D.long) * 100}%`; b.append(d); b.onclick = () => guide.to(p.t + 0.05); $('dots').append(b); }
  // The room is only lit when one sees it: at the beginning of the page, then at its end.
  const apps = document.querySelector('main'); let end = false;
  const pass = () => { const r = apps.getBoundingClientRect(); seen = r.top > 0 || r.bottom < innerHeight; end = -r.top > r.bottom - innerHeight; document.body.classList.toggle('end', end); if (!cinema.open && !going_in) show(end ? 'home' : 'station'); if (seen !== lit) { lit = seen; run(); } };
  let lit = null; addEventListener('scroll', pass, { passive: true });
  for (const [i, y] of [['top', () => 0], ['get', () => root.scrollHeight]]) $(i).addEventListener('focusin', (e) => { if (!cinema.open && e.target.matches(':focus-visible')) scrollTo({ top: y(), behavior: 'instant' }); }); // what is written there is behind the apps

  // ------------------------------------------------------------- forward and back
  // One finger, or the mouse, held on a screen and moved aside goes through what it shows; so does
  // its line. Nothing starts by itself when a screen is touched.
  const clock = (t) => `${Math.floor(t / 60)}:${String(Math.floor(t % 60)).padStart(2, '0')}`;
  const steer = ({ of, screen, long, turns, span, line, touched, tapped }) => {
    let want = null; const v = of, last = () => long() - 0.05;
    const to = (t) => { t = turns ? ((t % long()) + long()) % long() : Math.max(0, Math.min(last(), t)); if (v.seeking) want = t; else v.currentTime = t; touched?.(t); };
    v.addEventListener('seeked', () => { if (want === null) return; const t = want; want = null; v.currentTime = t; });
    const now = () => want ?? v.currentTime; let from = null;
    const hold = () => { from ??= { on: !v.paused }; v.pause(); }, free = () => { if (from?.on) v.play().catch(() => {}); from = null; };
    if (screen) {
      let x = 0, t = 0, down = false, far = false;
      screen.addEventListener('pointerdown', (e) => { if (e.button || !e.isPrimary) return; down = true; far = false; x = e.clientX; t = now(); });
      screen.addEventListener('pointermove', (e) => { if (!down || !e.isPrimary) return; const d = e.clientX - x; if (!far && Math.abs(d) < 10) return; if (!far) { far = true; x = e.clientX; hold(); screen.setPointerCapture(e.pointerId); return; } to(t + (d / screen.clientWidth) * span()); });
      const up = (e) => { if (!down || !e.isPrimary) return; down = false; if (far) free(); else if (e.type === 'pointerup') tapped?.(e); }; screen.addEventListener('pointerup', up); screen.addEventListener('pointercancel', up);
    }
    if (line) { line.addEventListener('pointerdown', hold); for (const k of ['pointerup', 'pointercancel']) line.addEventListener(k, free); line.addEventListener('input', () => to((line.value / 1000) * long())); }
    return { to, by: (s) => to(now() + s), show: () => { if (!line) return; const p = Math.min(1, now() / long()); line.style.setProperty('--p', p); if (!from) line.value = p * 1000; } };
  };

  // ------------------------------------------------------ the passages of the films
  const shape = () => (narrow.matches ? 'tall' : 'wide');
  const loops = [...document.querySelectorAll('[data-loop]')].map((v) => {
    const film = v.closest('.film'), bar = film.nextElementSibling, still = bar.querySelector('button'), line = bar.querySelector('input'), l = { v, near: false, held: false };
    const drive = steer({ of: v, screen: film, long: () => v.duration || 15, turns: true, span: () => v.duration || 15, line, touched: () => drive.show(), tapped: () => l.turn() });
    l.run = () => { if (l.near && !l.held && !calm.matches && !cinema.open) v.play().catch(() => {}); else v.pause(); };
    l.turn = () => { l.held = !v.paused; if (l.held) v.pause(); else v.play().catch(() => {}); };
    still.onclick = l.turn; v.onplay = v.onpause = () => { bar.classList.toggle('plays', !v.paused); still.setAttribute('aria-label', v.paused ? 'Play the preview' : 'Pause the preview'); }; v.ontimeupdate = drive.show; return l;
  });
  const dress = () => { for (const { v } of loops) { const s = `media/${v.dataset.loop}-${shape()}`; if (v.dataset.s !== s) { v.dataset.s = s; v.poster = `${s}.webp`; v.src = `${s}.mp4`; } } };
  const near = new IntersectionObserver((e) => { for (const x of e) { const l = loops.find((o) => o.v === x.target); l.near = x.isIntersecting; l.run(); } }, { threshold: 0.25 });

  // The station: its line has the nine themes on it.
  const places = $('places'), track = $('dots'); let resting = false;
  let asked = false; const rest = (on) => { resting = on; asked = !on; run(); };
  station.onplay = station.onpause = () => { places.classList.toggle('plays', !station.paused); $('still').setAttribute('aria-label', station.paused ? 'Play' : 'Pause'); };
  const guide = steer({ of: station, screen: tv, long: () => D.long, turns: true, span: () => D.long, touched: () => told(), tapped: () => { if (shown === 'station') rest(!resting && !station.paused); } });
  { let down = false, far = false, x = 0; const spot = (e) => { const r = track.getBoundingClientRect(); return Math.max(0, Math.min(0.999, (e.clientX - r.left) / r.width)) * D.long; };
    track.addEventListener('pointerdown', (e) => { if (e.button) return; down = true; far = false; x = e.clientX; track.setPointerCapture(e.pointerId); });
    track.addEventListener('pointermove', (e) => { if (!down) return; if (!far && Math.abs(e.clientX - x) < 6) return; if (!far) { far = true; station.pause(); } guide.to(spot(e)); });
    const up = (e) => { if (!down) return; down = false; if (!far) { const t = spot(e), wide = (17 / track.clientWidth) * D.long, p = D.places.find((o) => Math.abs(o.t - t) < wide); guide.to(p ? p.t + 0.05 : t); } run(); }; track.addEventListener('pointerup', up); track.addEventListener('pointercancel', up); }
  $('still').onclick = () => rest(!resting && !station.paused);

  // ----------------------------------------------------------- inside the television
  const stage = $('box'), v = $('v'), IN = { wide: 6.75, tall: 7 };
  let film = 0, begin = 0, held = false, from = null, rate = 1, loud = true, turn = 0, going_in = false;
  const kind = () => (upright.matches ? 'tall' : 'wide');
  // A movement is written on the thing itself, and ends after a time whatever happens: nothing can be left of it.
  const glide = (e, style, ms) => new Promise((done) => { ms = calm.matches ? 0 : ms; e.style.transition = `transform ${ms}ms cubic-bezier(.65,0,.35,1), opacity ${ms}ms`; void e.offsetWidth; Object.assign(e.style, style); setTimeout(done, ms + 30); });
  const plain = (...l) => { for (const e of l) for (const p of ['transition', 'transform', 'opacity', 'visibility']) e.style.removeProperty(p); };
  const rectOf = (e) => { const r = e.getBoundingClientRect(); return { x: r.left, y: r.top, w: r.width, h: r.height }; };
  const onto = (a, b) => `translate(${a.x - b.x}px,${a.y - b.y}px) scale(${a.w / b.w},${a.h / b.h})`;
  const sound = () => { const on = loud && rate === 1; v.muted = !on; cinema.classList.toggle('loud', on); $('sound').setAttribute('aria-label', on ? 'Mute' : 'Sound'); }; // a recitation is never heard faster
  const go = () => v.play().catch((e) => { if (e.name !== 'NotAllowedError' || !cinema.open) return; loud = false; sound(); return v.play().catch(() => {}); }); // refused with its sound: without
  const put = (n, t) => { film = n; held = false; const s = `films/${D.films[n].id}-${kind()}.mp4`; stage.style.backgroundImage = `url(films/room-${kind()}.jpg)`; if (v.dataset.s !== s || v.error) { v.dataset.s = s; v.poster = t ? '' : `films/room-${kind()}.jpg`; v.src = s; } begin = t; v.currentTime = t; v.defaultPlaybackRate = v.playbackRate = rate; [...$('shelf').children].forEach((b, i) => b.setAttribute('aria-pressed', i === n)); $('all').textContent = clock(Math.round(D.films[n].long)); wheel.show(); };
  const wheel = steer({ of: v, screen: stage, long: () => D.films[film].long, span: () => 60, line: $('line'), touched: (t) => { $('now').textContent = clock(t); wheel.show(); }, tapped: (e) => tap(e) });
  const enter = async (n, source) => {
    if (going_in || cinema.open) return; going_in = true; const mine = ++turn, stay = () => mine === turn, wall = source === 'room'; from = source; root.classList.add('still'); for (const l of loops) l.v.pause();
    put(n, wall ? IN[kind()] : 0); sound(); const playing = go();
    if (wall) { // the television shows the app, the room takes its colours, then one goes in
      document.body.classList.add('away'); show(`in-${D.films[n].id}`); await wait(calm.matches ? 0 : 420); stage.style.visibility = 'hidden'; stage.style.opacity = 0; cinema.showModal();
      const to = rectOf(stage), a = box, z = to.w / (a.w + 2 * a.edge); await glide(room, { transform: `translate(${to.x + to.w / 2 - (a.x + a.w / 2) * z}px,${to.y + to.h / 2 - (a.y + a.h / 2) * z}px) scale(${z})` }, 1200); if (!stay()) return;
      stage.style.visibility = 'visible'; cinema.classList.add('in'); await glide(stage, { opacity: 1 }, 220);
    } else { const r = rectOf(source); cinema.showModal(); stage.style.transform = onto(r, rectOf(stage)); cinema.classList.add('in'); await glide(stage, { transform: 'none' }, 600); }
    if (!stay()) return; plain(stage); cinema.focus({ preventScroll: true }); await playing; if (stay() && v.paused && !v.ended && !held) go();
  };
  const exit = async () => {
    if (!cinema.open) return; const mine = ++turn; v.pause(); cinema.classList.remove('in');
    if (from === 'room') { await glide(stage, { opacity: 0 }, 220); if (mine !== turn) return; await glide(room, { transform: 'none' }, 900); }
    else { const now = getComputedStyle(stage).transform; stage.style.transition = 'none'; stage.style.transform = 'none'; const to = onto(rectOf(from), rectOf(stage)); stage.style.transform = now; await glide(stage, { transform: to }, 460); }
    if (mine === turn) cinema.close();
  };
  // Whatever closes it (a browser may do it alone, on a second Escape), the page is as it was.
  cinema.onclose = () => { turn++; going_in = false; v.pause(); cinema.classList.remove('in'); menu(false); plain(stage, room, v); root.classList.remove('still'); document.body.classList.remove('away'); place(); pass(); for (const l of loops) l.run(); run(); };
  for (const b of document.querySelectorAll('button[data-film]')) b.onclick = () => enter(+b.dataset.film, 'room' in b.dataset ? 'room' : b.closest('.app-band').querySelector('.film'));
  for (const [i, f] of D.films.entries()) { const b = document.createElement('button'), g = document.createElement('img'), t = document.createElement('b'); b.type = 'button'; b.className = 'pill film-of'; b.setAttribute('aria-label', f.name); g.src = `media/icon-${f.id}.webp`; g.alt = ''; t.textContent = f.name; b.append(g, t); b.onclick = () => { put(i, 0); go(); }; $('shelf').append(b); }
  cinema.oncancel = (e) => { e.preventDefault(); exit(); }; $('leave').onclick = exit;
  const flip = () => { held = !v.paused; if (held) v.pause(); else go(); }; $('play').onclick = flip;
  // A finger: once, it stops or goes on; twice on a side, ten seconds. A mouse does not wait for the second one.
  let first = 0; const tap = (e) => { if (e.pointerType === 'mouse') return flip(); const side = (e.clientX - stage.getBoundingClientRect().left) / stage.clientWidth, d = side < 0.4 ? -10 : side > 0.6 ? 10 : 0; if (first) { clearTimeout(first); first = 0; if (d) wheel.by(d); else flip(); } else first = setTimeout(() => { first = 0; if (cinema.open) flip(); }, d ? 260 : 0); };
  $('back').onclick = () => wheel.by(-10); $('ahead').onclick = () => wheel.by(10);
  v.onplay = v.onpause = () => { cinema.classList.toggle('plays', !v.paused); $('play').setAttribute('aria-label', v.paused ? 'Play' : 'Pause'); };
  v.onloadedmetadata = () => { if (Math.abs(v.currentTime - begin) > 0.5) v.currentTime = begin; }; // a browser that forgets where it was asked to start
  upright.addEventListener('change', () => { if (cinema.open) { const t = v.currentTime, on = !v.paused; put(film, t); if (on) go(); } }); // the phone was turned: the other shape of the film
  // Each film ends on the picture where the next one begins.
  v.onended = () => { if (film < D.films.length - 1) { put(film + 1, 0); go(); } else exit(); };
  v.ontimeupdate = () => { $('now').textContent = clock(v.currentTime); wheel.show(); };
  const pace = (x) => { rate = x; v.defaultPlaybackRate = v.playbackRate = x; $('speed').firstChild.textContent = `${x}×`; $('speed').setAttribute('aria-label', `Speed, ${x}×`); for (const b of $('paces').children) { const on = +b.dataset.x === x; b.setAttribute('aria-checked', on); b.tabIndex = on ? 0 : -1; } sound(); };
  const menu = (on) => { if (on) { const a = $('bar').getBoundingClientRect(), b = $('speed').getBoundingClientRect(), w = $('paces').offsetWidth, side = $('time').getBoundingClientRect().bottom > b.top + 2; $('paces').style.left = `${side ? b.width + 6 : Math.max(a.left - b.left, Math.min(a.right - b.left - w, (b.width - w) / 2))}px`; } $('pace').classList.toggle('open', on); $('speed').setAttribute('aria-expanded', on); };
  for (const x of [0.75, 1, 1.25, 1.5, 2]) { const b = document.createElement('button'); b.type = 'button'; b.dataset.x = x; b.textContent = `${x}×`; b.setAttribute('role', 'radio'); b.onclick = () => { pace(x); menu(false); $('speed').focus({ preventScroll: true }); if (v.paused) go(); }; $('paces').append(b); }
  $('speed').onclick = () => { const on = !$('pace').classList.contains('open'); menu(on); if (on) $('paces').querySelector('[aria-checked=true]').focus({ preventScroll: true }); };
  cinema.addEventListener('pointerdown', (e) => { if (!$('pace').contains(e.target)) menu(false); });
  $('sound').onclick = () => { if (v.muted) { loud = true; if (rate !== 1) pace(1); } else loud = false; sound(); };
  cinema.onkeydown = (e) => {
    const step = { ArrowRight: 1, ArrowUp: 1, ArrowLeft: -1, ArrowDown: -1 }[e.key], in_menu = $('paces').contains(e.target);
    if (in_menu && step) { e.preventDefault(); const l = [...$('paces').children]; l[(l.indexOf(e.target) + step + l.length) % l.length].focus(); }
    else if (e.key === 'ArrowRight' || e.key === 'ArrowLeft') { e.preventDefault(); wheel.by(10 * step); }
    else if (e.key === ' ' && !e.target.closest('button')) { e.preventDefault(); flip(); }
  };

  station.src = `media/station${Math.min(devicePixelRatio || 1, 2) * innerWidth * 0.55 > 1100 && !narrow.matches ? '' : '-small'}.mp4`;
  start(); place(); dress(); pace(1); pass(); for (const l of loops) near.observe(l.v); run();
  let wide = innerWidth; addEventListener('resize', () => { if (innerWidth === wide && narrow.matches && Math.abs($('top').offsetHeight - H) < 2) return; wide = innerWidth; place(); dress(); pass(); }); document.fonts?.ready.then(place);
  calm.addEventListener('change', () => { run(); for (const l of loops) l.run(); });
  window.page = { state: () => ({ shown, seen, at, ready, film, open: cinema.open, t: v.currentTime, paused: v.paused, muted: v.muted, box, now: now.map(Math.round) }), enter, exit };
}
