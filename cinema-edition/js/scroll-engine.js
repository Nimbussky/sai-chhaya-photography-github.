/**
 * Sai Chhaya Photography — Spatial Scroll Choreography & Mouse Physics
 * Drives Hero name scaling, mid-work 3D glass pop-ups, window parallax,
 * delegated 3D perspective tilt, and Lenis momentum scrolling.
 */

(function () {
  'use strict';

  let lenisInstance = null;
  let activeTiltEl = null;
  let liveVelocity = 0;
  const prefersReducedMotion = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;

  function initScrollEngine() {
    if (prefersReducedMotion) {
      document.querySelectorAll('.midwork-glass-popup').forEach((p) => p.classList.add('is-popped'));
      setupSmoothAnchorLinks();
      return;
    }

    if (typeof Lenis !== 'undefined') {
      lenisInstance = new Lenis({
        lerp: 0.072,
        orientation: 'vertical',
        smoothWheel: true,
        wheelMultiplier: 0.95,
        touchMultiplier: 1.75
      });

      lenisInstance.on('scroll', (e) => {
        liveVelocity = typeof e?.velocity === 'number' ? e.velocity : 0;
        if (typeof ScrollTrigger !== 'undefined') ScrollTrigger.update();
      });

      if (typeof gsap !== 'undefined' && typeof ScrollTrigger !== 'undefined') {
        gsap.ticker.add((time) => lenisInstance.raf(time * 1000));
        gsap.ticker.lagSmoothing(0);
      } else {
        function rafFallback(time) {
          lenisInstance.raf(time);
          requestAnimationFrame(rafFallback);
        }
        requestAnimationFrame(rafFallback);
      }
    }

    if (typeof gsap !== 'undefined' && typeof ScrollTrigger !== 'undefined') {
      gsap.registerPlugin(ScrollTrigger);
      setupHeroScrollScrub();
      setupScrollProgressBar();
      setupParallaxLayers();
      setupGlassSectionStaggers();
      refreshExhibitionAnimations();
    } else {
      // Fallback: ensure popups are visible if GSAP CDN is unavailable
      document.querySelectorAll('.midwork-glass-popup').forEach((p) => p.classList.add('is-popped'));
    }

    setupMousePhysics();
    setupSmoothAnchorLinks();
  }

  function setupHeroScrollScrub() {
    const title = document.querySelector('.hero-monolith-title');
    const stage = document.querySelector('.hero-floating-glass-stage');
    const heroSection = document.querySelector('#hero');
    const subRow = document.querySelector('.hero-meta-row');

    if (!title || !heroSection) return;

    const tl = gsap.timeline({
      scrollTrigger: {
        trigger: heroSection,
        start: 'top top',
        end: 'bottom top',
        scrub: 0.65
      }
    });

    tl.to(title, {
      scale: 0.72,
      y: -45,
      opacity: 0.25,
      ease: 'power2.inOut'
    }, 0);

    if (subRow) {
      tl.to(subRow, {
        y: -30,
        opacity: 0.15,
        ease: 'power1.out'
      }, 0);
    }

    if (stage) {
      tl.to(stage, {
        scale: 1.04,
        y: -24,
        ease: 'power1.out'
      }, 0);
    }
  }

  function setupScrollProgressBar() {
    const bar = document.querySelector('.global-scroll-progress');
    if (!bar) return;

    gsap.to(bar, {
      scaleX: 1,
      ease: 'none',
      scrollTrigger: {
        trigger: document.body,
        start: 'top top',
        end: 'bottom bottom',
        scrub: 0.2
      }
    });
  }

  function setupParallaxLayers() {
    const layers = document.querySelectorAll('[data-parallax-speed]');
    layers.forEach((el) => {
      const speed = parseFloat(el.getAttribute('data-parallax-speed')) || 0.08;
      gsap.to(el, {
        y: () => -(window.innerHeight * speed),
        ease: 'none',
        scrollTrigger: {
          trigger: el,
          start: 'top bottom',
          end: 'bottom top',
          scrub: true
        }
      });
    });
  }

  function setupGlassSectionStaggers() {
    const staggerGroups = [
      { container: '#destinations', cards: '#destinations [data-tilt-glass]' },
      { container: '#trust', cards: '#trust .apple-glass' },
      { container: '#collections-grid', cards: '#collections-grid .collection-card' }
    ];

    staggerGroups.forEach(({ container, cards }) => {
      const el = document.querySelector(container);
      const targets = document.querySelectorAll(cards);
      if (!el || !targets.length) return;

      gsap.fromTo(
        targets,
        { opacity: 0, y: 24, scale: 0.97 },
        {
          opacity: 1,
          y: 0,
          scale: 1,
          duration: 0.75,
          stagger: 0.1,
          ease: 'expo.out',
          clearProps: 'transform,opacity',
          scrollTrigger: {
            trigger: el,
            start: 'top 86%',
            once: true
          }
        }
      );
    });
  }

  let exhibitionObserver = null;
  let scrollPopHandler = null;

  function revealEnteredPopups() {
    const vh = window.innerHeight || 900;
    document.querySelectorAll('.exhibition-chapter').forEach((chapter) => {
      const popup = chapter.querySelector('.midwork-glass-popup');
      if (!popup || popup.classList.contains('is-popped')) return;
      if (chapter.getBoundingClientRect().top <= vh * 0.94) {
        popup.classList.add('is-popped');
      }
    });
  }

  function refreshExhibitionAnimations() {
    if (exhibitionObserver) {
      exhibitionObserver.disconnect();
      exhibitionObserver = null;
    }
    if (scrollPopHandler) {
      window.removeEventListener('scroll', scrollPopHandler);
      scrollPopHandler = null;
    }

    const chapters = document.querySelectorAll('.exhibition-chapter');

    // Reliable IntersectionObserver + scroll fallback ensures 100% pop-up trigger even on fast jumps
    if ('IntersectionObserver' in window) {
      exhibitionObserver = new IntersectionObserver(
        (entries) => {
          entries.forEach((entry) => {
            const popup = entry.target.querySelector('.midwork-glass-popup');
            if (!popup) return;
            if (entry.isIntersecting || entry.boundingClientRect.top <= window.innerHeight * 0.94) {
              popup.classList.add('is-popped');
            }
          });
        },
        { threshold: 0.02 }
      );
      chapters.forEach((ch) => exhibitionObserver.observe(ch));
      scrollPopHandler = () => revealEnteredPopups();
      window.addEventListener('scroll', scrollPopHandler, { passive: true });
      revealEnteredPopups();
    } else {
      chapters.forEach((ch) => ch.querySelector('.midwork-glass-popup')?.classList.add('is-popped'));
    }

    if (typeof gsap === 'undefined' || typeof ScrollTrigger === 'undefined') {
      return;
    }

    chapters.forEach((chapter) => {
      const mainFrame = chapter.querySelector('.main-work-frame');
      const popup = chapter.querySelector('.midwork-glass-popup');
      const storyCol = chapter.querySelector('.exhibition-story-col');

      if (mainFrame) {
        gsap.fromTo(
          mainFrame,
          { opacity: 0.45, scale: 0.95, y: 28 },
          {
            opacity: 1,
            scale: 1,
            y: 0,
            duration: 0.85,
            ease: 'expo.out',
            clearProps: 'transform,opacity',
            scrollTrigger: {
              trigger: chapter,
              start: 'top 88%',
              once: true
            }
          }
        );
      }

      if (storyCol) {
        gsap.fromTo(
          storyCol,
          { opacity: 0, y: 22 },
          {
            opacity: 1,
            y: 0,
            duration: 0.8,
            delay: 0.08,
            ease: 'expo.out',
            clearProps: 'transform,opacity',
            scrollTrigger: {
              trigger: chapter,
              start: 'top 86%',
              once: true
            }
          }
        );
      }

      if (popup) {
        const rect = chapter.getBoundingClientRect();
        if (rect.top < window.innerHeight * 0.9) {
          setTimeout(() => popup.classList.add('is-popped'), 60);
        }
      }
    });

    ScrollTrigger.refresh();
  }

  function resetTilt(el) {
    if (!el) return;
    el.style.transform = 'perspective(1200px) rotateX(0deg) rotateY(0deg) scale3d(1, 1, 1)';
    const sheen = el.querySelector('.glass-sheen');
    if (sheen) sheen.style.opacity = '0';
  }

  function setupMousePhysics() {
    document.addEventListener('mousemove', (e) => {
      const card = e.target.closest('[data-tilt-glass]');
      if (activeTiltEl && activeTiltEl !== card) {
        resetTilt(activeTiltEl);
      }
      activeTiltEl = card || null;
      if (!card) return;

      const rect = card.getBoundingClientRect();
      if (!rect.width || !rect.height) return;

      const x = e.clientX - rect.left;
      const y = e.clientY - rect.top;
      const rx = ((y - rect.height / 2) / (rect.height / 2)) * -5.5;
      const ry = ((x - rect.width / 2) / (rect.width / 2)) * 5.5;

      card.style.transform = `perspective(1200px) rotateX(${rx.toFixed(2)}deg) rotateY(${ry.toFixed(2)}deg) scale3d(1.01, 1.01, 1.01)`;

      const sheen = card.querySelector('.glass-sheen');
      if (sheen) {
        sheen.style.opacity = '1';
        sheen.style.background = `radial-gradient(circle 300px at ${x}px ${y}px, rgba(224, 242, 254, 0.28), rgba(186, 230, 253, 0.1) 42%, transparent 74%)`;
      }
    }, { passive: true });

    document.addEventListener('mouseleave', () => {
      if (activeTiltEl) {
        resetTilt(activeTiltEl);
        activeTiltEl = null;
      }
    });

    const cursor = document.querySelector('.custom-fluid-cursor');
    const dot = document.querySelector('.custom-fluid-cursor-dot');

    if (cursor && dot && window.innerWidth > 1024 && window.matchMedia('(pointer: fine)').matches) {
      let mx = window.innerWidth / 2;
      let my = window.innerHeight / 2;
      let cx = mx;
      let cy = my;

      window.addEventListener('mousemove', (e) => {
        mx = e.clientX;
        my = e.clientY;
        dot.style.transform = `translate3d(${mx}px, ${my}px, 0) translate(-50%, -50%)`;

        const overInteractive = e.target.closest('a, button, input, select, textarea, label, .main-work-frame, .midwork-glass-popup');
        cursor.classList.toggle('cursor-hover', Boolean(overInteractive));
      }, { passive: true });

      function tickCursor() {
        if (document.hidden) {
          requestAnimationFrame(tickCursor);
          return;
        }
        if (Math.abs(mx - cx) > 0.2 || Math.abs(my - cy) > 0.2) {
          cx += (mx - cx) * 0.16;
          cy += (my - cy) * 0.16;
          cursor.style.transform = `translate3d(${cx}px, ${cy}px, 0) translate(-50%, -50%)`;
        }
        requestAnimationFrame(tickCursor);
      }
      requestAnimationFrame(tickCursor);
    }
  }

  function setupSmoothAnchorLinks() {
    document.addEventListener('click', (e) => {
      const link = e.target.closest('a[href^="#"]');
      if (!link) return;
      const href = link.getAttribute('href');
      if (!href || href === '#') return;
      const targetEl = document.querySelector(href);
      if (!targetEl) return;

      e.preventDefault();
      window.SaiChhayaScroll.scrollTo(targetEl);
    });
  }

  window.SaiChhayaScroll = {
    getLenis: () => lenisInstance,
    getVelocity: () => liveVelocity,
    refreshExhibition: refreshExhibitionAnimations,
    pause: () => { if (lenisInstance) lenisInstance.stop(); },
    resume: () => { if (lenisInstance) lenisInstance.start(); },
    scrollTo: (target) => {
      const el = typeof target === 'string' ? document.querySelector(target) : target;
      if (!el) return;
      if (lenisInstance) {
        lenisInstance.start();
        lenisInstance.scrollTo(el, { offset: -74, duration: 1.1 });
      } else {
        el.scrollIntoView({ behavior: 'smooth', block: 'start' });
      }
    }
  };

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', initScrollEngine);
  } else {
    initScrollEngine();
  }
})();
