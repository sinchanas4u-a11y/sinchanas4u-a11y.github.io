import gsap from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';
import { JOURNEY_MILESTONES } from '../data/portfolioData.js';

/**
 * Section 6: Journey — blazer-blue pinned dial from 2021 to 2027 with quarter ticks,
 * turning black hand, white arc fill, big serif year center, and crossfading milestones.
 */
export function initJourneyDial({ reducedMotion }) {
  const section = document.getElementById('journey');
  const pin = section?.querySelector('.journey-pin');
  const ticksGroup = document.getElementById('dial-ticks');
  const labelsGroup = document.getElementById('dial-labels');
  const arcEl = document.getElementById('dial-arc');
  const handEl = document.getElementById('dial-hand');
  const yearEl = document.getElementById('dial-year');
  const cardEl = document.getElementById('journey-milestone');
  const periodEl = document.getElementById('milestone-period');
  const titleEl = document.getElementById('milestone-title');
  const placeEl = document.getElementById('milestone-place');
  const lineEl = document.getElementById('milestone-line');

  if (!section || !pin || !ticksGroup || !labelsGroup || !arcEl || !handEl) return null;

  const START_YEAR = 2021;
  const END_YEAR = 2027;
  const YEARS = END_YEAR - START_YEAR; // 6 spans -> 24 quarter intervals
  const MIN_DEG = -150;
  const SPAN_DEG = 300;
  const R = 168;
  const CIRC = 2 * Math.PI * R;
  const SVG_NS = 'http://www.w3.org/2000/svg';

  // Align SVG stroke start to MIN_DEG from top (-90 - 150 = -240)
  arcEl.setAttribute('transform', 'rotate(-240 220 220)');
  arcEl.setAttribute('stroke-dasharray', CIRC.toFixed(2));
  arcEl.setAttribute('stroke-dashoffset', CIRC.toFixed(2));

  // Build year & quarter tick marks + year perimeter labels
  const totalTicks = YEARS * 4;
  for (let i = 0; i <= totalTicks; i++) {
    const frac = i / totalTicks;
    const deg = MIN_DEG + frac * SPAN_DEG;
    const rad = ((deg - 90) * Math.PI) / 180;
    const isMajor = i % 4 === 0;
    const rOut = R - 10;
    const rIn = isMajor ? R - 26 : R - 17;

    const line = document.createElementNS(SVG_NS, 'line');
    line.setAttribute('x1', (220 + Math.cos(rad) * rIn).toFixed(1));
    line.setAttribute('y1', (220 + Math.sin(rad) * rIn).toFixed(1));
    line.setAttribute('x2', (220 + Math.cos(rad) * rOut).toFixed(1));
    line.setAttribute('y2', (220 + Math.sin(rad) * rOut).toFixed(1));
    if (isMajor) line.classList.add('is-major');
    ticksGroup.appendChild(line);

    if (isMajor) {
      const yearNum = START_YEAR + i / 4;
      const lr = R + 24;
      const txt = document.createElementNS(SVG_NS, 'text');
      txt.setAttribute('x', (220 + Math.cos(rad) * lr).toFixed(1));
      txt.setAttribute('y', (220 + Math.sin(rad) * lr).toFixed(1));
      txt.textContent = String(yearNum);
      labelsGroup.appendChild(txt);
    }
  }

  let activeIdx = -1;

  function setMilestone(idx, animate) {
    if (idx === activeIdx) return;
    activeIdx = idx;
    const m = JOURNEY_MILESTONES[idx];
    if (!m) return;

    if (yearEl) yearEl.textContent = String(m.year);
    if (periodEl) periodEl.textContent = m.period;
    if (titleEl) titleEl.textContent = m.title;
    if (placeEl) placeEl.textContent = m.place;
    if (lineEl) lineEl.textContent = m.line;

    if (animate && !reducedMotion && cardEl) {
      gsap.fromTo(cardEl, { opacity: 0.35, y: 12 }, { opacity: 1, y: 0, duration: 0.28, ease: 'power2.out' });
    }
  }

  function applyDial(progress) {
    const deg = MIN_DEG + progress * SPAN_DEG;
    handEl.setAttribute('transform', `rotate(${deg.toFixed(2)} 220 220)`);
    const fillLen = CIRC * (SPAN_DEG / 360) * progress;
    arcEl.setAttribute('stroke-dashoffset', (CIRC - fillLen).toFixed(2));

    // Synchronize the center year and milestone cleanly with where the hand points on 2021..2027
    const exactYear = START_YEAR + progress * YEARS;
    let nearestIdx = 0;
    let minDiff = Infinity;
    for (let i = 0; i < JOURNEY_MILESTONES.length; i++) {
      const diff = Math.abs(JOURNEY_MILESTONES[i].year - exactYear);
      if (diff <= minDiff) {
        minDiff = diff;
        nearestIdx = i;
      }
    }
    setMilestone(nearestIdx, true);
  }

  if (reducedMotion) {
    applyDial(0.85);
    setMilestone(JOURNEY_MILESTONES.length - 2, false);
    return null;
  }

  setMilestone(0, false);
  applyDial(0);

  return ScrollTrigger.create({
    trigger: section,
    start: 'top top',
    end: '+=340%',
    pin: pin,
    scrub: 0.45,
    anticipatePin: 1,
    onUpdate: (self) => applyDial(self.progress),
  });
}
