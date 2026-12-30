import * as THREE from 'three';
import { WORK_FILMS } from '../data/portfolioData.js';

/**
 * Builds curved video planes arranged on a horizontal cylinder inside Hero.
 * Camera sits inside the cylinder looking slightly across the back/side walls so
 * distant screens pass behind Sinchana's head and nearer ones curve toward edges.
 */
export function initHeroRing({ canvas, reducedMotion }) {
  if (!canvas) return { setPaused() {} };

  const isMobile = window.matchMedia('(max-width: 767px)').matches;
  const renderer = new THREE.WebGLRenderer({
    canvas,
    antialias: !isMobile,
    alpha: true,
    powerPreference: 'high-performance',
  });
  renderer.setClearColor(0x05070d, 1);
  renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, isMobile ? 1.35 : 1.75));

  const scene = new THREE.Scene();
  scene.fog = new THREE.FogExp2(0x05070d, 0.055);

  const camera = new THREE.PerspectiveCamera(48, 1, 0.1, 60);
  camera.position.set(0, 0.18, 0.3);
  camera.lookAt(0, 0.12, -8);

  const ringGroup = new THREE.Group();
  ringGroup.rotation.z = THREE.MathUtils.degToRad(-2.5);
  scene.add(ringGroup);

  const activeFilms = isMobile ? WORK_FILMS.slice(0, 5) : WORK_FILMS;
  const radius = isMobile ? 7.6 : 9.4;
  const screenW = isMobile ? 4.4 : 4.9;
  const screenH = screenW * (9 / 16);

  const texLoader = new THREE.TextureLoader();
  const videos = [];
  const meshes = [];

  // Reusable subtly bent screen geometry matching cylinder curvature
  function createCurvedScreenGeo(width, height, r) {
    const segsX = 18;
    const segsY = 4;
    const geo = new THREE.PlaneGeometry(width, height, segsX, segsY);
    const pos = geo.attributes.position;
    for (let i = 0; i < pos.count; i++) {
      const x = pos.getX(i);
      const theta = x / r;
      pos.setX(i, Math.sin(theta) * r);
      // Curve edges slightly back toward camera around the inside of the cylinder
      pos.setZ(i, -(Math.cos(theta) - 1) * r);
    }
    geo.computeVertexNormals();
    return geo;
  }

  const sharedGeo = createCurvedScreenGeo(screenW, screenH, radius);

  activeFilms.forEach((film, i) => {
    const angle = (i / activeFilms.length) * Math.PI * 2;
    const posterTex = texLoader.load(film.poster);
    posterTex.colorSpace = THREE.SRGBColorSpace;

    const mat = new THREE.MeshBasicMaterial({
      map: posterTex,
      side: THREE.DoubleSide,
      transparent: true,
      opacity: 0.42,
      color: new THREE.Color('#9ab8ff'),
    });

    const mesh = new THREE.Mesh(sharedGeo, mat);
    mesh.position.set(Math.sin(angle) * radius, (i % 2 === 0 ? 0.25 : -0.15), -Math.cos(angle) * radius);
    mesh.lookAt(0, mesh.position.y, 0);
    ringGroup.add(mesh);
    meshes.push(mesh);

    if (!reducedMotion) {
      const video = document.createElement('video');
      video.src = isMobile ? film.mobileSrc : film.src;
      video.muted = true;
      video.loop = true;
      video.playsInline = true;
      video.preload = 'metadata';
      video.playbackRate = 1.35;

      const onCanPlay = () => {
        const vTex = new THREE.VideoTexture(video);
        vTex.colorSpace = THREE.SRGBColorSpace;
        vTex.minFilter = THREE.LinearFilter;
        vTex.magFilter = THREE.LinearFilter;
        mat.map = vTex;
        mat.needsUpdate = true;
        posterTex.dispose();
        video.removeEventListener('canplay', onCanPlay);
      };
      video.addEventListener('canplay', onCanPlay);
      video.play().catch(() => {});
      videos.push(video);
    }
  });

  function resize() {
    const w = canvas.clientWidth || window.innerWidth;
    const h = canvas.clientHeight || window.innerHeight;
    renderer.setSize(w, h, false);
    camera.aspect = w / Math.max(h, 1);
    camera.updateProjectionMatrix();
  }
  resize();
  window.addEventListener('resize', resize);

  let rafId = 0;
  let paused = false;
  let lastTs = performance.now();

  function renderFrame() {
    renderer.render(scene, camera);
  }

  function tick(now) {
    if (paused) return;
    const dt = Math.min((now - lastTs) / 1000, 0.05);
    lastTs = now;
    if (!reducedMotion) {
      ringGroup.rotation.y += dt * 0.11;
    }
    renderFrame();
    rafId = requestAnimationFrame(tick);
  }

  if (reducedMotion) {
    renderFrame();
  } else {
    rafId = requestAnimationFrame(tick);
  }

  function setPaused(nextPaused) {
    if (paused === nextPaused) return;
    paused = nextPaused;
    if (paused) {
      cancelAnimationFrame(rafId);
      videos.forEach((v) => v.pause());
    } else if (!reducedMotion) {
      lastTs = performance.now();
      videos.forEach((v) => {
        v.playbackRate = 1.35;
        v.play().catch(() => {});
      });
      rafId = requestAnimationFrame(tick);
    }
  }

  document.addEventListener('visibilitychange', () => {
    setPaused(document.hidden);
  });

  return { setPaused };
}
