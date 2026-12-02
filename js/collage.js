(function () {
  const EPU = window.EPU;
  const S = window.SITE;
  const { $, $$, svg, esc, clamp, rng } = EPU.util;

  const BOARDS = { land: { w: 1600, h: 900 }, port: { w: 900, h: 1600 } };
  const SEAM_ART = { land: 560, port: 300 };
  const SEAM_Y = { land: 352, port: 876 };
  const SEAM_TILT = 0.06;

  const stage = $('#stage');
  const ui = (EPU.ui = {});
  let zTop = 20;
  const TYPEABLE_IDS = new Set([3, 5, 9]);
  const readUserPart = (n) => {
    try { return (localStorage.getItem('epu.user_part.' + n) || '').trim(); } catch (e) { return ''; }
  };
  const syncFoundStore = (n, present) => {
    try {
      const arr = JSON.parse(localStorage.getItem('epu.ctf.found') || '[]');
      const next = present ? (arr.includes(n) ? arr : [...arr, n]) : arr.filter((x) => x !== n);
      localStorage.setItem('epu.ctf.found', JSON.stringify(next));
    } catch (e) {}
  };

  function build() {
    const ctf = EPU.ctf;
    if (!ctf._typeableWrapped) {
      ctf._typeableWrapped = true;
      const origHas = ctf.has, origPart = ctf.part;
      ctf.has = (n) => (TYPEABLE_IDS.has(n) ? ctf.solved || !!readUserPart(n) : origHas(n));
      ctf.count = () => {
        let count = 0;
        for (let i = 1; i <= ctf.total; i++) if (ctf.has(i)) count++;
        return count;
      };
      ctf.part = (n) => (TYPEABLE_IDS.has(n) ? readUserPart(n) || (ctf.solved ? origPart(n) : '') : origPart(n));
      TYPEABLE_IDS.forEach((n) => {
        if (!ctf.solved && !readUserPart(n)) syncFoundStore(n, false);
      });
    }
    const underN = ctf.where.sticker;
    stage.innerHTML = `
      <h1 class="piece p-title">
        <svg class="poster" aria-hidden="true"></svg>
        <div class="bling-sparkles" aria-hidden="true"></div>
        <span class="sr">${esc(S.club)}: ${esc(S.recruit.big)} ${esc(S.recruit.small)}</span>
      </h1>
      <div class="piece p-date"><svg class="poster" aria-hidden="true"></svg><span class="sr">${esc(S.dateLine)}</span></div>

      <div class="piece p-pirate drag">${pirateSVG()}</div>
      <div class="piece p-bubble" aria-live="polite"><p id="bubbleText"></p></div>

      <div class="piece p-jcard drag">
        <div class="jc-head"><b>${esc(S.short)}</b><span>MIXTAPE VOL.2 · 2026</span><i>C-60</i></div>
        <div class="jc-cols">
          <div>
            <h2>SIDE A · TRACKS</h2>
            <ol class="jc-tracks">${S.tracks
            .map((t, i) => `<li data-i="${i}"><span class="n">${String(i + 1).padStart(2, '0')}</span><span class="t">${esc(t.name)}</span><span class="m">${esc(t.time || '')}</span></li>`)
            .join('')}<li class="jc-bonus" id="jcBonusTrack" title="Bản thu bí mật: Thu thập 6 vì sao để mở khóa"><span class="n">??</span><span class="t">HIDDEN TRACK</span><span class="m">?:??</span></li></ol>
          </div>
          <div><h2>SIDE B · DATES</h2><ul class="jc-dates">${S.dates
            .map((d) => `<li><span class="n">${esc(d.d)}</span><span class="t">${esc(d.t)}</span></li>`)
            .join('')}</ul></div>
        </div>
        <div class="jc-foot">
          <span class="jc-star-status" id="jcStarStatus" title="Bản thu bí mật: Thu thập 6 vì sao để mở khóa">
            ★ <b id="jcCount">0/${S.tracks.length}</b><span class="jc-hint" id="jcHint"> · BONUS TRACK [LOCKED]</span>
          </span>
          <span>DOLBY B NR · HI-BIAS</span>
        </div>
      </div>

      <div class="piece p-recruit"><svg class="poster" aria-hidden="true"></svg></div>

      <section class="piece p-keygen win" aria-label="Đăng ký">
        <div class="win-title">
          <span class="wi">💾</span><span class="wt">${esc(S.keygen.title)}</span>
          <span class="wb"><i data-w="min" title="minimize">_</i><i data-w="max" title="maximize">□</i><i data-w="close" title="close">×</i></span>
        </div>
        <div class="kg-body">
          <div class="kg-banner">
            <canvas class="kg-plasma" width="96" height="30"></canvas>
            ${S.photo ? `<img class="kg-photo" src="${esc(S.photo)}" alt="">` : ''}
            <canvas class="kg-scope" width="240" height="56"></canvas>
            <span class="kg-logo">keygen</span>
            <span class="kg-crack">${esc(S.keygen.credit)}</span>
          </div>
          <label class="kg-row"><span>${esc(S.keygen.nameLabel)}</span><input id="kgName" autocomplete="name" spellcheck="false" maxlength="40" placeholder="${esc(S.keygen.namePlaceholder)}"></label>
          <label class="kg-row"><span>${esc(S.keygen.idLabel)}</span><input id="kgId" autocomplete="off" spellcheck="false" maxlength="20" placeholder="${esc(S.keygen.idPlaceholder)}"></label>
          <label class="kg-row"><span>${esc(S.keygen.emailLabel)}</span><input id="kgMail" type="email" inputmode="email" autocomplete="email" spellcheck="false" maxlength="80" placeholder="${esc(S.keygen.emailPlaceholder)}"></label>
          <label class="kg-row"><span>${esc(S.keygen.phoneLabel)}</span><input id="kgPhone" type="tel" inputmode="tel" autocomplete="tel" maxlength="20" placeholder="${esc(S.keygen.phonePlaceholder)}"></label>
          <label class="kg-row"><span>${esc(S.keygen.trackLabel)}</span><select id="kgTrack"><option value="">${esc(S.keygen.trackPlaceholder)}</option>${S.form.tracks.map((t) => `<option>${esc(t)}</option>`).join('')}</select></label>
          <label class="kg-row key"><span>${esc(S.keygen.keyLabel)}</span><input id="kgKey" autocomplete="off" spellcheck="false" maxlength="160" placeholder="${esc(S.keygen.keyPlaceholder)}"></label>
          <div class="kg-parts" role="group" aria-label="flag pieces">${Array.from({ length: ctf.total }, (_, i) => `<i data-n="${i + 1}" title="Mảnh #${i + 1}">${i + 1}</i>`).join('')}<b id="kgPartsN"></b><button type="button" class="kg-copy-btn" id="kgCopyFlag" title="Ghép và kiểm tra flag">CHECK</button></div>
          <div class="kg-foot">
            <button class="kg-go" id="kgGo">${esc(S.keygen.button)}</button>
            <p class="kg-status" id="kgStatus">Input System ID!</p>
          </div>
          <p class="kg-meta">TRIAL EXPIRES IN <b id="kgTrial">--</b></p>
          <p class="kg-links">${S.links.map((l) => `<a href="${esc(l.url)}" target="_blank" rel="noopener">${esc(l.label)}</a>`).join(' · ')}</p>
          <p class="kg-credit">♪ ${esc(S.music.artist)} · ${esc(S.music.title)}</p>
          <div class="kg-modal" id="kgModal" hidden>
            <div class="kg-modal-inner win">
              <div class="win-title">
                <span class="wt" id="kgModalTitle">INPUT FLAG PIECE</span>
                <span class="wb"><i id="kgModalClose">×</i></span>
              </div>
              <div class="kg-modal-body">
                <input type="text" id="kgModalInput" spellcheck="false" autocomplete="off" placeholder="mảnh flag...">
                <div class="kg-modal-actions">
                  <button type="button" id="kgModalOk">OK</button>
                  <button type="button" id="kgModalCancel">Cancel</button>
                </div>
              </div>
            </div>
          </div>
        </div>
      </section>

      ${underN ? `<div class="piece p-under" aria-hidden="true"><b>${underN}/${ctf.total}</b><span></span></div>` : ''}
      <div class="piece p-splat1 drag"><svg class="splat" viewBox="0 0 220 160" aria-label="${esc(S.stickers.splat1.join(' '))}"></svg></div>
      <div class="piece p-splat2 drag"><svg class="splat" viewBox="0 0 170 130" aria-label="${esc(S.stickers.splat2.join(' '))}"></svg></div>
      <div class="piece p-vhs drag">${
        S.logo ? `<img src="${esc(S.logo)}" alt="${esc(S.short)} logo">` : `<b>${esc(S.stickers.vhs[0])}</b><span>${esc(S.stickers.vhs[1])}</span>`
      }</div>
      <div class="piece p-advisory drag"><b>${esc(S.stickers.advisory[0])}</b><strong>${esc(S.stickers.advisory[1])}</strong><b>${esc(S.stickers.advisory[2])}</b></div>
    `;

    let top = $('#stage-top');
    if (!top) {
      top = document.createElement('div');
      top.id = 'stage-top';
      document.body.appendChild(top);
    }
    top.appendChild($('.p-bubble'));
    top.appendChild($('.p-keygen'));

    splat($('.p-splat1 svg'), 11, 220, 160, S.stickers.splat1, 'splat-a');
    splat($('.p-splat2 svg'), 5, 170, 130, S.stickers.splat2, 'splat-b');
    $('#ghost').innerHTML = Array.from({ length: 6 }, () => `<div>${esc(S.ghost).repeat(3)}</div>`).join('');

    $$('.piece.drag').forEach((p) => draggable(p, p, p.classList.contains('p-pirate') ? $('.p-bubble') : null));
    const bubble = $('.p-bubble');
    draggable(bubble, bubble);
    bubble.addEventListener('tap', () => $('.p-pirate').dispatchEvent(new CustomEvent('tap')));
    draggable($('.p-keygen'), $('.p-keygen .win-title'));

    pirate();
    titleToy();
    muteToy();
    bloodToy();
    keygen();
    tracks();
    seamHandle();
  }

  function pirateSVG() {
    return `<svg viewBox="0 0 280 350" class="pirate" aria-label="MS Paint pirate">
      <g filter="url(#fSticker)">
        <g class="pir-sword">
          <path d="M84 186 L42 230" class="ln"/>
          <path d="M46 226 L6 300 L18 306 L56 234 Z" fill="#000"/>
          <path d="M28 216 L66 246" class="ln" stroke-width="9"/>
        </g>
        <g class="pir-hook">
          <path d="M196 182 L232 132" class="ln"/>
          <path d="M232 132 C 262 112, 262 72, 234 64" class="ln" stroke-width="9" fill="none"/>
        </g>
        <path d="M100 150 L180 150 L212 176 L196 198 L182 188 L184 248 L96 248 L98 188 L84 198 L68 176 Z" fill="#000"/>
        <g class="pir-skull">
          <circle cx="140" cy="194" r="14" fill="#ff7ad9"/>
          <rect x="132" y="202" width="16" height="10" rx="2" fill="#ff7ad9"/>
          <circle cx="135" cy="193" r="3.4" fill="#000"/><circle cx="145" cy="193" r="3.4" fill="#000"/>
          <path d="M118 214 L162 234 M162 214 L118 234" stroke="#ff7ad9" stroke-width="5" stroke-linecap="round"/>
        </g>
        <path d="M96 248 L184 248 L190 288 L146 288 L140 268 L134 288 L90 288 Z" fill="#d9b8ff" class="ln" stroke-width="5"/>
        <path d="M112 288 L104 320 M168 288 L178 320" class="ln"/>
        <ellipse cx="96" cy="330" rx="26" ry="12" fill="#fff" class="ln" stroke-width="6"/>
        <ellipse cx="188" cy="330" rx="26" ry="12" fill="#fff" class="ln" stroke-width="6"/>
        <g class="pir-head">
          <circle cx="140" cy="104" r="44" fill="#fff" class="ln"/>
          <path d="M96 84 L184 116" class="ln" stroke-width="5"/>
          <circle cx="122" cy="98" r="12" fill="#000"/>
          <circle cx="158" cy="97" r="5.5" fill="#000"/>
          <path d="M116 120 Q140 144 166 118" class="ln" fill="none"/>
          <path d="M62 80 C 80 22, 200 22, 218 80 C 190 64, 90 64, 62 80 Z" fill="#000"/>
          <path d="M100 52 C 110 10, 170 10, 180 52 Z" fill="#000"/>
          <path d="M132 36 l8 -8 l8 8 l-8 8 Z" fill="#fff"/>
        </g>
      </g>
    </svg>`;
  }

  const registered = () => {
    try { return localStorage.getItem('epu.registered') === '1'; } catch (e) { return false; }
  };

  function pirate() {
    const P = S.pirate;
    const ctf = EPU.ctf;
    const p = $('.p-pirate');
    const txt = $('#bubbleText');
    const bubble = $('.p-bubble');
    const order = Object.keys(ctf.where).sort((a, b) => ctf.where[a] - ctf.where[b]);
    const about = [...P.about, P.schedule.replace('{dates}', S.dates.map((d) => `${d.d} ${d.t}`).join(' · '))];
    let typing = 0, hintI = 0, aboutI = 0, guideI = 0, turn = 0;
    // what a tap says next: a hint for a missing piece, a line about how the page works, or about the club
    const ROTA = ['hint', 'guide', 'hint', 'guide', 'about'];
    const guides = () => P.guide.filter((g) => !(g.desktop && EPU.layout.mode === 'port')).map((g) => g.text || g);
    const tipDone = (key) => {
      try { return !!localStorage.getItem('epu.tip.' + key); } catch (e) { return false; }
    };
    const onceTip = (key, line) => {
      if (tipDone(key)) return;
      // said a bit later; waits while a more important line is pending, skipped (and retried next time)
      // if he said something else meanwhile. Only counts as done once actually said.
      const at = Date.now();
      const fire = () => {
        if (tipDone(key) || ui.lastSay > at + 50) return;
        if (Date.now() < (ui.holdTips || 0)) return setTimeout(fire, ui.holdTips - Date.now() + 5000);
        const readBy = (ui.lastSay || 0) + (ui.lastSayLen || 0) * 22 + 3500; // let the current line be typed out and read
        if (Date.now() < readBy) return setTimeout(fire, readBy - Date.now());
        try { localStorage.setItem('epu.tip.' + key, '1'); } catch (e) { }
        ui.say(line);
      };
      setTimeout(fire, 4200);
    };
    ui.talked = false;

    const hop = () => {
      p.classList.remove('hop');
      void p.offsetWidth;
      p.classList.add('hop');
    };
    let pendingQueue = null, queueTimer = null, currentLine = '', currentOnComplete = null;
    const say = (line, onComplete) => {
      clearInterval(typing);
      clearTimeout(queueTimer);
      currentLine = line;
      currentOnComplete = onComplete || null;
      bubble.classList.add('on');
      txt.textContent = '';
      const chars = [...line];
      let k = 0;
      typing = setInterval(() => {
        txt.textContent += chars[k] || '';
        if (k % 3 === 0 && chars[k] !== ' ') EPU.audio.sfx('talk');
        if (++k >= chars.length) {
          clearInterval(typing);
          typing = null;
          const done = currentOnComplete;
          currentOnComplete = null;
          if (done) done();
          if (pendingQueue) {
            const next = pendingQueue;
            pendingQueue = null;
            queueTimer = setTimeout(() => ui.say(next), 2500);
          }
        }
      }, 22);
    };
    const fill = (t, n) => t.replace(/\{n\}/g, n).replace(/\{total\}/g, ctf.total).replace(/\{part\}/g, ctf.part(n));
    ui.fill = fill;
    // a line may be a string, a list (taken in turn) or { place: line } for the picture pieces
    const turns = {};
    const pickFor = (v, n) => {
      if (typeof v === 'string') return v;
      if (Array.isArray(v)) {
        const k = v[0];
        turns[k] = (turns[k] || 0) + 1;
        return v[(turns[k] - 1) % v.length];
      }
      const place = Object.keys(ctf.where).find((p) => ctf.where[p] === n);
      return v[place] || v.other || '';
    };
    ui.pickFor = pickFor;

    ui.say = (line, onComplete) => {
      ui.talked = true; // he has something to say: no need for the "tap me" nudge
      ui.lastSay = Date.now();
      ui.lastSayLen = [...line].length;
      hop();
      say(line, onComplete);
    };
    ui.isTalking = () => !!typing || (Date.now() - (ui.lastSay || 0) < 1500);
    ui.queueSay = (line, delayAfter = 3500) => {
      if (ui.isTalking()) {
        pendingQueue = line;
        if (!typing) {
          clearTimeout(queueTimer);
          queueTimer = setTimeout(() => {
            pendingQueue = null;
            ui.say(line);
          }, delayAfter);
        }
      } else {
        ui.say(line);
      }
    };
    ui.sayIntro = () => {
      say(P.intro); // always the greeting first
      const next = ctf.solved && !registered() ? P.solvedReminder : null;
      if (next) setTimeout(() => !ui.talked && ui.say(next), 7000);
    };
    // a line tied to something the player just did (not repeated within a few seconds)
    let lastOn = 0;
    ui.sayOn = (k, force) => {
      if (!P.on || !P.on[k] || (!force && Date.now() - lastOn < 6000)) return;
      lastOn = Date.now();
      ui.say(P.on[k]);
    };
    let poked = false;
    EPU.on('mascot:click', () => !poked && (poked = true) && ui.sayOn('poke3d'));
    EPU.on('bubble:dragged', () => ui.sayOn('dragBubble'));
    // the blood-red RISEN mode: panic on the way in, relief on the way out
    EPU.on('risen', (on) => {
      const line = P.on && pickFor(on ? P.on.risenOn : P.on.risenOff);
      if (!line) return;
      if (Date.now() - (ui.lastSay || 0) < 300) {
        // he is reading out a flag piece that this unlocked: panic right after
        const at = Date.now();
        ui.holdTips = at + 4600; // the panic goes before any pending tip
        setTimeout(() => ui.lastSay <= at + 50 && EPU.state.risen === on && ui.say(line), 4000);
      } else ui.say(line);
    });

    p.addEventListener('tap', () => {
      ui.talked = true;
      if (typing) {
        clearInterval(typing);
        typing = null;
        txt.textContent = currentLine;
        const done = currentOnComplete;
        currentOnComplete = null;
        if (done) done();
        if (pendingQueue) {
          clearTimeout(queueTimer);
          const next = pendingQueue;
          pendingQueue = null;
          queueTimer = setTimeout(() => ui.say(next), 1000);
        }
        return;
      }
      if (pendingQueue) {
        clearTimeout(queueTimer);
        const next = pendingQueue;
        pendingQueue = null;
        ui.say(next);
        return;
      }
      hop();
      if (ctf.where.pirate && !ctf.has(ctf.where.pirate)) return ctf.reveal('pirate');
      const kind = ROTA[turn++ % ROTA.length];
      if (kind === 'about') return say(about[aboutI++ % about.length]);
      if (kind === 'guide') {
        const g = guides();
        return say(g[guideI++ % g.length]);
      }
      const missing = order.filter((k) => !ctf.has(ctf.where[k]) && P.hints[k]);
      if (ctf.solved || !missing.length) return say(ctf.solved ? P.solved : P.allFound);
      say(P.hints[missing[hintI++ % missing.length]]);
    });
    EPU.on('ctf:found', (n) => {
      const place = Object.keys(ctf.where).find((p) => ctf.where[p] === n);
      const text = fill(ctf.isPicture(n) ? pickFor(P.foundPicture, n) : (P.foundAt && P.foundAt[place]) || pickFor(P.found, n), n);
      if (ui.isTalking && ui.isTalking()) {
        ui.queueSay(text, 3500);
      } else {
        ui.say(text);
      }
      if (P.tips) onceTip('firstPiece', fill(P.tips.firstPiece, n));
    });
    EPU.on('star:collect', () => P.tips && EPU.layout.mode !== 'port' && onceTip('firstStar', P.tips.firstStar));
    EPU.on('ctf:solved', () => ui.say(P.solved));
  }

  function splat(root, seed, w, h, lines, cls) {
    const r = rng(seed);
    const cx = w / 2, cy = h / 2, R = Math.min(w, h * 1.3) * 0.36;
    const n = 30;
    const pts = [];
    for (let i = 0; i < n; i++) {
      const a = (i / n) * Math.PI * 2;
      let rr = R * (0.84 + r() * 0.2);
      if (r() < 0.25) rr = R * (1.15 + r() * 0.4);
      pts.push([cx + Math.cos(a) * rr, cy + Math.sin(a) * rr * 0.74]);
    }
    const mid = (a, b) => [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2];
    let d = `M${mid(pts[n - 1], pts[0]).map((v) => v.toFixed(1)).join(' ')}`;
    for (let i = 0; i < n; i++) {
      const m = mid(pts[i], pts[(i + 1) % n]);
      d += ` Q${pts[i][0].toFixed(1)} ${pts[i][1].toFixed(1)} ${m[0].toFixed(1)} ${m[1].toFixed(1)}`;
    }
    root.classList.add(cls);
    root.appendChild(svg('path', { d: d + 'Z', class: 'splat-body' }));
    for (let i = 0; i < 9; i++) {
      const a = r() * Math.PI * 2;
      const rr = R * (1.3 + r() * 0.5);
      root.appendChild(svg('circle', { cx: cx + Math.cos(a) * rr, cy: cy + Math.sin(a) * rr * 0.74, r: 1.5 + r() * 5, class: 'splat-body' }));
    }
    const g = svg('g', { class: 'splat-text' });
    root.appendChild(g);
    root._fit = () => {
      g.innerHTML = '';
      const boxW = R * 1.55;
      fitLines(g, lines.map((t, i) => ({ text: t, font: i === 1 && cls === 'splat-a' ? 'Nosifer' : 'Anton' })), cx - boxW / 2, cy - R * 0.55, boxW, R * 1.1, 0.12);
    };
  }

  const mctx = document.createElement('canvas').getContext('2d');
  function measure(text, font) {
    mctx.font = `100px ${font}`;
    const m = mctx.measureText(text);
    return { l: m.actualBoundingBoxLeft, r: m.actualBoundingBoxRight, a: m.actualBoundingBoxAscent, d: m.actualBoundingBoxDescent };
  }

  function fitLines(g, lines, bx, by, bw, bh, gapRatio = 0.08) {
    const ms = lines.map((ln) => ({ ...ln, m: measure(ln.text, ln.font) }));
    let ks = ms.map((ln) => bw / (ln.m.l + ln.m.r));
    ks = ks.map((k, i) => (ms[i].rel ? Math.min(k, ks[0] * ms[i].rel) : k));
    const gap = bh * gapRatio;
    const total = ms.reduce((a, ln, i) => a + (ln.m.a + ln.m.d) * ks[i], 0) + gap * (ms.length - 1);
    const shrink = Math.min(1, bh / total);
    ks = ks.map((k) => k * shrink);
    let y = by + (bh - total * shrink) / 2;
    return ms.map((ln, i) => {
      const k = ks[i];
      const w = (ln.m.l + ln.m.r) * k;
      const x = bx + (bw - w) / 2 + ln.m.l * k;
      const base = y + ln.m.a * k;
      const t = svg('text', { x: x.toFixed(1), y: base.toFixed(1), 'font-size': (100 * k).toFixed(2), 'font-family': ln.font, class: ln.cls || '' });
      t.textContent = ln.text;
      g.appendChild(t);
      y += (ln.m.a + ln.m.d) * k + gap * shrink;
      return { ...ln, k, x, base, w };
    });
  }

  function lettersDrips(g, line, count, seed, scale = 1) {
    const r = rng(seed);
    const c = document.createElement('canvas');
    const ctx = c.getContext('2d');
    const m = line.m;
    const pad = 4;
    c.width = Math.ceil(m.l + m.r) + pad * 2;
    c.height = Math.ceil(m.a + m.d) + pad * 2;
    ctx.font = `100px ${line.font}`;
    ctx.fillText(line.text, m.l + pad, m.a + pad);
    const data = ctx.getImageData(0, Math.round(m.a + pad - 4), c.width, 1).data;
    const runs = [];
    let start = -1;
    for (let x = 0; x <= c.width; x++) {
      const ink = x < c.width && data[x * 4 + 3] > 140;
      if (ink && start < 0) start = x;
      if (!ink && start >= 0) {
        if (x - start > 5) runs.push([start, x]);
        start = -1;
      }
    }
    for (let i = 0; i < count && runs.length; i++) {
      const [a, b] = runs.splice(Math.floor(r() * runs.length), 1)[0];
      const px = a + (b - a) * (0.3 + r() * 0.4);
      const x = line.x + (px - m.l - pad) * line.k;
      const w = Math.min((b - a) * 0.55, 13) * line.k * scale;
      g.appendChild(drip(x, line.base - 5 * line.k, w, (18 + r() * 55) * line.k * scale));
    }
  }

  function drip(x, y, w, len) {
    const d = svg('g', { class: 'drip' });
    const hw = w / 2;
    d.appendChild(svg('path', { d: `M${x - hw} ${y} V${y + len} A${hw} ${hw} 0 0 0 ${x + hw} ${y + len} V${y} Z` }));
    d.appendChild(svg('circle', { cx: x, cy: y + len + hw * 0.2, r: hw * 1.25 }));
    return d;
  }

  // turn each placed line into one <text> per letter, so letters can move on their own
  function splitLetters(g, placed) {
    let idx = 0;
    placed.forEach((ln) => {
      const old = [...g.querySelectorAll('text')].find((t) => t.textContent === ln.text);
      mctx.font = `100px ${ln.font}`;
      const x0 = ln.x - ln.m.l * ln.k;
      [...ln.text].forEach((ch, i) => {
        if (ch === ' ') return;
        const t = svg('text', { x: (x0 + mctx.measureText(ln.text.slice(0, i)).width * ln.k).toFixed(1), y: ln.base.toFixed(1), 'font-size': (100 * ln.k).toFixed(2), 'font-family': ln.font, class: 'tl' });
        t.dataset.i = idx++;
        t.textContent = ch;
        g.appendChild(t);
      });
      if (old) old.remove();
    });
  }
  // the title is a xylophone: hover a letter to bounce it and play its note, click to spin it
  function titleToy() {
    const title = $('.p-title');
    const sparkles = $('.bling-sparkles', title);
    const starCoords = [
      { x: 3, y: 15, d: 0, s: 1.2 },
      { x: 9, y: 70, d: 0.7, s: 0.9 },
      { x: 16, y: 18, d: 1.4, s: 1.3 },
      { x: 23, y: 55, d: 0.3, s: 1.0 },
      { x: 31, y: 12, d: 1.9, s: 1.4 },
      { x: 39, y: 68, d: 0.8, s: 1.1 },
      { x: 48, y: 16, d: 2.2, s: 1.5 },
      { x: 56, y: 60, d: 0.4, s: 1.0 },
      { x: 64, y: 14, d: 1.6, s: 1.3 },
      { x: 72, y: 65, d: 1.1, s: 0.9 },
      { x: 81, y: 15, d: 2.4, s: 1.4 },
      { x: 89, y: 58, d: 0.5, s: 1.1 },
      { x: 96, y: 20, d: 1.3, s: 1.2 }
    ];
    if (sparkles && !sparkles.children.length) {
      sparkles.innerHTML = starCoords
        .map(
          (c) =>
            `<svg class="bling-star" viewBox="0 0 24 24" style="left:${c.x}%;top:${c.y}%;--s:${c.s};animation-delay:${c.d}s;"><path d="M12 0 C12 7, 7 12, 0 12 C7 12, 12 17, 12 24 C12 17, 17 12, 24 12 C17 12, 12 7, 12 0 Z"/></svg>`
        )
        .join('');
    }

    const activateBling = () => {
      title.classList.add('bling');
    };

    if (EPU.ctf && EPU.ctf.where && EPU.ctf.where.song && EPU.ctf.has(EPU.ctf.where.song)) {
      activateBling();
    }
    EPU.on('title:song', activateBling);
    EPU.on('ctf:found', (n) => {
      if (EPU.ctf && EPU.ctf.where && n === EPU.ctf.where.song) {
        EPU.audio.sfx('chime');
        activateBling();
      }
    });

    let sweep = [];
    const hit = (t) => {
      t.classList.remove('up');
      void t.getBBox();
      t.classList.add('up');
      clearTimeout(t._t);
      t._t = setTimeout(() => t.classList.remove('up'), 260);
      EPU.audio.note(+t.dataset.i);
      const now = Date.now();
      sweep = sweep.filter((s) => now - s.at < 2500 && s.i !== t.dataset.i);
      sweep.push({ i: t.dataset.i, at: now });
      if (sweep.length >= 14) {
        sweep = [];
        // the tune unlocks a flag piece; once it's been found he just comments on the music
        if (EPU.ctf.has(EPU.ctf.where.song)) {
          ui.sayOn && ui.sayOn('titleSong');
        } else {
          EPU.audio.sfx('chime');
        }
        EPU.emit('title:song');
      }
    };
    title.addEventListener('pointerover', (e) => e.target.classList && e.target.classList.contains('tl') && hit(e.target));
    title.addEventListener('click', (e) => {
      const t = e.target;
      if (!t.classList || !t.classList.contains('tl')) return;
      t.classList.remove('spin');
      void t.getBBox();
      t.classList.add('spin');
      EPU.audio.sfx('boing');
    });
  }

  // the bloody headline: hover makes it ooze and shudder, a click splatters blood down the screen
  function bloodToy() {
    const head = $('.p-recruit');
    let hits = 0, hitT = 0, total = 0;
    head.addEventListener('pointerenter', () => head.classList.add('ooze'));
    head.addEventListener('pointerleave', () => head.classList.remove('ooze'));
    head.addEventListener('click', (e) => {
      const drops = $('#drops');
      for (let i = 0; i < 12; i++) {
        const d = document.createElement('i');
        const w = 6 + Math.random() * 12;
        d.style.cssText = `left:${e.clientX + (Math.random() - 0.5) * 120}px;top:${e.clientY + (Math.random() - 0.5) * 40}px;width:${w}px;height:${w * 1.3}px;` +
          `animation:fall ${(1 + Math.random() * 1.2).toFixed(2)}s cubic-bezier(.55,0,1,.45) ${(Math.random() * 0.25).toFixed(2)}s forwards`;
        drops.appendChild(d);
        setTimeout(() => d.remove(), 2800);
      }
      EPU.audio.sfx('drop');
      setTimeout(() => EPU.audio.sfx('drop'), 120);
      head.classList.remove('squish');
      void head.offsetWidth;
      head.classList.add('squish');
      if (++total === 10) EPU.emit('mute:reveal'); // squeezed hard enough: the hidden mute button pops out
      hits = Date.now() - hitT < 1500 ? hits + 1 : 1;
      hitT = Date.now();
      if (hits >= 5) {
        hits = 0;
        ui.sayOn && ui.sayOn('squeeze');
      }
    });
  }

  // the "secret" mute button poking out from under the CTF RAVE sticker
  function muteToy() {
    let box = $('#mute');
    if (!box) {
      box = document.createElement('div');
      box.id = 'mute';
      // a Windows 98 tray speaker, pixel by pixel; the waves turn into a red cross when muted
      box.innerHTML = `<button aria-label="Tắt nhạc"><svg viewBox="0 0 16 16" shape-rendering="crispEdges" aria-hidden="true">
          <rect x="1" y="6" width="3" height="4" fill="#1b0f33"/><rect x="4" y="5" width="1" height="6" fill="#1b0f33"/>
          <rect x="5" y="4" width="1" height="8" fill="#1b0f33"/><rect x="6" y="3" width="1" height="10" fill="#1b0f33"/>
          <rect x="7" y="2" width="1" height="12" fill="#1b0f33"/><rect x="2" y="7" width="1" height="2" fill="#b98cff"/>
          <g class="waves" fill="#ff3fa8"><rect x="9" y="6" width="1" height="4"/><rect x="11" y="4" width="1" height="8"/><rect x="10" y="4" width="1" height="1"/><rect x="10" y="11" width="1" height="1"/>
            <rect x="13" y="3" width="1" height="10"/><rect x="12" y="2" width="1" height="1"/><rect x="12" y="13" width="1" height="1"/></g>
          <g class="cross" fill="#e3120b"><rect x="9" y="5" width="2" height="2"/><rect x="11" y="7" width="2" height="2"/><rect x="13" y="9" width="2" height="2"/>
            <rect x="13" y="5" width="2" height="2"/><rect x="9" y="9" width="2" height="2"/></g>
        </svg></button><span class="tape">không có gì<br>ở đây cả</span>`;
      document.body.appendChild(box);
      let shown = false;
      try { shown = localStorage.getItem('epu.mute') === '1'; } catch (e) { }
      box.classList.toggle('hidden', !shown);
      EPU.on('mute:reveal', () => {
        if (!box.classList.contains('hidden')) return;
        box.classList.remove('hidden');
        box.classList.add('pop');
        try { localStorage.setItem('epu.mute', '1'); } catch (e) { }
        EPU.audio.sfx('boing');
        ui.sayOn && ui.sayOn('muteFound', true);
      });
    }
    const b = box.querySelector('button');
    b.addEventListener('click', () => {
      const el = EPU.audio.el;
      if (!el) return;
      el.muted = !el.muted;
      b.setAttribute('aria-label', el.muted ? 'Bật nhạc' : 'Tắt nhạc');
      box.classList.toggle('off', el.muted);
      EPU.audio.sfx('blip');
      ui.lastOn = 0;
      ui.sayOn && ui.sayOn(el.muted ? 'muteOn' : 'muteOff', true);
    });
  }

  function fitPosters() {
    const L = EPU.layout;
    const pieces = [
      ['.p-title', (g, w, h) => splitLetters(g, fitLines(g, (S.title[L.mode] || S.title[L.mode === 'port' ? 'portrait' : 'landscape']).map((t) => ({ text: t, font: 'Anton' })), 0, 0, w, h, 0.05))],
      ['.p-date', (g, w, h) => fitLines(g, [{ text: S.dateLine, font: 'Anton' }], 0, 0, w, h)],
      ['.p-recruit', (g, w, h) => {
        const lines = fitLines(g, [{ text: S.recruit.big, font: 'Anton', cls: 'big' }, { text: S.recruit.small, font: 'Anton', cls: 'small', rel: 1.2 }], 0, 0, w, h * 0.78, 0.07);
        const back = svg('g', { class: 'drips' }), front = svg('g', { class: 'drips' });
        g.insertBefore(back, g.querySelectorAll('text')[1]);
        g.appendChild(front);
        lettersDrips(back, lines[0], 9, 3);
        lettersDrips(front, lines[1], 5, 9, 0.8);
      }]
    ];
    for (const [sel, fn] of pieces) {
      const p = $(sel);
      const s = $('svg.poster', p);
      const w = p.offsetWidth, h = p.offsetHeight;
      s.setAttribute('viewBox', `0 0 ${w} ${h}`);
      s.innerHTML = '';
      const g = svg('g');
      s.appendChild(g);
      fn(g, w, h);
    }
    $$('svg.splat').forEach((s) => s._fit && s._fit());
  }

  function buildBlood() {
    const b = $('#blood');
    const W = innerWidth;
    const s = EPU.layout.s;
    const H = Math.ceil(240 * s);
    b.setAttribute('viewBox', `0 0 ${W} ${H}`);
    b.style.height = H + 'px';
    b.innerHTML = '';
    const r = rng(42);
    const band = 9 * s;
    let d = `M0 0 H${W} V${band}`;
    for (let x = W; x > 0; x -= 14 * s) d += ` L${x.toFixed(1)} ${(band + r() * 5 * s).toFixed(1)}`;
    b.appendChild(svg('path', { d: d + ` L0 ${band} Z`, fill: 'url(#gBlood)' }));
    const g = svg('g', { class: 'drips top' });
    b.appendChild(g);
    const longOnes = [];
    for (let x = 6 * s; x < W; x += (22 + r() * 70) * s) {
      const long = r() < 0.18;
      const w = (5 + r() * 12) * s;
      const len = (long ? 70 + r() * 150 : 6 + r() * 40) * s;
      g.appendChild(drip(x, band - 2, w, len));
      if (long) longOnes.push([x, band + len, w]);
    }
    $('#drops').innerHTML = longOnes
      .filter((_, i) => i % 2 === 0)
      .slice(0, 5)
      .map(([x, y, w], i) => `<i style="left:${(x - w * 0.45).toFixed(1)}px;top:${y.toFixed(1)}px;width:${(w * 0.9).toFixed(1)}px;height:${(w * 1.25).toFixed(1)}px;animation-duration:${(6 + r() * 6).toFixed(1)}s;animation-delay:${(i * 1.7 + r() * 2).toFixed(1)}s"></i>`)
      .join('');
  }

  // follower: another piece that moves along (the speech bubble follows the pirate)
  function draggable(piece, handle, follower) {
    handle.addEventListener('pointerdown', (e) => {
      if (e.button !== 0) return;
      if (e.target.closest('input, button, a, [data-w]')) return;
      e.preventDefault();
      const s = EPU.layout.s;
      const sx = e.clientX, sy = e.clientY;
      const ox = piece.offsetLeft, oy = piece.offsetTop;
      const fx = follower ? follower.offsetLeft : 0, fy = follower ? follower.offsetTop : 0;
      let moved = false, lastX = sx;
      if (!piece.classList.contains('p-bubble')) piece.style.zIndex = ++zTop; // the bubble stays under the keygen
      handle.setPointerCapture(e.pointerId);
      const move = (ev) => {
        const dx = (ev.clientX - sx) / s, dy = (ev.clientY - sy) / s;
        if (!moved && Math.hypot(dx, dy) > 5) {
          moved = true;
          piece.classList.add('dragging');
        }
        if (!moved) return;
        const L = EPU.layout;
        piece.style.left = clamp(ox + dx, -piece.offsetWidth * 0.6, L.AW - piece.offsetWidth * 0.4) + 'px';
        piece.style.top = clamp(oy + dy, -piece.offsetHeight * 0.3, L.AH - piece.offsetHeight * 0.3) + 'px';
        if (follower) {
          follower.style.left = fx + (piece.offsetLeft - ox) + 'px';
          follower.style.top = fy + (piece.offsetTop - oy) + 'px';
        }
        piece.style.setProperty('--tilt', clamp((ev.clientX - lastX) * 0.9, -14, 14).toFixed(1) + 'deg');
        lastX = ev.clientX;
      };
      const up = () => {
        handle.removeEventListener('pointermove', move);
        handle.removeEventListener('pointerup', up);
        handle.removeEventListener('pointercancel', up);
        piece.classList.remove('dragging');
        piece.style.setProperty('--tilt', '0deg');
        if (!moved) return piece.dispatchEvent(new CustomEvent('tap'));
        piece.classList.remove('slap');
        void piece.offsetWidth;
        piece.classList.add('slap');
        EPU.audio.sfx('drop');
        if (piece.classList.contains('p-bubble')) EPU.emit('bubble:dragged');
        const home = piece._home;
        if (piece.classList.contains('p-advisory') && home && Math.hypot(piece.offsetLeft - home[0], piece.offsetTop - home[1]) > 70) EPU.emit('sticker:peeled');
      };
      handle.addEventListener('pointermove', move);
      handle.addEventListener('pointerup', up);
      handle.addEventListener('pointercancel', up);
    });
  }

  function keygen() {
    const ctf = EPU.ctf;
    const win = $('.p-keygen');
    const name = $('#kgName'), id = $('#kgId'), mail = $('#kgMail'), phone = $('#kgPhone'), track = $('#kgTrack'), key = $('#kgKey'), status = $('#kgStatus');
    const fields = [name, id, mail, phone, track, key];
    let sent = false, wasGood = false;
    const EMAIL = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;
    const phoneOk = (v) => /^(?:\+?84|0)\d{9}$/.test(v.replace(/[\s.()-]/g, ''));

    const problem = () => {
      const b = id.value.trim(), a = name.value.trim(), m = mail.value.trim(), ph = phone.value.trim();
      if (!b) return [id, 'Input System ID!'];
      if (!a) return [name, 'Input your name!'];
      if (!m) return [mail, 'Input E-mail!'];
      if (!EMAIL.test(m)) return [mail, 'Invalid E-mail!'];
      if (!ph) return [phone, 'Input Phone No.!'];
      if (!phoneOk(ph)) return [phone, 'Invalid Phone No.!'];
      if (!track.value) return [track, 'Select a Track!'];
      if (!key.value.trim()) return [key, 'Input License Key!'];
      if (!ctf.check(key.value)) return [key, 'Invalid License Key'];
      return null;
    };
    const refresh = () => {
      const v = key.value.trim();
      const good = v && ctf.check(v);
      const bad = v && !good && v.length >= 4;
      key.classList.toggle('ok', !!good);
      key.classList.toggle('bad', !!bad);
      const miss = problem();
      if (sent) status.textContent = 'LICENSE ACCEPTED ✓ đã đăng ký';
      else if (bad) status.textContent = 'Invalid License Key';
      else if (miss) status.textContent = (good ? 'KEY OK ✓ ' : '') + miss[1];
      else status.textContent = 'ELITE KEY ✓ press ACTIVATE';
      $('#kgGo').disabled = !good && !sent; // ACTIVATE unlocks only with the right flag
    };
    fields.forEach((inp) =>
      inp.addEventListener(inp === track ? 'change' : 'input', () => {
        EPU.audio.sfx('key');
        if (inp === key) {
          const good = ctf.check(key.value);
          if (good && !wasGood) {
            ctf.solve();
            winFx();
          }
          wasGood = good;
        }
        refresh();
        fields.forEach((f) => f.classList.contains('need') && f.value.trim() && f.classList.remove('need'));
      })
    );

    // a correct flag: a big "ACCESS GRANTED", confetti and fireworks, then point at whatever is still empty
    function winFx() {
      EPU.audio.sfx('ok');
      setTimeout(() => EPU.audio.sfx('wish'), 380);
      EPU.emit('celebrate');
      let fx = $('#winfx');
      if (!fx) {
        fx = document.createElement('div');
        fx.id = 'winfx';
        fx.setAttribute('aria-live', 'assertive');
        document.body.appendChild(fx);
      }
      const colors = ['#ff3fa8', '#ffe14f', '#3dff6a', '#22d3ff', '#b98cff', '#ff5a3a', '#fff'];
      fx.innerHTML = '<div class="winfx-card"><b>ACCESS GRANTED</b><span>FLAG CHÍNH XÁC ✓</span></div>' +
        Array.from({ length: 90 }, () => {
          const c = colors[(Math.random() * colors.length) | 0];
          return `<i style="left:${(Math.random() * 100).toFixed(1)}%;background:${c};animation-delay:${(Math.random() * 0.9).toFixed(2)}s;animation-duration:${(2.2 + Math.random() * 1.8).toFixed(2)}s;--sx:${((Math.random() - 0.5) * 240).toFixed(0)}px;--rot:${((Math.random() - 0.5) * 1440).toFixed(0)}deg"></i>`;
        }).join('');
      fx.classList.remove('show');
      void fx.offsetWidth;
      fx.classList.add('show');
      clearTimeout(winFx.t);
      winFx.t = setTimeout(() => fx.classList.remove('show'), 4200);
      const missing = [name, id, mail, phone, track].filter((f) => !f.value.trim());
      if (missing.length && !sent) {
        missing.forEach((f) => f.classList.add('need'));
        $('#kgGo').classList.add('urge');
        setTimeout(() => ui.say(S.pirate.solvedNeedInfo), 600);
        setTimeout(() => missing[0].focus(), 1400);
      } else setTimeout(() => ui.say(S.pirate.solved), 600);
    }

    const go = () => {
      const a = name.value.trim(), b = id.value.trim(), m = mail.value.trim(), ph = phone.value.trim(), k = key.value.trim();
      const miss = problem();
      if (miss) {
        EPU.audio.sfx('error');
        win.classList.remove('shake');
        void win.offsetWidth;
        win.classList.add('shake');
        status.textContent = miss[1];
        miss[0].focus();
        return;
      }
      if (sent) return (status.textContent = 'Already registered ✓');
      const F = S.form.fields;
      const answers = new URLSearchParams();
      const put = (k, v) => F[k] && v && answers.set(F[k], v);
      put('name', a);
      put('id', b);
      put('email', m);
      put('phone', ph);
      put('track', track.value);
      put('note', 'FLAG: ' + k);
      answers.set('fvv', '1');
      answers.set('pageHistory', '0');
      const prefilled = () => {
        const u = new URL(S.form.action.replace(/formResponse$/, 'viewform'));
        u.searchParams.set('usp', 'pp_url');
        answers.forEach((v, key) => key.startsWith('entry.') || key === 'emailAddress' ? u.searchParams.set(key, v) : 0);
        return u.toString();
      };
      status.textContent = 'Sending license…';
      $('#kgGo').disabled = true;
      fetch(S.form.action, { method: 'POST', mode: 'no-cors', body: answers })
        .then(() => {
          sent = true;
          try { localStorage.setItem('epu.registered', '1'); } catch (e) { }
          $$('.need', win).forEach((f) => f.classList.remove('need'));
          $('#kgGo').classList.remove('urge');
          status.textContent = 'LICENSE ACCEPTED ✓ đã đăng ký';
          EPU.audio.sfx('ok');
          EPU.emit('celebrate');
          ui.say(S.pirate.registered);
        })
        .catch(() => {
          status.textContent = 'Network error: opening form…';
          window.open(prefilled(), '_blank', 'noopener');
        })
        .finally(refresh);
    };
    $('#kgGo').addEventListener('click', go);
    // a disabled button swallows clicks, so listen on its row: clicking a locked ACTIVATE earns a remark
    $('.kg-foot').addEventListener('click', (e) => {
      const b = $('#kgGo'), r = b.getBoundingClientRect();
      if (!b.disabled || e.clientX < r.left || e.clientX > r.right || e.clientY < r.top || e.clientY > r.bottom) return;
      EPU.audio.sfx('error');
      win.classList.remove('shake');
      void win.offsetWidth;
      win.classList.add('shake');
      ui.sayOn('locked');
    });
    const meta = $('.kg-meta');
    meta.addEventListener('pointerenter', () => ui.sayOn('countdown'));
    meta.addEventListener('click', () => ui.sayOn('countdown'));
    fields.forEach((inp) => inp.addEventListener('keydown', (e) => e.key === 'Enter' && go()));

    const parts = $('.kg-parts');
    const picFallback = (n) => {
      if (!ctf.has(n)) return '';
      const m = { 2: 'F1IXUG0=', 6: 'EQtAPA==', 7: 'DlAKJAFebQ==' };
      if (!m[n]) return '';
      const raw = atob(m[n]), k = 'ecsc2026';
      return [...raw].map((c, i) => String.fromCharCode(c.charCodeAt(0) ^ k.charCodeAt(i % k.length))).join('');
    };

    const paint = () => {
      $$('i', parts).forEach((el) => {
        const n = +el.dataset.n;
        el.classList.toggle('got', ctf.has(n));
        if (TYPEABLE_IDS.has(n)) el.classList.add('typeable');
      });
      $('#kgPartsN').textContent = `${ctf.count()}/${ctf.total}`;
    };

    // Modal elements for typing flag pieces 3, 5, 9
    const modal = $('#kgModal');
    const modalTitle = $('#kgModalTitle');
    const modalInput = $('#kgModalInput');
    const modalOk = $('#kgModalOk');
    const modalCancel = $('#kgModalCancel');
    const modalClose = $('#kgModalClose');
    let currentInputN = 0;

    const openInputModal = (n) => {
      currentInputN = n;
      modalTitle.textContent = `NHẬP MẢNH FLAG #${n}/10`;
      modalInput.value = readUserPart(n) || ctf.part(n) || '';
      modal.hidden = false;
      setTimeout(() => modalInput.focus(), 50);
    };

    const closeInputModal = () => {
      modal.hidden = true;
      currentInputN = 0;
    };

    // join every piece the player has (typed ones win over found ones), in order 1 → total
    const assembleFlag = () => {
      let filled = 0, flag = '';
      for (let i = 1; i <= ctf.total; i++) {
        const piece = readUserPart(i) || ctf.part(i) || picFallback(i) || '';
        if (piece) filled++;
        flag += piece;
      }
      return { flag, filled };
    };
    const typedAll = () => [...TYPEABLE_IDS].every((n) => !!readUserPart(n));
    const typedList = [...TYPEABLE_IDS].map((n) => '#' + n).join(', ');
    const recheckMsg = `Đủ cả 3 mảnh nhập tay (${typedList}) rồi mà flag vẫn chưa khớp! Kiểm tra kỹ lại từng mảnh nhé: chữ hoa/thường, số 0 với chữ o, số 1 với chữ l, dấu gạch dưới, dấu cách thừa…`;
    // blink the typed boxes red so the player knows which ones to look at again
    const flagTyped = () => {
      TYPEABLE_IDS.forEach((n) => {
        const el = parts.querySelector(`i[data-n="${n}"]`);
        if (!el) return;
        el.classList.remove('recheck');
        void el.offsetWidth; // restart the animation
        el.classList.add('recheck');
        setTimeout(() => el.classList.remove('recheck'), 2400);
      });
    };

    const submitInputModal = () => {
      const n = currentInputN;
      if (!n) return closeInputModal();
      const val = modalInput.value.trim();
      const had = !!readUserPart(n);
      if (val) {
        try { localStorage.setItem('epu.user_part.' + n, val); } catch (e) {}
        syncFoundStore(n, true);
        EPU.emit('ctf:update', n);
        paint();
        const { flag, filled } = assembleFlag();
        if (typedAll() && filled === ctf.total && !ctf.solved && !ctf.check(flag)) {
          // all three typed boxes are filled and nothing else is missing, yet the flag doesn't verify
          ui.say(`Đã lưu mảnh #${n}/10: "${val}". Nhưng mà… ${recheckMsg}`);
          flagTyped();
          EPU.audio.sfx('error');
        } else {
          ui.say(`Đã lưu mảnh #${n}/10: "${val}"`);
          EPU.audio.sfx('ok');
        }
      } else if (had) {
        try { localStorage.removeItem('epu.user_part.' + n); } catch (e) {}
        syncFoundStore(n, false);
        EPU.emit('ctf:update', n);
        paint();
        const place = Object.keys(ctf.where).find((p) => ctf.where[p] === n);
        const hint = place && S.pirate.hints && S.pirate.hints[place];
        ui.say(hint ? `Đã xóa mảnh #${n}/10! ${hint}` : `Đã xóa mảnh #${n}/10.`);
        EPU.audio.sfx('blip');
      }
      closeInputModal();
    };

    if (modalOk) modalOk.addEventListener('click', submitInputModal);
    if (modalCancel) modalCancel.addEventListener('click', closeInputModal);
    if (modalClose) modalClose.addEventListener('click', closeInputModal);
    if (modalInput) {
      modalInput.addEventListener('keydown', (e) => {
        if (e.key === 'Enter') submitInputModal();
        if (e.key === 'Escape') closeInputModal();
      });
    }

    parts.addEventListener('click', (e) => {
      const n = +(e.target.dataset && e.target.dataset.n);
      if (!n) return;
      if (TYPEABLE_IDS.has(n)) {
        openInputModal(n);
        return;
      }
      if (!ctf.has(n)) return;
      if (!ctf.isPicture(n)) return ui.say(ui.fill(ui.pickFor(S.pirate.textAgain || '{n}/{total}: {part}', n), n));
      ui.say(ui.fill(ui.pickFor(S.pirate.pictureAgain, n), n));
      EPU.emit('ctf:replay', Object.keys(ctf.where).find((k) => ctf.where[k] === n));
    });

    const copyBtn = $('#kgCopyFlag');
    if (copyBtn) {
      copyBtn.addEventListener('click', () => {
        const { flag: fullFlag, filled: filledCount } = assembleFlag();
        if (!fullFlag.trim()) {
          ui.say('Sai rồi! Chưa có mảnh flag nào cả!');
          copyBtn.textContent = 'WRONG!';
          copyBtn.classList.remove('copied');
          copyBtn.classList.add('wrong');
          setTimeout(() => {
            copyBtn.textContent = 'CHECK';
            copyBtn.classList.remove('wrong');
          }, 2000);
          EPU.audio.sfx('error');
          return;
        }

        const doCopy = () => {
          key.value = fullFlag;
          key.dispatchEvent(new Event('input'));
          const isGood = ctf.check(fullFlag);

          if (isGood) {
            copyBtn.textContent = 'CHECKED!';
            copyBtn.classList.remove('wrong');
            copyBtn.classList.add('copied');
            setTimeout(() => {
              copyBtn.textContent = 'CHECK';
              copyBtn.classList.remove('copied');
            }, 2000);
            setTimeout(() => EPU.audio.sfx('ok'), 60);
            ui.say('Chính xác rồi! Chúc mừng mi nhé, lên tàu thôi!');
          } else {
            copyBtn.textContent = 'WRONG!';
            copyBtn.classList.remove('copied');
            copyBtn.classList.add('wrong');
            setTimeout(() => {
              copyBtn.textContent = 'CHECK';
              copyBtn.classList.remove('wrong');
            }, 2000);
            setTimeout(() => EPU.audio.sfx('error'), 60);
            if (filledCount < ctf.total) {
              ui.say(`Sai rồi! Mới ghép được ${filledCount}/${ctf.total} mảnh thôi, tìm đủ rồi thử lại nhé!`);
            } else if (typedAll()) {
              ui.say('Sai rồi! ' + recheckMsg);
              flagTyped();
            } else {
              ui.say('Sai rồi! Flag chưa chính xác, hãy kiểm tra lại các mảnh nhé!');
            }
          }
        };

        if (navigator.clipboard && navigator.clipboard.writeText) {
          navigator.clipboard.writeText(fullFlag).then(doCopy).catch(() => {
            key.value = fullFlag;
            key.dispatchEvent(new Event('input'));
            key.select();
            document.execCommand('copy');
            doCopy();
          });
        } else {
          key.value = fullFlag;
          key.dispatchEvent(new Event('input'));
          key.select();
          document.execCommand('copy');
          doCopy();
        }
      });
    }
    EPU.on('ctf:update', paint);
    // the note under the PARENTAL ADVISORY sticker only gets its text once the sticker has been peeled
    const under = $('.p-under span'), underN = ctf.where.sticker;
    const fillUnder = () => under && ctf.has(underN) && (under.textContent = ctf.part(underN));
    EPU.on('ctf:update', fillUnder);
    fillUnder();
    EPU.on('ctf:solved', refresh);
    refresh();
    paint();

    const zoomable = () => EPU.layout.mode === 'port' && EPU.layout.s < 0.6;
    win.addEventListener('focusin', () => {
      if (!zoomable() || win.classList.contains('zoom')) return;
      const L = EPU.layout;
      win._saved = [win.style.left, win.style.top, win.style.width, win.style.fontSize];
      win.classList.add('zoom');
      document.body.classList.add('kg-typing');
      win.style.left = (10 - L.ox) / L.s + 'px';
      win.style.top = (10 - L.oy) / L.s + 'px';
      win.style.width = (innerWidth - 20) / L.s + 'px';
      win.style.fontSize = 12.5 / L.s + 'px';
      win.style.zIndex = zTop + 100;
    });
    win.addEventListener('focusout', (e) => {
      if (!win.classList.contains('zoom') || win.contains(e.relatedTarget)) return;
      win.classList.remove('zoom');
      document.body.classList.remove('kg-typing');
      [win.style.left, win.style.top, win.style.width, win.style.fontSize] = win._saved;
    });

    win.querySelector('.wb').addEventListener('click', (e) => {
      const w = e.target.dataset.w;
      if (!w) return;
      EPU.audio.sfx('blip');
      if (w === 'min') win.classList.toggle('min');
      if (w === 'max') {
        win.classList.remove('boing');
        void win.offsetWidth;
        win.classList.add('boing');
      }
      if (w === 'close') {
        win.classList.remove('shake');
        void win.offsetWidth;
        win.classList.add('shake');
        ui.say(S.pirate.closeJoke);
      }
    });

    const deadline = new Date(S.deadline).getTime();
    const trial = $('#kgTrial');
    const tick = () => {
      let s = Math.floor((deadline - Date.now()) / 1000);
      if (s <= 0) return (trial.textContent = 'EXPIRED');
      const dd = Math.floor(s / 86400);
      s %= 86400;
      const hh = Math.floor(s / 3600);
      s %= 3600;
      const mm = Math.floor(s / 60);
      s %= 60;
      trial.textContent = `${dd}d ${String(hh).padStart(2, '0')}:${String(mm).padStart(2, '0')}:${String(s).padStart(2, '0')}`;
    };
    tick();
    setInterval(tick, 1000);
  }

  const banner = { ctx: null, img: null, acc: 1 };
  function drawBanner(t, dt) {
    banner.acc += dt;
    if (banner.acc < 1 / 15) return;
    banner.acc = 0;
    const pc = $('.kg-plasma');
    if (!banner.ctx) {
      banner.ctx = pc.getContext('2d');
      banner.img = banner.ctx.createImageData(pc.width, pc.height);
    }
    const { width: w, height: h } = pc;
    const d = banner.img.data;
    const risen = EPU.state.risen;
    const lift = 1 + EPU.audio.beat * 0.3;
    for (let y = 0; y < h; y++)
      for (let x = 0; x < w; x++) {
        const v = Math.sin(x * 0.16 + t * 1.3) + Math.sin(y * 0.3 + t * 0.9) + Math.sin((x + y) * 0.09 + t * 1.7) + Math.sin(Math.hypot(x - w / 2, y - h / 2) * 0.22 - t * 2.2);
        const q = (v + 4) / 8;
        const i = (y * w + x) * 4;
        if (risen) {
          d[i] = Math.min(255, (120 + q * 135) * lift);
          d[i + 1] = q * 30;
          d[i + 2] = q * 20;
        } else {
          d[i] = Math.min(255, (180 + Math.sin(q * 6.28) * 75) * lift);
          d[i + 1] = Math.min(255, (70 + Math.sin(q * 6.28 + 2) * 60) * lift);
          d[i + 2] = Math.min(255, (210 + Math.sin(q * 6.28 + 4) * 45) * lift);
        }
        d[i + 3] = 255;
      }
    banner.ctx.putImageData(banner.img, 0, 0);

    const sc = $('.kg-scope');
    const c = sc.getContext('2d');
    c.clearRect(0, 0, sc.width, sc.height);
    const wv = EPU.audio.waveform(80);
    c.lineWidth = 2;
    c.strokeStyle = risen ? '#ffd23a' : '#ffffff';
    c.beginPath();
    for (let i = 0; i < wv.length; i++) {
      const x = (i / (wv.length - 1)) * sc.width;
      const y = sc.height / 2 + wv[i] * sc.height * 0.45;
      i ? c.lineTo(x, y) : c.moveTo(x, y);
    }
    c.stroke();
  }

  function tracks() {
    $$('.jc-tracks li').forEach((li) => {
      const i = +li.dataset.i;
      li.addEventListener('pointerenter', () => EPU.emit('track:hover', i));
      li.addEventListener('pointerleave', () => EPU.emit('track:hover', -1));
      li.addEventListener('click', () => {
        EPU.emit('track:show', i);
        if (document.body.classList.contains('no3d')) {
          const nn = (n) => String(n + 1).padStart(2, '0');
          const base = S.pirate.track.replace('{name}', `${nn(i)} · ${S.tracks[i].name}`).replace('{blurb}', S.tracks[i].blurb);
          const allFound = EPU.state.collected.size >= S.tracks.length;
          if (!EPU.state.collected.has(i)) {
            const line = !allFound ? base + ' (+1 ★)' : base;
            ui.say(line, () => {
              if (!EPU.state.collected.has(i)) {
                EPU.state.collected.add(i);
                EPU.emit('star:collect', i);
                if (EPU.state.collected.size === S.tracks.length) EPU.emit('stars:all');
              }
            });
          } else {
            ui.say(base);
          }
        }
      });
    });

    const updateStarStatus = () => {
      const got = EPU.state.collected.size;
      const total = S.tracks.length;
      const countEl = $('#jcCount');
      const hintEl = $('#jcHint');
      const statusEl = $('#jcStarStatus');
      const bonusEl = $('#jcBonusTrack');
      if (countEl) countEl.textContent = `${got}/${total}`;
      if (hintEl) {
        if (got === 0) {
          hintEl.textContent = ' · BONUS TRACK [LOCKED]';
        } else if (got < total) {
          hintEl.textContent = ` · BONUS TRACK [${got}/${total}]`;
        } else {
          hintEl.textContent = ' · BONUS TRACK [UNLOCKED]';
        }
      }
      if (bonusEl) {
        if (got >= total) {
          bonusEl.innerHTML = '<span class="n">07★</span><span class="t">BONUS TRACK</span><span class="m">?:??</span>';
          bonusEl.classList.add('unlocked');
        } else {
          bonusEl.innerHTML = `<span class="n">??</span><span class="t">HIDDEN TRACK</span><span class="m">?:??</span>`;
          bonusEl.classList.remove('unlocked');
        }
      }
      if (statusEl) {
        statusEl.classList.toggle('got-all', got >= total);
      }
    };

    if (EPU.ctf && EPU.ctf.where && EPU.ctf.where.stars && EPU.ctf.has(EPU.ctf.where.stars)) {
      for (let k = 0; k < S.tracks.length; k++) {
        EPU.state.collected.add(k);
        const li = $(`.jc-tracks li[data-i="${k}"]`);
        if (li) li.classList.add('got');
      }
    }
    updateStarStatus();

    EPU.on('star:collect', (i) => {
      const li = $(`.jc-tracks li[data-i="${i}"]`);
      if (li) li.classList.add('got');
      updateStarStatus();
    });
    EPU.on('star:hover', (i) => $$('.jc-tracks li').forEach((li) => li.classList.toggle('lit', +li.dataset.i === i)));

    const tellSecret = () => {
      if (EPU.state.collected.size < S.tracks.length) {
        ui.say('Cuộn băng này có một bản thu âm bí mật… Nghe đồn lão mặt trời đang giấu 6 vì sao chìa khoá quanh mình đấy!');
      } else {
        ui.say('Bản thu âm bí mật đã được mở khóa rồi!');
      }
    };
    const statusEl = $('#jcStarStatus');
    if (statusEl) statusEl.addEventListener('click', tellSecret);
    const bonusEl = $('#jcBonusTrack');
    if (bonusEl) bonusEl.addEventListener('click', tellSecret);
  }

  function setSeam(v) {
    EPU.state.seam = clamp(v, 0, 1);
    EPU.state.seamTouched = true;
    placeSeam();
  }
  function seamHandle() {
    const h = $('#seam');
    h.addEventListener('pointerdown', (e) => {
      e.preventDefault();
      h.setPointerCapture(e.pointerId);
      h.classList.add('grab');
      const move = (ev) => setSeam(ev.clientX / innerWidth);
      const up = () => {
        h.classList.remove('grab');
        h.removeEventListener('pointermove', move);
        h.removeEventListener('pointerup', up);
        h.removeEventListener('pointercancel', up);
      };
      h.addEventListener('pointermove', move);
      h.addEventListener('pointerup', up);
      h.addEventListener('pointercancel', up);
    });
    h.addEventListener('dblclick', () => {
      EPU.state.seamTouched = false;
      layout();
    });
    h.addEventListener('keydown', (e) => {
      const step = e.shiftKey ? 0.1 : 0.02;
      if (e.key === 'ArrowLeft') setSeam(EPU.state.seam - step);
      if (e.key === 'ArrowRight') setSeam(EPU.state.seam + step);
    });
  }
  function placeSeam() {
    const h = $('#seam');
    const W = innerWidth, H = innerHeight, L = EPU.layout;
    const y = L.oy + (SEAM_Y[L.mode] ?? L.AH * 0.4) * L.s;
    const x = (EPU.state.seam + (0.5 - y / H) * SEAM_TILT) * W;
    const half = h.offsetWidth / 2 + 8;
    h.style.left = clamp(x, half, W - half) + 'px';
    h.style.top = y + 'px';
    h.style.setProperty('--rot', ((Math.atan((SEAM_TILT * W) / H) * 180) / Math.PI).toFixed(2) + 'deg');
    h.setAttribute('aria-valuenow', Math.round(EPU.state.seam * 100));
  }
  EPU.seamTilt = SEAM_TILT;

  function layout() {
    const W = innerWidth, H = innerHeight;
    const mode = EPU.board || (W / H < 0.95 ? 'port' : 'land');
    const B = BOARDS[mode];
    const s = Math.min(W / B.w, H / B.h);
    const ox = (W - B.w * s) / 2, oy = (H - B.h * s) / 2;
    const changed = !EPU.layout || EPU.layout.mode !== mode;
    EPU.layout = { W, H, mode, AW: B.w, AH: B.h, s, ox, oy };
    for (const el of [stage, $('#stage-top')]) {
      el.className = mode;
      el.style.width = B.w + 'px';
      el.style.height = B.h + 'px';
      el.style.transform = `translate(${ox}px, ${oy}px) scale(${s})`;
    }
    document.documentElement.style.setProperty('--s', s);
    if (changed) {
      $$('.piece', stage).forEach((p) => {
        p.style.left = p.style.top = '';
        p._home = [p.offsetLeft, p.offsetTop];
      });
      fitPosters();
    }
    if (!EPU.state.seamTouched) EPU.state.seam = (ox + (SEAM_ART[mode] ?? B.w * 0.35) * s) / W;
    placeSeam();
    buildBlood();
    EPU.emit('layout', EPU.layout);
  }

  let t = 0;
  ui.frame = (dt) => {
    t += dt;
    drawBanner(t, dt);
  };

  ui.enter = () => {
    const order = ['.p-title', '.p-date', '.p-recruit', '.p-pirate', '.p-bubble', '.p-splat1', '.p-jcard', '.p-splat2', '.p-keygen', '.p-under', '.p-vhs', '.p-advisory'];
    const beat = 60000 / (S.music.bpm || 128) / 2;
    order.forEach((sel, i) => setTimeout(() => $(sel) && $(sel).classList.add('in'), 250 + i * beat));
    setTimeout(ui.sayIntro, 250 + order.indexOf('.p-bubble') * beat + 200);
    setTimeout(() => !ui.talked && ui.say(S.pirate.nudge), 25000);
  };

  ui.BOARDS = BOARDS;
  ui.build = build;
  ui.layout = layout;
  ui.fitPosters = fitPosters;
  ui.placeSeam = placeSeam;
  ui.setSeam = setSeam;
})();
