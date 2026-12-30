import './styles.css';
import Lenis from 'lenis';
import gsap from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';

import { initHeroRing } from './scene/heroRing.js';
import { initWhyDoor } from './sections/whyDoor.js';
import { initWorkStudio } from './sections/workStudio.js';
import { initCoreProjects } from './sections/coreProjects.js';
import { initSkillsPhysics } from './sections/skillsPhysics.js';
import { initJourneyDial } from './sections/journeyDial.js';
import { initRecognition } from './sections/recognition.js';

gsap.registerPlugin(ScrollTrigger);

const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

// 1. Lenis wired cleanly into GSAP ScrollTrigger + ticker
const lenis = new Lenis({
  smoothWheel: !reducedMotion,
  duration: 1.15,
  easing: (t) => Math.min(1, 1.001 - Math.pow(2, -10 * t)),
});

lenis.on('scroll', ScrollTrigger.update);
gsap.ticker.add((time) => {
  lenis.raf(time * 1000);
});
gsap.ticker.lagSmoothing(0);

function scrollToY(y) {
  if (reducedMotion) {
    window.scrollTo({ top: y, behavior: 'auto' });
    return;
  }
  lenis.scrollTo(y, { duration: 1.05 });
}

// 2. Hero three.js horizontal cylinder + load reveal
const heroSection = document.getElementById('hero');
const heroCanvas = document.getElementById('hero-ring-canvas');
const heroRing = initHeroRing({ canvas: heroCanvas, reducedMotion });

if (!reducedMotion && heroSection) {
  ScrollTrigger.create({
    trigger: heroSection,
    start: 'top bottom',
    end: 'bottom top',
    onEnter: () => heroRing.setPaused(false),
    onEnterBack: () => heroRing.setPaused(false),
    onLeave: () => heroRing.setPaused(true),
    onLeaveBack: () => heroRing.setPaused(true),
  });

  // Load entrance
  const heroTitleLines = heroSection.querySelectorAll('.hero-title .line-inner');
  const heroFadeEls = [
    heroSection.querySelector('.hero-greeting'),
    heroSection.querySelector('.pill-cta'),
    heroSection.querySelector('.hero-right'),
  ];
  gsap.fromTo(
    heroTitleLines,
    { yPercent: 110 },
    { yPercent: 0, duration: 0.9, stagger: 0.12, ease: 'power3.out', delay: 0.15 },
  );
  gsap.fromTo(
    heroFadeEls,
    { opacity: 0, y: 18 },
    { opacity: 1, y: 0, duration: 0.85, stagger: 0.1, ease: 'power2.out', delay: 0.35 },
  );
}

// 3. Initialize all pinned scroll sections
const whyCtrl = initWhyDoor({ reducedMotion });
const workSt = initWorkStudio({ reducedMotion });
const projectsSt = initCoreProjects({ scrollToY, reducedMotion });
const skillsSt = initSkillsPhysics({ reducedMotion });
const journeySt = initJourneyDial({ reducedMotion });
const recognitionSt = initRecognition({ reducedMotion });

// 4. Outgoing section scale .92 & darken as incoming SVG curve rises over it
if (!reducedMotion) {
  const sinkPairs = [
    { incoming: '#why-door', prevPin: '#hero .hero-stage' },
    { incoming: '#projects', prevPin: '#work .work-pin' },
    { incoming: '#skills', prevPin: '#projects .projects-wrap' },
    { incoming: '#journey', prevPin: '#skills .skills-pin' },
    { incoming: '#recognition', prevPin: '#journey .journey-pin' },
    { incoming: '#contact', prevPin: '#recognition .recognition-pin' },
  ];

  sinkPairs.forEach(({ incoming, prevPin }) => {
    const incomingEl = document.querySelector(incoming);
    const prevEl = document.querySelector(prevPin);
    if (!incomingEl || !prevEl) return;

    gsap.to(prevEl, {
      scale: 0.92,
      filter: 'brightness(0.55)',
      transformOrigin: prevPin.includes('projects-wrap') ? 'center bottom' : 'center center',
      ease: 'none',
      scrollTrigger: {
        trigger: incomingEl,
        start: 'top 100%',
        end: 'top 15%',
        scrub: true,
      },
    });
  });
}

// 5. Topbar contrast polarity + active link tracking + pinned target navigation
const topbar = document.getElementById('topbar');
const navLinks = Array.from(document.querySelectorAll('.topbar-nav a'));

function setTopbarTheme(theme) {
  if (!topbar) return;
  topbar.classList.toggle('is-on-light', theme === 'light');
  topbar.classList.toggle('is-on-blue', theme === 'blue');
}

document.querySelectorAll('section[data-bg-theme]').forEach((sec) => {
  ScrollTrigger.create({
    trigger: sec,
    start: 'top 72px',
    end: 'bottom 72px',
    onEnter: () => setTopbarTheme(sec.dataset.bgTheme),
    onEnterBack: () => setTopbarTheme(sec.dataset.bgTheme),
  });
});

// Track inside #why-door when light #about fills viewport so header turns dark-on-light
if (!reducedMotion && whyCtrl) {
  ScrollTrigger.create({
    trigger: '#why-door',
    start: 'top top',
    end: '+=500%',
    onUpdate: (self) => {
      if (self.progress >= 0.5 && self.progress <= 0.86) setTopbarTheme('light');
      else if (self.progress > 0.86) setTopbarTheme('dark');
      else setTopbarTheme('blue');
    },
  });
}

function resolveNavScrollY(targetSelector) {
  if (targetSelector === '#hero') return 0;
  if (targetSelector === '#about-anchor') {
    if (whyCtrl) return whyCtrl.getAboutScrollTarget();
    return document.getElementById('why-door')?.offsetTop || 0;
  }
  const map = {
    '#work': workSt,
    '#projects': projectsSt,
    '#skills': skillsSt,
    '#journey': journeySt,
    '#recognition': recognitionSt,
  };
  const st = map[targetSelector];
  if (st) return st.start + 4;
  const el = document.querySelector(targetSelector);
  return el ? el.getBoundingClientRect().top + window.scrollY : 0;
}

document.querySelectorAll('[data-nav-target]').forEach((link) => {
  link.addEventListener('click', (e) => {
    const target = link.getAttribute('data-nav-target');
    if (!target) return;
    e.preventDefault();
    scrollToY(resolveNavScrollY(target));
    navLinks.forEach((a) => a.classList.toggle('is-active', a.getAttribute('data-nav-target') === target));
  });
});

// Highlight active nav item subtly based on scroll position
const navTrackTargets = ['#about-anchor', '#work', '#projects', '#skills', '#journey', '#contact'];
window.addEventListener(
  'scroll',
  () => {
    const y = window.scrollY + window.innerHeight * 0.35;
    let activeSel = '';
    navTrackTargets.forEach((sel) => {
      const targetEl = sel === '#about-anchor' ? document.getElementById('why-door') : document.querySelector(sel);
      if (targetEl && y >= targetEl.offsetTop) activeSel = sel;
    });
    navLinks.forEach((a) => a.classList.toggle('is-active', a.getAttribute('data-nav-target') === activeSel));
  },
  { passive: true },
);

// 6. Contact: email copy-to-clipboard toast + live Bengaluru clock + Back to top
const copyBtn = document.getElementById('copy-email-btn');
const toast = document.getElementById('copy-toast');
let toastTimer = 0;

copyBtn?.addEventListener('click', async () => {
  try {
    await navigator.clipboard.writeText('sinchanas4u@gmail.com');
  } catch {
    // Fallback if clipboard API blocked in insecure context
    const ta = document.createElement('textarea');
    ta.value = 'sinchanas4u@gmail.com';
    document.body.appendChild(ta);
    ta.select();
    document.execCommand('copy');
    ta.remove();
  }
  if (toast) {
    toast.hidden = false;
    clearTimeout(toastTimer);
    toastTimer = window.setTimeout(() => {
      toast.hidden = true;
    }, 2600);
  }
});

const yearFooterEl = document.getElementById('footer-year');
const clockEl = document.getElementById('bengaluru-clock');
if (yearFooterEl) yearFooterEl.textContent = String(new Date().getFullYear());

function updateBengaluruTime() {
  if (!clockEl) return;
  const now = new Date();
  const formatted = new Intl.DateTimeFormat('en-IN', {
    timeZone: 'Asia/Kolkata',
    hour: '2-digit',
    minute: '2-digit',
    second: '2-digit',
    hour12: false,
  }).format(now);
  clockEl.textContent = `Bengaluru IST · ${formatted}`;
}
updateBengaluruTime();
window.setInterval(updateBengaluruTime, 1000);

document.getElementById('back-to-top-btn')?.addEventListener('click', () => scrollToY(0));

// Ensure clean ScrollTrigger measurement after fonts & initial images settle
window.addEventListener('load', () => ScrollTrigger.refresh());
