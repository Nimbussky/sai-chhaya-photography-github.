/**
 * Sai Chhaya Photography (Pramod Jadhav Photography • @saichhayaphotography)
 * Production Controller: Verified Instagram Archive, Viewport-Gated Motion Reel,
 * Collection Configurator, Strict Validation, Dynamic WhatsApp Sync, & Funnel Telemetry.
 */

(function () {
  'use strict';

  const STUDIO_WHATSAPP = '919273232425';
  const prefersReducedMotion = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  const hostname = typeof window !== 'undefined' ? window.location.hostname : '';
  const isPuterHost = hostname.endsWith('.puter.site');
  const isStaticHost = isPuterHost || /\.(vercel\.app|netlify\.app|pages\.dev|github\.io)$/i.test(hostname) || (typeof window !== 'undefined' && window.location.protocol === 'file:');

  // Lightweight funnel event tracking (POST /api/event on Node backend + localStorage counter)
  function trackEvent(eventName, detail = {}) {
    try {
      const key = 'scp_funnel_counts';
      const counts = JSON.parse(localStorage.getItem(key) || '{}');
      counts[eventName] = (counts[eventName] || 0) + 1;
      localStorage.setItem(key, JSON.stringify(counts));
    } catch {
      // Ignore storage failures
    }

    if (window.location.protocol.startsWith('http') && !isStaticHost) {
      try {
        const payload = JSON.stringify({ event: eventName, detail });
        if (navigator.sendBeacon) {
          navigator.sendBeacon('/api/event', new Blob([payload], { type: 'application/json' }));
        } else {
          fetch('/api/event', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: payload, keepalive: true }).catch(() => {});
        }
      } catch {
        // Ignore network errors
      }
    }
  }

  // Conditionally load Puter.js only when hosted on *.puter.site
  function ensurePuterLoaded() {
    if (!isPuterHost || window.puter) return Promise.resolve(Boolean(window.puter));
    return new Promise((resolve) => {
      const s = document.createElement('script');
      s.src = 'https://js.puter.com/v2/';
      s.async = true;
      s.onload = () => resolve(Boolean(window.puter));
      s.onerror = () => resolve(false);
      document.head.appendChild(s);
    });
  }

  // Verified 1:1 provenance mapping from https://www.instagram.com/saichhayaphotography/
  const realWorks = [
    {
      id: 'work-1',
      chapter: '01',
      title: 'Bride Shruti — Golden Haldi',
      category: 'wedding',
      tag: 'Haldi Ceremony',
      date: 'November 23, 2026',
      location: 'Panvel • Mumbai Metro',
      igUrl: 'https://www.instagram.com/saichhayaphotography/p/DgHWysIE_-S/',
      image: 'assets/ig/hd-haldi-shruti-2.jpg',
      popupImage: 'assets/ig/post-nov23.jpg',
      popupLabel: 'Mid-Work Glass Study • Haldi Triptych',
      caption: '“Golden light, bright smiles, and the sweetest start to forever.” — Bride Shruti captured by Pramod Jadhav Photography.',
      glassTint: 'linear-gradient(145deg, rgba(245, 185, 66, 0.18), rgba(16, 16, 20, 0.84))',
      accentHex: '#f5b942',
      palette: ['#0d0d10', '#f5b942', '#15803d', '#f5f5f7']
    },
    {
      id: 'work-2',
      chapter: '02',
      title: 'We Are Engaged — Mehndi & Gold',
      category: 'prewedding',
      tag: 'Pre-Wedding & Ring',
      date: 'November 21, 2026',
      location: 'Goregaon • Mumbai',
      igUrl: 'https://www.instagram.com/saichhayaphotography/p/DeljxlxE_tb/',
      image: 'assets/ig/post-nov21.jpg',
      popupImage: 'assets/ig/post-oct29.jpg',
      popupLabel: 'Macro Glass Layer • Heart Rhythm',
      caption: 'Intimate macro storytelling capturing an heirloom gold engagement ring resting upon intricate bridal mehndi.',
      glassTint: 'linear-gradient(145deg, rgba(217, 130, 87, 0.18), rgba(16, 16, 20, 0.85))',
      accentHex: '#d98257',
      palette: ['#151519', '#d98257', '#e5c185', '#a1a1aa']
    },
    {
      id: 'work-3',
      chapter: '03',
      title: 'I Want To Be Always — The Mandap',
      category: 'wedding',
      tag: 'Wedding Ceremony',
      date: 'November 02, 2026',
      location: 'Alibag • Maharashtra',
      igUrl: 'https://www.instagram.com/saichhayaphotography/p/DfRNrEiEzMy/',
      image: 'assets/ig/post-nov02.jpg',
      popupImage: 'assets/ig/post-oct17.jpg',
      popupLabel: 'Ceremony Highlight • Emerald & Crimson',
      caption: 'A timeless proposal kneel on the petal-strewn mandap stage—emerald-beaded sherwani meeting crimson bridal zari.',
      glassTint: 'linear-gradient(145deg, rgba(225, 29, 72, 0.16), rgba(16, 16, 20, 0.85))',
      accentHex: '#fb7185',
      palette: ['#070709', '#be123c', '#059669', '#f5f5f7']
    },
    {
      id: 'work-4',
      chapter: '04',
      title: 'Maharashtrian Bridal Grace',
      category: 'bridal',
      tag: 'Bridal Editorial',
      date: 'November 04, 2026',
      location: 'Panvel • Raigad',
      igUrl: 'https://www.instagram.com/saichhayaphotography/p/DfUucjNE9LU/',
      image: 'assets/ig/hd-bridal-nov04-2.jpg',
      popupImage: 'assets/ig/post-nov04.jpg',
      popupLabel: 'Diptych Study • Silk & Gold Jewellery',
      caption: 'Dramatic rim-lit bridal portrait in rose silk and traditional green chooda with Pramod Jadhav studio signature.',
      glassTint: 'linear-gradient(145deg, rgba(244, 114, 182, 0.16), rgba(16, 16, 20, 0.85))',
      accentHex: '#f472b6',
      palette: ['#111114', '#ec4899', '#e5c185', '#f5f5f7']
    },
    {
      id: 'work-5',
      chapter: '05',
      title: 'Bride Aparna — Studio Light Beam',
      category: 'bridal',
      tag: 'Fine Art Bridal',
      date: 'October 27, 2026',
      location: 'Goregaon • Mumbai',
      igUrl: 'https://www.instagram.com/saichhayaphotography/p/DfBv7NME02L/',
      image: 'assets/ig/post-oct27.jpg',
      popupImage: 'assets/ig/post-oct30.jpg',
      popupLabel: 'Detail Frame • Queenly Festivities',
      caption: 'Sculpted volumetric studio light cutting across matte slate concrete behind royal purple and mustard silk.',
      glassTint: 'linear-gradient(145deg, rgba(147, 197, 253, 0.16), rgba(16, 16, 20, 0.85))',
      accentHex: '#93c5fd',
      palette: ['#0d0d10', '#4f46e5', '#eab308', '#e4e4e7']
    },
    {
      id: 'work-6',
      chapter: '06',
      title: 'Dreamy Memory — Traditional Nath',
      category: 'bridal',
      tag: 'Candid Portrait',
      date: 'October 28, 2026',
      location: 'Alibag • Konkan Coast',
      igUrl: 'https://www.instagram.com/saichhayaphotography/p/DfEPntrk3kp/',
      image: 'assets/ig/post-oct28.jpg',
      popupImage: 'assets/ig/post-nov04.jpg',
      popupLabel: 'Candid Expression • Mundavalya & Flowers',
      caption: 'Playful candid charm framed in natural floral bokeh, celebrating traditional Marathi nath and mundavalya heritage.',
      glassTint: 'linear-gradient(145deg, rgba(134, 239, 172, 0.14), rgba(16, 16, 20, 0.85))',
      accentHex: '#86efac',
      palette: ['#151519', '#84cc16', '#facc15', '#f5f5f7']
    },
    {
      id: 'work-7',
      chapter: '07',
      title: 'Beautiful Journey — Crimson Lehenga',
      category: 'wedding',
      tag: 'Bridal Story',
      date: 'October 17, 2026',
      location: 'Panvel • Mumbai Metro',
      igUrl: 'https://www.instagram.com/saichhayaphotography/p/De7kI6ekyJx/',
      image: 'assets/ig/post-oct17.jpg',
      popupImage: 'assets/ig/post-nov02.jpg',
      popupLabel: 'Multi-Frame Spread • Veil & Silhouette',
      caption: 'Multi-angle bridal choreography from translucent veil close-ups to full-length botanical courtyard frames.',
      glassTint: 'linear-gradient(145deg, rgba(239, 68, 68, 0.16), rgba(16, 16, 20, 0.85))',
      accentHex: '#f87171',
      palette: ['#070709', '#dc2626', '#d4af7a', '#e4e4e7']
    },
    {
      id: 'work-8',
      chapter: '08',
      title: 'Outdoor Milestone & Family Portrait',
      category: 'outdoor',
      tag: 'Outdoor & Celebrations',
      date: 'November 05, 2026',
      location: 'Goregaon • Mumbai',
      igUrl: 'https://www.instagram.com/saichhayaphotography/p/DfXPdIDk8JI/',
      image: 'assets/ig/post-nov05.jpg',
      popupImage: 'assets/ig/post-nov21.jpg',
      popupLabel: 'Outdoor Bokeh • Natural Daylight',
      caption: 'Clean, creamy shallow depth-of-field outdoor portraiture capturing milestone celebrations, birthdays, and family portraits.',
      glassTint: 'linear-gradient(145deg, rgba(125, 211, 252, 0.16), rgba(16, 16, 20, 0.85))',
      accentHex: '#bae6fd',
      palette: ['#0d0d10', '#bae6fd', '#4d7c0f', '#f5f5f7']
    }
  ];

  // State
  let selectedService = 'Wedding Shoot';
  let selectedCity = 'Goregaon';
  let selectedCollection = 'Signature Wedding Day (From ₹40,000)';
  let activeLightboxIndex = 0;
  let lastFocusedTrigger = null;
  let lastBookingSummary = '';

  let audioCtx = null;
  let isSoundEnabled = false;

  function playGlassChime(freq = 784, duration = 0.25) {
    if (!isSoundEnabled || prefersReducedMotion) return;
    try {
      if (!audioCtx) {
        const Ctor = window.AudioContext || window.webkitAudioContext;
        if (Ctor) audioCtx = new Ctor();
      }
      if (!audioCtx) return;
      if (audioCtx.state === 'suspended') audioCtx.resume();

      const osc = audioCtx.createOscillator();
      const gain = audioCtx.createGain();
      osc.type = 'sine';
      osc.frequency.setValueAtTime(freq, audioCtx.currentTime);
      osc.frequency.exponentialRampToValueAtTime(freq * 1.35, audioCtx.currentTime + 0.08);
      gain.gain.setValueAtTime(0.025, audioCtx.currentTime);
      gain.gain.exponentialRampToValueAtTime(0.0001, audioCtx.currentTime + duration);
      osc.connect(gain);
      gain.connect(audioCtx.destination);
      osc.start();
      osc.stop(audioCtx.currentTime + duration);
    } catch {
      // Ignore audio block
    }
  }

  function initApp() {
    ensurePuterLoaded();
    setMinimumEventDate();
    renderExhibition('all', true);
    setupExhibitionFilters();
    setupExhibitionClicks();
    setupModalController();
    setupMotionReelCanvas();
    setupCollectionsAndBooking();
    setupInquiryForm();
    setupOutboundTracking();
    setupSoundToggle();
    setupMobileNav();
    setupLiveClock();
  }

  function setMinimumEventDate() {
    const dateInput = document.getElementById('form-date');
    if (!dateInput) return;
    const today = new Date().toISOString().split('T')[0];
    dateInput.setAttribute('min', today);
  }

  function renderExhibition(filter = 'all', refreshScroll = true) {
    const container = document.getElementById('exhibition-list');
    if (!container) return;

    const items = filter === 'all'
      ? realWorks
      : realWorks.filter((w) => w.category === filter);

    if (items.length === 0) {
      container.innerHTML = `
        <div class="apple-glass rounded-3xl p-10 text-center my-8">
          <p class="text-lg text-white mb-2" style="font-family: var(--font-editorial);">No shoots matched this filter yet.</p>
          <p class="text-xs text-zinc-400 mb-5">All birthday &amp; milestone shoots are archived under Outdoor &amp; Celebrations or custom inquiry.</p>
          <button type="button" id="reset-exhibition-filter" class="apple-cta-btn text-xs">Show All 8 Real Works</button>
        </div>
      `;
      document.getElementById('reset-exhibition-filter')?.addEventListener('click', () => {
        document.querySelector('#portfolio-filters [data-filter="all"]')?.click();
      });
      return;
    }

    container.innerHTML = items.map((item, idx) => {
      const reverseClass = idx % 2 === 1 ? 'reverse-layout' : '';
      return `
        <article class="exhibition-chapter ${reverseClass}" data-work-id="${item.id}">
          <div class="exhibition-visual-stage">
            <div class="main-work-frame group" data-tilt-glass data-open-work="${item.id}" tabindex="0" role="button" aria-label="Inspect ${item.title}">
              <img
                src="${item.image}"
                alt="${item.title} — Sai Chhaya Photography"
                decoding="async"
                onerror="this.onerror=null;this.src='assets/fallback-poster.svg';"
                class="w-full h-[400px] md:h-[500px] object-cover object-[50%_20%] transition-transform duration-700 ease-out group-hover:scale-[1.03]"
              />
              <div class="glass-sheen"></div>
              <div class="absolute inset-0 bg-gradient-to-t from-black/75 via-transparent to-black/20 pointer-events-none"></div>

              <div class="absolute top-4 left-4 flex items-center gap-2 z-10">
                <span class="px-3 py-1 rounded-full text-[11px] font-mono tracking-wider uppercase bg-black/60 backdrop-blur-md border border-white/15 text-zinc-200">
                  Chapter ${item.chapter}
                </span>
                <span class="px-3 py-1 rounded-full text-[11px] font-mono tracking-wider uppercase bg-black/60 backdrop-blur-md border border-white/15" style="color:${item.accentHex}">
                  ${item.tag}
                </span>
              </div>
            </div>

            <div
              class="midwork-glass-popup"
              data-open-work="${item.id}"
              style="background: ${item.glassTint};"
              role="button"
              tabindex="0"
              aria-label="Open 3D Spatial Viewer for ${item.title}"
            >
              <div class="flex items-center justify-between gap-2 mb-2.5">
                <span class="text-[10px] font-mono uppercase tracking-widest text-zinc-300">${item.popupLabel}</span>
                <span class="w-2 h-2 rounded-full shrink-0" style="background:${item.accentHex}; box-shadow:0 0 10px ${item.accentHex};"></span>
              </div>

              <div class="relative rounded-xl overflow-hidden h-28 mb-3 border border-white/15 bg-black/50">
                <img
                  src="${item.popupImage}"
                  alt="${item.title} secondary study"
                  decoding="async"
                  onerror="this.onerror=null;this.src='assets/fallback-poster.svg';"
                  class="w-full h-full object-cover popup-motion-thumb"
                />
                <div class="absolute inset-0 bg-gradient-to-t from-black/60 via-transparent to-transparent"></div>
                <span class="absolute bottom-2 left-2.5 text-[10px] font-mono text-zinc-200">${item.date}</span>
              </div>

              <div class="flex items-center justify-between gap-2">
                <div class="flex items-center gap-1.5">
                  ${item.palette.map((hex) => `<span class="w-3 h-3 rounded-full border border-white/30" style="background:${hex}"></span>`).join('')}
                </div>
                <span class="inline-flex items-center gap-1.5 text-xs font-medium text-white">
                  <span>Inspect 3D Frame</span>
                  <svg xmlns="http://www.w3.org/2000/svg" class="w-3.5 h-3.5" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M5 12h14"/><path d="m12 5 7 7-7 7"/></svg>
                </span>
              </div>
            </div>
          </div>

          <div class="exhibition-story-col space-y-5">
            <div class="flex items-center gap-3 text-xs font-mono text-zinc-400 uppercase tracking-widest">
              <span>${item.location}</span>
              <span>•</span>
              <span>${item.date}</span>
            </div>

            <h3 class="text-3xl md:text-4xl font-normal text-white leading-tight" style="font-family: var(--font-editorial);">
              ${item.title}
            </h3>

            <p class="text-sm md:text-base text-zinc-400 font-light leading-relaxed max-w-lg">
              ${item.caption}
            </p>

            <div class="flex flex-wrap items-center gap-3 pt-2">
              <button type="button" data-open-work="${item.id}" class="apple-cta-btn text-xs">
                <span>Open Spatial View</span>
                <svg xmlns="http://www.w3.org/2000/svg" class="w-3.5 h-3.5" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><polyline points="15 3 21 3 21 9"/><polyline points="9 21 3 21 3 15"/><line x1="21" y1="3" x2="14" y2="10"/><line x1="3" y1="21" x2="10" y2="14"/></svg>
              </button>

              <a
                href="${item.igUrl}"
                target="_blank"
                rel="noopener noreferrer"
                data-track="ig_post"
                class="pill-tab inline-flex items-center gap-2 text-xs no-underline"
              >
                <span>View on Instagram</span>
                <svg xmlns="http://www.w3.org/2000/svg" class="w-3.5 h-3.5" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M18 13v6a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V8a2 2 0 0 1 2-2h6"/><polyline points="15 3 21 3 21 9"/><line x1="10" y1="14" x2="21" y2="3"/></svg>
              </a>
            </div>
          </div>
        </article>
      `;
    }).join('');

    if (refreshScroll && window.SaiChhayaScroll && window.SaiChhayaScroll.refreshExhibition) {
      window.SaiChhayaScroll.refreshExhibition();
    }
  }

  function setupExhibitionFilters() {
    const filterContainer = document.getElementById('portfolio-filters');
    if (!filterContainer) return;

    filterContainer.addEventListener('click', (e) => {
      const btn = e.target.closest('.pill-tab[data-filter]');
      if (!btn) return;
      playGlassChime(920, 0.22);
      filterContainer.querySelectorAll('.pill-tab').forEach((b) => b.classList.remove('active-pill'));
      btn.classList.add('active-pill');
      const filter = btn.getAttribute('data-filter');
      trackEvent('filter_exhibition', { filter });
      renderExhibition(filter, true);
    });
  }

  function setupExhibitionClicks() {
    const list = document.getElementById('exhibition-list');
    if (!list) return;

    list.addEventListener('click', (e) => {
      if (e.target.closest('a[href^="http"]')) return;
      const trigger = e.target.closest('[data-open-work]');
      if (!trigger) return;
      openLightbox(trigger.getAttribute('data-open-work'));
    });

    list.addEventListener('keydown', (e) => {
      if (e.key !== 'Enter' && e.key !== ' ') return;
      const trigger = e.target.closest('[data-open-work]');
      if (!trigger) return;
      e.preventDefault();
      openLightbox(trigger.getAttribute('data-open-work'));
    });
  }

  function lockScroll() {
    document.body.style.overflow = 'hidden';
    if (window.SaiChhayaScroll) window.SaiChhayaScroll.pause();
  }

  function unlockScroll() {
    document.body.style.overflow = '';
    if (window.SaiChhayaScroll) window.SaiChhayaScroll.resume();
  }

  function openLightbox(workId) {
    lastFocusedTrigger = document.activeElement instanceof HTMLElement ? document.activeElement : null;
    const idx = realWorks.findIndex((w) => w.id === workId);
    activeLightboxIndex = idx >= 0 ? idx : 0;
    const item = realWorks[activeLightboxIndex];
    populateLightbox(item);
    trackEvent('lightbox_open', { id: item.id, title: item.title });

    const modal = document.getElementById('glass-lightbox-modal');
    if (modal) {
      modal.classList.remove('hidden');
      lockScroll();
      document.getElementById('lightbox-close-btn')?.focus();
    }
    playGlassChime(1046, 0.28);
  }

  function populateLightbox(item) {
    const titleEl = document.getElementById('lightbox-title');
    const locEl = document.getElementById('lightbox-location');
    const captionEl = document.getElementById('lightbox-caption');
    const imgEl = document.getElementById('lightbox-img');
    const subImgEl = document.getElementById('lightbox-sub-img');
    const igLink = document.getElementById('lightbox-ig-link');
    const paletteEl = document.getElementById('lightbox-palette');
    const counterEl = document.getElementById('lightbox-counter');

    if (titleEl) titleEl.textContent = item.title;
    if (locEl) locEl.textContent = `${item.location} • ${item.date}`;
    if (captionEl) captionEl.textContent = item.caption;
    if (counterEl) counterEl.textContent = `${item.chapter} / ${String(realWorks.length).padStart(2, '0')}`;

    if (imgEl) {
      imgEl.onerror = function () { this.onerror = null; this.src = 'assets/fallback-poster.svg'; };
      imgEl.src = item.image;
      imgEl.alt = item.title;
    }
    if (subImgEl) {
      subImgEl.onerror = function () { this.onerror = null; this.src = 'assets/fallback-poster.svg'; };
      subImgEl.src = item.popupImage;
      subImgEl.alt = item.popupLabel;
    }
    if (igLink) igLink.href = item.igUrl;

    if (paletteEl) {
      paletteEl.innerHTML = item.palette.map((hex) => `
        <span class="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-white/5 border border-white/10 text-[11px] font-mono text-zinc-300">
          <span class="w-3 h-3 rounded-full border border-white/25" style="background:${hex}"></span>
          ${hex}
        </span>
      `).join('');
    }
  }

  function closeAllModals() {
    document.getElementById('glass-lightbox-modal')?.classList.add('hidden');
    document.getElementById('inquiry-success-modal')?.classList.add('hidden');
    unlockScroll();
    if (lastFocusedTrigger && typeof lastFocusedTrigger.focus === 'function') {
      lastFocusedTrigger.focus();
      lastFocusedTrigger = null;
    }
  }

  function setupModalController() {
    document.addEventListener('click', (e) => {
      if (e.target.closest('#lightbox-close-btn') || e.target.closest('#success-modal-close')) {
        playGlassChime(659, 0.2);
        closeAllModals();
        return;
      }
      if (e.target.closest('#lightbox-prev-btn')) {
        playGlassChime(880, 0.2);
        activeLightboxIndex = (activeLightboxIndex - 1 + realWorks.length) % realWorks.length;
        populateLightbox(realWorks[activeLightboxIndex]);
        return;
      }
      if (e.target.closest('#lightbox-next-btn')) {
        playGlassChime(987, 0.2);
        activeLightboxIndex = (activeLightboxIndex + 1) % realWorks.length;
        populateLightbox(realWorks[activeLightboxIndex]);
        return;
      }
      const modal = e.target;
      if (modal && (modal.id === 'glass-lightbox-modal' || modal.id === 'inquiry-success-modal')) {
        playGlassChime(659, 0.2);
        closeAllModals();
      }
    });

    document.addEventListener('keydown', (e) => {
      const lightbox = document.getElementById('glass-lightbox-modal');
      const success = document.getElementById('inquiry-success-modal');
      const lightboxOpen = lightbox && !lightbox.classList.contains('hidden');
      const successOpen = success && !success.classList.contains('hidden');

      if (e.key === 'Escape' && (lightboxOpen || successOpen)) {
        closeAllModals();
      } else if (lightboxOpen && e.key === 'ArrowRight') {
        activeLightboxIndex = (activeLightboxIndex + 1) % realWorks.length;
        populateLightbox(realWorks[activeLightboxIndex]);
      } else if (lightboxOpen && e.key === 'ArrowLeft') {
        activeLightboxIndex = (activeLightboxIndex - 1 + realWorks.length) % realWorks.length;
        populateLightbox(realWorks[activeLightboxIndex]);
      }
    });
  }

  // Safari-safe rounded rectangle helper
  function drawRoundedRect(ctx, x, y, w, h, r) {
    if (typeof ctx.roundRect === 'function') {
      ctx.beginPath();
      ctx.roundRect(x, y, w, h, r);
      return;
    }
    ctx.beginPath();
    ctx.moveTo(x + r, y);
    ctx.lineTo(x + w - r, y);
    ctx.quadraticCurveTo(x + w, y, x + w, y + r);
    ctx.lineTo(x + w, y + h - r);
    ctx.quadraticCurveTo(x + w, y + h, x + w - r, y + h);
    ctx.lineTo(x + r, y + h);
    ctx.quadraticCurveTo(x, y + h, x, y + h - r);
    ctx.lineTo(x, y + r);
    ctx.quadraticCurveTo(x, y, x + r, y);
    ctx.closePath();
  }

  // Viewport-gated, lazy-loaded 60fps Motion Reel Scrubber
  function setupMotionReelCanvas() {
    const section = document.getElementById('film-reel');
    const canvas = document.getElementById('cinema-reel-canvas');
    const playBtn = document.getElementById('reel-play-btn');
    const centerBtn = document.getElementById('reel-center-play-btn');
    const progressBar = document.getElementById('reel-progress-bar');
    const progressFill = document.getElementById('reel-progress-fill');
    const timecodeEl = document.getElementById('reel-timecode');
    const chapterTitleEl = document.getElementById('reel-chapter-title');
    const chapterWrap = document.getElementById('reel-chapters');
    const cachedChapterBtns = Array.from(document.querySelectorAll('.reel-chapter-btn'));

    if (!canvas || !section) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const slides = realWorks.slice(0, 6).map((w) => ({
      title: w.title,
      meta: `${w.location} • ${w.date}`,
      accent: w.accentHex,
      src: w.image,
      img: null,
      loaded: false,
      requested: false
    }));

    function loadSlideImages() {
      slides.forEach((s) => {
        if (s.requested) return;
        s.requested = true;
        const im = new Image();
        im.onload = () => { s.img = im; s.loaded = true; if (!isLoopRunning) drawOnce(); };
        im.onerror = () => {
          const fb = new Image();
          fb.onload = () => { s.img = fb; s.loaded = true; if (!isLoopRunning) drawOnce(); };
          fb.src = 'assets/fallback-poster.svg';
        };
        im.src = s.src;
      });
    }

    const totalDuration = 36;
    let currentTime = 0;
    let isPlaying = !prefersReducedMotion;
    let isInViewport = false;
    let isLoopRunning = false;
    let rafId = null;
    let lastTs = performance.now();
    let lastShownSecond = -1;
    let lastActiveIdx = -1;

    function fmt(sec) {
      const s = Math.max(0, Math.floor(sec));
      return `${String(Math.floor(s / 60)).padStart(2, '0')}:${String(s % 60).padStart(2, '0')}`;
    }

    function syncPlayUI() {
      if (playBtn) {
        playBtn.querySelector('.reel-play-icon')?.classList.toggle('hidden', isPlaying);
        playBtn.querySelector('.reel-pause-icon')?.classList.toggle('hidden', !isPlaying);
      }
      if (centerBtn) {
        centerBtn.classList.toggle('opacity-0', isPlaying);
        centerBtn.classList.toggle('pointer-events-none', isPlaying);
      }
    }

    function ensureRunning() {
      if (isPlaying && isInViewport && !document.hidden && !isLoopRunning) {
        isLoopRunning = true;
        lastTs = performance.now();
        rafId = requestAnimationFrame(renderLoop);
      } else if ((!isPlaying || !isInViewport || document.hidden) && isLoopRunning) {
        isLoopRunning = false;
        if (rafId) cancelAnimationFrame(rafId);
        rafId = null;
      }
    }

    function togglePlay() {
      playGlassChime(isPlaying ? 698 : 987, 0.22);
      isPlaying = !isPlaying;
      loadSlideImages();
      syncPlayUI();
      ensureRunning();
      drawOnce();
      trackEvent('reel_interact', { action: isPlaying ? 'play' : 'pause' });
    }

    playBtn?.addEventListener('click', togglePlay);
    centerBtn?.addEventListener('click', togglePlay);
    canvas.addEventListener('click', togglePlay);

    progressBar?.addEventListener('click', (e) => {
      const rect = progressBar.getBoundingClientRect();
      if (!rect.width) return;
      loadSlideImages();
      currentTime = Math.min(1, Math.max(0, (e.clientX - rect.left) / rect.width)) * totalDuration;
      lastTs = performance.now();
      drawOnce();
      trackEvent('reel_interact', { action: 'scrub' });
    });

    chapterWrap?.addEventListener('click', (e) => {
      const btn = e.target.closest('.reel-chapter-btn[data-slide]');
      if (!btn) return;
      loadSlideImages();
      const idx = parseInt(btn.getAttribute('data-slide'), 10) || 0;
      currentTime = (idx / slides.length) * totalDuration + 0.05;
      isPlaying = !prefersReducedMotion;
      lastTs = performance.now();
      syncPlayUI();
      ensureRunning();
      drawOnce();
      playGlassChime(1046, 0.2);
      trackEvent('reel_interact', { action: 'chapter', slide: idx + 1 });
    });

    function easeOutCubic(t) {
      return 1 - Math.pow(1 - t, 3);
    }

    function drawCoverKenBurns(image, cw, ch, progress, alpha) {
      ctx.save();
      ctx.globalAlpha = alpha;
      const scale = prefersReducedMotion ? 1.02 : (1.03 + progress * 0.09);
      const imgAspect = image.width / (image.height || 1);
      const canvasAspect = cw / ch;
      let dw, dh;
      if (imgAspect > canvasAspect) {
        dh = ch * scale;
        dw = dh * imgAspect;
      } else {
        dw = cw * scale;
        dh = dw / imgAspect;
      }
      const dx = (cw - dw) * 0.5 + (prefersReducedMotion ? 0 : Math.sin(progress * Math.PI) * 14);
      const dy = (ch - dh) * 0.35;
      ctx.drawImage(image, dx, dy, dw, dh);
      ctx.restore();
    }

    function drawOnce() {
      const segLen = totalDuration / slides.length;
      const idx = Math.max(0, Math.min(slides.length - 1, Math.floor(currentTime / segLen) % slides.length));
      const nextIdx = (idx + 1) % slides.length;
      const localP = (currentTime % segLen) / segLen;
      const cur = slides[idx];
      const nxt = slides[nextIdx];

      const flooredSec = Math.floor(currentTime);
      if (flooredSec !== lastShownSecond) {
        lastShownSecond = flooredSec;
        if (timecodeEl) timecodeEl.textContent = `${fmt(currentTime)} / ${fmt(totalDuration)}`;
      }
      if (idx !== lastActiveIdx) {
        lastActiveIdx = idx;
        if (chapterTitleEl && cur) chapterTitleEl.textContent = cur.title;
        cachedChapterBtns.forEach((b, i) => b.classList.toggle('active-pill', i === idx));
      }
      if (progressFill) {
        progressFill.style.width = `${((currentTime / totalDuration) * 100).toFixed(2)}%`;
      }

      const w = canvas.width;
      const h = canvas.height;
      const bg = ctx.createRadialGradient(w * 0.5, h * 0.45, 50, w * 0.5, h * 0.5, w * 0.8);
      bg.addColorStop(0, '#16161b');
      bg.addColorStop(1, '#070709');
      ctx.fillStyle = bg;
      ctx.fillRect(0, 0, w, h);

      if (cur?.loaded && cur.img) {
        drawCoverKenBurns(cur.img, w, h, localP, 1.0);
      }
      if (localP > 0.8 && nxt?.loaded && nxt.img) {
        drawCoverKenBurns(nxt.img, w, h, 0, (localP - 0.8) / 0.2);
      }

      const grad = ctx.createLinearGradient(0, 0, 0, h);
      grad.addColorStop(0, 'rgba(7,7,9,0.45)');
      grad.addColorStop(0.5, 'rgba(7,7,9,0.08)');
      grad.addColorStop(1, 'rgba(7,7,9,0.88)');
      ctx.fillStyle = grad;
      ctx.fillRect(0, 0, w, h);

      if (cur) {
        const popEase = prefersReducedMotion ? 1 : easeOutCubic(Math.min(1, localP * 3.5));
        const exitFade = localP > 0.85 ? 1 - (localP - 0.85) / 0.15 : 1;
        ctx.save();
        ctx.globalAlpha = popEase * exitFade;
        const cardW = 420;
        const cardH = 74;
        const cardX = 36;
        const cardY = h - 160 + (1 - popEase) * 20;

        ctx.fillStyle = 'rgba(16, 16, 20, 0.74)';
        ctx.strokeStyle = 'rgba(255, 255, 255, 0.22)';
        ctx.lineWidth = 1;
        drawRoundedRect(ctx, cardX, cardY, cardW, cardH, 16);
        ctx.fill();
        ctx.stroke();

        ctx.fillStyle = cur.accent || '#bae6fd';
        ctx.font = '500 11px monospace';
        ctx.fillText(cur.meta.toUpperCase(), cardX + 18, cardY + 28);

        ctx.fillStyle = '#f5f5f7';
        ctx.font = '600 18px Georgia, serif';
        ctx.fillText(cur.title, cardX + 18, cardY + 53);
        ctx.restore();
      }
    }

    function renderLoop(now) {
      if (!isPlaying || !isInViewport || document.hidden) {
        isLoopRunning = false;
        return;
      }
      const safeNow = typeof now === 'number' && !Number.isNaN(now) ? now : performance.now();
      const dt = Math.max(0, Math.min(0.05, (safeNow - lastTs) / 1000));
      lastTs = safeNow;
      currentTime = (currentTime + dt) % totalDuration;

      drawOnce();
      rafId = requestAnimationFrame(renderLoop);
    }

    if ('IntersectionObserver' in window) {
      const preloadObs = new IntersectionObserver((entries) => {
        if (entries.some((e) => e.isIntersecting)) {
          loadSlideImages();
          preloadObs.disconnect();
        }
      }, { rootMargin: '450px' });
      preloadObs.observe(section);

      const playObs = new IntersectionObserver((entries) => {
        isInViewport = entries.some((e) => e.isIntersecting);
        if (isInViewport) {
          loadSlideImages();
          drawOnce();
        }
        ensureRunning();
      }, { threshold: 0.05 });
      playObs.observe(section);
    } else {
      isInViewport = true;
      loadSlideImages();
      ensureRunning();
    }

    document.addEventListener('visibilitychange', ensureRunning);
    syncPlayUI();
    drawOnce();
  }

  // Collections & Dynamic WhatsApp Configurator
  function setupCollectionsAndBooking() {
    const serviceGroup = document.getElementById('service-pill-group');
    const cityGroup = document.getElementById('city-pill-group');
    const collectionGrid = document.getElementById('collections-grid');
    const waBtn = document.getElementById('direct-whatsapp-btn');
    const coupleInput = document.getElementById('form-couple-name');
    const dateInput = document.getElementById('form-date');
    const destInput = document.getElementById('form-destination');
    const selectedBadge = document.getElementById('selected-collection-label');

    const cityValues = new Set(['Goregaon', 'Panvel', 'Alibag', 'Mumbai / Destination']);

    function syncWhatsAppHref() {
      if (!waBtn) return;
      const nameVal = (coupleInput?.value || '').trim();
      const dateVal = (dateInput?.value || '').trim();
      const venueVal = (destInput?.value || '').trim() || selectedCity;

      const parts = [
        `Namaste Pramod Jadhav (Sai Chhaya Photography)!`,
        nameVal ? `Name: ${nameVal}.` : '',
        `Shoot: ${selectedService} (${selectedCollection}).`,
        `Location: ${venueVal}.`,
        dateVal ? `Event Date: ${dateVal}.` : '',
        `Please share availability and quote.`
      ].filter(Boolean);

      waBtn.href = `https://wa.me/${STUDIO_WHATSAPP}?text=${encodeURIComponent(parts.join(' '))}`;
    }

    collectionGrid?.addEventListener('click', (e) => {
      const card = e.target.closest('.collection-card[data-collection]');
      if (!card) return;
      playGlassChime(987, 0.22);
      collectionGrid.querySelectorAll('.collection-card').forEach((c) => c.classList.remove('border-sky-200/50', 'bg-white/[0.08]'));
      card.classList.add('border-sky-200/50', 'bg-white/[0.08]');

      selectedCollection = card.getAttribute('data-collection');
      const mappedService = card.getAttribute('data-service');
      if (mappedService && serviceGroup) {
        selectedService = mappedService;
        serviceGroup.querySelectorAll('.pill-tab').forEach((b) => {
          b.classList.toggle('active-pill', b.getAttribute('data-service') === mappedService);
        });
      }
      if (selectedBadge) selectedBadge.textContent = selectedCollection;
      syncWhatsAppHref();
      trackEvent('collection_select', { collection: selectedCollection });

      if (e.target.closest('.select-collection-btn') && window.SaiChhayaScroll) {
        window.SaiChhayaScroll.scrollTo('#book');
      }
    });

    serviceGroup?.addEventListener('click', (e) => {
      const btn = e.target.closest('.pill-tab[data-service]');
      if (!btn) return;
      playGlassChime(880, 0.18);
      serviceGroup.querySelectorAll('.pill-tab').forEach((b) => b.classList.remove('active-pill'));
      btn.classList.add('active-pill');
      selectedService = btn.getAttribute('data-service');
      syncWhatsAppHref();
    });

    cityGroup?.addEventListener('click', (e) => {
      const btn = e.target.closest('.pill-tab[data-city]');
      if (!btn) return;
      playGlassChime(987, 0.18);
      cityGroup.querySelectorAll('.pill-tab').forEach((b) => b.classList.remove('active-pill'));
      btn.classList.add('active-pill');
      selectedCity = btn.getAttribute('data-city');
      if (destInput && (!destInput.value.trim() || cityValues.has(destInput.value.trim()))) {
        destInput.value = selectedCity;
      }
      syncWhatsAppHref();
    });

    [coupleInput, dateInput, destInput].forEach((el) => {
      el?.addEventListener('input', syncWhatsAppHref);
      el?.addEventListener('change', syncWhatsAppHref);
    });

    syncWhatsAppHref();
  }

  // Strict Inquiry Validation & Honest Persistence (No Silent Failures)
  function setupInquiryForm() {
    const form = document.getElementById('vip-inquiry-form');
    const errorBox = document.getElementById('form-error-msg');
    const submitBtn = document.getElementById('form-submit-btn');
    const successModal = document.getElementById('inquiry-success-modal');

    if (!form) return;

    function showError(msg) {
      if (errorBox) {
        errorBox.textContent = msg;
        errorBox.classList.remove('hidden');
      }
    }

    function setLoading(loading) {
      if (!submitBtn) return;
      submitBtn.disabled = loading;
      const lbl = submitBtn.querySelector('.submit-label');
      if (lbl) lbl.textContent = loading ? 'Saving Inquiry...' : 'Book Shoot With Pramod Jadhav';
    }

    form.addEventListener('submit', async (e) => {
      e.preventDefault();
      if (errorBox) errorBox.classList.add('hidden');

      const coupleName = (document.getElementById('form-couple-name')?.value || '').trim();
      const phone = (document.getElementById('form-phone')?.value || '').trim();
      const weddingDate = (document.getElementById('form-date')?.value || '').trim();
      const destination = (document.getElementById('form-destination')?.value || '').trim();
      const story = (document.getElementById('form-story')?.value || '').trim();

      const phoneDigits = phone.replace(/\D/g, '');
      const today = new Date().toISOString().split('T')[0];

      if (coupleName.length < 2) {
        showError('Please enter your name or couple names (at least 2 characters).');
        trackEvent('form_submit_err', { reason: 'name' });
        return;
      }
      if (phoneDigits.length < 10) {
        showError('Please enter a valid 10-digit WhatsApp or contact number.');
        trackEvent('form_submit_err', { reason: 'phone' });
        return;
      }
      if (!weddingDate || weddingDate < today) {
        showError('Please select an upcoming event date.');
        trackEvent('form_submit_err', { reason: 'date' });
        return;
      }
      if (destination.length < 2) {
        showError('Please enter your event venue or city.');
        trackEvent('form_submit_err', { reason: 'destination' });
        return;
      }

      setLoading(true);
      const payload = {
        coupleName,
        phone,
        weddingDate,
        destination,
        shootType: selectedService,
        collectionTier: selectedCollection,
        story,
        packageEstimate: `${selectedCollection} • ${selectedService} • ${destination}`
      };

      let refId = '';
      let savedOnServer = false;
      try {
        if (isPuterHost) {
          const ready = await ensurePuterLoaded();
          if (ready && window.puter?.kv && window.puter?.auth?.isSignedIn?.()) {
            refId = 'SCP-' + Math.floor(100000 + Math.random() * 900000);
            await window.puter.kv.set(`inquiry:${refId}`, JSON.stringify({ ...payload, refCode: refId, createdAt: new Date().toISOString() }));
            savedOnServer = true;
          } else {
            refId = 'WA-' + Math.floor(100000 + Math.random() * 900000);
          }
        } else if (window.location.protocol.startsWith('http') && !isStaticHost) {
          const resp = await fetch('/api/inquire', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify(payload)
          });
          const ct = resp.headers.get('content-type') || '';
          if (ct.includes('application/json')) {
            const data = await resp.json().catch(() => null);
            if (resp.ok && data && data.ok && data.refCode) {
              refId = data.refCode;
              savedOnServer = true;
            } else if ((resp.status === 400 || resp.status === 422 || resp.status === 429) && data && typeof data.error === 'string') {
              throw new Error(data.error);
            } else {
              // Static host 404/405/501 JSON fallback -> proceed via WhatsApp concierge
              refId = 'WA-' + Math.floor(100000 + Math.random() * 900000);
            }
          } else {
            refId = 'WA-' + Math.floor(100000 + Math.random() * 900000);
          }
        } else {
          refId = 'WA-' + Math.floor(100000 + Math.random() * 900000);
        }
      } catch (err) {
        if (err && typeof err.message === 'string' && err.message && !err.message.includes('Failed to fetch') && !err.message.includes('[object')) {
          showError(err.message);
          trackEvent('form_submit_err', { reason: 'validation' });
          setLoading(false);
          return;
        }
        refId = 'WA-' + Math.floor(100000 + Math.random() * 900000);
      }

      playGlassChime(1174, 0.35);
      trackEvent('form_submit_ok', { refId, service: selectedService, savedOnServer });

      const headingEl = document.getElementById('success-modal-heading');
      const bodyEl = document.getElementById('success-modal-body');
      const refEl = document.getElementById('success-ref-code');
      const waConfirm = document.getElementById('success-whatsapp-link');
      const copyBtn = document.getElementById('copy-booking-btn');

      if (headingEl) {
        headingEl.textContent = savedOnServer ? 'Booking Inquiry Saved' : 'Ready to Send via WhatsApp';
      }
      if (bodyEl) {
        bodyEl.innerHTML = '';
        const span = document.createElement('span');
        span.className = 'font-semibold text-white';
        span.textContent = coupleName || 'Guest';
        if (savedOnServer) {
          bodyEl.append('Thank you, ', span, '. Pramod Jadhav’s studio desk has logged your date request. Tap below to also notify us on WhatsApp.');
        } else {
          bodyEl.append('Thank you, ', span, '. Your booking brief is prepared — tap WhatsApp below to send your dates directly to Pramod Jadhav.');
        }
      }
      if (refEl) refEl.textContent = refId;

      const msgLines = [
        `Namaste Pramod Jadhav (Sai Chhaya Photography)!`,
        `Ref: ${refId}`,
        `Name: ${coupleName}`,
        `Phone: ${phone}`,
        `Shoot: ${selectedService} (${selectedCollection})`,
        `Venue/City: ${destination}`,
        `Date: ${weddingDate}`,
        story ? `Notes: ${story}` : ''
      ].filter(Boolean);
      lastBookingSummary = msgLines.join('\n');

      if (waConfirm) {
        waConfirm.href = `https://wa.me/${STUDIO_WHATSAPP}?text=${encodeURIComponent(msgLines.join(' • '))}`;
      }
      if (copyBtn) {
        copyBtn.textContent = 'Copy Booking Brief';
        copyBtn.onclick = async () => {
          try {
            await navigator.clipboard.writeText(lastBookingSummary);
            copyBtn.textContent = 'Copied to Clipboard ✓';
          } catch {
            copyBtn.textContent = `Ref ${refId} Ready`;
          }
        };
      }

      if (!prefersReducedMotion && typeof confetti !== 'undefined') {
        confetti({
          particleCount: 60,
          spread: 60,
          origin: { y: 0.6 },
          colors: ['#bae6fd', '#e5c185', '#f5f5f7']
        });
      }

      lastFocusedTrigger = document.activeElement instanceof HTMLElement ? document.activeElement : null;
      if (successModal) {
        successModal.classList.remove('hidden');
        lockScroll();
        (waConfirm || document.getElementById('success-modal-close'))?.focus();
      }

      form.reset();
      setMinimumEventDate();
      setLoading(false);
    });
  }

  function setupOutboundTracking() {
    document.addEventListener('click', (e) => {
      const wa = e.target.closest('a[href*="wa.me"]');
      if (wa) trackEvent('whatsapp_click', { id: wa.id || 'link' });

      const tel = e.target.closest('a[href^="tel:"]');
      if (tel) trackEvent('tel_click', { href: tel.getAttribute('href') });

      const ig = e.target.closest('a[data-track="ig_post"]');
      if (ig) trackEvent('ig_outbound', { href: ig.getAttribute('href') });
    });
  }

  function setupSoundToggle() {
    const btn = document.getElementById('audio-toggle-btn');
    if (!btn) return;
    const iconMuted = btn.querySelector('.icon-muted');
    const iconActive = btn.querySelector('.icon-active');
    const label = btn.querySelector('.audio-text');

    btn.addEventListener('click', () => {
      isSoundEnabled = !isSoundEnabled;
      btn.setAttribute('aria-pressed', String(isSoundEnabled));
      iconMuted?.classList.toggle('hidden', isSoundEnabled);
      iconActive?.classList.toggle('hidden', !isSoundEnabled);
      if (label) label.textContent = isSoundEnabled ? 'Chimes: On' : 'Chimes: Off';
      if (isSoundEnabled) playGlassChime(987, 0.25);
    });
  }

  function setupMobileNav() {
    const toggleBtn = document.getElementById('mobile-menu-toggle');
    const drawer = document.getElementById('mobile-nav-drawer');
    if (!toggleBtn || !drawer) return;

    toggleBtn.addEventListener('click', () => {
      const open = !drawer.classList.contains('hidden');
      drawer.classList.toggle('hidden', open);
      toggleBtn.setAttribute('aria-expanded', String(!open));
    });

    drawer.querySelectorAll('a').forEach((a) => {
      a.addEventListener('click', () => {
        drawer.classList.add('hidden');
        toggleBtn.setAttribute('aria-expanded', 'false');
      });
    });
  }

  function setupLiveClock() {
    const clockEl = document.getElementById('live-mumbai-time');
    if (!clockEl) return;
    function tick() {
      const now = new Date();
      clockEl.textContent = now.toLocaleTimeString('en-US', {
        timeZone: 'Asia/Kolkata',
        hour: '2-digit',
        minute: '2-digit',
        second: '2-digit',
        hour12: true
      }) + ' IST';
    }
    tick();
    setInterval(tick, 1000);
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', initApp);
  } else {
    initApp();
  }
})();
