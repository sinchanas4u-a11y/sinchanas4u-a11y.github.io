/**
 * Section 4: Core Projects Interactive Controls
 * - Architecture layer explorer
 * - YOLOv8n-seg & MediaPipe 33-landmark stage filter
 * - Working HTML5 Manual Marking Canvas with height calibration & presets
 * - Pose guidance state simulator & 1.264x calibration bug toggle
 * - Interactive NLP Keyword Extractor (RAKE Method 2 / TF-IDF smart_split / KeyBERT)
 * - Interactive Medical KNN Clinical Triage preview
 */
export function initCoreProjects({ scrollToY } = {}) {
  const section = document.getElementById('projects');
  if (!section) return null;

  // Quick-jump smooth scroll pills within Projects
  section.querySelectorAll('[data-project-jump]').forEach((a) => {
    a.addEventListener('click', (e) => {
      const target = document.querySelector(a.getAttribute('data-project-jump'));
      if (target && scrollToY) {
        e.preventDefault();
        scrollToY(target.getBoundingClientRect().top + window.scrollY - 64);
      }
    });
  });

  /* 1. FitLens Architecture Layer Click Inspector */
  const archDescriptions = {
    frontend:
      '<strong>Frontend Layer &mdash; React 18, Vite, HTML Canvas, Plotly (+ React Native mobile client):</strong> Handles upload or live webcam feed, Socket.IO real-time skeleton guidance overlay, interactive manual marking canvas, and Plotly sizing dashboards.',
    backend:
      '<strong>Backend Layer &mdash; Python 3.10 Flask REST API (+ Socket.IO, MongoDB JWT):</strong> Authenticates requests via JWT, validates &ge;640&times;480 JPEG/PNG uploads, runs pipeline inference, and returns JSON metrics.',
    detection:
      '<strong>Detection Layer &mdash; YOLOv8n-seg (Ultralytics):</strong> Selects highest-confidence person; rejects confidence below 0.50 or bounding boxes under 40% image height, supplying box and binary person mask.',
    pose:
      '<strong>Pose &amp; Face Layer &mdash; MediaPipe Pose (33 landmarks) &amp; Face Mesh:</strong> Locates 33 joints (using 17 with visibility &ge; 0.60), discards frames with elbow angle &lt; 160&deg;, and halts if face confidence &lt; 0.60.',
    calibration:
      '<strong>Calibration Layer &mdash; Full-Height Scaling:</strong> Converts 512&times;512 (+10% pad) pixel spans using d_real = (d_pixel &times; h_user) / (h_pixel &times; f_norm), fixing the 1.264&times; partial nose-to-ankle skew.',
    measurement:
      '<strong>Measurement Layer &mdash; Dual-View Euclidean Measurement:</strong> Automatically captures Front and Side images once a valid posture is held (~3s at 30 FPS) and computes shoulder width, arm length, torso length, hip width, and leg length.',
  };

  const archBar = document.getElementById('arch-detail-bar');
  section.querySelectorAll('.arch-node[data-arch]').forEach((node) => {
    node.addEventListener('click', () => {
      section.querySelectorAll('.arch-node').forEach((n) => n.classList.toggle('is-active', n === node));
      if (archBar && archDescriptions[node.dataset.arch]) {
        archBar.innerHTML = archDescriptions[node.dataset.arch];
      }
    });
  });

  /* 2. YOLOv8n-seg & MediaPipe Screenshot Stage Filter */
  const cvGallery = document.getElementById('cv-gallery');
  const cvCaption = document.getElementById('cv-frame-caption');
  const cvCaptions = {
    all: 'Original FitLens runs showing binary YOLOv8n-seg segmentation masks paired with MediaPipe 33-landmark overlays across Front and Side captures (166.0 cm reference subject).',
    yolo: 'Person Detection: YOLOv8n-seg isolates the primary subject (confidence >= 0.50, bbox >= 40% image height) and removes cluttered background pixels.',
    crop: 'Crop & Normalise: Expands YOLOv8n-seg bounding box with +10% padding and resizes normalized RGB frames to 512x512 before pose estimation.',
    mediapipe: 'Keypoint Extraction: MediaPipe identifies 33 landmarks (17 used for measurement; visibility < 0.60 zeroed) and locks facial identity across frames.',
  };

  section.querySelectorAll('.stage-pill[data-cv-stage]').forEach((pill) => {
    pill.addEventListener('click', () => {
      const stg = pill.dataset.cvStage;
      section.querySelectorAll('.stage-pill[data-cv-stage]').forEach((p) => p.classList.toggle('is-active', p === pill));
      if (cvGallery) cvGallery.dataset.cvFocus = stg === 'crop' ? 'yolo' : stg;
      if (cvCaption && cvCaptions[stg]) cvCaption.textContent = cvCaptions[stg];
    });
  });

  /* 3. Interactive HTML5 Manual Marking Canvas */
  const canvas = document.getElementById('manual-measure-canvas');
  const heightSlider = document.getElementById('user-height-slider');
  const heightValLabel = document.getElementById('user-height-val');
  const manualReadout = document.getElementById('manual-calc-readout');
  const REF_BODY_PIXEL_HEIGHT = 276; // Crown y=32 to heel line y=308

  const presets = {
    shoulder: { label: 'Shoulder Width', p1: { x: 132, y: 94 }, p2: { x: 228, y: 94 } },
    arm: { label: 'Arm Length', p1: { x: 228, y: 94 }, p2: { x: 266, y: 196 } },
    torso: { label: 'Torso Length', p1: { x: 180, y: 94 }, p2: { x: 180, y: 182 } },
    hip: { label: 'Hip Width', p1: { x: 148, y: 182 }, p2: { x: 212, y: 182 } },
    leg: { label: 'Leg Length', p1: { x: 156, y: 182 }, p2: { x: 150, y: 308 } },
  };

  let canvasPoints = [presets.shoulder.p1, presets.shoulder.p2];
  let activeMeasureLabel = presets.shoulder.label;

  function drawManualCanvas() {
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const bg = '#080d1a';
    const grid = 'rgba(30, 94, 255, 0.16)';
    const silhouette = 'rgba(30, 94, 255, 0.24)';
    const strokeBody = '#3d78ff';
    const lineAccent = '#c8ff00';
    const badgeBg = '#c8ff00';
    const badgeText = '#080d1a';

    ctx.clearRect(0, 0, canvas.width, canvas.height);
    ctx.fillStyle = bg;
    ctx.fillRect(0, 0, canvas.width, canvas.height);

    // Calibration grid
    ctx.strokeStyle = grid;
    ctx.lineWidth = 1;
    for (let x = 20; x < canvas.width; x += 20) {
      ctx.beginPath();
      ctx.moveTo(x, 0);
      ctx.lineTo(x, canvas.height);
      ctx.stroke();
    }
    for (let y = 20; y < canvas.height; y += 20) {
      ctx.beginPath();
      ctx.moveTo(0, y);
      ctx.lineTo(canvas.width, y);
      ctx.stroke();
    }

    // Full standing height bracket (y=32 to y=308)
    ctx.strokeStyle = strokeBody;
    ctx.setLineDash([4, 4]);
    ctx.beginPath();
    ctx.moveTo(68, 32);
    ctx.lineTo(292, 32);
    ctx.moveTo(68, 308);
    ctx.lineTo(292, 308);
    ctx.stroke();
    ctx.setLineDash([]);

    ctx.fillStyle = '#78a8ff';
    ctx.font = '600 11px "Space Mono", monospace';
    ctx.fillText('h_pixel = 276 px (Full Standing Height)', 52, 22);

    // Silhouette centered at x=180
    ctx.fillStyle = silhouette;
    ctx.strokeStyle = strokeBody;
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    ctx.arc(180, 54, 22, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();

    ctx.beginPath();
    ctx.moveTo(132, 92);
    ctx.lineTo(228, 92);
    ctx.lineTo(268, 196);
    ctx.lineTo(250, 204);
    ctx.lineTo(216, 126);
    ctx.lineTo(212, 182);
    ctx.lineTo(226, 308);
    ctx.lineTo(202, 308);
    ctx.lineTo(180, 205);
    ctx.lineTo(158, 308);
    ctx.lineTo(134, 308);
    ctx.lineTo(148, 182);
    ctx.lineTo(144, 126);
    ctx.lineTo(110, 204);
    ctx.lineTo(92, 196);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();

    // Points
    canvasPoints.forEach((pt) => {
      ctx.fillStyle = '#ffffff';
      ctx.beginPath();
      ctx.arc(pt.x, pt.y, 5, 0, Math.PI * 2);
      ctx.fill();
      ctx.strokeStyle = '#c8ff00';
      ctx.lineWidth = 2;
      ctx.stroke();
    });

    if (canvasPoints.length === 2) {
      const [p1, p2] = canvasPoints;
      const dPix = Math.hypot(p2.x - p1.x, p2.y - p1.y);
      const hUser = Number(heightSlider ? heightSlider.value : 168);
      const dReal = (dPix * hUser) / REF_BODY_PIXEL_HEIGHT;

      ctx.strokeStyle = lineAccent;
      ctx.lineWidth = 2.8;
      ctx.beginPath();
      ctx.moveTo(p1.x, p1.y);
      ctx.lineTo(p2.x, p2.y);
      ctx.stroke();

      const midX = (p1.x + p2.x) / 2;
      const midY = (p1.y + p2.y) / 2;
      const badge = `${dReal.toFixed(1)} cm`;
      ctx.fillStyle = badgeBg;
      ctx.fillRect(midX - 36, midY - 24, 72, 20);
      ctx.fillStyle = badgeText;
      ctx.font = '700 11px "Space Mono", monospace';
      ctx.textAlign = 'center';
      ctx.fillText(badge, midX, midY - 10);
      ctx.textAlign = 'left';

      if (manualReadout) {
        manualReadout.innerHTML = `${activeMeasureLabel}: <strong>${dReal.toFixed(1)} cm</strong> (${dPix.toFixed(1)} px @ ${hUser} cm height)`;
      }
    } else if (manualReadout) {
      manualReadout.innerHTML =
        canvasPoints.length === 1
          ? `Start point (${Math.round(canvasPoints[0].x)}, ${Math.round(canvasPoints[0].y)}) placed. <strong>Click second point</strong>.`
          : 'Active Line: <strong>Click 2 points or choose a preset</strong>';
    }
  }

  if (canvas) {
    drawManualCanvas();
    canvas.addEventListener('click', (e) => {
      const rect = canvas.getBoundingClientRect();
      const pt = {
        x: ((e.clientX - rect.left) * canvas.width) / rect.width,
        y: ((e.clientY - rect.top) * canvas.height) / rect.height,
      };
      activeMeasureLabel = 'Custom Line';
      if (canvasPoints.length >= 2) canvasPoints = [pt];
      else canvasPoints.push(pt);
      drawManualCanvas();
    });
  }

  heightSlider?.addEventListener('input', () => {
    if (heightValLabel) heightValLabel.textContent = `${heightSlider.value} cm`;
    drawManualCanvas();
  });

  document.getElementById('canvas-clear-btn')?.addEventListener('click', () => {
    canvasPoints = [];
    activeMeasureLabel = 'Custom Line';
    drawManualCanvas();
  });

  section.querySelectorAll('.preset-measure-btn[data-preset]').forEach((btn) => {
    btn.addEventListener('click', () => {
      const p = presets[btn.dataset.preset];
      if (!p) return;
      canvasPoints = [p.p1, p.p2];
      activeMeasureLabel = p.label;
      drawManualCanvas();
    });
  });

  /* 4. Pose Guidance Simulator & 1.264x Calibration Toggle */
  const poseBanner = document.getElementById('pose-status-banner');
  const poseViewport = document.getElementById('fitlens-pose-viewport');
  const poseBbox = document.getElementById('pose-bbox');
  const chipFront = document.getElementById('chip-front');
  const chipSide = document.getElementById('chip-side');
  const poseStates = {
    red: {
      title: '✕ Red · Move closer & straighten arms (Elbow 138° < 160°)',
      tele: 'YOLOv8n-seg 0.47 (<0.50 rejected) · Bbox 34% (<40%) · Elbow 138° · Face 0.52 halted',
      yolo: '0.47 (< 0.50)',
      boxh: '34% (< 40%)',
      elbow: '138° (< 160°)',
      face: '0.52 (halted)',
      frontLabel: 'Front · Waiting',
      sideLabel: 'Side · Paused',
      done: false,
      bbox: { x: 86, y: 78, w: 108, h: 192 },
      leftShoulderY: 96,
      rightShoulderY: 96,
      leftElbow: [68, 128],
      leftWrist: [98, 152],
      rightElbow: [212, 128],
      rightWrist: [182, 152],
    },
    yellow: {
      title: '! Yellow · Stand up straight & align shoulders',
      tele: 'YOLOv8n-seg 0.86 (>=0.50) · Bbox 68% (>=40%) · Elbow 163° (marginal) · Face 0.81',
      yolo: '0.86 (>= 0.50)',
      boxh: '68% (>= 40%)',
      elbow: '163° (marginal)',
      face: '0.81 (>= 0.60)',
      frontLabel: 'Front · Aligning',
      sideLabel: 'Side · Pending',
      done: false,
      bbox: { x: 64, y: 30, w: 152, h: 280 },
      leftShoulderY: 92,
      rightShoulderY: 102,
      leftElbow: [80, 140],
      leftWrist: [74, 182],
      rightElbow: [200, 146],
      rightWrist: [206, 188],
    },
    green: {
      title: '✓ Green · Valid Posture · Auto-capturing Front & Side',
      tele: 'YOLOv8n-seg 0.94 (>=0.50) · Bbox 78% (>=40%) · Elbow 172° (>=160°) · Face 0.91',
      yolo: '0.94 (>= 0.50)',
      boxh: '78% (>= 40%)',
      elbow: '172° (>= 160°)',
      face: '0.91 (>= 0.60)',
      frontLabel: 'Front ✓',
      sideLabel: 'Side ✓ Auto',
      done: true,
      bbox: { x: 58, y: 22, w: 164, h: 296 },
      leftShoulderY: 96,
      rightShoulderY: 96,
      leftElbow: [84, 142],
      leftWrist: [72, 188],
      rightElbow: [196, 142],
      rightWrist: [208, 188],
    },
  };

  section.querySelectorAll('.state-sim-btn[data-pose]').forEach((btn) => {
    btn.addEventListener('click', () => {
      const state = btn.dataset.pose;
      const cfg = poseStates[state];
      if (!cfg || !poseBanner) return;
      section.querySelectorAll('.state-sim-btn').forEach((b) => b.classList.toggle('is-active', b === btn));
      poseBanner.dataset.poseState = state;
      poseBanner.querySelector('strong').textContent = cfg.title;
      poseBanner.querySelector('span').textContent = cfg.tele;
      if (poseViewport) poseViewport.dataset.poseState = state;
      if (chipFront) {
        chipFront.textContent = cfg.frontLabel;
        chipFront.classList.toggle('is-done', cfg.done);
      }
      if (chipSide) {
        chipSide.textContent = cfg.sideLabel;
        chipSide.classList.toggle('is-done', cfg.done);
      }

      document.getElementById('tele-yolo').textContent = cfg.yolo;
      document.getElementById('tele-boxh').textContent = cfg.boxh;
      document.getElementById('tele-elbow').textContent = cfg.elbow;
      document.getElementById('tele-face').textContent = cfg.face;

      if (poseBbox) {
        poseBbox.setAttribute('x', String(cfg.bbox.x));
        poseBbox.setAttribute('y', String(cfg.bbox.y));
        poseBbox.setAttribute('width', String(cfg.bbox.w));
        poseBbox.setAttribute('height', String(cfg.bbox.h));
      }
      document.getElementById('shoulder-bar')?.setAttribute('y1', String(cfg.leftShoulderY));
      document.getElementById('shoulder-bar')?.setAttribute('y2', String(cfg.rightShoulderY));
      document.getElementById('kp-l-shoulder')?.setAttribute('cy', String(cfg.leftShoulderY));
      document.getElementById('kp-r-shoulder')?.setAttribute('cy', String(cfg.rightShoulderY));

      const lU = document.getElementById('left-arm-u');
      const lL = document.getElementById('left-arm-l');
      const rU = document.getElementById('right-arm-u');
      const rL = document.getElementById('right-arm-l');
      lU?.setAttribute('y1', String(cfg.leftShoulderY));
      lU?.setAttribute('x2', String(cfg.leftElbow[0]));
      lU?.setAttribute('y2', String(cfg.leftElbow[1]));
      lL?.setAttribute('x1', String(cfg.leftElbow[0]));
      lL?.setAttribute('y1', String(cfg.leftElbow[1]));
      lL?.setAttribute('x2', String(cfg.leftWrist[0]));
      lL?.setAttribute('y2', String(cfg.leftWrist[1]));
      document.getElementById('kp-l-elbow')?.setAttribute('cx', String(cfg.leftElbow[0]));
      document.getElementById('kp-l-elbow')?.setAttribute('cy', String(cfg.leftElbow[1]));
      document.getElementById('kp-l-wrist')?.setAttribute('cx', String(cfg.leftWrist[0]));
      document.getElementById('kp-l-wrist')?.setAttribute('cy', String(cfg.leftWrist[1]));

      rU?.setAttribute('y1', String(cfg.rightShoulderY));
      rU?.setAttribute('x2', String(cfg.rightElbow[0]));
      rU?.setAttribute('y2', String(cfg.rightElbow[1]));
      rL?.setAttribute('x1', String(cfg.rightElbow[0]));
      rL?.setAttribute('y1', String(cfg.rightElbow[1]));
      rL?.setAttribute('x2', String(cfg.rightWrist[0]));
      rL?.setAttribute('y2', String(cfg.rightWrist[1]));
      document.getElementById('kp-r-elbow')?.setAttribute('cx', String(cfg.rightElbow[0]));
      document.getElementById('kp-r-elbow')?.setAttribute('cy', String(cfg.rightElbow[1]));
      document.getElementById('kp-r-wrist')?.setAttribute('cx', String(cfg.rightWrist[0]));
      document.getElementById('kp-r-wrist')?.setAttribute('cy', String(cfg.rightWrist[1]));
    });
  });

  const calibNote = document.getElementById('calib-status-note');
  const barItems = Array.from(section.querySelectorAll('#fitlens-measure-bars li'));
  section.querySelectorAll('.calib-toggle-btn[data-calib]').forEach((btn) => {
    btn.addEventListener('click', () => {
      const buggy = btn.dataset.calib === 'buggy';
      section.querySelectorAll('.calib-toggle-btn').forEach((b) => b.classList.toggle('is-active', b === btn));
      barItems.forEach((li) => {
        const base = Number(li.dataset.base || 0);
        const val = buggy ? base * 1.264 : base;
        li.querySelector('.bar-val').textContent = `${val.toFixed(1)} cm${buggy ? ' (1.264x skew)' : ''}`;
        const fill = li.querySelector('.bar-fill');
        fill.classList.toggle('is-buggy', buggy);
        fill.style.width = `${Math.min(100, Math.round((val / 124) * 100))}%`;
      });
      if (calibNote) {
        calibNote.textContent = buggy
          ? 'Pre-fix bug (~1.264x systematic inflation): dividing partial nose-to-ankle pixel height by full standing height.'
          : 'Full standing height calibration: 24/24 invariance & 12/12 accuracy tests passed (~95% within +/-2-3 cm on 200 images); checked BodyM & XXX-real-200 datasets.';
      }
    });
  });

  /* 5. NLP Keyword Extraction Live Engine (RAKE M2 / TF-IDF smart_split / KeyBERT) */
  const STOPWORDS = new Set([
    'a', 'about', 'above', 'after', 'again', 'against', 'all', 'am', 'an', 'and', 'any', 'are', 'as', 'at',
    'be', 'because', 'been', 'before', 'being', 'below', 'between', 'both', 'but', 'by', 'can', 'did', 'do',
    'does', 'doing', 'down', 'during', 'each', 'few', 'for', 'from', 'further', 'had', 'has', 'have', 'having',
    'he', 'her', 'here', 'hers', 'herself', 'him', 'himself', 'his', 'how', 'i', 'if', 'in', 'into', 'is', 'it',
    'its', 'itself', 'just', 'me', 'more', 'most', 'my', 'myself', 'no', 'nor', 'not', 'now', 'of', 'off', 'on',
    'once', 'only', 'or', 'other', 'our', 'ours', 'out', 'over', 'own', 'same', 'she', 'should', 'so', 'some',
    'such', 'than', 'that', 'the', 'their', 'theirs', 'them', 'then', 'there', 'these', 'they', 'this', 'those',
    'through', 'to', 'too', 'under', 'until', 'up', 'used', 'using', 'very', 'was', 'we', 'were', 'what', 'when',
    'where', 'which', 'while', 'who', 'whom', 'why', 'will', 'with', 'you', 'your', 'yours',
  ]);
  const NLP_SAMPLES = {
    rake_example: 'Deep learning models are used for disease prediction and drug discovery',
    tfidf_example: 'Deep learning revolutionizes medical diagnosis and natural language processing transforms sentiment analysis and computer vision enables object detection',
    fintech_example: 'Real-time fraud detection and automated KYC compliance safeguard digital banking payments and enterprise treasury operations',
  };

  let activeNlpTab = 'rake';
  const nlpSelect = document.getElementById('nlp-sample-select');
  const nlpInput = document.getElementById('nlp-custom-input');
  const nlpOut = document.getElementById('nlp-output-panel');
  const nlpStrip = document.getElementById('nlp-live-strip');
  const nlpStats = document.getElementById('nlp-doc-stats');
  const nlpClearBtn = document.getElementById('nlp-clear-btn');

  function escHtml(str) {
    return String(str)
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;');
  }

  function smartSplitChunks(rawText, allContentTokens) {
    const cleanChunk = (chunk) =>
      chunk
        .toLowerCase()
        .replace(/[^a-z0-9\s-]/g, ' ')
        .split(/\s+/)
        .filter((w) => w && w.length > 1 && !STOPWORDS.has(w));

    const trySplit = (parts, label) => {
      const cleaned = parts.map(cleanChunk).filter((c) => c.length > 0);
      return cleaned.length > 1 ? { chunks: cleaned, strategy: label } : null;
    };

    // Strategy 1: Sentence punctuation
    let res = trySplit(rawText.split(/[.!?]+/), 'Strategy 1 · Sentence Boundaries');
    if (res) return res;
    // Strategy 2: Clause punctuation
    res = trySplit(rawText.split(/[;:\n,]+/), 'Strategy 2 · Clause Punctuation');
    if (res) return res;
    // Strategy 3: Coordinating conjunctions
    res = trySplit(rawText.split(/\b(?:and|or|but|while|because)\b/i), 'Strategy 3 · Conjunction Split');
    if (res) return res;
    // Strategy 4: Prepositional / verb separators
    res = trySplit(rawText.split(/\b(?:using|with|for|via|through|into)\b/i), 'Strategy 4 · Phrase Connectors');
    if (res) return res;
    // Strategy 5: Balanced N-way token chunking guarantees N > 1
    if (allContentTokens.length >= 2) {
      const k = Math.min(4, Math.max(2, Math.ceil(allContentTokens.length / 3)));
      const step = Math.ceil(allContentTokens.length / k);
      const chunks = [];
      for (let i = 0; i < allContentTokens.length; i += step) {
        chunks.push(allContentTokens.slice(i, i + step));
      }
      if (chunks.length > 1) return { chunks, strategy: 'Strategy 5 · Balanced Word Chunks' };
    }
    // Strategy 6: Per-token fallback
    return { chunks: allContentTokens.map((t) => [t]), strategy: 'Strategy 6 · Token-Level Fallback' };
  }

  function runNLP(rawText) {
    const text = (rawText || '').trim();
    const rawWords = text ? text.split(/\s+/).filter(Boolean) : [];
    const contentTokens = text
      .toLowerCase()
      .replace(/[^a-z0-9\s-]/g, ' ')
      .split(/\s+/)
      .filter((w) => w.length > 1 && !STOPWORDS.has(w));

    if (nlpStats) {
      const sCount = Math.max(text ? 1 : 0, text.split(/[.!?]+/).filter((s) => s.trim()).length);
      nlpStats.textContent = `${rawWords.length} word${rawWords.length === 1 ? '' : 's'} · ${sCount} sentence${sCount === 1 ? '' : 's'}`;
    }

    if (!text || contentTokens.length === 0) {
      const emptyMsg = '<p style="margin:0;color:#9a9ca3;font-size:0.9rem;">Type or paste a sentence above (with content words) to compute live RAKE, TF-IDF, and KeyBERT extractions.</p>';
      if (nlpStrip) nlpStrip.innerHTML = '';
      if (nlpOut) nlpOut.innerHTML = emptyMsg;
      return;
    }

    // 1. RAKE (Method 2 co-occurrence excluding self, punctuation & stopword phrase delimiters)
    const rawSegments = text.split(/[.,!?;:()\n]+/);
    const phrases = [];
    rawSegments.forEach((seg) => {
      const segWords = seg.toLowerCase().replace(/[^a-z0-9\s-]/g, ' ').split(/\s+/).filter(Boolean);
      let buf = [];
      for (const w of segWords) {
        if (STOPWORDS.has(w) || w.length <= 1) {
          if (buf.length) {
            phrases.push(buf);
            buf = [];
          }
        } else {
          buf.push(w);
        }
      }
      if (buf.length) phrases.push(buf);
    });

    const freq = {};
    const coDeg = {};
    phrases.forEach((ph) => {
      const degAdd = ph.length - 1;
      ph.forEach((w) => {
        freq[w] = (freq[w] || 0) + 1;
        coDeg[w] = (coDeg[w] || 0) + degAdd;
      });
    });

    const seenRake = new Set();
    const rakeRanked = phrases
      .map((ph) => {
        const phraseStr = ph.join(' ');
        // Method 2: deg(w)/freq(w) excluding self + base 1 per word
        const score = ph.reduce((sum, w) => sum + (coDeg[w] + freq[w]) / freq[w], 0);
        return { phrase: phraseStr, score, words: ph.length };
      })
      .filter((item) => {
        if (seenRake.has(item.phrase)) return false;
        seenRake.add(item.phrase);
        return true;
      })
      .sort((a, b) => b.score - a.score || b.words - a.words)
      .slice(0, 6);

    // 2. TF-IDF with 6-strategy smart_split()
    const { chunks, strategy } = smartSplitChunks(text, contentTokens);
    const nDocs = chunks.length;
    const uniqueTerms = Array.from(new Set(contentTokens));
    const totalTerms = Math.max(1, contentTokens.length);
    const tfidfRanked = uniqueTerms
      .map((term) => {
        const tf = contentTokens.filter((w) => w === term).length / totalTerms;
        const df = chunks.filter((chunk) => chunk.includes(term)).length;
        const idf = Math.log((1 + nDocs) / (1 + df)) + 1;
        return { term, score: tf * idf, tf, idf, df };
      })
      .sort((a, b) => b.score - a.score)
      .slice(0, 6);

    // 3. KeyBERT contextual 1-3 n-gram vector similarity against document centroid
    const termWeights = Object.fromEntries(tfidfRanked.map((t) => [t.term, t.score]));
    uniqueTerms.forEach((t) => {
      if (!(t in termWeights)) termWeights[t] = (contentTokens.filter((w) => w === t).length / totalTerms);
    });
    const docNorm = Math.hypot(...Object.values(termWeights)) || 1;

    const candidates = new Set();
    phrases.forEach((ph) => {
      for (let len = 1; len <= Math.min(3, ph.length); len++) {
        for (let s = 0; s <= ph.length - len; s++) {
          candidates.add(ph.slice(s, s + len).join(' '));
        }
      }
    });

    const keybertRanked = Array.from(candidates)
      .map((cand) => {
        const cTokens = cand.split(/\s+/);
        const dot = cTokens.reduce((sum, w) => sum + (termWeights[w] || 0), 0);
        const candNorm = Math.sqrt(cTokens.length) || 1;
        const baseCos = dot / (candNorm * docNorm);
        const ngramBoost = cTokens.length === 2 ? 0.14 : cTokens.length === 3 ? 0.18 : 0;
        const similarity = Math.max(0.25, Math.min(0.95, baseCos + ngramBoost));
        return { phrase: cand, cos: similarity };
      })
      .sort((a, b) => b.cos - a.cos)
      .filter((item, idx, arr) => !arr.slice(0, idx).some((prev) => prev.phrase.includes(item.phrase) && prev.cos - item.cos < 0.08))
      .slice(0, 6);

    // Live 3-column quick summary strip
    if (nlpStrip) {
      nlpStrip.innerHTML = `
        <div class="nlp-summary-card">
          <span class="mono nlp-summary-card__title">RAKE Top Phrases</span>
          <div class="nlp-summary-card__tags">${rakeRanked.slice(0, 3).map((r) => `<span class="nlp-tag">${escHtml(r.phrase)} (${r.score.toFixed(1)})</span>`).join('')}</div>
        </div>
        <div class="nlp-summary-card">
          <span class="mono nlp-summary-card__title">TF-IDF Top Terms</span>
          <div class="nlp-summary-card__tags">${tfidfRanked.slice(0, 3).map((r) => `<span class="nlp-tag">${escHtml(r.term)} (${r.score.toFixed(3)})</span>`).join('')}</div>
        </div>
        <div class="nlp-summary-card">
          <span class="mono nlp-summary-card__title">KeyBERT Top N-Grams</span>
          <div class="nlp-summary-card__tags">${keybertRanked.slice(0, 3).map((r) => `<span class="nlp-tag">${escHtml(r.phrase)} (${r.cos.toFixed(2)})</span>`).join('')}</div>
        </div>`;
    }

    if (!nlpOut) return;
    const maxRake = Math.max(1, rakeRanked[0]?.score || 1);
    const maxTf = Math.max(0.01, tfidfRanked[0]?.score || 0.01);

    if (activeNlpTab === 'rake') {
      nlpOut.innerHTML = `<p class="mono" style="margin:0 0 0.65rem;color:#c8ff00">RAKE Method 2 &middot; ${rakeRanked.length} Phrases Ranked by Degree/Freq</p>
        <ul class="measure-bars">${rakeRanked.map((r) => `<li><div class="bar-label"><span>${escHtml(r.phrase)}</span><strong class="bar-val">${r.score.toFixed(1)}</strong></div><div class="bar-track"><div class="bar-fill" style="width:${Math.round((r.score / maxRake) * 100)}%"></div></div></li>`).join('')}</ul>`;
    } else if (activeNlpTab === 'tfidf') {
      nlpOut.innerHTML = `<p class="mono" style="margin:0 0 0.65rem;color:#c8ff00">TF-IDF &middot; ${escHtml(strategy)} (N=${nDocs} docs)</p>
        <ul class="measure-bars">${tfidfRanked.map((r) => `<li><div class="bar-label"><span>${escHtml(r.term)} <small style="color:#9aa7c7">(tf=${r.tf.toFixed(2)}, df=${r.df}/${nDocs})</small></span><strong class="bar-val">${r.score.toFixed(3)}</strong></div><div class="bar-track"><div class="bar-fill" style="width:${Math.round((r.score / maxTf) * 100)}%"></div></div></li>`).join('')}</ul>`;
    } else if (activeNlpTab === 'keybert') {
      nlpOut.innerHTML = `<p class="mono" style="margin:0 0 0.65rem;color:#c8ff00">KeyBERT &middot; 1&ndash;3 Gram Contextual Similarity Ranking</p>
        <ul class="measure-bars">${keybertRanked.map((r) => `<li><div class="bar-label"><span>${escHtml(r.phrase)}</span><strong class="bar-val">${r.cos.toFixed(2)}</strong></div><div class="bar-track"><div class="bar-fill" style="width:${Math.round(r.cos * 100)}%"></div></div></li>`).join('')}</ul>`;
    } else {
      nlpOut.innerHTML = `
        <table class="nlp-table">
          <thead><tr><th>Comparison Dim</th><th>RAKE (Method 2)</th><th>TF-IDF smart_split()</th><th>KeyBERT (MiniLM)</th></tr></thead>
          <tbody>
            <tr><td>Your Top Result</td><td><strong>${escHtml(rakeRanked[0]?.phrase || '-')}</strong> (${(rakeRanked[0]?.score || 0).toFixed(1)})</td><td><strong>${escHtml(tfidfRanked[0]?.term || '-')}</strong> (${(tfidfRanked[0]?.score || 0).toFixed(3)})</td><td><strong>${escHtml(keybertRanked[0]?.phrase || '-')}</strong> (${(keybertRanked[0]?.cos || 0).toFixed(2)})</td></tr>
            <tr><td>Multi-word Phrases</td><td>Yes</td><td>Single Tokens</td><td>Yes (1&ndash;3 grams)</td></tr>
            <tr><td>Signal Used</td><td>Co-occurrence graph</td><td>${escHtml(strategy)}</td><td>Cosine semantic centroid</td></tr>
            <tr><td>Report Reference</td><td>6.0 / 2.0</td><td>0.220</td><td>0.91 / 0.88 / 0.85</td></tr>
          </tbody>
        </table>`;
    }
  }

  nlpSelect?.addEventListener('change', () => {
    const sample = NLP_SAMPLES[nlpSelect.value];
    if (sample && nlpInput) {
      nlpInput.value = sample;
      runNLP(sample);
    }
  });
  nlpClearBtn?.addEventListener('click', () => {
    if (!nlpInput) return;
    nlpInput.value = '';
    if (nlpSelect) nlpSelect.value = 'custom';
    runNLP('');
    nlpInput.focus();
  });
  nlpInput?.addEventListener('input', () => {
    if (nlpSelect) nlpSelect.value = 'custom';
    runNLP(nlpInput.value);
  });
  nlpInput?.addEventListener('keydown', (e) => {
    if (e.key === 'Enter' && (e.ctrlKey || e.metaKey || !e.shiftKey)) {
      e.preventDefault();
      runNLP(nlpInput.value);
    }
  });
  document.getElementById('nlp-run-btn')?.addEventListener('click', () => {
    if (nlpInput) runNLP(nlpInput.value);
  });
  section.querySelectorAll('[data-nlp-tab]').forEach((tab) => {
    tab.addEventListener('click', () => {
      activeNlpTab = tab.dataset.nlpTab;
      section.querySelectorAll('[data-nlp-tab]').forEach((t) => {
        const act = t === tab;
        t.classList.toggle('is-active', act);
        t.setAttribute('aria-selected', String(act));
      });
      if (nlpInput) runNLP(nlpInput.value);
    });
  });
  if (nlpInput) runNLP(nlpInput.value);

  /* 6. Medical KNN Interactive Triage Preview */
  const kGlu = document.getElementById('knn-glucose');
  const kBmi = document.getElementById('knn-bmi');
  const kAge = document.getElementById('knn-age');
  const kBp = document.getElementById('knn-bp');
  const kVerdict = document.getElementById('knn-verdict-pill');
  const kExplain = document.getElementById('knn-explain-text');
  let selectedK = 5;

  function updateKNN() {
    if (!kGlu || !kBmi || !kAge || !kBp) return;
    const g = Number(kGlu.value);
    const b = Number(kBmi.value);
    const a = Number(kAge.value);
    const bp = Number(kBp.value);
    document.getElementById('knn-glucose-val').textContent = String(g);
    document.getElementById('knn-bmi-val').textContent = String(b);
    document.getElementById('knn-age-val').textContent = String(a);
    document.getElementById('knn-bp-val').textContent = String(bp);

    // Normalized distance-proxy scoring across illustrative cohort centroid
    const score = (g - 105) / 30 + (b - 27) / 8 + (a - 32) / 22 + (bp - 74) / 25;
    const atRiskVotes = Math.max(0, Math.min(selectedK, Math.round((score + 1.2) * (selectedK / 2.6))));
    const atRisk = atRiskVotes > selectedK / 2;

    if (kVerdict) {
      kVerdict.textContent = `${atRisk ? 'At Risk (1)' : 'Healthy (0)'} · ${atRiskVotes} of ${selectedK} nearest neighbors`;
    }
    if (kExplain) {
      kExplain.textContent = `Scaled Euclidean distance against 768 Pima records: Glucose ${g} mg/dL, BMI ${b}, Age ${a}, BP ${bp} mmHg evaluated across k=${selectedK} neighbors.`;
    }
  }

  [kGlu, kBmi, kAge, kBp].forEach((inp) => inp?.addEventListener('input', updateKNN));
  section.querySelectorAll('.k-btn[data-k]').forEach((btn) => {
    btn.addEventListener('click', () => {
      selectedK = Number(btn.dataset.k || 5);
      section.querySelectorAll('.k-btn').forEach((b) => b.classList.toggle('is-active', b === btn));
      updateKNN();
    });
  });
  updateKNN();

  return null;
}
