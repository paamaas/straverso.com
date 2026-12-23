/* Atferd som deles av forhåndsvisningen og den publiserte siden: spiral, meny, rull-effekter, hendelsessporing. */
(function (root) {
  'use strict';
  const B = {};
  let threePromise = null, inst = null;

  B.loadThree = function (url) { return threePromise || (threePromise = import(url)); };

  /* Én gjenbrukt WebGL-kontekst, flyttes mellom beholdere (unngår nye kontekster ved hver tegning i editoren) */
  B.spiral = async function (el, o) {
    if (!el || !o.threeUrl) return;
    if (matchMedia('(prefers-reduced-motion: reduce)').matches) o = Object.assign({}, o, { still: true });
    let THREE;
    try { THREE = await B.loadThree(o.threeUrl); } catch (e) { return; }
    if (!el.isConnected) return;
    const front = o.front || '#bdb8e4', back = o.back || '#ff6b6b', speed = (Number(o.speed) || 100) / 100 * 0.008;
    if (!inst) {
      const RADIUS = 0.55, HEIGHT = 2.2, TURNS = 1.45, RW = 0.6, SEGS = 300, ET = 0.02;
      let renderer;
      try { renderer = new THREE.WebGLRenderer({ antialias: true, alpha: true }); } catch (e) { return; }
      renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
      const scene = new THREE.Scene(), camera = new THREE.PerspectiveCamera(32, 1, 0.1, 100);
      camera.position.set(0, 0, 6);
      /* Jevnt tykk flate: ytre lag (forside), indre lag (bakside) og to kantlister, alle med radius ± ET. */
      const rows = [];
      for (let i = 0; i <= SEGS; i++) {
        const u = i / SEGS, a = -u * TURNS * Math.PI * 2, y = (u - 0.5) * HEIGHT; let hw = RW * 0.5;
        const ez = 0.04;
        if (u < ez) { const t = u / ez; hw *= Math.sqrt(1 - (1 - t) * (1 - t)); } else if (u > 1 - ez) { const t = (1 - u) / ez; hw *= Math.sqrt(1 - (1 - t) * (1 - t)); }
        rows.push({ c: Math.cos(a), s: Math.sin(a), y, hw });
      }
      const strip = (pt, nm, flip) => {
        const pos = [], nor = [], idx = [];
        rows.forEach((r, i) => { const [p0, p1] = pt(r), n = nm(r); pos.push(...p0, ...p1); nor.push(...n, ...n); });
        for (let i = 0; i < SEGS; i++) { const a = i * 2, b = a + 1, c = a + 2, d = a + 3; if (flip) idx.push(a, c, b, b, c, d); else idx.push(a, b, c, b, d, c); }
        const g = new THREE.BufferGeometry();
        g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(nor, 3)); g.setIndex(idx);
        return g;
      };
      const R1 = RADIUS + ET, R0 = RADIUS - ET;
      const outer = strip((r) => [[r.c * R1, r.y + r.hw, r.s * R1], [r.c * R1, r.y - r.hw, r.s * R1]], (r) => [r.c, 0, r.s], false);
      const inner = strip((r) => [[r.c * R0, r.y + r.hw, r.s * R0], [r.c * R0, r.y - r.hw, r.s * R0]], (r) => [-r.c, 0, -r.s], true);
      const top = strip((r) => [[r.c * R1, r.y + r.hw, r.s * R1], [r.c * R0, r.y + r.hw, r.s * R0]], () => [0, 1, 0], true);
      const bot = strip((r) => [[r.c * R1, r.y - r.hw, r.s * R1], [r.c * R0, r.y - r.hw, r.s * R0]], () => [0, -1, 0], false);
      const mat = (color) => new THREE.MeshStandardMaterial({ color, roughness: 0.25, metalness: 0.08, side: THREE.DoubleSide });
      const group = new THREE.Group();
      const mF = mat(front), mB = mat(back);
      group.add(new THREE.Mesh(outer, mF)); group.add(new THREE.Mesh(inner, mB));
      /* Kantlistene lyser svakt selv, så undersiden aldri blir svart. */
      const edgeMat = new THREE.MeshStandardMaterial({ color: 0xb4aedf, emissive: 0x6f69a8, emissiveIntensity: 0.6, roughness: 0.3, metalness: 0.05, side: THREE.DoubleSide });
      group.add(new THREE.Mesh(top, edgeMat)); group.add(new THREE.Mesh(bot, edgeMat));
      group.rotation.y = -2.78; scene.add(group);
      scene.add(new THREE.AmbientLight(0x404060, 0.4));
      const k = new THREE.DirectionalLight(0xffffff, 0.85); k.position.set(3, 3, 6); scene.add(k);
      const f = new THREE.DirectionalLight(0xb0aae8, 0.45); f.position.set(-4, -1, 4); scene.add(f);
      const b = new THREE.DirectionalLight(0xff9080, 0.5); b.position.set(0, 1, -6); scene.add(b);
      const tp = new THREE.PointLight(0xc0baf0, 0.3, 10); tp.position.set(0, 5, 2); scene.add(tp);
      const bp = new THREE.PointLight(0xff8878, 0.25, 10); bp.position.set(0, -5, -2); scene.add(bp);
      inst = { THREE, renderer, scene, camera, group, mF, mB, speed, still: !!o.still, host: null, raf: 0 };
      const loop = () => {
        inst.raf = requestAnimationFrame(loop);
        if (!inst.host || !inst.host.isConnected || document.hidden) return;
        if (!inst.still) inst.group.rotation.y += inst.speed;
        inst.renderer.render(inst.scene, inst.camera);
      };
      loop();
      inst.fit = () => {
        const h = inst.host; if (!h) return; const w = h.clientWidth, ht = h.clientHeight; if (!w || !ht) return;
        inst.camera.aspect = w / ht; inst.camera.updateProjectionMatrix(); inst.renderer.setSize(w, ht, false);
      };
      inst.ro = new ResizeObserver(() => inst.fit());
    }
    inst.mF.color.set(front); inst.mB.color.set(back); inst.speed = speed; inst.still = !!o.still;
    inst.host = el; el.appendChild(inst.renderer.domElement);
    inst.renderer.domElement.style.cssText = 'display:block;width:100%;height:100%';
    inst.ro.disconnect(); inst.ro.observe(el); inst.fit(); setTimeout(inst.fit, 60);
  };

  B.init = function (rootEl, o) {
    o = o || {};
    rootEl.classList.add('sv-js');
    const scroller = o.scroller || window;
    // meny på mobil
    rootEl.addEventListener('click', (e) => {
      const bg = e.target.closest && e.target.closest('.sv-burger');
      const menu = rootEl.querySelector('.sv-menu');
      if (bg && menu) { const open = menu.classList.toggle('is-open'); bg.setAttribute('aria-expanded', open); return; }
      if (menu && e.target.closest && e.target.closest('.sv-navlink')) { menu.classList.remove('is-open'); const b2 = rootEl.querySelector('.sv-burger'); if (b2) b2.setAttribute('aria-expanded', 'false'); }
      const t = e.target.closest && e.target.closest('[data-track]');
      if (t && o.track && typeof window.va === 'function') {
        const [name, val] = t.getAttribute('data-track').split(':');
        const data = { lang: document.documentElement.lang || 'no' };
        if (name === 'hero_cta') data.which = val; else if (name === 'product_clicked') data.product = val; else if (name === 'contact_click') data.variant = val; else if (name === 'lang_toggle') data.to = val;
        window.va('event', { name, data });
      }
    });
    B.refresh(rootEl, o);
  };

  /* kalles etter hver tegning (innholdet byttes ut) */
  B.refresh = function (rootEl, o) {
    o = o || {};
    const scroller = o.scroller || window;
    const nav = rootEl.querySelector('.sv-nav');
    if (rootEl.__navOn) scroller.removeEventListener('scroll', rootEl.__navOn);
    if (nav) {
      const getTop = () => (scroller === window ? window.scrollY : scroller.scrollTop);
      rootEl.__navOn = () => nav.classList.toggle('is-scrolled', getTop() > 40);
      rootEl.__navOn(); scroller.addEventListener('scroll', rootEl.__navOn, { passive: true });
    }
    rootEl.querySelectorAll('[data-gal-dir]').forEach((b) => {
      b.onclick = () => { const tr = b.closest('[data-gal]').querySelector('.sv-gal-track'); tr.scrollBy({ left: Number(b.dataset.galDir) * tr.clientWidth, behavior: 'smooth' }); };
    });
    B.observe(rootEl, scroller);
    B.mountSpirals(rootEl, o);
  };

  B.observe = function (rootEl, scroller) {
    const els = rootEl.querySelectorAll('.sv-reveal:not(.sv-in)');
    if (!('IntersectionObserver' in window)) { els.forEach((e) => e.classList.add('sv-in')); return; }
    const io = new IntersectionObserver((es) => es.forEach((en) => { if (en.isIntersecting) { en.target.classList.add('sv-in'); io.unobserve(en.target); } }), { root: scroller === window ? null : scroller, threshold: 0.08 });
    els.forEach((e) => io.observe(e));
  };

  B.mountSpirals = function (rootEl, o) {
    rootEl.querySelectorAll('.sv-spiral').forEach((el) => B.spiral(el, { threeUrl: o.threeUrl, front: el.dataset.front, back: el.dataset.back, speed: el.dataset.speed }));
  };

  if (typeof module !== 'undefined' && module.exports) module.exports = B; else root.SVB = B;
})(typeof window !== 'undefined' ? window : globalThis);
