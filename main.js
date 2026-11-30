(() => {
  const demo = window.SMARTCLIP_DEMO;
  const config = window.SMARTCLIP_CONFIG || {};
  const $ = id => document.getElementById(id);
  const esc = s => String(s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]);
  const t = s => `${Number(s).toFixed(1)}s`;
  const order = demo.moments.map(m => m.id);
  const hue = id => `m${order.indexOf(id) + 1}`;
  const byId = Object.fromEntries(demo.moments.map(m => [m.id, m]));
  const roles = { action: 'Action', atmosphere: 'Atmosphere', reveal: 'Reveal' };
  const blurb = { energetic: 'Opens on the reveal, cuts quickly between perspectives, ends on the view.', atmospheric: 'Sets the place first, leaves room to breathe, closes on the trees.' };

  // Reels with a clickable timeline strip
  $('reels').innerHTML = demo.reels.map(r => `
    <article class="reel" data-style="${r.style}">
      <div class="player">
        <video src="${r.video}" poster="${r.poster}" muted loop playsinline preload="metadata" aria-label="${esc(r.title)} demo reel"></video>
        <button class="sound" type="button" aria-pressed="false">Sound off</button>
      </div>
      <div class="reel-meta">
        <p class="tag">${r.style}</p>
        <h3>${esc(r.title)}</h3>
        <p class="stats">${t(r.duration)} · ${r.clips.length} shots from ${new Set(r.clips.map(c => c.source)).size} clips</p>
        <p>${blurb[r.style] || ''}</p>
        <div class="strip" role="list" aria-label="Shots in ${esc(r.title)}">
          ${r.clips.map((c, i) => `<button role="listitem" class="seg ${hue(c.momentId)}" style="flex:${c.duration}" data-moment="${c.momentId}" data-start="${c.start}" title="Shot ${i + 1}: ${esc(byId[c.momentId].description)}"><span>${i + 1}</span></button>`).join('')}
        </div>
        <p class="strip-caption">Each block is one shot, sized by length. Colours match the moments below.</p>
      </div>
    </article>`).join('');

  const videos = [...document.querySelectorAll('.reel video')];
  const io = 'IntersectionObserver' in window ? new IntersectionObserver(entries => entries.forEach(e => e.isIntersecting ? e.target.play().catch(() => {}) : e.target.pause()), { threshold: 0.4 }) : null;
  videos.forEach(v => io ? io.observe(v) : v.play().catch(() => {}));

  document.querySelectorAll('.reel').forEach(reel => {
    const video = reel.querySelector('video');
    const sound = reel.querySelector('.sound');
    sound.addEventListener('click', () => {
      const on = video.muted;
      videos.forEach(v => { v.muted = true; v.closest('.reel').querySelector('.sound').textContent = 'Sound off'; v.closest('.reel').querySelector('.sound').setAttribute('aria-pressed', 'false'); });
      if (on) { video.muted = false; video.play().catch(() => {}); sound.textContent = 'Sound on'; sound.setAttribute('aria-pressed', 'true'); }
    });
    reel.querySelectorAll('.seg').forEach(seg => seg.addEventListener('click', () => {
      video.currentTime = Number(seg.dataset.start) + 0.05;
      video.play().catch(() => {});
      highlight(seg.dataset.moment);
    }));
  });

  // Moment catalogue
  $('moments').innerHTML = demo.moments.map(m => {
    const uses = demo.reels.flatMap(r => r.clips.map((c, i) => c.momentId === m.id ? `${r.title}, shot ${i + 1}` : null)).filter(Boolean);
    const manual = m.anchors.some(a => a.precision.startsWith('manual'));
    return `
    <button class="moment ${hue(m.id)}" data-moment="${m.id}" type="button">
      <img src="${m.thumb}" alt="" loading="lazy">
      <div class="moment-body">
        <p class="tag"><i></i>${roles[m.role] || esc(m.role)} · ${esc(m.source)} · ${t(m.start)}–${t(m.end)}</p>
        <p class="desc">${esc(m.description)}</p>
        <p class="anchors">Key point: ${m.anchors.map(a => `${esc(a.label)} at ${t(a.time)}`).join(', ')}${manual ? ' <em>(corrected by hand)</em>' : ' <em>(model estimate)</em>'}</p>
        <div class="scores"><span>Quality <b>${m.quality.toFixed(2)}</b></span><span>Significance <b>${m.significance.toFixed(2)}</b></span></div>
        <p class="uses">${uses.length ? `Used in: ${uses.map(esc).join(' · ')}` : 'Not used in either reel'}</p>
      </div>
    </button>`;
  }).join('');

  function highlight(id) {
    document.querySelectorAll('[data-moment]').forEach(el => el.classList.toggle('active', el.dataset.moment === id));
  }
  document.querySelectorAll('.moment').forEach(card => card.addEventListener('click', () => {
    const on = !card.classList.contains('active');
    on ? highlight(card.dataset.moment) : highlight(null);
  }));

  // Feedback + waitlist form
  const slot = $('form-slot');
  const url = (config.formUrl || '').trim();
  if (/^https:\/\/docs\.google\.com\/forms\//.test(url)) {
    const params = new URLSearchParams(location.search);
    const src = (params.get('src') || '').replace(/[^\w-]/g, '').slice(0, 40);
    let embed = url.replace(/\/viewform.*$/, '/viewform') + '?embedded=true';
    if (src && config.sourceEntry) embed += `&${encodeURIComponent(config.sourceEntry)}=${encodeURIComponent(src)}`;
    slot.innerHTML = `<iframe src="${esc(embed)}" title="SmartClip feedback and waitlist form" loading="lazy">Loading…</iframe><a class="button" href="${esc(embed.replace('embedded=true', 'usp=sf_link'))}" target="_blank" rel="noopener">Open the form in a new tab</a>`;
  } else {
    slot.innerHTML = '<div class="placeholder"><b>The survey opens shortly.</b><p>Check back soon. The feedback and waitlist form will appear here.</p></div>';
  }
})();
