import gsap from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';

/**
 * Section 2: Why Me, The Door -> About inside -> exit into Work.
 * Fully scrubbed pinned timeline across ~5 screens.
 */
export function initWhyDoor({ reducedMotion }) {
  const section = document.getElementById('why-door');
  const pin = section?.querySelector('.why-pin');
  const portal = document.getElementById('portal-shell');
  const doorFront = document.getElementById('door-front');
  const countersWrap = document.getElementById('door-counters');
  const leftLeaf = section?.querySelector('.door-leaf--left');
  const rightLeaf = section?.querySelector('.door-leaf--right');
  const watermark = section?.querySelector('.why-watermark');
  const aboutChamber = document.getElementById('about');
  if (!section || !pin || !portal || !aboutChamber) return null;

  const counterEls = Array.from(section.querySelectorAll('.door-counter__num'));
  const linePaths = Array.from(section.querySelectorAll('.counter-line path'));

  function formatCounter(el, progress) {
    const target = Number(el.dataset.target || 0);
    const decimals = Number(el.dataset.decimals || 0);
    const prefix = el.dataset.prefix || '';
    const suffix = el.dataset.suffix || '';
    const current = target * progress;
    const body = decimals > 0 ? current.toFixed(decimals) : String(Math.round(current));
    return `${prefix}${body}${suffix}`;
  }

  if (reducedMotion) {
    counterEls.forEach((el) => {
      el.textContent = formatCounter(el, 1);
    });
    gsap.set(aboutChamber, { opacity: 1 });
    return null;
  }

  // Prepare SVG connector lines & initial doorway states
  linePaths.forEach((p) => {
    const len = p.getTotalLength ? p.getTotalLength() : 140;
    gsap.set(p, { strokeDasharray: len, strokeDashoffset: len });
  });

  const isMobile = window.matchMedia('(max-width: 767px)').matches;
  const archW = isMobile ? 'min(76vw, 310px)' : 'min(34vw, 420px)';
  const archH = isMobile ? '54vh' : '68vh';

  gsap.set(portal, { width: '100vw', height: '100vh', borderRadius: '0px' });
  gsap.set(countersWrap, { opacity: 0 });
  gsap.set(aboutChamber, { opacity: 0, scale: 0.96 });
  gsap.set([leftLeaf, rightLeaf], { rotateY: 0, filter: 'brightness(1)' });

  const countProxy = { val: 0 };

  const tl = gsap.timeline({
    scrollTrigger: {
      trigger: section,
      start: 'top top',
      end: '+=500%',
      pin: pin,
      scrub: 0.65,
      anticipatePin: 1,
    },
  });

  // 1. Panel shrinks into central rounded ARCH
  tl.to(portal, {
    width: archW,
    height: archH,
    borderRadius: '999px 999px 0px 0px',
    duration: 1.4,
    ease: 'power2.inOut',
  }, 0)
    .to(watermark, { opacity: 1, scale: 1.04, duration: 1.2 }, 0.1)

  // 2. Four counters & drawn connector lines count up around arch
    .to(countersWrap, { opacity: 1, duration: 0.6 }, 1.1)
    .to(linePaths, { strokeDashoffset: 0, duration: 0.9, stagger: 0.08 }, 1.2)
    .to(countProxy, {
      val: 1,
      duration: 1.2,
      ease: 'power1.out',
      onUpdate: () => {
        counterEls.forEach((el) => {
          el.textContent = formatCounter(el, countProxy.val);
        });
      },
    }, 1.2)

  // 3. Door splits open in 3D & camera walks inside to ABOUT
    .to([doorFront, countersWrap], { opacity: 0, duration: 0.6 }, 2.6)
    .to(aboutChamber, { opacity: 1, scale: 1, duration: 1.0 }, 2.7)
    .to(leftLeaf, { rotateY: -104, filter: 'brightness(0.45)', duration: 1.4, ease: 'power2.inOut' }, 2.7)
    .to(rightLeaf, { rotateY: 104, filter: 'brightness(0.45)', duration: 1.4, ease: 'power2.inOut' }, 2.7)
    .to(portal, {
      width: '100vw',
      height: '100vh',
      borderRadius: '0px',
      duration: 1.5,
      ease: 'power2.inOut',
    }, 2.95)

  // 4. Pause briefly on full-screen About (~progress 0.64)
    .to({}, { duration: 1.2 }, 4.5)

  // 5. Exit: doorway narrows back into arch, leaves close, door fades into dark before Work rises
    .to(portal, {
      width: archW,
      height: archH,
      borderRadius: '999px 999px 0px 0px',
      duration: 1.1,
      ease: 'power2.inOut',
    }, 5.7)
    .to(leftLeaf, { rotateY: 0, filter: 'brightness(1)', duration: 1.0, ease: 'power2.inOut' }, 5.8)
    .to(rightLeaf, { rotateY: 0, filter: 'brightness(1)', duration: 1.0, ease: 'power2.inOut' }, 5.8)
    .to(aboutChamber, { opacity: 0, duration: 0.5 }, 6.1)
    .to(pin, { backgroundColor: '#05070d', duration: 0.8 }, 6.6)
    .to(portal, { opacity: 0, scale: 0.9, duration: 0.8 }, 6.6);

  return {
    getAboutScrollTarget() {
      const st = tl.scrollTrigger;
      if (!st) return section.offsetTop;
      // 0.64 of timeline lands cleanly when About chamber fills screen
      return st.start + (st.end - st.start) * 0.64;
    },
  };
}
