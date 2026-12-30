import gsap from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';
import { ACHIEVEMENTS, CREDENTIALS_REGISTER } from '../data/portfolioData.js';

/**
 * Section 7: Recognition — Left 30vh rolled count-up achievements (01 / 06)
 * Right self-drawing hairline register of 8 real credentials & reports (n / 8).
 */
export function initRecognition({ reducedMotion }) {
  const section = document.getElementById('recognition');
  const pin = section?.querySelector('.recognition-pin');
  const countLabel = document.getElementById('rec-count-label');
  const progressFill = document.getElementById('rec-progress-fill');
  const slotEl = document.getElementById('rec-metric-slot');
  const bigNumEl = document.getElementById('rec-big-num');
  const captionEl = document.getElementById('rec-caption');
  const subEl = document.getElementById('rec-sub');
  const regCountEl = document.getElementById('register-count');
  const regListEl = document.getElementById('register-list');

  if (!section || !pin || !regListEl) return null;

  regListEl.innerHTML = CREDENTIALS_REGISTER.map(
    (row, idx) => `
      <li class="register-row" data-reg-idx="${idx}">
        <span class="register-row__no mono">${row.no}</span>
        <span class="register-row__name">${row.name}</span>
        <span class="register-row__issuer mono">${row.issuer}</span>
        <span class="register-row__line" aria-hidden="true"></span>
      </li>
    `,
  ).join('');

  const rows = Array.from(regListEl.querySelectorAll('.register-row'));

  function formatAchievement(item, fraction = 1) {
    const val = item.target * fraction;
    const str = item.decimals > 0 ? val.toFixed(item.decimals) : String(Math.round(val));
    return `${item.prefix}${str}${item.suffix}`;
  }

  let curAch = -1;
  let curRegCount = -1;
  let countTween = null;

  function applyAchievement(idx, animate) {
    if (idx === curAch) return;
    curAch = idx;
    const item = ACHIEVEMENTS[idx];
    if (!item) return;

    if (countLabel) countLabel.textContent = `${item.id} / 0${ACHIEVEMENTS.length} · Achievements`;
    if (progressFill) progressFill.style.width = `${(((idx + 1) / ACHIEVEMENTS.length) * 100).toFixed(1)}%`;
    if (captionEl) captionEl.textContent = item.caption;
    if (subEl) subEl.textContent = item.sub;

    if (!animate || reducedMotion) {
      if (bigNumEl) bigNumEl.textContent = formatAchievement(item, 1);
      return;
    }

    if (countTween) countTween.kill();
    const proxy = { f: 0 };
    gsap.fromTo(slotEl, { y: 20, opacity: 0.35 }, { y: 0, opacity: 1, duration: 0.32, ease: 'power2.out' });
    countTween = gsap.to(proxy, {
      f: 1,
      duration: 0.55,
      ease: 'power2.out',
      onUpdate: () => {
        if (bigNumEl) bigNumEl.textContent = formatAchievement(item, proxy.f);
      },
    });
  }

  function applyRegisterCount(visibleCount) {
    if (visibleCount === curRegCount) return;
    curRegCount = visibleCount;
    if (regCountEl) regCountEl.textContent = `${visibleCount} / ${rows.length}`;

    rows.forEach((row, idx) => {
      const shown = idx < visibleCount;
      const isNewest = idx === visibleCount - 1;
      row.classList.toggle('is-visible', shown);
      row.classList.toggle('is-newest', isNewest);
      const line = row.querySelector('.register-row__line');
      if (line) {
        gsap.to(line, {
          scaleX: shown ? 1 : 0,
          duration: reducedMotion ? 0 : 0.35,
          ease: 'power2.out',
        });
      }
    });
  }

  if (reducedMotion) {
    applyAchievement(0, false);
    applyRegisterCount(rows.length);
    return null;
  }

  applyAchievement(0, false);
  applyRegisterCount(1);

  return ScrollTrigger.create({
    trigger: section,
    start: 'top top',
    end: '+=360%',
    pin: pin,
    scrub: 0.35,
    anticipatePin: 1,
    onUpdate: (self) => {
      const achIdx = Math.min(ACHIEVEMENTS.length - 1, Math.floor(self.progress * ACHIEVEMENTS.length * 0.999));
      const regCount = Math.min(rows.length, Math.max(1, Math.ceil(self.progress * rows.length)));
      applyAchievement(achIdx, true);
      applyRegisterCount(regCount);
    },
  });
}
