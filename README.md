# Sinchana S — UI/UX, Product Design & AI Portfolio

Single-file interactive portfolio (`index.html` with inline CSS and one inline ES module + `assets/` media), modeled on the **Sera Lab** visual/3D specification and tailored for **Impacto DigiFin Technologies Pvt. Ltd. (Bengaluru, 6 Months Onsite)**.

## Architecture
- **Live 3D Hero (`Three.js 0.187.0` + `Rapier 0.21.0`):**
  - Central 3D beveled portrait slab displaying Sinchana S's resume photo (`assets/sinchana-photo.jpg`), framed by a glossy crimson-glass rim (`triplanar micro-texture`, normal derivative perturbation, subsurface scatter shading), damped Rapier spring tether, and depth-tested **Vision HUD** tracking brackets (`FITLENS CV 01 / ORBIT`, `07 PTS`, `LIVE / TRACKING` / `IMPACT / TRACKING`).
  - Streaming & micro 3D optical prisms (`65` + `85`) with Rapier rigid-body collisions, `1000` plasma dust points, `1536×864` radial glow backdrop, `BokehPass`, `UnrealBloomPass`, Grade `ShaderPass`, mouse parallax, and 3-stage `240vh` scroll choreography (`centering` → `retreat` → `24px` white frame).
- **Editorial Showcase Sections:**
  - **About (`#about`):** 3-line reveal headline + 3-tile count-up grid with animated crimson scan hover overlays.
  - **Capabilities & Case Studies (`#tests`):** 7-tile orbiting arc + 15-card capability grid with masked preview toggle + interactive **FitLens** (Pose Guidance, original `YOLOv8n-seg` & MediaPipe 33-landmark screenshots, working HTML5 Manual Marking Canvas + original Front/Side reference screenshots, `1.264×` calibration fix), **NLP Keyword Extraction** (RAKE Method 2, TF-IDF `smart_split`, KeyBERT), **Medical Diagnosis KNN**, and **Impacto DigiFin FinTech UI, Brand & AI Motion Lab**.
  - **Role Fit & Printable CV (`#memberships`, `#faq`, `<dialog>`):** Two comparison cards (`Engineering Core` + crimson `Design & AI Creative`), native FAQ `<details>` accordion, and print-ready CV modal with Sinchana's portrait.

## Preview
Serve locally over HTTP (required for ES modules & import maps):

```powershell
python -m http.server 8123
```

Then open `http://localhost:8123` in Chrome, Edge, or Firefox.
# sinchanas4u-a11y.github.io
