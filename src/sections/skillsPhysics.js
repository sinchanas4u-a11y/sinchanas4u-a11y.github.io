import gsap from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';
import { SKILLS } from '../data/portfolioData.js';

/**
 * Section 5: Skills — 2D fixed-60Hz circle physics cluster (3 tones only: black, blazer blue, white).
 * Drops from above on entry, cursor pushes balls aside, pointer drag & throw, paused off-screen.
 */
export function initSkillsPhysics({ reducedMotion }) {
  const section = document.getElementById('skills');
  const arena = document.getElementById('skills-arena');
  const canvas = document.getElementById('skills-canvas');
  const a11yList = document.getElementById('skills-a11y-list');

  if (!section || !arena || !canvas) return;

  if (a11yList) {
    a11yList.innerHTML = SKILLS.map((s) => `<li>${s.name} (${s.group})</li>`).join('');
  }

  const ctx = canvas.getContext('2d');
  if (!ctx) return;

  const palette = {
    black: { fill: '#080d1a', hi: '#162447', stroke: 'rgba(61,120,255,0.45)', text: '#ffffff' },
    blue: { fill: '#1e5eff', hi: '#4d82ff', stroke: '#0f33a8', text: '#ffffff' },
    white: { fill: '#c8ff00', hi: '#e3ff7a', stroke: '#080d1a', text: '#080d1a' },
  };

  let W = 800;
  let H = 440;
  let dpr = Math.min(window.devicePixelRatio || 1, 2);
  let balls = [];
  let dropped = false;
  let onScreen = false;
  let rafId = 0;

  const pointer = { x: -9999, y: -9999, vx: 0, vy: 0, active: false, down: false, dragged: null, offX: 0, offY: 0 };

  function buildBalls(dropAbove) {
    const area = W * H;
    const n = SKILLS.length;
    // Target ~48% area fill across all n balls
    const targetAreaPerBall = (area * 0.48) / n;
    const baseR = Math.max(24, Math.min(62, Math.sqrt(targetAreaPerBall / Math.PI)));
    const cols = Math.max(4, Math.floor(W / (baseR * 2.15)));

    balls = SKILLS.map((sk, i) => {
      const lengthFactor = 0.88 + Math.min(0.28, sk.name.length * 0.024);
      const r = Math.max(24, Math.min(68, baseR * lengthFactor));
      const col = i % cols;
      const row = Math.floor(i / cols);
      const jitter = ((i * 73) % 29) - 14;
      const x = Math.max(r + 8, Math.min(W - r - 8, (col + 0.5) * (W / cols) + jitter));
      const y = dropAbove
        ? -r - row * (r * 2.1) - (i % 3) * 28
        : H - r - row * (r * 1.9) - 6;

      return {
        name: sk.name,
        tone: sk.tone,
        r,
        mass: r * r,
        x,
        y,
        vx: ((i % 5) - 2) * 18,
        vy: 0,
      };
    });
  }

  function resize() {
    const rect = arena.getBoundingClientRect();
    W = Math.max(300, Math.round(rect.width));
    H = Math.max(260, Math.round(rect.height));
    dpr = Math.min(window.devicePixelRatio || 1, 2);
    canvas.width = Math.round(W * dpr);
    canvas.height = Math.round(H * dpr);
    if (!balls.length) {
      buildBalls(!reducedMotion);
      if (reducedMotion) settleStatic();
      draw();
    } else {
      balls.forEach((b) => {
        b.x = Math.max(b.r + 2, Math.min(W - b.r - 2, b.x));
        b.y = Math.min(H - b.r - 2, b.y);
      });
      draw();
    }
  }

  function stepPhysics(dt) {
    const gravity = 1280;
    const bounce = 0.42;
    const airDamping = 0.996;
    const floorFric = 0.94;

    for (const b of balls) {
      if (pointer.dragged === b) {
        b.x = Math.max(b.r, Math.min(W - b.r, pointer.x + pointer.offX));
        b.y = Math.max(b.r, Math.min(H - b.r, pointer.y + pointer.offY));
        b.vx = pointer.vx * 0.65;
        b.vy = pointer.vy * 0.65;
        continue;
      }

      b.vy += gravity * dt;
      b.vx *= airDamping;
      b.vy *= airDamping;

      // Cursor proximity push when not dragging
      if (pointer.active && !pointer.dragged) {
        const dx = b.x - pointer.x;
        const dy = b.y - pointer.y;
        const dist = Math.hypot(dx, dy) || 1;
        const influence = b.r + 54;
        if (dist < influence) {
          const force = (1 - dist / influence) * 1850;
          b.vx += (dx / dist) * force * dt + pointer.vx * 0.14;
          b.vy += (dy / dist) * force * dt + pointer.vy * 0.14;
        }
      }

      b.x += b.vx * dt;
      b.y += b.vy * dt;
    }

    // 6-iteration circle-to-circle + wall resolution
    for (let iter = 0; iter < 6; iter++) {
      for (let i = 0; i < balls.length; i++) {
        const a = balls[i];
        for (let j = i + 1; j < balls.length; j++) {
          const b = balls[j];
          const dx = b.x - a.x;
          const dy = b.y - a.y;
          const minDist = a.r + b.r + 2;
          const d2 = dx * dx + dy * dy;
          if (d2 < minDist * minDist && d2 > 0.0001) {
            const d = Math.sqrt(d2);
            const nx = dx / d;
            const ny = dy / d;
            const overlap = minDist - d;
            const totalMass = a.mass + b.mass;
            const wA = pointer.dragged === a ? 0 : b.mass / totalMass;
            const wB = pointer.dragged === b ? 0 : a.mass / totalMass;

            a.x -= nx * overlap * wA;
            a.y -= ny * overlap * wA;
            b.x += nx * overlap * wB;
            b.y += ny * overlap * wB;

            // Impulse
            const rvx = b.vx - a.vx;
            const rvy = b.vy - a.vy;
            const velAlongNormal = rvx * nx + rvy * ny;
            if (velAlongNormal < 0) {
              const jImp = -(1 + bounce) * velAlongNormal / (1 / a.mass + 1 / b.mass);
              const ix = jImp * nx;
              const iy = jImp * ny;
              if (pointer.dragged !== a) {
                a.vx -= ix / a.mass;
                a.vy -= iy / a.mass;
              }
              if (pointer.dragged !== b) {
                b.vx += ix / b.mass;
                b.vy += iy / b.mass;
              }
            }
          }
        }

        // Walls & floor
        if (a.x < a.r + 2) {
          a.x = a.r + 2;
          a.vx = Math.abs(a.vx) * bounce;
        } else if (a.x > W - a.r - 2) {
          a.x = W - a.r - 2;
          a.vx = -Math.abs(a.vx) * bounce;
        }
        if (a.y > H - a.r - 2) {
          a.y = H - a.r - 2;
          if (Math.abs(a.vy) > 35) a.vy = -a.vy * bounce;
          else a.vy = 0;
          a.vx *= floorFric;
        } else if (dropped && a.y < a.r + 2 && a.vy < 0) {
          // Top boundary active after initial drop-in
          a.y = a.r + 2;
          a.vy = Math.abs(a.vy) * bounce;
        }
      }
    }

    if (!dropped && balls.every((b) => b.y > b.r)) {
      dropped = true;
    }
  }

  function settleStatic() {
    dropped = true;
    for (let k = 0; k < 220; k++) {
      stepPhysics(1 / 60);
    }
  }

  function draw() {
    ctx.save();
    ctx.scale(dpr, dpr);
    ctx.clearRect(0, 0, W, H);

    for (const b of balls) {
      const style = palette[b.tone] || palette.white;
      // Soft ground/specular gradient making every ball look glossy
      const grad = ctx.createRadialGradient(
        b.x - b.r * 0.3,
        b.y - b.r * 0.32,
        b.r * 0.1,
        b.x,
        b.y,
        b.r,
      );
      grad.addColorStop(0, style.hi);
      grad.addColorStop(1, style.fill);

      ctx.beginPath();
      ctx.arc(b.x, b.y, b.r, 0, Math.PI * 2);
      ctx.fillStyle = grad;
      ctx.fill();
      ctx.lineWidth = b.tone === 'white' ? 1.5 : 1;
      ctx.strokeStyle = style.stroke;
      ctx.stroke();

      // Specular rim highlight
      ctx.beginPath();
      ctx.arc(b.x - b.r * 0.25, b.y - b.r * 0.28, b.r * 0.55, -Math.PI * 0.85, -Math.PI * 0.2);
      ctx.strokeStyle = b.tone === 'white' ? 'rgba(255,255,255,0.55)' : 'rgba(200,255,0,0.32)';
      ctx.lineWidth = 1.4;
      ctx.stroke();

      // Label in Inter Tight 500
      const fontSize = Math.max(10, Math.min(14, b.r * 0.27));
      ctx.font = `500 ${fontSize}px "Inter Tight Variable", "Segoe UI", sans-serif`;
      ctx.fillStyle = style.text;
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText(b.name, b.x, b.y, b.r * 1.72);
    }

    ctx.restore();
  }

  let acc = 0;
  let lastT = performance.now();
  const FIXED_DT = 1 / 60;

  function loop(now) {
    if (!onScreen || document.hidden || reducedMotion) {
      rafId = 0;
      return;
    }
    const frameDt = Math.min((now - lastT) / 1000, 0.05);
    lastT = now;
    acc += frameDt;
    while (acc >= FIXED_DT) {
      stepPhysics(FIXED_DT);
      acc -= FIXED_DT;
    }
    pointer.vx *= 0.85;
    pointer.vy *= 0.85;
    draw();
    rafId = requestAnimationFrame(loop);
  }

  function startLoop() {
    if (reducedMotion) return;
    if (!rafId && onScreen) {
      lastT = performance.now();
      rafId = requestAnimationFrame(loop);
    }
  }

  function stopLoop() {
    if (rafId) {
      cancelAnimationFrame(rafId);
      rafId = 0;
    }
  }

  function localCoords(e) {
    const r = canvas.getBoundingClientRect();
    return { x: e.clientX - r.left, y: e.clientY - r.top };
  }

  canvas.addEventListener('pointerdown', (e) => {
    const p = localCoords(e);
    pointer.x = p.x;
    pointer.y = p.y;
    pointer.active = true;
    pointer.down = true;
    for (let i = balls.length - 1; i >= 0; i--) {
      const b = balls[i];
      if (Math.hypot(p.x - b.x, p.y - b.y) <= b.r) {
        pointer.dragged = b;
        pointer.offX = b.x - p.x;
        pointer.offY = b.y - p.y;
        canvas.setPointerCapture?.(e.pointerId);
        break;
      }
    }
  });

  canvas.addEventListener('pointermove', (e) => {
    const p = localCoords(e);
    pointer.vx = (p.x - pointer.x) * 35;
    pointer.vy = (p.y - pointer.y) * 35;
    pointer.x = p.x;
    pointer.y = p.y;
    pointer.active = true;
  });

  const endDrag = () => {
    pointer.down = false;
    pointer.dragged = null;
  };
  canvas.addEventListener('pointerup', endDrag);
  canvas.addEventListener('pointercancel', endDrag);
  canvas.addEventListener('pointerleave', () => {
    if (!pointer.down) pointer.active = false;
  });

  const io = new IntersectionObserver(
    (entries) => {
      onScreen = entries[0]?.isIntersecting || false;
      if (onScreen) startLoop();
      else stopLoop();
    },
    { threshold: 0.08 },
  );
  io.observe(section);

  document.addEventListener('visibilitychange', () => {
    if (document.hidden) stopLoop();
    else if (onScreen) startLoop();
  });

  window.addEventListener('resize', resize);
  resize();

  const pin = section.querySelector('.skills-pin');
  if (reducedMotion || !pin) return null;

  return ScrollTrigger.create({
    trigger: section,
    start: 'top top',
    end: '+=100%',
    pin: pin,
    anticipatePin: 1,
    onToggle: (self) => {
      if (self.isActive) {
        onScreen = true;
        startLoop();
      }
    },
  });
}
