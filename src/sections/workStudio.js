import { ScrollTrigger } from 'gsap/ScrollTrigger';
import { WORK_FILMS } from '../data/portfolioData.js';

/**
 * Section 3: Work, The Studio.
 * 8 work films along a curved 3D rotateY reel with floor reflections + native lightbox.
 */
export function initWorkStudio({ reducedMotion }) {
  const section = document.getElementById('work');
  const pin = section?.querySelector('.work-pin');
  const track = document.getElementById('work-reel-track');
  const counterEl = document.getElementById('work-counter');
  const kindEl = document.getElementById('work-kind');
  const titleEl = document.getElementById('work-title');
  const lineEl = document.getElementById('work-line');
  const openBtn = document.getElementById('work-fullscreen-btn');
  const dialog = document.getElementById('video-lightbox');
  const lbVideo = document.getElementById('lightbox-video');
  const lbKind = document.getElementById('lightbox-kind');
  const lbTitle = document.getElementById('lightbox-title');
  const lbLine = document.getElementById('lightbox-line');

  if (!section || !pin || !track) return null;

  const isMobile = window.matchMedia('(max-width: 767px)').matches;
  const total = WORK_FILMS.length;
  let activeIndex = 0;

  // Build 8 curved reel screens + floor reflections
  const cards = WORK_FILMS.map((film, i) => {
    const card = document.createElement('div');
    card.className = 'reel-card';
    card.dataset.index = String(i);
    card.innerHTML = `
      <div class="reel-screen">
        <video
          muted
          loop
          playsinline
          preload="none"
          poster="${film.poster}"
          data-src="${isMobile ? film.mobileSrc : film.src}"
          aria-label="${film.title}"
        ></video>
      </div>
      <div class="reel-reflection" aria-hidden="true">
        <img src="${film.poster}" alt="" loading="lazy" width="960" height="540">
      </div>
    `;
    card.addEventListener('click', () => {
      if (Math.abs(i - activeIndex) < 0.6) openLightbox(i);
    });
    track.appendChild(card);
    return {
      el: card,
      video: card.querySelector('video'),
      loaded: false,
    };
  });

  function updateMeta(idx) {
    const film = WORK_FILMS[idx];
    if (!film) return;
    if (counterEl) counterEl.textContent = `${film.id} / 0${total}`;
    if (kindEl) kindEl.textContent = film.kind;
    if (titleEl) titleEl.textContent = film.title;
    if (lineEl) lineEl.textContent = film.line;
  }

  function layoutReel(u, isOnScreen) {
    const vw = window.innerWidth;
    const spacing = Math.min(vw * (isMobile ? 0.86 : 0.52), 680);

    cards.forEach((item, i) => {
      const offset = i - u;
      const abs = Math.abs(offset);
      const x = offset * spacing;
      const z = -Math.pow(abs, 1.5) * (isMobile ? 160 : 210);
      const rotY = Math.max(-56, Math.min(56, offset * 34));
      const opacity = abs > 2.4 ? 0 : Math.max(0.18, 1 - abs * 0.42);
      const scale = Math.max(0.76, 1 - abs * 0.08);

      item.el.style.transform = `translate3d(calc(-50% + ${x}px), -50%, ${z}px) rotateY(${rotY}deg) scale(${scale})`;
      item.el.style.opacity = opacity.toFixed(3);
      item.el.style.zIndex = String(Math.round(50 - abs * 10));

      // Lazy-load and play only visible center screens when section is on screen
      const shouldPlay = !reducedMotion && isOnScreen && abs < 1.15;
      if (isOnScreen && abs < 2.1 && !item.loaded && item.video.dataset.src) {
        item.video.src = item.video.dataset.src;
        item.loaded = true;
      }
      if (shouldPlay) {
        if (item.video.paused) item.video.play().catch(() => {});
      } else if (!item.video.paused) {
        item.video.pause();
      }
    });

    const nearest = Math.max(0, Math.min(total - 1, Math.round(u)));
    if (nearest !== activeIndex) {
      activeIndex = nearest;
      updateMeta(activeIndex);
    }
  }

  function openLightbox(idx) {
    const film = WORK_FILMS[idx];
    if (!dialog || !film) return;
    if (lbKind) lbKind.textContent = film.kind;
    if (lbTitle) lbTitle.textContent = film.title;
    if (lbLine) lbLine.textContent = film.line;
    if (lbVideo) {
      lbVideo.poster = film.poster;
      lbVideo.src = film.src;
      lbVideo.currentTime = 0;
      lbVideo.play().catch(() => {});
    }
    if (!dialog.open) dialog.showModal();
  }

  openBtn?.addEventListener('click', () => openLightbox(activeIndex));

  dialog?.addEventListener('close', () => {
    lbVideo?.pause();
    lbVideo?.removeAttribute('src');
  });

  // Progressive enhancement fallback for browsers lacking <dialog closedby="any">
  if (dialog && !('closedBy' in HTMLDialogElement.prototype)) {
    let pressedOutside = false;
    const isOutside = (e) => {
      const r = dialog.getBoundingClientRect();
      return e.clientX < r.left || e.clientX > r.right || e.clientY < r.top || e.clientY > r.bottom;
    };
    dialog.addEventListener('pointerdown', (e) => { pressedOutside = isOutside(e); });
    dialog.addEventListener('pointerup', (e) => {
      if (pressedOutside && isOutside(e)) dialog.close();
    });
  }

  updateMeta(0);
  layoutReel(0, false);

  if (reducedMotion) {
    layoutReel(0, true);
    return null;
  }

  let onScreen = false;
  let currentU = 0;

  const st = ScrollTrigger.create({
    trigger: section,
    start: 'top top',
    end: '+=420%',
    pin: pin,
    scrub: 0.55,
    anticipatePin: 1,
    onToggle: (self) => {
      onScreen = self.isActive;
      layoutReel(currentU, onScreen);
    },
    onUpdate: (self) => {
      currentU = self.progress * (total - 1);
      layoutReel(currentU, onScreen);
    },
  });

  window.addEventListener('resize', () => layoutReel(currentU, onScreen));

  return st;
}
