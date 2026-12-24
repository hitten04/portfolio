/* Hiten Patel portfolio
   - smooth scrolling (Lenis, loaded before this file; the page works without it)
   - giant name that rises in on load, with the live-call card resting over it
   - hero scenes: a liquid blob at the cursor shows the next one, a click floods the hero with it
   - live-caption intro with a voice waveform
   - stacked project cards, and section motion tied to the scroll position
   - "Ask this site": voice or typed questions, answered out loud with a word-synced caption
   - nav, theme toggle, contact form validation */

(() => {
    'use strict';

    const reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)');
    const root = document.documentElement;

    /* ---------- theme ---------- */
    const systemDark = window.matchMedia('(prefers-color-scheme: dark)');
    const effectiveTheme = () => root.getAttribute('data-theme') || (systemDark.matches ? 'dark' : 'light');

    const waves = [];
    const setTheme = (next) => {
        root.setAttribute('data-theme', next);
        try { localStorage.setItem('theme', next); } catch (e) { /* storage unavailable */ }
        waves.forEach(w => w.refreshColour());
    };
    // the new theme spreads out from the toggle where the browser supports view transitions
    document.querySelector('.theme-toggle')?.addEventListener('click', (e) => {
        const next = effectiveTheme() === 'dark' ? 'light' : 'dark';
        if (!document.startViewTransition || reduceMotion.matches) { setTheme(next); return; }
        const r = e.currentTarget.getBoundingClientRect();
        const x = r.left + r.width / 2, y = r.top + r.height / 2;
        const radius = Math.hypot(Math.max(x, innerWidth - x), Math.max(y, innerHeight - y));
        document.startViewTransition(() => setTheme(next)).ready.then(() => {
            root.animate(
                { clipPath: [`circle(0px at ${x}px ${y}px)`, `circle(${radius}px at ${x}px ${y}px)`] },
                { duration: 750, easing: 'cubic-bezier(.65, 0, .2, 1)', pseudoElement: '::view-transition-new(root)' }
            );
        }).catch(() => { /* the theme has still changed */ });
    });
    systemDark.addEventListener?.('change', () => waves.forEach(w => w.refreshColour()));

    /* ---------- smooth scrolling ---------- */
    const clamp = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v));
    const smooth = (() => {
        let lenis = null;
        const loop = (time) => { if (!lenis) return; lenis.raf(time); requestAnimationFrame(loop); };
        const start = () => {
            if (lenis || reduceMotion.matches || typeof window.Lenis !== 'function') return;
            lenis = new window.Lenis({ duration: 1.15, easing: (t) => Math.min(1, 1.001 - Math.pow(2, -10 * t)) });
            requestAnimationFrame(loop);
        };
        const stop = () => { if (lenis) { lenis.destroy(); lenis = null; } };
        start();
        reduceMotion.addEventListener?.('change', () => (reduceMotion.matches ? stop() : start()));

        // y is a number, or an element whose top should land `offset` px below the viewport top
        const to = (target, offset = 84) => {
            const y = typeof target === 'number' ? target : target.getBoundingClientRect().top + window.scrollY - offset;
            if (lenis) lenis.scrollTo(y, { duration: 1.3 });
            else window.scrollTo({ top: y, behavior: reduceMotion.matches ? 'auto' : 'smooth' });
        };
        return { to };
    })();

    // in-page links glide to their section (the skip link keeps the browser's own jump)
    document.addEventListener('click', (e) => {
        const a = e.target.closest?.('a[href^="#"]');
        if (!a || a.classList.contains('skip-link') || e.defaultPrevented || e.metaKey || e.ctrlKey) return;
        const id = a.getAttribute('href').slice(1);
        if (!id) return;
        const target = id === 'top' ? 0 : document.getElementById(id);
        if (target === null) return;
        e.preventDefault();
        smooth.to(target);
        if (id !== 'top') history.replaceState(null, '', '#' + id);
    });

    /* ---------- header + nav ---------- */
    const header = document.querySelector('.site-header');
    const nav = document.getElementById('site-nav');
    const menuBtn = document.querySelector('.menu-toggle');

    const onScroll = () => header.classList.toggle('is-scrolled', window.scrollY > 8);
    window.addEventListener('scroll', onScroll, { passive: true });
    onScroll();

    const setMenu = (open) => {
        nav.classList.toggle('is-open', open);
        menuBtn.setAttribute('aria-expanded', String(open));
        menuBtn.setAttribute('aria-label', open ? 'Close menu' : 'Open menu');
    };
    menuBtn?.addEventListener('click', () => setMenu(!nav.classList.contains('is-open')));
    nav.querySelectorAll('a').forEach(a => a.addEventListener('click', () => setMenu(false)));
    document.addEventListener('keydown', (e) => {
        if (e.key === 'Escape' && nav.classList.contains('is-open')) { setMenu(false); menuBtn.focus(); }
    });
    // a tap anywhere else closes the menu, and does nothing more
    document.addEventListener('click', (e) => {
        if (!nav.classList.contains('is-open') || header.contains(e.target)) return;
        e.preventDefault(); e.stopPropagation();
        setMenu(false);
    }, true);

    const navLinks = [...nav.querySelectorAll('a[href^="#"]')];

    // one marker glides between the menu links: to the current section, or to the link being pointed at
    const marker = document.createElement('span');
    marker.className = 'nav-marker';
    marker.setAttribute('aria-hidden', 'true');
    nav.appendChild(marker);
    nav.classList.add('has-marker');
    const placeMarker = (link) => {
        const a = link || nav.querySelector('a.is-current');
        marker.classList.toggle('is-on', !!a);
        if (a) marker.style.transform = `translateX(${a.offsetLeft + a.offsetWidth / 2 - 9}px)`;
    };
    nav.querySelectorAll('a').forEach(a => a.addEventListener('pointerenter', () => placeMarker(a)));
    nav.addEventListener('pointerleave', () => placeMarker());
    window.addEventListener('resize', () => placeMarker());

    const sectionObserver = new IntersectionObserver((entries) => {
        entries.forEach(entry => {
            if (!entry.isIntersecting) return;
            navLinks.forEach(a => {
                const on = a.getAttribute('href') === '#' + entry.target.id;
                a.classList.toggle('is-current', on);
                if (on) a.setAttribute('aria-current', 'true'); else a.removeAttribute('aria-current');
            });
            placeMarker();
        });
    }, { rootMargin: '-45% 0px -50% 0px' });
    navLinks.forEach(a => {
        const s = document.querySelector(a.getAttribute('href'));
        if (s) sectionObserver.observe(s);
    });
    const heroSection = document.querySelector('.hero');
    if (heroSection) sectionObserver.observe(heroSection);   // back at the top, no link is current

    /* ---------- waveform (used by the hero and by the Ask panel) ---------- */
    const makeWave = (canvas, { interactive = true } = {}) => {
        if (!canvas) return { refreshColour() {}, speak() {} };
        const ctx = canvas.getContext('2d');

        const BAR = 3, GAP = 4;
        let w = 0, h = 0, dpr = 1, n = 0;
        let amps = new Float32Array(0);
        let colour = '#2638F0';
        let energy = 0.04, energyTarget = 0.04;
        let pointerX = -1, pointerE = 0, pointerTarget = 0;
        let running = false, visible = true, raf = 0;
        const t0 = performance.now();

        const refreshColour = () => {
            colour = getComputedStyle(canvas).color || colour;
            if (!running) draw(performance.now());
        };

        const resize = () => {
            const rect = canvas.getBoundingClientRect();
            dpr = Math.min(window.devicePixelRatio || 1, 2);
            w = rect.width; h = rect.height;
            canvas.width = Math.round(w * dpr);
            canvas.height = Math.round(h * dpr);
            ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
            const next = Math.max(8, Math.floor((w + GAP) / (BAR + GAP)));
            if (next !== n) {
                const old = amps;
                amps = new Float32Array(next);
                for (let i = 0; i < next; i++) amps[i] = old[Math.floor(i * old.length / next)] || 0.05;
                n = next;
            }
            if (!running) draw(performance.now());
        };

        // smooth pseudo-noise made from a few sines; good enough for a voice shape
        const noise = (a, b) =>
            (Math.sin(a * 1.7 + b) * 0.5 + Math.sin(a * 0.63 - b * 1.3) * 0.3 + Math.sin(a * 2.9 + b * 2.1) * 0.2) * 0.5 + 0.5;

        const draw = (now) => {
            const t = (now - t0) / 1000;
            ctx.clearRect(0, 0, w, h);
            ctx.fillStyle = colour;

            energy += (energyTarget - energy) * 0.12;
            energyTarget += (0.04 - energyTarget) * 0.035;      // speech decays between words
            pointerE += (pointerTarget - pointerE) * 0.08;

            const offset = (w - (n * (BAR + GAP) - GAP)) / 2;
            const mid = h / 2;
            const sigma = 0.05;

            for (let i = 0; i < n; i++) {
                const x = i / (n - 1);
                const idle = 0.07 + 0.12 * noise(i * 0.11 - t * 0.9, t * 0.6) * (0.5 + 0.5 * Math.sin(x * Math.PI));
                const speech = energy * (0.25 + 0.75 * noise(i * 0.16 + t * 2.4, t * 3.1)) * (0.55 + 0.45 * Math.sin(x * Math.PI));
                let touch = 0;
                if (pointerE > 0.001 && pointerX >= 0) {
                    const d = x - pointerX;
                    touch = pointerE * Math.exp(-(d * d) / (2 * sigma * sigma)) * (0.7 + 0.3 * Math.sin(t * 9 + i * 0.9));
                }
                const target = Math.min(1, idle + speech + touch);
                amps[i] += (target - amps[i]) * (running ? 0.22 : 1);

                const bh = Math.max(BAR, amps[i] * h * 0.92);
                const bx = offset + i * (BAR + GAP);
                ctx.beginPath();
                if (ctx.roundRect) ctx.roundRect(bx, mid - bh / 2, BAR, bh, BAR / 2);
                else ctx.rect(bx, mid - bh / 2, BAR, bh);
                ctx.fill();
            }
        };

        const loop = (now) => {
            draw(now);
            raf = requestAnimationFrame(loop);
        };
        const start = () => {
            if (running || reduceMotion.matches || !visible) return;
            running = true;
            raf = requestAnimationFrame(loop);
        };
        const stop = () => { running = false; cancelAnimationFrame(raf); };

        new IntersectionObserver(([entry]) => {
            visible = entry.isIntersecting;
            visible ? start() : stop();
        }).observe(canvas);

        if (interactive) {
            const setPointer = (clientX) => {
                const rect = canvas.getBoundingClientRect();
                pointerX = (clientX - rect.left) / rect.width;
                pointerTarget = 0.85;
            };
            canvas.addEventListener('pointermove', (e) => setPointer(e.clientX));
            canvas.addEventListener('pointerdown', (e) => setPointer(e.clientX));
            canvas.addEventListener('pointerleave', () => { pointerTarget = 0; });
            canvas.addEventListener('pointerup', (e) => { if (e.pointerType !== 'mouse') pointerTarget = 0; });
        }

        new ResizeObserver(resize).observe(canvas);
        reduceMotion.addEventListener?.('change', () => reduceMotion.matches ? stop() : start());

        refreshColour();
        resize();
        start();

        const api = {
            refreshColour,
            speak(strength) { energyTarget = Math.min(0.95, Math.max(energyTarget, strength)); },
        };
        waves.push(api);
        return api;
    };
    const wave = makeWave(document.querySelector('[data-wave]'));

    /* ---------- live-caption intro ----------
       On load it plays silently (browsers block sound until the visitor interacts).
       "Replay intro" is a click, so it also reads the intro aloud and the caption
       follows the spoken words. */
    (() => {
        const h1 = document.querySelector('[data-transcript]');
        if (!h1) return;
        const speaker = document.querySelector('.speaker');
        const status = document.querySelector('[data-status]');
        const timer = document.querySelector('[data-timer]');
        const replayBtn = document.querySelector('[data-replay]');
        const synth = 'speechSynthesis' in window ? window.speechSynthesis : null;

        // wrap every word in a span, keeping the spaces as text so line breaks stay natural
        const text = h1.textContent.trim();
        h1.textContent = '';
        const words = [];
        const starts = [];   // character offset of each word, to match speech progress
        let pos = 0;
        text.split(/(\s+)/).forEach(part => {
            if (!part) return;
            if (/^\s+$/.test(part)) { h1.appendChild(document.createTextNode(' ')); pos += part.length; return; }
            const s = document.createElement('span');
            s.className = 'w';
            s.textContent = part;
            h1.appendChild(s);
            words.push(s);
            starts.push(pos);
            pos += part.length;
        });

        // keep the words hidden until the transcription starts
        if (!reduceMotion.matches) h1.classList.add('is-live');

        let timers = [];
        let clock = 0;
        let run = 0;   // bumps on every play, so callbacks from an older play are ignored
        const clear = () => { timers.forEach(clearTimeout); timers = []; clearInterval(clock); };
        const fmt = (ms) => { const s = Math.floor(ms / 1000); return `${Math.floor(s / 60)}:${String(s % 60).padStart(2, '0')}`; };

        const finish = (elapsed) => {
            clear();
            words.forEach(w => { w.classList.add('is-heard'); w.classList.remove('is-current', 'is-guess'); });
            h1.classList.remove('is-live');
            speaker.classList.add('is-done');
            status.textContent = 'transcript';
            if (elapsed != null) timer.textContent = fmt(elapsed);
        };

        // light up word i (and everything before it), with a beat of "low confidence"
        // on the previous word before it settles, like a real recogniser
        let shown = -1;
        const showWord = (i) => {
            if (i <= shown) return;
            for (let j = Math.max(0, shown); j < i; j++) words[j].classList.add('is-heard');
            if (shown >= 0) {
                const prev = words[shown];
                prev.classList.remove('is-current');
                prev.classList.add('is-guess');
                timers.push(setTimeout(() => prev.classList.remove('is-guess'), 260));
            }
            words[i].classList.add('is-heard', 'is-current');
            const len = words[i].textContent.replace(/[^\w']/g, '').length;
            wave.speak(0.45 + Math.min(len, 9) * 0.05);
            shown = i;
        };

        const begin = () => {
            clear();
            shown = -1;
            words.forEach(w => w.classList.remove('is-heard', 'is-current', 'is-guess'));
            h1.classList.add('is-live');
            speaker.classList.remove('is-done');
            status.textContent = 'speaking';
            timer.textContent = '0:00';
            const startedAt = performance.now();
            clock = setInterval(() => { timer.textContent = fmt(performance.now() - startedAt); }, 250);
            return startedAt;
        };

        // timed caption, used on load and whenever a voice doesn't report word positions
        const runTimed = (from, startedAt, id, delay = 350) => {
            let at = delay;
            for (let i = from; i < words.length; i++) {
                const word = words[i];
                const len = word.textContent.replace(/[^\w']/g, '').length;
                timers.push(setTimeout(() => { if (id === run) showWord(i); }, at));
                at += 150 + len * 24;
                if (/[,]$/.test(word.textContent)) at += 260;
                if (/[.!?]$/.test(word.textContent)) at += 520;
            }
            timers.push(setTimeout(() => { if (id === run) finish(performance.now() - startedAt); }, at + 200));
        };

        const pickVoice = () => {
            const vs = synth ? synth.getVoices() : [];
            const by = (lang) => vs.find(v => v.lang && v.lang.toLowerCase().replace('_', '-').startsWith(lang));
            return by('en-in') || by('en-gb') || by('en-us') || by('en') || null;
        };

        const play = ({ withVoice = false } = {}) => {
            const id = ++run;
            synth?.cancel();
            if (reduceMotion.matches) {
                finish(); timer.textContent = '';
                if (!(withVoice && synth)) return;
                const u = new SpeechSynthesisUtterance(text);
                const v = pickVoice(); if (v) { u.voice = v; u.lang = v.lang; }
                synth.speak(u);
                return;
            }

            const startedAt = begin();
            if (!(withVoice && synth)) { runTimed(0, startedAt, id); return; }

            const u = new SpeechSynthesisUtterance(text);
            const v = pickVoice();
            if (v) { u.voice = v; u.lang = v.lang; }
            u.rate = 0.98;
            let started = false, boundary = false, timed = false;
            const fallBack = () => { if (timed || id !== run) return; timed = true; runTimed(shown + 1, startedAt, id, 0); };
            u.onstart = () => {
                started = true;
                timers.push(setTimeout(() => { if (!boundary) fallBack(); }, 700));
            };
            u.onboundary = (e) => {
                if (id !== run || timed || (e.name && e.name !== 'word')) return;
                boundary = true;
                let i = 0;
                starts.forEach((st, j) => { if (st <= e.charIndex) i = j; });
                showWord(i);
            };
            u.onend = () => { if (id === run && !timed) finish(performance.now() - startedAt); };
            u.onerror = () => { if (id === run && !boundary) fallBack(); };
            synth.speak(u);
            timers.push(setTimeout(() => { if (!started) fallBack(); }, 1200));
        };

        replayBtn?.addEventListener('click', () => play({ withVoice: true }));
        reduceMotion.addEventListener?.('change', () => { if (reduceMotion.matches) play(); });

        const go = () => setTimeout(play, reduceMotion.matches ? 0 : 1250);
        if (document.fonts && document.fonts.ready) document.fonts.ready.then(go); else go();
    })();

    /* ---------- hero: giant name and live-call card ---------- */
    (() => {
        const hero = document.querySelector('.hero-canvas');
        const mega = document.querySelector('[data-mega]');
        if (!hero || !mega) return;

        // split the name into letters so they can rise in one after another
        const words = [...mega.querySelectorAll('.mega-word')].map(word => ({
            word, lines: [...word.querySelectorAll('.mega-line')],
        }));
        words.forEach(({ lines }) => { let n = 0; lines.forEach(line => {
            const t = line.textContent;
            line.textContent = '';
            [...t].forEach(c => {
                const ch = document.createElement('span');
                ch.className = 'ch';
                ch.textContent = c;
                ch.style.setProperty('--d', n++);
                line.appendChild(ch);
            });
        }); });

        // fit each word to the canvas width: one line on wide screens, two on narrow ones.
        // No word is set larger than the name, so the card sits at the same height in every scene.
        const fit = () => {
            const cs = getComputedStyle(hero);
            const avail = hero.clientWidth - parseFloat(cs.paddingLeft) - parseFloat(cs.paddingRight);
            const narrow = avail < 620;
            hero.classList.toggle('is-narrow', narrow);
            words.forEach(({ word }) => { word.style.fontSize = '100px'; });
            const sizes = words.map(({ lines }) => {
                const rects = lines.map(l => l.getBoundingClientRect());
                const width = narrow
                    ? Math.max(...lines.map(l => [...l.children].reduce((w, c) => w + c.getBoundingClientRect().width, 0))) + 10
                    : Math.max(...rects.map(r => r.right)) - Math.min(...rects.map(r => r.left));
                return Math.min(260, 100 * avail / width * 0.985);
            });
            words.forEach(({ word }, i) => {
                word.style.fontSize = '';
                hero.style.setProperty('--word-' + i, Math.min(sizes[0], sizes[i]).toFixed(1) + 'px');
            });
            hero.style.setProperty('--mega-size', sizes[0].toFixed(1) + 'px');
        };
        const megaSizer = new ResizeObserver(fit);
        megaSizer.observe(hero);

        const ready = () => requestAnimationFrame(() => requestAnimationFrame(() => root.classList.add('is-ready')));
        if (document.fonts && document.fonts.ready) document.fonts.ready.then(() => { fit(); ready(); });
        else { fit(); ready(); }
        setTimeout(() => root.classList.add('is-ready'), 2500);   // never leave the hero hidden

    })();

    /* ---------- hero scenes ----------
       A liquid blob trails the cursor over the hero and works as a window onto the next scene:
       another colour, word, card and text. Pressing squeezes the blob; letting go floods the hero
       with that scene, and the blob then shows the one after it.
       The live hero takes a scene by its data-scene attribute. The window is a copy of the hero,
       laid exactly on top, one scene ahead, and clipped to the blob's outline. */
    (() => {
        const hero = document.querySelector('.hero-canvas');
        const btn = document.querySelector('[data-next]');
        if (!hero) return;
        const SCENES = ['Hiten Patel', 'AI agents', 'Fast APIs', 'ML models', 'Linked apps'];
        const follow = window.matchMedia('(hover: hover) and (pointer: fine)');
        const following = (i) => (i + 1) % SCENES.length;
        let at = 0;

        const say = document.createElement('p');      // tells screen readers which scene arrived
        say.className = 'sr-only';
        say.setAttribute('aria-live', 'polite');
        hero.after(say);

        /* the copy, made the first time it is needed */
        let peek = null, peekWave = null;
        const liveWave = hero.querySelector('[data-wave]');
        const build = () => {
            peek = document.createElement('div');
            peek.className = 'canvas hero-peek';
            peek.inert = true;
            peek.setAttribute('aria-hidden', 'true');
            [...hero.children].forEach(c => peek.appendChild(c.cloneNode(true)));
            peek.querySelectorAll('[id]').forEach(el => el.removeAttribute('id'));
            peekWave = peek.querySelector('[data-wave]');
            hero.appendChild(peek);
            // looping details run in step in both layers, so the handover can't be seen
            hero.getAnimations?.({ subtree: true }).forEach(a => {
                if (a.effect?.getTiming().iterations === Infinity) a.startTime = 0;
            });
        };
        // the live caption may have moved on since the copy was made
        const syncCaption = () => ['.speaker', '[data-transcript]'].forEach(sel => {
            const from = hero.querySelector(sel), to = peek.querySelector(sel);
            if (from && to) { to.className = from.className; to.innerHTML = from.innerHTML; }
        });
        const mirrorWave = () => {
            if (!liveWave || !peekWave || peek.dataset.scene !== '0') return;
            if (peekWave.width !== liveWave.width || peekWave.height !== liveWave.height) {
                peekWave.width = liveWave.width; peekWave.height = liveWave.height;
            }
            const c = peekWave.getContext('2d');
            c.clearRect(0, 0, peekWave.width, peekWave.height);
            if (liveWave.width) c.drawImage(liveWave, 0, 0);
        };
        const load = (i) => {
            if (!peek) build();
            peek.dataset.scene = i;
            if (i === 0) { syncCaption(); mirrorWave(); }
        };

        /* the blob */
        const POINTS = 14;
        const blob = { x: 0, y: 0, vx: 0, vy: 0, r: 0, vr: 0 };
        // phones have no cursor, so there the blob drifts slowly around the big word by itself
        const drift = { on: false, seen: false };
        const mega = hero.querySelector('[data-mega]');
        const driftTo = (t) => {
            const top = mega.offsetTop, tall = mega.offsetHeight, wide = hero.clientWidth;
            return [wide * (0.5 + 0.4 * Math.cos(t * 0.33)), top + tall * (0.42 + 0.34 * Math.sin(t * 0.51 + 0.6))];
        };
        const mouse = { x: 0, y: 0, inside: false, control: false, down: false };
        let flood = null, holdUntil = 0, raf = 0, last = 0;

        // a closed curve through points around (x, y), stretched along the direction it is moving in
        const outline = (x, y, r, t, wobble, sx, sy) => {
            const speed = Math.hypot(sx, sy);
            const pull = Math.min(0.42, speed / 900);
            const dir = Math.atan2(sy, sx), cos = Math.cos(dir), sin = Math.sin(dir);
            const pts = [];
            for (let i = 0; i < POINTS; i++) {
                const a = i / POINTS * Math.PI * 2;
                const n = Math.sin(a * 2 + t * 1.1) * 0.5 + Math.sin(a * 3 - t * 1.5 + 1.7) * 0.34 + Math.sin(a * 5 + t * 0.8 + 4) * 0.16;
                const d = r * (1 + n * wobble);
                const px = Math.cos(a) * d, py = Math.sin(a) * d;
                const along = (px * cos + py * sin) * (1 + pull), across = (-px * sin + py * cos) * (1 - pull * 0.55);
                pts.push([x + along * cos - across * sin, y + along * sin + across * cos]);
            }
            const f = (v) => v.toFixed(1);
            let d = `M${f(pts[0][0])} ${f(pts[0][1])}`;
            for (let i = 0; i < POINTS; i++) {
                const p0 = pts[(i + POINTS - 1) % POINTS], p1 = pts[i], p2 = pts[(i + 1) % POINTS], p3 = pts[(i + 2) % POINTS];
                d += `C${f(p1[0] + (p2[0] - p0[0]) / 6)} ${f(p1[1] + (p2[1] - p0[1]) / 6)} ${f(p2[0] - (p3[0] - p1[0]) / 6)} ${f(p2[1] - (p3[1] - p1[1]) / 6)} ${f(p2[0])} ${f(p2[1])}`;
            }
            return d + 'Z';
        };
        const clipTo = (d) => { peek.style.clipPath = `path("${d}")`; };

        const arrive = (i) => {
            at = i;
            hero.dataset.scene = i;
            say.textContent = 'Now showing: ' + SCENES[i];
        };

        const frame = (now) => {
            const dt = Math.min(0.034, (now - last) / 1000 || 0.016);
            last = now;
            const box = hero.getBoundingClientRect();
            const t = now / 1000;

            if (flood) {
                const p = clamp((now - flood.start) / flood.time);
                const squeeze = p < 0.14 ? 1 - 0.3 * Math.sin(p / 0.14 * Math.PI / 2) : 0.7;
                const q = clamp((p - 0.1) / 0.9);
                const grow = q < 0.5 ? 8 * q ** 4 : 1 - (-2 * q + 2) ** 4 / 2;
                const r = flood.from * squeeze + (flood.to - flood.from * squeeze) * grow;
                clipTo(outline(flood.x, flood.y, r, t, 0.16 * (1 - grow) + 0.02, 0, 0));
                mirrorWave();
                if (p >= 1) {
                    // the live hero changes underneath, then the copy steps away
                    arrive(following(at));
                    peek.style.clipPath = 'none';
                    flood = null;
                    holdUntil = now + 280;
                }
            } else if (holdUntil) {
                mirrorWave();
                if (now >= holdUntil) {
                    holdUntil = 0;
                    peek.classList.remove('is-on');
                    const [bx, by] = drift.on ? driftTo(t) : [mouse.x - box.left, mouse.y - box.top];
                    Object.assign(blob, { x: bx, y: by, vx: 0, vy: 0, r: 0, vr: 0 });
                    load(following(at));
                }
            } else {
                const [mx, my] = drift.on ? driftTo(t) : [mouse.x - box.left, mouse.y - box.top];
                const over = drift.on ? drift.seen : mouse.inside && mx >= 0 && my >= 0 && mx <= box.width && my <= box.height;
                const full = drift.on ? clamp(box.width * 0.13, 44, 84) : clamp(box.width * 0.105, 70, 190);
                const want = !over || (mouse.control && !drift.on) ? 0 : mouse.down ? full * 0.58 : full;
                if (over) {
                    blob.vx += ((mx - blob.x) * 70 - blob.vx * 13) * dt;
                    blob.vy += ((my - blob.y) * 70 - blob.vy * 13) * dt;
                    blob.x += blob.vx * dt; blob.y += blob.vy * dt;
                } else { blob.vx *= 0.9; blob.vy *= 0.9; }
                blob.vr += ((want - blob.r) * 120 - blob.vr * 17) * dt;
                blob.r = Math.max(0, blob.r + blob.vr * dt);
                if (want === 0 && blob.r < 1.5) {
                    blob.r = 0;
                    peek.classList.remove('is-on');
                    raf = 0;
                    return;
                }
                peek.classList.add('is-on');
                clipTo(outline(blob.x, blob.y, blob.r, t, 0.17, blob.vx, blob.vy));
                mirrorWave();
            }
            raf = requestAnimationFrame(frame);
        };
        const wake = () => { if (!raf) { last = performance.now(); raf = requestAnimationFrame(frame); } };

        const next = (clientX, clientY) => {
            if (flood || holdUntil) return;
            if (reduceMotion.matches) { arrive(following(at)); return; }
            load(following(at));
            const box = hero.getBoundingClientRect();
            const seen = blob.r > 8;
            const x = seen ? blob.x : clientX - box.left, y = seen ? blob.y : clientY - box.top;
            flood = {
                x, y, start: performance.now(), time: 900,
                from: Math.max(blob.r, 6),
                to: Math.hypot(Math.max(x, box.width - x), Math.max(y, box.height - y)) * 1.06,
            };
            peek.classList.add('is-on');
            wake();
        };

        if (!follow.matches && !reduceMotion.matches && mega) {
            const begin = () => {
                if (drift.on || !drift.seen || reduceMotion.matches) return;
                drift.on = true;
                load(following(at));
                const [x, y] = driftTo(performance.now() / 1000);
                Object.assign(blob, { x, y });
                wake();
            };
            let intro = true;
            setTimeout(() => { intro = false; begin(); }, 4200);      // after the name and the card have arrived
            new IntersectionObserver(([entry]) => {
                drift.seen = entry.isIntersecting;
                if (drift.on && drift.seen) wake(); else if (!intro) begin();
            }).observe(mega);
        }

        // the blob draws back from links, buttons, the waveform and the paragraph, so they stay readable
        const isControl = (el) => !!el.closest?.('a, button, .wave');
        hero.addEventListener('pointermove', (e) => {
            if (e.pointerType === 'touch' || !follow.matches || reduceMotion.matches) return;
            mouse.x = e.clientX; mouse.y = e.clientY;
            mouse.control = isControl(e.target) || !!e.target.closest?.('.hero-sub');
            if (!mouse.inside || !raf) {
                mouse.inside = true;
                if (!flood && !holdUntil && blob.r === 0) {
                    const box = hero.getBoundingClientRect();
                    Object.assign(blob, { x: e.clientX - box.left, y: e.clientY - box.top, vx: 0, vy: 0, vr: 0 });
                    load(following(at));
                }
            }
            if (!mouse.control || raf) wake();
        });
        hero.addEventListener('pointerleave', () => { mouse.inside = false; mouse.down = false; });
        hero.addEventListener('pointerdown', (e) => { mouse.down = e.button === 0; });
        window.addEventListener('pointerup', () => { mouse.down = false; });
        window.addEventListener('pointercancel', () => { mouse.down = false; });

        hero.addEventListener('click', (e) => {
            if (isControl(e.target)) return;
            if (window.getSelection && String(window.getSelection()).length) return;   // the visitor is selecting text
            next(e.clientX, e.clientY);
        });
        btn?.addEventListener('click', () => {
            const r = btn.getBoundingClientRect();
            next(r.left + 20, r.top + r.height / 2);
        });
    })();

    /* ---------- project cards ----------
       On wide screens the cards stick and stack: each new card slides over the last, which
       shrinks and dims. Every card's browser window rises and settles straight as the card
       arrives. A soft light follows the cursor along the card's edge and over the window. */
    const projects = (() => {
        const wrap = document.querySelector('[data-projects]');
        if (!wrap) return { show() {} };
        const cards = [...wrap.querySelectorAll('.pcard')];
        const wins = cards.map(c => c.querySelector('.pwin'));
        const wide = window.matchMedia('(min-width: 961px)');
        // Stack only on wide screens where every card fits below its resting place; a taller card
        // would stick with its buttons off screen, so short windows get an ordinary list instead.
        const stacked = { matches: false };
        const checkStack = () => {
            const was = stacked.matches;
            wrap.classList.remove('is-stacking');
            stacked.matches = wide.matches && !reduceMotion.matches &&
                cards.every((c, i) => c.offsetHeight <= window.innerHeight - (92 + i * 14) - 12);
            wrap.classList.toggle('is-stacking', stacked.matches);
            if (!stacked.matches && was) cards.forEach(c => { c.style.removeProperty('--shrink'); c.style.removeProperty('--dim'); });
        };
        checkStack();
        const stickTop = (i) => (stacked.matches ? 92 + i * 14 : window.innerHeight * 0.22);
        let queued = false;

        const draw = () => {
            queued = false;
            const vh = window.innerHeight;
            const still = reduceMotion.matches;
            cards.forEach((card, i) => {
                const r = card.getBoundingClientRect();
                if (r.bottom < -200 || r.top > vh + 200) return;

                // how far the card has travelled from the bottom of the screen to its resting place
                const top = stickTop(i);
                const p = clamp(1 - (r.top - top) / Math.max(1, vh - top));
                const e = still ? 1 : 1 - Math.pow(1 - p, 3);

                // how much of it the next card already covers
                let q = 0;
                if (stacked.matches && !still && cards[i + 1]) {
                    const next = cards[i + 1].getBoundingClientRect();
                    q = clamp((r.bottom - next.top) / Math.max(1, r.height - 14));
                }
                card.style.setProperty('--shrink', (1 - q * 0.06).toFixed(4));
                card.style.setProperty('--dim', (q * 0.6).toFixed(3));

                wins[i].style.setProperty('--sc', (0.92 + 0.08 * e).toFixed(4));
                wins[i].style.setProperty('--ty', ((1 - e) * 44).toFixed(1) + 'px');
            });
        };
        const request = () => { if (!queued) { queued = true; requestAnimationFrame(draw); } };
        const stackSizer = new ResizeObserver(() => { checkStack(); request(); });
        stackSizer.observe(wrap);

        window.addEventListener('scroll', request, { passive: true });
        window.addEventListener('resize', () => { checkStack(); request(); });
        reduceMotion.addEventListener?.('change', () => { checkStack(); request(); });
        cards.forEach((card, i) => {
            card.addEventListener('pointermove', (e) => {
                if (e.pointerType !== 'mouse') return;
                const c = card.getBoundingClientRect(), w = wins[i].getBoundingClientRect();
                card.style.setProperty('--mx', (e.clientX - c.left).toFixed(0) + 'px');
                card.style.setProperty('--my', (e.clientY - c.top).toFixed(0) + 'px');
                wins[i].style.setProperty('--gx', (e.clientX - w.left).toFixed(0) + 'px');
                wins[i].style.setProperty('--gy', (e.clientY - w.top).toFixed(0) + 'px');
            });
        });
        request();

        return {
            // scroll so one project's card is in its resting place (used by Ask this site)
            show(id) {
                const i = cards.findIndex(c => c.dataset.project === id);
                if (i < 0) return;
                // sticky cards report where they are stuck, so add up the natural layout instead
                const gap = parseFloat(getComputedStyle(wrap).rowGap) || 0;
                let y = wrap.getBoundingClientRect().top + window.scrollY;
                for (let j = 0; j < i; j++) y += cards[j].offsetHeight + gap;
                smooth.to(y - (stacked.matches ? 92 + i * 14 : 88));
            }
        };
    })();

    /* ---------- section motion ----------
       Headings rise word by word from behind a clean edge, once. The About lead lights up as it
       is scrolled, like a caption. Light panels open to full width, the experience line draws
       itself and the photo eases out of a slight zoom. All of it is skipped with reduced motion,
       and without this script everything is simply visible. */
    (() => {
        const splitWords = (el, wrapWord) => {
            const parts = el.textContent.trim().split(/\s+/);
            el.textContent = '';
            return parts.map((word, i) => {
                if (i) el.appendChild(document.createTextNode(' '));
                const { outer, inner } = wrapWord(word, i);
                el.appendChild(outer);
                return inner;
            });
        };
        const span = (cls, text) => {
            const s = document.createElement('span');
            s.className = cls;
            if (text != null) s.textContent = text;
            return s;
        };

        // headings
        const headings = document.querySelectorAll('.work-head h2, .exp-side h2, .section-head h2, .about-copy h2, .contact-copy h2, .pcard h3, .footer-name');
        const seen = new IntersectionObserver((entries) => {
            entries.forEach(entry => {
                if (!entry.isIntersecting && entry.boundingClientRect.top > 0) return;
                entry.target.classList.add('is-in');
                seen.unobserve(entry.target);
            });
        }, { rootMargin: window.innerWidth <= 720 ? '0px 0px -3% 0px' : '0px 0px -10% 0px' });
        headings.forEach(h => {
            splitWords(h, (word, i) => {
                const outer = span('rw'), inner = span('ri', word);
                inner.style.setProperty('--n', i);
                outer.appendChild(inner);
                return { outer, inner };
            });
            h.classList.add('rise');
            seen.observe(h);
        });

        // everything tied to the scroll position shares one frame
        const lead = document.querySelector('.about-copy .lead');
        const leadWords = lead ? splitWords(lead, (word) => { const s = span('lw', word); return { outer: s, inner: s }; }) : [];
        const roles = document.querySelector('.roles');
        const roleItems = roles ? [...roles.querySelectorAll('.role')] : [];
        const photo = document.querySelector('.about-photo');
        const panels = [...document.querySelectorAll('.section-canvas > .canvas')];

        let queued = false;
        const draw = () => {
            queued = false;
            const vh = window.innerHeight;
            const still = reduceMotion.matches;

            // read first, then write
            const leadBox = lead?.getBoundingClientRect();
            const rolesBox = roles?.getBoundingClientRect();
            const roleTops = roleItems.map(r => r.getBoundingClientRect().top);
            const photoBox = photo?.getBoundingClientRect();
            const panelTops = panels.map(p => p.getBoundingClientRect().top);

            if (leadBox) {
                const p = still ? 1 : clamp((vh * 0.88 - leadBox.top) / (vh * 0.34 + leadBox.height * 0.5));
                const lit = p * (leadWords.length + 5);
                leadWords.forEach((w, i) => { w.style.opacity = (0.22 + 0.78 * clamp((lit - i) / 5)).toFixed(2); });
            }
            if (rolesBox) {
                const p = still ? 1 : clamp((vh * 0.72 - rolesBox.top) / Math.max(1, rolesBox.height));
                roles.style.setProperty('--grow', p.toFixed(4));
                roleItems.forEach((r, i) => r.classList.toggle('is-reached', still || roleTops[i] < vh * 0.72));
            }
            if (photoBox) {
                const p = still ? 1 : clamp((vh - photoBox.top) / (vh * 0.9));
                photo.style.setProperty('--zoom', (1.14 - 0.14 * p).toFixed(4));
            }
            panels.forEach((el, i) => {
                const p = still ? 1 : clamp((vh - panelTops[i]) / (vh * 0.62));
                const e = 1 - Math.pow(1 - p, 2);
                el.style.clipPath = e >= 0.999 ? '' : `inset(0 ${((1 - e) * 7).toFixed(2)}% round ${(32 + (1 - e) * 28).toFixed(0)}px)`;
            });
        };
        const request = () => { if (!queued) { queued = true; requestAnimationFrame(draw); } };
        window.addEventListener('scroll', request, { passive: true });
        window.addEventListener('resize', request);
        reduceMotion.addEventListener?.('change', request);
        request();
    })();

    /* ---------- Ask this site ----------
       Visitors ask by voice (Web Speech API) or by typing. Answers come from the small
       knowledge base below, are read out with speech synthesis, and the caption lights
       each word as it is spoken. Everything runs in the browser: no server, no keys. */
    (() => {
        const panel = document.getElementById('ask');
        if (!panel) return;

        const EMAIL = 'hp040912@gmail.com';
        const SAY_EMAIL = 'h p zero four zero nine one two at gmail dot com';
        const goTo = (id) => {
            const el = document.getElementById(id);
            if (el) smooth.to(el);
        };
        const L = {
            email: { label: 'Email Hiten', href: 'mailto:' + EMAIL, note: EMAIL },
            phone: { label: 'Call +91 95588 83186', href: 'tel:+919558883186' },
            form: { label: 'Open the contact form', section: 'contact' },
            resume: { label: 'Open resume (PDF)', href: 'images/hitenCV.pdf', external: true },
            github: { label: 'GitHub', href: 'https://github.com/hitten04', external: true },
            linkedin: { label: 'LinkedIn', href: 'https://www.linkedin.com/in/hitenpatel2004', external: true },
        };
        const PROJECT_CHIPS = ['Bizfusion.ai', 'WellGenz', 'AgriNova', 'IntelliDocs', 'Virtual Audio Guide', 'VisionTap'];
        const DEFAULT_CHIPS = ['What does Hiten build?', 'Show me his projects', "What's his experience?", 'How can I contact him?', 'Open his resume'];

        // weight lets a project's own name beat the general "projects" answer
        const KB = [
            { keys: ['hire', 'available', 'availability', 'freelance', 'services', 'service', 'custom', 'agent', 'agents', 'integration', 'integrations', 'collaborate', 'work with', 'what do you build', 'what does he build', 'what does hiten build', 'what can he build', 'do you build'],
              text: `Hiten is available for custom software, AI agents, AI development and integrations. The quickest way to start is an email to ${EMAIL}.`,
              say: `Hiten is available for custom software, AI agents, AI development and integrations. The quickest way to start is an email to ${SAY_EMAIL}.`,
              links: [L.email, L.form], run: () => goTo('contact') },
            { keys: ['projects', 'project', 'portfolio', 'built', 'made', 'examples', 'work'],
              text: 'Here are six of his projects: Bizfusion.ai, WellGenz, AgriNova, IntelliDocs, Virtual Audio Guide and VisionTap. Ask about any of them by name.',
              chips: PROJECT_CHIPS, run: () => goTo('work') },
            { weight: 3, keys: ['bizfusion', 'biz fusion', 'business fusion', 'bisfusion', 'receptionist'],
              text: 'Bizfusion.ai gives businesses an AI receptionist on the phone and in chat. Hiten built its multi-tenant FastAPI services, the admin panel and real-time voice flows with Twilio, OpenAI and Azure.',
              links: [{ label: 'Visit bizfusion.ai', href: 'https://bizfusion.ai/', external: true }], run: () => projects.show('bizfusion') },
            { weight: 3, keys: ['wellgenz', 'well genz', 'wellgens', 'well gens', 'wellgen', 'well jens', 'recruitment', 'recruiting', 'hiring', 'hr software', 'applicant tracking', 'ats', 'resume parsing'],
              text: 'WellGenz is hiring software that takes a role from first resume to final offer, with branded career pages, AI resume parsing and match scores, and interview and offer emails. Hiten built its public website in Next.js and TypeScript.',
              say: 'WellGenz is hiring software that takes a role from first resume to final offer, with branded career pages, AI resume parsing and match scores, and interview and offer emails. Hiten built its public website in Next JS and TypeScript.',
              links: [{ label: 'Visit wellgenz.com', href: 'https://wellgenz.com/', external: true }, { label: 'View code', href: 'https://github.com/hitten04/wellgenz', external: true }], run: () => projects.show('wellgenz') },
            { weight: 3, keys: ['agrinova', 'agri nova', 'agree nova', 'agro nova', 'agriculture', 'crop', 'crops', 'farm', 'farmer', 'farmers', 'farming'],
              text: 'AgriNova tells farmers which crops suit their land. A Random Forest model reads more than ten soil and weather readings and ranks the six best crops, with over 90 percent accuracy.',
              links: [{ label: 'Visit agrinova.me', href: 'https://agrinova.me/', external: true }, { label: 'View code', href: 'https://github.com/hitten04/AgriNova', external: true }], run: () => projects.show('agrinova') },
            { weight: 3, keys: ['intellidocs', 'intelli docs', 'intellidoc', 'intelligent docs', 'intel docs', 'pdf', 'pdfs', 'document', 'documents', 'docs'],
              text: 'IntelliDocs lets you upload a PDF, Word or text file and ask it questions. Documents are stored in ChromaDB and Groq-hosted language models write the answers.',
              links: [{ label: 'Try IntelliDocs', href: 'https://intellidocs1.streamlit.app/', external: true }, { label: 'View code', href: 'https://github.com/hitten04/IntelliDocs', external: true }], run: () => projects.show('intellidocs') },
            { weight: 3, keys: ['audio guide', 'virtual audio', 'virtual guide', 'tour', 'tours', 'audio'],
              text: 'Virtual Audio Guide offers audio tours of places you visit. Hiten built its Django REST APIs and designed the PostgreSQL schema behind the React front end.',
              links: [{ label: 'View code', href: 'https://github.com/hitten04/VirtualAudioGuide', external: true }], run: () => projects.show('audioguide') },
            { weight: 3, keys: ['visiontap', 'vision tap', 'vision tab', 'game', 'games', 'hand tracking', 'opencv', 'open cv', 'mediapipe', 'media pipe', 'webcam', 'camera'],
              text: 'VisionTap is a webcam game. Circles appear on screen and you tap them with your finger in the air, tracked by MediaPipe, as the levels speed up.',
              links: [{ label: 'View code', href: 'https://github.com/hitten04/VisionTap-Circles-game-using-Opencv', external: true }], run: () => projects.show('visiontap') },
            { keys: ['experience', 'job', 'jobs', 'company', 'enterprise', 'analytic', 'analytics', 'intern', 'internship', 'role', 'currently', 'employed', 'career', 'work at', 'works at'],
              text: 'Hiten works as a junior Python and AI developer at Enterprise Analytic. Before that he interned there, building FastAPI backends and voice and chat agents for an AI booking system.',
              run: () => goTo('experience') },
            { keys: ['skills', 'skill', 'tech', 'technology', 'technologies', 'stack', 'languages', 'language', 'python', 'fastapi', 'django', 'react', 'tools', 'framework', 'frameworks', 'know'],
              text: 'His main tools are Python, FastAPI and Django, with React and Next.js on the front end, PostgreSQL and MySQL for data, and Twilio, OpenAI, ElevenLabs and n8n agents for AI work.',
              run: () => goTo('skills') },
            { keys: ['education', 'degree', 'college', 'university', 'study', 'studied', 'cgpa', 'gpa', 'graduate', 'graduated', 'graduation', 'engineering', 'bachelor', 'bachelors'],
              text: 'Hiten completed a B.E. in Computer Science Engineering at Lok Jagruti University in July 2026, with a CGPA of 7.81.',
              say: 'Hiten completed a bachelor of engineering in computer science at Lok Jagruti University in July 2026, with a CGPA of 7.81.',
              run: () => goTo('about') },
            { keys: ['certificate', 'certificates', 'certification', 'certifications', 'certified', 'hackathon', 'hackovate', 'achievement', 'achievements', 'award', 'awards'],
              text: 'He holds certificates from Oracle, IBM and AWS in generative AI and cloud, and his team placed in the top 50 of 245 at Hackovate LJ 2025.',
              run: () => goTo('about') },
            { keys: ['contact', 'email', 'mail', 'phone', 'call', 'number', 'reach', 'message', 'talk to', 'get in touch'],
              text: `You can email Hiten at ${EMAIL}, call +91 95588 83186, or use the contact form.`,
              say: `You can email Hiten at ${SAY_EMAIL}, call plus nine one, nine five five eight eight, eight three one eight six, or use the contact form.`,
              links: [L.email, L.phone, L.linkedin], run: () => goTo('contact') },
            { weight: 2, keys: ['resume', 'cv', 'résumé', 'curriculum', 'biodata'],
              text: "Here's Hiten's resume. Open it with the button below.", links: [L.resume] },
            { keys: ['github', 'linkedin', 'social', 'socials', 'code', 'repositories', 'repos'],
              text: 'Hiten is on GitHub as hitten04, where his project code lives, and on LinkedIn.', say: 'Hiten is on GitHub as hitten zero four, where his project code lives, and on LinkedIn.',
              links: [L.github, L.linkedin] },
            { keys: ['who', 'about', 'yourself', 'himself', 'introduce', 'introduction', 'hiten', 'tell me'],
              text: 'Hiten Patel is a junior Python and AI developer at Enterprise Analytic in Ahmedabad. He builds custom software, AI agents and the integrations that put AI to work.',
              run: () => goTo('about') },
            { keys: ['located', 'location', 'based', 'city', 'ahmedabad', 'gujarat', 'live', 'lives', 'where'],
              text: 'Hiten is based in Ahmedabad, Gujarat, in India.' },
            { weight: 2, keys: ['dark mode', 'dark theme', 'dark', 'night mode'],
              text: 'Switched to dark mode.', run: () => setTheme('dark') },
            { weight: 2, keys: ['light mode', 'light theme', 'light', 'bright'],
              text: 'Switched to light mode.', run: () => setTheme('light') },
            { weight: 2, keys: ['intro', 'replay', 'start over', 'from the top'],
              text: 'Playing the intro again.', run: () => { smooth.to(0); setTimeout(() => document.querySelector('[data-replay]')?.click(), 900); } },
            { keys: ['hi', 'hello', 'hey', 'namaste', 'good morning', 'good evening', 'good afternoon'],
              text: "Hi! Ask me about Hiten's work, his skills, or how to get in touch." },
            { keys: ['help', 'what can i ask', 'what can you do', 'how does this work', 'options'],
              text: "You can ask about Hiten's projects, skills, experience or education, ask for his resume, or say dark mode or light mode." },
            { keys: ['thanks', 'thank', 'bye', 'goodbye', 'great', 'cool', 'nice', 'awesome', 'wow'],
              text: `Glad to help. Hiten would love to hear from you at ${EMAIL}.`, say: `Glad to help. Hiten would love to hear from you at ${SAY_EMAIL}.`, links: [L.email] },
        ];
        const FALLBACK = { text: "I don't have an answer for that. Try asking about Hiten's projects, skills, experience, or how to contact him." };

        const normalise = (q) => q.toLowerCase().replace(/[’']/g, '').replace(/[^a-z0-9.\s]/g, ' ').replace(/\s+/g, ' ').trim();
        const match = (q) => {
            const text = ' ' + normalise(q).replace(/\./g, ' ') + ' ';
            let best = null, bestScore = 0;
            KB.forEach(entry => {
                let score = 0;
                entry.keys.forEach(k => {
                    const key = k.replace(/\./g, ' ');
                    if (text.includes(' ' + key + ' ')) score += key.includes(' ') ? 2 : 1;
                });
                score *= score ? (entry.weight || 1) : 0;
                if (score > bestScore) { best = entry; bestScore = score; }
            });
            return best;
        };

        /* elements */
        const fab = document.querySelector('.ask-fab');
        const openers = [...document.querySelectorAll('[data-ask-open]')];
        const closeBtn = panel.querySelector('[data-ask-close]');
        const form = panel.querySelector('[data-ask-form]');
        const input = document.getElementById('ask-input');
        const micBtn = panel.querySelector('[data-ask-mic]');
        const youEl = panel.querySelector('[data-ask-you]');
        const answerEl = panel.querySelector('[data-ask-answer]');
        const liveEl = panel.querySelector('[data-ask-live]');
        const linksEl = panel.querySelector('[data-ask-links]');
        const chipsEl = panel.querySelector('[data-ask-chips]');
        const noteEl = panel.querySelector('[data-ask-note]');
        const speakToggle = document.getElementById('ask-speak');
        const askWave = makeWave(panel.querySelector('[data-ask-wave]'), { interactive: false });

        const SR = window.SpeechRecognition || window.webkitSpeechRecognition;
        const synth = 'speechSynthesis' in window ? window.speechSynthesis : null;
        if (!SR) {
            micBtn.hidden = true;
            noteEl.textContent = 'Voice questions work in Chrome, Edge and Safari. You can type your question here.';
        }
        if (!synth) speakToggle.closest('label').hidden = true;
        try { if (localStorage.getItem('askSpeak') === 'off') speakToggle.checked = false; } catch (e) {}
        speakToggle.addEventListener('change', () => {
            try { localStorage.setItem('askSpeak', speakToggle.checked ? 'on' : 'off'); } catch (e) {}
            if (!speakToggle.checked) synth?.cancel();
        });

        /* chips and links */
        const renderChips = (list) => {
            chipsEl.textContent = '';
            list.forEach(label => {
                const b = document.createElement('button');
                b.type = 'button';
                b.className = 'ask-chip';
                b.textContent = label;
                b.addEventListener('click', () => handle(label));
                chipsEl.appendChild(b);
            });
        };
        const renderLinks = (links = []) => {
            linksEl.textContent = '';
            links.forEach(l => {
                let el;
                if (l.section) {
                    el = document.createElement('button');
                    el.type = 'button';
                    el.addEventListener('click', () => { goTo(l.section); setTimeout(() => document.getElementById('name')?.focus({ preventScroll: true }), 600); });
                } else {
                    el = document.createElement('a');
                    el.href = l.href;
                    if (l.external) { el.target = '_blank'; el.rel = 'noopener'; }
                }
                el.className = 'ask-link';
                el.textContent = l.label;
                linksEl.appendChild(el);
            });
            linksEl.hidden = links.length === 0;
        };

        /* the visitor's words */
        const setYou = (text, status) => {
            youEl.textContent = '';
            youEl.classList.toggle('is-status', !!status);
            if (status) { youEl.textContent = status; return; }
            if (!text) return;
            const label = document.createElement('span');
            label.className = 'ask-you-label';
            label.textContent = 'You asked';
            youEl.append(label, document.createTextNode(text));
        };

        /* the answer caption, lit word by word as it is spoken */
        let words = [], capTimers = [], timerMode = false;
        const clearCaption = () => { capTimers.forEach(clearTimeout); capTimers = []; timerMode = false; };
        const renderAnswer = (text) => {
            clearCaption();
            answerEl.textContent = '';
            answerEl.classList.remove('is-prompt');
            words = [];
            const starts = [];
            let pos = 0;
            text.split(/(\s+)/).forEach(part => {
                if (!part) return;
                if (/^\s+$/.test(part)) { answerEl.appendChild(document.createTextNode(' ')); pos += part.length; return; }
                const sp = document.createElement('span');
                sp.className = 'w';
                sp.textContent = part;
                answerEl.appendChild(sp);
                words.push(sp);
                starts.push(pos);
                pos += part.length;
            });
            liveEl.textContent = text;   // screen readers get the whole answer at once
            answerEl.classList.add('is-live');
            return starts;
        };
        const light = (i) => {
            words.forEach((w, j) => { w.classList.toggle('is-heard', j <= i); w.classList.toggle('is-current', j === i); });
            const len = (words[i]?.textContent || '').length;
            askWave.speak(0.4 + Math.min(len, 9) * 0.05);
        };
        const finishCaption = () => {
            clearCaption();
            words.forEach(w => { w.classList.add('is-heard'); w.classList.remove('is-current'); });
            answerEl.classList.remove('is-live');
        };
        const runTimerCaption = () => {
            if (timerMode) return;
            timerMode = true;
            let at = 0;
            words.forEach((w, i) => {
                const len = w.textContent.replace(/[^\w']/g, '').length;
                capTimers.push(setTimeout(() => light(i), at));
                at += 140 + len * 26;
                if (/[,]$/.test(w.textContent)) at += 180;
                if (/[.!?]$/.test(w.textContent)) at += 320;
            });
            capTimers.push(setTimeout(finishCaption, at + 150));
        };

        let voice = null;
        const pickVoice = () => {
            const vs = synth ? synth.getVoices() : [];
            const by = (lang) => vs.find(v => v.lang && v.lang.toLowerCase().replace('_', '-').startsWith(lang));
            voice = by('en-in') || by('en-gb') || by('en-us') || by('en') || null;
        };
        if (synth) { pickVoice(); synth.addEventListener?.('voiceschanged', pickVoice); }

        const speakAnswer = (text, say) => {
            synth?.cancel();
            const starts = renderAnswer(text);
            if (reduceMotion.matches) finishCaption();
            if (!synth || !speakToggle.checked) { if (!reduceMotion.matches) runTimerCaption(); return; }

            const spoken = say || text;
            const exact = !say;
            const u = new SpeechSynthesisUtterance(spoken);
            if (voice) { u.voice = voice; u.lang = voice.lang; }
            u.rate = 1.02;
            let started = false, boundary = false, done = false;
            u.onstart = () => {
                started = true;
                // some voices never report word positions; fall back to timing the caption
                capTimers.push(setTimeout(() => { if (!boundary && !done && !reduceMotion.matches) runTimerCaption(); }, 650));
            };
            u.onboundary = (e) => {
                if ((e.name && e.name !== 'word') || timerMode || reduceMotion.matches) return;
                boundary = true;
                let i = 0;
                if (exact) { starts.forEach((s, j) => { if (s <= e.charIndex) i = j; }); }
                else i = Math.min(words.length - 1, Math.floor(e.charIndex / spoken.length * words.length));
                light(i);
            };
            u.onend = () => { done = true; if (!timerMode) finishCaption(); };
            u.onerror = () => { done = true; if (!boundary && !reduceMotion.matches) runTimerCaption(); else finishCaption(); };
            synth.speak(u);
            capTimers.push(setTimeout(() => { if (!started && !done && !reduceMotion.matches) runTimerCaption(); }, 1500));
        };

        /* answering */
        let actionTimer = 0;
        const handle = (q) => {
            q = q.trim();
            if (!q) return;
            stopListening(true);
            noteEl.textContent = SR ? '' : noteEl.textContent;
            setYou(q);
            const entry = match(q) || FALLBACK;
            renderLinks(entry.links);
            renderChips(entry === FALLBACK ? DEFAULT_CHIPS : (entry.chips || DEFAULT_CHIPS));
            speakAnswer(entry.text, entry.say);
            clearTimeout(actionTimer);
            if (entry.run) actionTimer = setTimeout(entry.run, 450);
        };

        form.addEventListener('submit', (e) => {
            e.preventDefault();
            const q = input.value;
            if (!q.trim()) { input.focus(); return; }
            input.value = '';
            handle(q);
        });

        /* listening */
        let rec = null, listening = false, heard = '', lastError = '', shown = 0;
        const voiceErrors = {
            'not-allowed': 'Microphone access is off for this site, so voice questions can’t start. Allow the microphone in your browser settings, or type your question.',
            'service-not-allowed': 'Voice recognition isn’t available here. Type your question instead.',
            'audio-capture': 'No microphone was found. Type your question instead.',
            'network': 'Voice recognition needs an internet connection. Type your question instead.',
            'language-not-supported': 'Voice recognition doesn’t support this language here. Type your question instead.',
        };
        const setMic = (on) => {
            listening = on;
            micBtn.classList.toggle('is-listening', on);
            micBtn.setAttribute('aria-pressed', String(on));
            micBtn.setAttribute('aria-label', on ? 'Stop listening' : 'Ask by voice');
            panel.classList.toggle('is-listening', on);
        };
        const stopListening = (silent) => {
            if (!rec) return;
            const r = rec; rec = null;
            r.onresult = r.onend = r.onerror = null;
            try { r.abort(); } catch (e) {}
            setMic(false);
            if (!silent) setYou('', '');
        };
        const startListening = () => {
            if (!SR) { input.focus(); return; }
            stopListening(true);
            synth?.cancel();
            finishCaption();
            heard = ''; lastError = ''; shown = 0;
            noteEl.textContent = '';
            const r = new SR();
            rec = r;
            r.lang = (navigator.language || 'en-US').startsWith('en') ? navigator.language : 'en-US';
            r.interimResults = true;
            r.continuous = false;
            r.maxAlternatives = 1;
            r.onstart = () => { setMic(true); setYou('', 'Listening… ask your question'); };
            r.onresult = (e) => {
                let text = '';
                for (let i = 0; i < e.results.length; i++) text += e.results[i][0].transcript;
                heard = text.trim();
                const count = heard.split(/\s+/).filter(Boolean).length;
                if (count > shown) { askWave.speak(0.6); shown = count; }
                setYou(heard);
            };
            r.onerror = (e) => { lastError = e.error; };
            r.onend = () => {
                if (rec !== r) return;
                rec = null;
                setMic(false);
                if (heard) { handle(heard); return; }
                if (lastError && voiceErrors[lastError]) {
                    noteEl.textContent = voiceErrors[lastError];
                    setYou('', '');
                    if (lastError === 'not-allowed' || lastError === 'service-not-allowed') micBtn.hidden = true;
                    input.focus();
                } else setYou('', 'I didn’t hear anything. Tap the mic and try again.');
            };
            try { r.start(); } catch (e) { rec = null; setMic(false); input.focus(); }
        };
        micBtn.addEventListener('click', () => {
            if (listening && rec) { try { rec.stop(); } catch (e) { stopListening(); } }
            else startListening();
        });

        /* open and close */
        let opener = null, footerVisible = false, closeTimer = 0;
        // The floating button shows from the first screen. If the full "Ask this site" pill
        // would sit on top of the hero buttons (short screens), it shrinks to a mic circle
        // until those buttons scroll away.
        const heroActions = document.querySelector('.hero-actions');
        let fabFullWidth = 0;
        const fitFab = () => {
            if (!fab || fab.hidden) return;
            // full pill width = padding 16 + icon 20 + gap 8 + label + padding 20,
            // worked out from the label so a running transition can't skew it
            if (!fabFullWidth) fabFullWidth = 64 + (fab.querySelector('span')?.scrollWidth || 100);
            const narrow = window.matchMedia('(max-width: 720px)').matches;   // phones always use the circle
            let collide = false;
            if (heroActions && !narrow) {
                const r = heroActions.getBoundingClientRect();
                const right = window.innerWidth - 20, bottom = window.innerHeight - 20;
                const left = right - fabFullWidth, top = bottom - fab.offsetHeight;
                collide = r.right + 12 > left && r.left < right && r.bottom + 12 > top && r.top < bottom;
            }
            fab.classList.toggle('is-compact', collide);
        };
        const updateFab = () => {
            if (!fab) return;
            fab.hidden = footerVisible || !panel.hidden;
            fitFab();
        };
        const isOpen = () => !panel.hidden;
        const coarse = window.matchMedia('(pointer: coarse)');
        const title = panel.querySelector('.ask-title');
        title?.setAttribute('tabindex', '-1');
        const open = ({ listen = false } = {}) => {
            clearTimeout(closeTimer);
            if (!isOpen()) {
                opener = document.activeElement;
                panel.hidden = false;
                requestAnimationFrame(() => requestAnimationFrame(() => panel.classList.add('is-open')));
                if (!chipsEl.children.length) renderChips(DEFAULT_CHIPS);
                updateFab();
            }
            if (listen && SR && !micBtn.hidden) startListening();
            // on phones, focusing the field would throw the keyboard over the suggestions
            else if (coarse.matches && title) title.focus({ preventScroll: true });
            else input.focus({ preventScroll: true });
        };
        const close = () => {
            if (!isOpen()) return;
            stopListening(true);
            synth?.cancel();
            finishCaption();
            clearTimeout(actionTimer);
            panel.classList.remove('is-open');
            // the floating button is hidden while the panel is open, so return focus once it is back
            closeTimer = setTimeout(() => {
                panel.hidden = true;
                updateFab();
                const back = (opener && opener.isConnected && !opener.hidden) ? opener : (fab && !fab.hidden ? fab : null);
                back?.focus({ preventScroll: true });
            }, reduceMotion.matches ? 0 : 320);
        };
        openers.forEach(b => b.addEventListener('click', () => open({ listen: b.hasAttribute('data-ask-listen') })));
        closeBtn.addEventListener('click', close);

        document.addEventListener('keydown', (e) => {
            if (e.key === 'Escape' && isOpen()) { close(); return; }
            const typing = e.target.closest?.('input, textarea, select, [contenteditable="true"]');
            if (e.key === '/' && !typing && !e.metaKey && !e.ctrlKey && !e.altKey) { e.preventDefault(); open(); }
        });

        let fabTick = false;
        let lastY = window.scrollY;
        const phone = window.matchMedia('(max-width: 720px)');
        const stepAside = () => {
            const y = window.scrollY, moved = y - lastY;
            if (!fab || !phone.matches || y < 80) { fab?.classList.remove('is-away'); lastY = y; return; }
            if (Math.abs(moved) < 8) return;
            fab.classList.toggle('is-away', moved > 0);
            lastY = y;
        };
        const onFabScroll = () => {
            if (fabTick) return;
            fabTick = true;
            requestAnimationFrame(() => { fabTick = false; fitFab(); stepAside(); });
        };
        window.addEventListener('scroll', onFabScroll, { passive: true });
        window.addEventListener('resize', () => { fabFullWidth = 0; onFabScroll(); });
        if (document.fonts && document.fonts.ready) document.fonts.ready.then(() => { fabFullWidth = 0; fitFab(); });
        updateFab();
        // the footer has its own contact links, and the button would cover "Back to top"
        const footer = document.querySelector('.site-footer');
        if (footer && fab) {
            new IntersectionObserver(([entry]) => { footerVisible = entry.isIntersecting; updateFab(); }).observe(footer);
        }
    })();

    /* ---------- contact form ---------- */
    (() => {
        const form = document.getElementById('contactForm');
        if (!form) return;
        const emailOk = (v) => /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(v);

        const check = (input) => {
            const v = input.value.trim();
            const ok = input.type === 'email' ? emailOk(v) : v.length > 0;
            const field = input.closest('.field');
            const err = document.getElementById(input.id + '-error');
            field.classList.toggle('has-error', !ok);
            err.hidden = ok;
            if (ok) { input.removeAttribute('aria-invalid'); input.removeAttribute('aria-describedby'); }
            else { input.setAttribute('aria-invalid', 'true'); input.setAttribute('aria-describedby', err.id); }
            return ok;
        };

        const inputs = [...form.querySelectorAll('input[required], textarea[required]')];
        inputs.forEach(input => {
            input.addEventListener('blur', (e) => {
                // when focus is moving to the submit button, let submit validate everything;
                // showing an error here would push the button down mid-click
                if (e.relatedTarget && e.relatedTarget.type === 'submit') return;
                if (input.value.trim()) check(input);
            });
            input.addEventListener('input', () => { if (input.closest('.field').classList.contains('has-error')) check(input); });
        });

        form.addEventListener('submit', (e) => {
            const results = inputs.map(check);
            const firstBad = inputs[results.indexOf(false)];
            if (firstBad) { e.preventDefault(); firstBad.focus(); return; }

            // keep a local copy so admin.html can list messages sent from this browser
            try {
                const saved = JSON.parse(localStorage.getItem('contactMessages')) || [];
                const val = (id) => document.getElementById(id).value.trim();
                saved.push({
                    name: val('name'),
                    email: val('email'),
                    subject: val('subject'),
                    message: val('message'),
                    date: new Date().toISOString()
                });
                localStorage.setItem('contactMessages', JSON.stringify(saved));
            } catch (err) { /* storage unavailable, the form still submits */ }
        });
    })();

    /* ---------- footer year ---------- */
    const year = document.querySelector('[data-year]');
    if (year) year.textContent = new Date().getFullYear();
})();
