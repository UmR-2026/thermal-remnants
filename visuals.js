/**
 * THERMAL REMNANTS (余温纪) — Real-Time WebGL Shaders & Physical Simulations
 * 1. Cosmic Microwave Background -> Convection Ember Field (#cosmos-canvas)
 * 2. Chapter 01: Astronomical Silver-Gelatin Nebula & Optical Meniscus Lens (#starlight-canvas)
 * 3. Chapter 02: 273.15 K Phase Transition Crystal-to-Fluid Lattice (#phase-canvas)
 * 4. Chapter 03: 1,220 K Vitrified Tenmoku Glaze & 4,000-Yr Thumbprint Raking Light (#kiln-canvas)
 * 5. Chapter 04: Damped Harmonic Strings & Acoustic-to-Thermal Dissipation (#strings-canvas)
 * 6. Chapter 05: 37.0°C Frosted Optical Glass & Newton's Law of Cooling (#glass-canvas)
 */

(function () {
  const VERT_QUAD = `
    attribute vec2 a_pos;
    varying vec2 v_uv;
    void main() {
      v_uv = a_pos * 0.5 + 0.5;
      gl_Position = vec4(a_pos, 0.0, 1.0);
    }
  `;

  function createGLQuad(canvas, fragSource) {
    const gl =
      canvas.getContext('webgl', { antialias: false, alpha: false, preserveDrawingBuffer: false }) ||
      canvas.getContext('experimental-webgl');
    if (!gl) return null;

    function compile(type, src) {
      const s = gl.createShader(type);
      gl.shaderSource(s, src);
      gl.compileShader(s);
      if (!gl.getShaderParameter(s, gl.COMPILE_STATUS)) {
        console.warn('Shader compile error:', gl.getShaderInfoLog(s));
        gl.deleteShader(s);
        return null;
      }
      return s;
    }

    const vs = compile(gl.VERTEX_SHADER, VERT_QUAD);
    const fs = compile(gl.FRAGMENT_SHADER, fragSource);
    if (!vs || !fs) return null;

    const prog = gl.createProgram();
    gl.attachShader(prog, vs);
    gl.attachShader(prog, fs);
    gl.linkProgram(prog);
    if (!gl.getProgramParameter(prog, gl.LINK_STATUS)) {
      console.warn('Program link error:', gl.getProgramInfoLog(prog));
      return null;
    }

    const buf = gl.createBuffer();
    gl.bindBuffer(gl.ARRAY_BUFFER, buf);
    gl.bufferData(
      gl.ARRAY_BUFFER,
      new Float32Array([-1, -1, 1, -1, -1, 1, -1, 1, 1, -1, 1, 1]),
      gl.STATIC_DRAW
    );

    const loc = gl.getAttribLocation(prog, 'a_pos');
    gl.useProgram(prog);
    gl.enableVertexAttribArray(loc);
    gl.vertexAttribPointer(loc, 2, gl.FLOAT, false, 0, 0);

    return { gl, prog };
  }

  function resizeCanvas(canvas, maxDpr = 1.75) {
    const dpr = Math.min(window.devicePixelRatio || 1, maxDpr);
    const rect = canvas.getBoundingClientRect();
    const w = Math.max(1, Math.floor(rect.width * dpr));
    const h = Math.max(1, Math.floor(rect.height * dpr));
    if (canvas.width !== w || canvas.height !== h) {
      canvas.width = w;
      canvas.height = h;
      return true;
    }
    return false;
  }

  // Visibility tracker so off-screen shaders sleep cleanly and save GPU
  const visibilityMap = new Map();
  const io = new IntersectionObserver(
    (entries) => {
      entries.forEach((e) => visibilityMap.set(e.target, e.isIntersecting));
    },
    { rootMargin: '200px 0px' }
  );

  function observeVisibility(el) {
    if (!el) return;
    visibilityMap.set(el, true);
    io.observe(el);
  }

  function isVisible(el) {
    return visibilityMap.get(el) !== false;
  }

  /* =========================================================================
   * 1. GLOBAL BACKGROUND: 2.725 K CMB Radiation -> 310.15 K Warm Convection
   * ========================================================================= */
  function initCosmosShader(state) {
    const canvas = document.getElementById('cosmos-canvas');
    if (!canvas) return null;

    const frag = `
      precision highp float;
      varying vec2 v_uv;
      uniform vec2 u_res;
      uniform float u_time;
      uniform float u_warmth;
      uniform vec2 u_mouse;

      float hash(vec2 p) {
        return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453123);
      }

      float noise(vec2 p) {
        vec2 i = floor(p);
        vec2 f = fract(p);
        vec2 u = f * f * (3.0 - 2.0 * f);
        return mix(
          mix(hash(i + vec2(0.0, 0.0)), hash(i + vec2(1.0, 0.0)), u.x),
          mix(hash(i + vec2(0.0, 1.0)), hash(i + vec2(1.0, 1.0)), u.x),
          u.y
        );
      }

      float fbm(vec2 p) {
        float v = 0.0;
        float a = 0.5;
        mat2 rot = mat2(0.8, -0.6, 0.6, 0.8);
        for (int i = 0; i < 5; i++) {
          v += a * noise(p);
          p = rot * p * 2.02 + vec2(1.7, 9.2);
          a *= 0.5;
        }
        return v;
      }

      void main() {
        vec2 uv = v_uv;
        float aspect = u_res.x / max(u_res.y, 1.0);
        vec2 p = (uv - 0.5) * vec2(aspect, 1.0);
        vec2 m = (u_mouse - 0.5) * vec2(aspect, 1.0);

        float distM = length(p - m);
        vec2 pull = (p - m) * exp(-distM * 3.5) * 0.06;

        // Upward thermal drift accelerates gently with warmth
        vec2 drift = vec2(0.0, -u_time * (0.015 + u_warmth * 0.045));
        vec2 q = vec2(
          fbm(p * 2.2 + drift + pull),
          fbm(p * 2.2 + drift + vec2(5.2, 1.3))
        );
        float field = fbm(p * 2.6 + 1.4 * q - drift * 0.5);

        // Cold 2.725K obsidian & millimeter-wave slate
        vec3 coldBase = vec3(0.022, 0.026, 0.036);
        vec3 coldGlow = vec3(0.095, 0.135, 0.185) * smoothstep(0.38, 0.82, field);

        // Warm 310.15K kiln-umber & 37C amber breath
        vec3 warmBase = vec3(0.052, 0.035, 0.028);
        vec3 warmGlow = vec3(0.26, 0.135, 0.068) * smoothstep(0.34, 0.80, field);

        vec3 col = mix(coldBase + coldGlow, warmBase + warmGlow, smoothstep(0.0, 1.0, u_warmth));

        // Subtle pointer presence aura
        vec3 auraTint = mix(vec3(0.14, 0.20, 0.28), vec3(0.42, 0.23, 0.11), u_warmth);
        col += auraTint * exp(-distM * 4.2) * 0.12;

        gl_FragColor = vec4(col, 1.0);
      }
    `;

    const ctxObj = createGLQuad(canvas, frag);
    if (!ctxObj) return null;
    const { gl, prog } = ctxObj;
    const uRes = gl.getUniformLocation(prog, 'u_res');
    const uTime = gl.getUniformLocation(prog, 'u_time');
    const uWarmth = gl.getUniformLocation(prog, 'u_warmth');
    const uMouse = gl.getUniformLocation(prog, 'u_mouse');

    return function render(timeSec) {
      resizeCanvas(canvas, 1.25);
      gl.viewport(0, 0, canvas.width, canvas.height);
      gl.useProgram(prog);
      gl.uniform2f(uRes, canvas.width, canvas.height);
      gl.uniform1f(uTime, timeSec);
      gl.uniform1f(uWarmth, state.warmth);
      gl.uniform2f(uMouse, state.mouseX, 1.0 - state.mouseY);
      gl.drawArrays(gl.TRIANGLES, 0, 6);
    };
  }

  /* =========================================================================
   * 2. CHAPTER 01: Astronomical Silver-Gelatin Plate & Optical Meniscus Lens
   * ========================================================================= */
  function initStarlightPlate() {
    const canvas = document.getElementById('starlight-canvas');
    const loupe = document.getElementById('starlight-loupe');
    const coordEl = document.getElementById('starlight-coords');
    if (!canvas) return null;
    observeVisibility(canvas);

    let mx = 0.52;
    let my = 0.48;
    let targetMx = 0.52;
    let targetMy = 0.48;
    let hovering = false;

    const viewport = canvas.parentElement;
    viewport.addEventListener('pointermove', (e) => {
      const r = viewport.getBoundingClientRect();
      targetMx = (e.clientX - r.left) / r.width;
      targetMy = (e.clientY - r.top) / r.height;
      hovering = true;
      if (loupe) {
        loupe.style.left = `${targetMx * 100}%`;
        loupe.style.top = `${targetMy * 100}%`;
      }
      if (coordEl) {
        const raM = (32 + targetMx * 8).toFixed(2);
        const decM = (18 + (1 - targetMy) * 14).toFixed(1);
        coordEl.textContent = `RA 05h ${raM}m · DEC +22° ${decM}' · τ = 0.000 s`;
      }
    });
    viewport.addEventListener('pointerleave', () => {
      hovering = false;
    });

    const frag = `
      precision highp float;
      varying vec2 v_uv;
      uniform vec2 u_res;
      uniform float u_time;
      uniform vec2 u_lens;
      uniform float u_hover;

      float hash21(vec2 p) {
        p = fract(p * vec2(234.34, 435.345));
        p += dot(p, p + 34.23);
        return fract(p.x * p.y);
      }

      float noise(vec2 p) {
        vec2 i = floor(p);
        vec2 f = fract(p);
        vec2 u = f * f * (3.0 - 2.0 * f);
        return mix(
          mix(hash21(i), hash21(i + vec2(1.0, 0.0)), u.x),
          mix(hash21(i + vec2(0.0, 1.0)), hash21(i + vec2(1.0, 1.0)), u.x),
          u.y
        );
      }

      float fbm(vec2 p) {
        float s = 0.0;
        float a = 0.5;
        mat2 m = mat2(0.8, 0.6, -0.6, 0.8);
        for (int i = 0; i < 6; i++) {
          s += a * noise(p);
          p = m * p * 2.05;
          a *= 0.5;
        }
        return s;
      }

      float starLayer(vec2 uv, float scale, float seed) {
        vec2 gv = fract(uv * scale) - 0.5;
        vec2 id = floor(uv * scale);
        float n = hash21(id + seed);
        if (n < 0.78) return 0.0;
        vec2 offset = vec2(hash21(id + 1.3), hash21(id + 7.1)) - 0.5;
        vec2 d = gv - offset * 0.65;
        float r = length(d);
        float twinkle = 0.86 + 0.14 * sin(u_time * 1.8 + n * 40.0);
        float core = exp(-r * 32.0) * pow((n - 0.78) / 0.22, 1.6);
        // Subtle diffraction cross on brightest silver-halide stars
        float spikes = 0.0;
        if (n > 0.965) {
          spikes = (exp(-abs(d.x) * 80.0) * exp(-abs(d.y) * 10.0) +
                    exp(-abs(d.y) * 80.0) * exp(-abs(d.x) * 10.0)) * 0.45;
        }
        return (core + spikes) * twinkle;
      }

      vec3 sampleSky(vec2 uv) {
        float aspect = u_res.x / max(u_res.y, 1.0);
        vec2 p = (uv - 0.5) * vec2(aspect, 1.0);

        // Filamentary silver-gelatin nebula dust
        vec2 warp = vec2(fbm(p * 2.4 + 0.015 * u_time), fbm(p * 2.4 + vec2(3.4, 1.9)));
        float fil = fbm(p * 3.5 + warp * 1.85);
        float ridge = pow(1.0 - abs(fil * 2.0 - 1.0), 2.8);
        float cloud = smoothstep(0.28, 0.88, fil);

        vec3 voidCol = vec3(0.025, 0.028, 0.036);
        vec3 silverBlue = vec3(0.56, 0.66, 0.78);
        vec3 paleIvory = vec3(0.86, 0.84, 0.78);

        vec3 col = voidCol;
        col += silverBlue * cloud * 0.26;
        col += paleIvory * ridge * 0.24 * exp(-length(p) * 0.9);

        float stars = 0.0;
        stars += starLayer(p + 0.003 * u_time, 14.0, 11.0) * 1.35;
        stars += starLayer(p, 32.0, 37.0) * 0.85;
        stars += starLayer(p, 68.0, 91.0) * 0.42;

        col += mix(silverBlue, paleIvory, 0.65) * stars;

        // Observatory brass/emulsion reticle lines
        float reticle = smoothstep(0.0022, 0.0, abs(p.y)) + smoothstep(0.0022, 0.0, abs(p.x));
        float ring = smoothstep(0.0025, 0.0, abs(length(p) - 0.34));
        col += vec3(0.45, 0.52, 0.60) * (reticle * 0.06 + ring * 0.09);

        // Glass plate edge vignette
        col *= smoothstep(1.05, 0.28, length(p * 0.92));
        return col;
      }

      void main() {
        float aspect = u_res.x / max(u_res.y, 1.0);
        vec2 uv = v_uv;
        vec2 d = (uv - u_lens) * vec2(aspect, 1.0);
        float dist = length(d);
        float lensRadius = 0.19;

        vec3 col = sampleSky(uv);

        // Optical Meniscus Lens Refraction + Subtle Chromatic Dispersion
        if (dist < lensRadius * 1.25) {
          float mask = smoothstep(lensRadius, lensRadius * 0.82, dist) * (0.35 + 0.65 * u_hover);
          float bend = (1.0 - smoothstep(0.0, lensRadius, dist)) * 0.38;
          vec2 dir = uv - u_lens;
          vec3 refracted;
          refracted.r = sampleSky(u_lens + dir * (1.0 - bend * 0.94)).r;
          refracted.g = sampleSky(u_lens + dir * (1.0 - bend * 1.00)).g;
          refracted.b = sampleSky(u_lens + dir * (1.0 - bend * 1.06)).b;
          col = mix(col, refracted * 1.22, mask);
          // Subtle caustic rim
          float rim = exp(-abs(dist - lensRadius * 0.92) * 95.0) * (0.2 + 0.5 * u_hover);
          col += vec3(0.68, 0.78, 0.90) * rim;
        }

        gl_FragColor = vec4(col, 1.0);
      }
    `;

    const ctxObj = createGLQuad(canvas, frag);
    if (!ctxObj) return null;
    const { gl, prog } = ctxObj;
    const uRes = gl.getUniformLocation(prog, 'u_res');
    const uTime = gl.getUniformLocation(prog, 'u_time');
    const uLens = gl.getUniformLocation(prog, 'u_lens');
    const uHover = gl.getUniformLocation(prog, 'u_hover');
    let hoverVal = 0;

    return function render(timeSec) {
      if (!isVisible(canvas)) return;
      resizeCanvas(canvas, 1.75);
      mx += (targetMx - mx) * 0.12;
      my += (targetMy - my) * 0.12;
      hoverVal += ((hovering ? 1 : 0) - hoverVal) * 0.1;

      gl.viewport(0, 0, canvas.width, canvas.height);
      gl.useProgram(prog);
      gl.uniform2f(uRes, canvas.width, canvas.height);
      gl.uniform1f(uTime, timeSec);
      gl.uniform2f(uLens, mx, 1.0 - my);
      gl.uniform1f(uHover, hoverVal);
      gl.drawArrays(gl.TRIANGLES, 0, 6);
    };
  }

  /* =========================================================================
   * 3. CHAPTER 02: 273.15 K Phase Transition (Crystal Lattice -> Curl Fluid)
   * ========================================================================= */
  function initPhaseSimulation(state) {
    const canvas = document.getElementById('phase-canvas');
    const phaseReadout = document.getElementById('phase-readout');
    if (!canvas) return null;
    observeVisibility(canvas);
    const ctx = canvas.getContext('2d');

    const COLS = 17;
    const ROWS = 11;
    const nodes = [];
    for (let r = 0; r < ROWS; r++) {
      for (let c = 0; c < COLS; c++) {
        // Hexagonal lattice normalized coordinates [0.08..0.92]
        const offset = (r % 2) * 0.5;
        const hx = 0.08 + ((c + offset) / COLS) * 0.84;
        const hy = 0.11 + (r / (ROWS - 1)) * 0.78;
        nodes.push({
          hx,
          hy,
          x: hx,
          y: hy,
          vx: 0,
          vy: 0,
          melt: 0,
          seed: Math.random() * Math.PI * 2
        });
      }
    }

    let pointerX = -10;
    let pointerY = -10;
    let pointerActive = false;

    canvas.addEventListener('pointermove', (e) => {
      const r = canvas.getBoundingClientRect();
      pointerX = (e.clientX - r.left) / r.width;
      pointerY = (e.clientY - r.top) / r.height;
      pointerActive = true;
    });
    canvas.addEventListener('pointerleave', () => {
      pointerActive = false;
    });

    function curlFlow(x, y, t) {
      const eps = 0.01;
      const pot = (px, py) =>
        Math.sin(px * 5.2 + t * 0.7) * Math.cos(py * 4.6 - t * 0.5) +
        0.5 * Math.sin((px + py) * 8.0 + t * 0.9);
      const dPy = (pot(x, y + eps) - pot(x, y - eps)) / (2 * eps);
      const dPx = (pot(x + eps, y) - pot(x - eps, y)) / (2 * eps);
      return { vx: dPy * 0.0014, vy: -dPx * 0.0014 };
    }

    return function render(timeSec) {
      if (!isVisible(canvas)) return;
      resizeCanvas(canvas, 1.75);
      const w = canvas.width;
      const h = canvas.height;

      // Dark chiaroscuro background with subtle thermal diagonal gradient
      const grad = ctx.createLinearGradient(0, 0, w, h);
      grad.addColorStop(0, '#070a0f');
      grad.addColorStop(0.55, '#0b1017');
      grad.addColorStop(1, '#121316');
      ctx.fillStyle = grad;
      ctx.fillRect(0, 0, w, h);

      // Compute chapter-local melt factor from scroll + time wave + pointer heat
      const section = document.getElementById('chapter-02');
      let localProgress = 0.45;
      if (section) {
        const rect = section.getBoundingClientRect();
        const vh = window.innerHeight || 800;
        localProgress = Math.max(0, Math.min(1, (vh * 0.78 - rect.top) / (vh * 0.95)));
      }

      let meltedCount = 0;

      for (let i = 0; i < nodes.length; i++) {
        const n = nodes[i];
        // Diagonal phase front sweeping across the lattice
        const diag = n.hx * 0.62 + n.hy * 0.38;
        let targetMelt = Math.max(0, Math.min(1, (localProgress * 1.35 - diag + 0.15) * 2.2));

        if (pointerActive) {
          const dx = n.x - pointerX;
          const dy = n.y - pointerY;
          const d = Math.hypot(dx, dy);
          if (d < 0.24) {
            targetMelt = Math.max(targetMelt, 1 - d / 0.24);
          }
        }

        n.melt += (targetMelt - n.melt) * 0.07;
        if (n.melt > 0.5) meltedCount++;

        // Solid state: micro-thermal vibration around hexagonal lattice site
        const vibX = n.hx + Math.sin(timeSec * 2.6 + n.seed) * 0.0025;
        const vibY = n.hy + Math.cos(timeSec * 2.3 + n.seed * 1.3) * 0.0025;

        // Liquid state: smooth curl-noise advection with soft boundary wrap
        const flow = curlFlow(n.x, n.y, timeSec);
        n.vx = n.vx * 0.92 + flow.vx * n.melt;
        n.vy = n.vy * 0.92 + flow.vy * n.melt;

        const fluidX = n.x + n.vx;
        const fluidY = n.y + n.vy;

        // Blend lattice restoring force vs fluid motion
        const restore = (1 - n.melt) * 0.16 + 0.004;
        n.x = fluidX + (vibX - fluidX) * restore;
        n.y = fluidY + (vibY - fluidY) * restore;

        // Soft containment
        if (n.x < 0.04) n.vx += 0.0008;
        if (n.x > 0.96) n.vx -= 0.0008;
        if (n.y < 0.05) n.vy += 0.0008;
        if (n.y > 0.95) n.vy -= 0.0008;
      }

      // Draw crystalline hydrogen-bond network where molecules are still frozen
      ctx.lineWidth = Math.max(1, w * 0.0011);
      const maxDist = 0.095;
      for (let i = 0; i < nodes.length; i++) {
        const a = nodes[i];
        if (a.melt > 0.82) continue;
        // Check right and lower-row neighbors only for fast O(N) rendering
        const neighbors = [i + 1, i + COLS, i + COLS - 1, i + COLS + 1];
        for (let k = 0; k < neighbors.length; k++) {
          const j = neighbors[k];
          if (j < 0 || j >= nodes.length) continue;
          const b = nodes[j];
          const bondStrength = (1 - a.melt) * (1 - b.melt);
          if (bondStrength < 0.08) continue;
          const d = Math.hypot(a.x - b.x, a.y - b.y);
          if (d < maxDist) {
            const alpha = bondStrength * (1 - d / maxDist) * 0.45;
            ctx.strokeStyle = `rgba(168, 198, 226, ${alpha.toFixed(3)})`;
            ctx.beginPath();
            ctx.moveTo(a.x * w, a.y * h);
            ctx.lineTo(b.x * w, b.y * h);
            ctx.stroke();
          }
        }
      }

      // Draw molecules (crisp ice diamonds -> warm-rimmed liquid droplets)
      for (let i = 0; i < nodes.length; i++) {
        const n = nodes[i];
        const px = n.x * w;
        const py = n.y * h;
        const r = (1.9 + n.melt * 1.1) * (w / 720);

        const cr = Math.round(166 + n.melt * 58);
        const cg = Math.round(196 - n.melt * 20);
        const cb = Math.round(224 - n.melt * 72);
        const alpha = 0.55 + (1 - n.melt) * 0.35;

        ctx.fillStyle = `rgba(${cr}, ${cg}, ${cb}, ${alpha.toFixed(3)})`;
        ctx.beginPath();
        ctx.arc(px, py, Math.max(1.4, r), 0, Math.PI * 2);
        ctx.fill();
      }

      if (phaseReadout) {
        const pct = Math.round((meltedCount / nodes.length) * 100);
        phaseReadout.textContent = `273.15 K · 潜热解冻率 ${pct}% · ΔH_fus = 333.55 J/g`;
      }
    };
  }

  /* =========================================================================
   * 4. CHAPTER 03: 1,220 K Song Tenmoku Glaze & 4,000-Yr Thumbprint Relief
   * ========================================================================= */
  function initKilnPlate() {
    const canvas = document.getElementById('kiln-canvas');
    const lightReadout = document.getElementById('kiln-readout');
    if (!canvas) return null;
    observeVisibility(canvas);

    let lx = 0.25;
    let ly = 0.32;
    let targetLx = 0.25;
    let targetLy = 0.32;
    let userMoved = false;

    const viewport = canvas.parentElement;
    viewport.addEventListener('pointermove', (e) => {
      const r = viewport.getBoundingClientRect();
      targetLx = (e.clientX - r.left) / r.width;
      targetLy = (e.clientY - r.top) / r.height;
      userMoved = true;
      if (lightReadout) {
        const azimuth = Math.round(Math.atan2(0.5 - targetLy, targetLx - 0.5) * (180 / Math.PI));
        lightReadout.textContent = `侧光方位角 ${azimuth}° · 窑变玻化温度 1,220 K · 脊线深度 0.38 mm`;
      }
    });
    viewport.addEventListener('pointerleave', () => {
      userMoved = false;
    });

    const frag = `
      precision highp float;
      varying vec2 v_uv;
      uniform vec2 u_res;
      uniform float u_time;
      uniform vec2 u_light;

      float hash(vec2 p) {
        return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453);
      }

      float noise(vec2 p) {
        vec2 i = floor(p);
        vec2 f = fract(p);
        vec2 u = f * f * (3.0 - 2.0 * f);
        return mix(
          mix(hash(i), hash(i + vec2(1.0, 0.0)), u.x),
          mix(hash(i + vec2(0.0, 1.0)), hash(i + vec2(1.0, 1.0)), u.x),
          u.y
        );
      }

      float fbm(vec2 p) {
        float v = 0.0;
        float a = 0.5;
        for (int i = 0; i < 5; i++) {
          v += a * noise(p);
          p *= 2.04;
          a *= 0.5;
        }
        return v;
      }

      // Voronoi crackle network for ancient stoneware glaze crazing
      float glazeCrackle(vec2 p) {
        vec2 n = floor(p);
        vec2 f = fract(p);
        float md = 8.0;
        float md2 = 8.0;
        for (int j = -1; j <= 1; j++) {
          for (int i = -1; i <= 1; i++) {
            vec2 g = vec2(float(i), float(j));
            vec2 o = vec2(hash(n + g), hash(n + g + 17.3));
            vec2 r = g + o - f;
            float d = dot(r, r);
            if (d < md) {
              md2 = md;
              md = d;
            } else if (d < md2) {
              md2 = d;
            }
          }
        }
        return sqrt(md2) - sqrt(md);
      }

      // Heightfield of pottery wheel throwing rings + iron glaze + 4000-yr human thumbprint
      float surfaceHeight(vec2 p) {
        // Subtle potter's wheel throwing arcs
        vec2 wheelCenter = vec2(-0.85, -0.55);
        float wheelR = length(p - wheelCenter);
        float throwingRings = sin(wheelR * 68.0 + fbm(p * 4.0) * 2.2) * 0.08;

        // Mineral clay & Tenmoku iron-oxide micro-pits
        float mineral = fbm(p * 18.0) * 0.16 + noise(p * 75.0) * 0.04;

        // Subtle ancient glaze crazing lines
        float crackEdge = glazeCrackle(p * 5.2 + fbm(p * 2.0) * 0.35);
        float crack = -exp(-crackEdge * 42.0) * 0.18;

        // The unintended human potter's thumbprint near focal center
        vec2 tc = p - vec2(0.03, -0.01);
        float ca = cos(0.32);
        float sa = sin(0.32);
        vec2 tr = mat2(ca, -sa, sa, ca) * tc;
        // Elliptical thumb pad depression
        vec2 ell = tr / vec2(0.24, 0.33);
        float padDist = length(ell);
        float padMask = smoothstep(1.05, 0.22, padDist);
        float depression = -padMask * 0.36;

        // Authentic whorl/loop papillary dermal ridges inside the thumbprint
        vec2 core1 = tr - vec2(0.0, -0.055);
        vec2 core2 = tr - vec2(0.0, 0.065);
        float angle = atan(core1.y, core1.x) + atan(core2.y, core2.x) * 0.5;
        float radial = length(tr * vec2(1.25, 0.92));
        float warp = fbm(tr * 14.0) * 0.035;
        float ridgePhase = (radial + warp) * 235.0 + angle * 1.0;
        // Uneven hand pressure (stronger on right-upper edge where thumb pressed wet slip)
        float pressure = padMask * smoothstep(-0.28, 0.22, tr.x + tr.y * 0.5);
        float ridges = sin(ridgePhase) * 0.22 * pressure;

        return throwingRings + mineral + crack + depression + ridges;
      }

      void main() {
        float aspect = u_res.x / max(u_res.y, 1.0);
        vec2 p = (v_uv - 0.5) * vec2(aspect, 1.0);

        // Compute surface normal from heightfield finite differences
        float eps = 0.0022;
        float hC = surfaceHeight(p);
        float hX = surfaceHeight(p + vec2(eps, 0.0));
        float hY = surfaceHeight(p + vec2(0.0, eps));
        vec3 normal = normalize(vec3((hC - hX) / eps * 0.032, (hC - hY) / eps * 0.032, 1.0));

        // Low-angle raking candlelight in 3D
        vec2 lp = (u_light - 0.5) * vec2(aspect, 1.0);
        vec3 lightPos = vec3(lp * 1.35, 0.26); // Low Z creates dramatic grazing museum shadows
        vec3 fragPos = vec3(p, 0.0);
        vec3 L = normalize(lightPos - fragPos);
        vec3 V = vec3(0.0, 0.0, 1.0);
        vec3 H = normalize(L + V);

        float distL = length(lightPos - fragPos);
        float atten = 1.0 / (0.45 + distL * distL * 1.35);

        float diff = max(dot(normal, L), 0.0);
        float spec = pow(max(dot(normal, H), 0.0), 46.0);
        float rimSpec = pow(max(dot(normal, H), 0.0), 12.0);

        // Iron-spot Tenmoku mineral albedo variations (deep obsidian-iron + russet hare's-fur flecks)
        float ironSpot = smoothstep(0.54, 0.78, fbm(p * 22.0 + 4.1));
        vec3 darkGlaze = vec3(0.045, 0.036, 0.032);
        vec3 russetIron = vec3(0.22, 0.115, 0.062);
        vec3 albedo = mix(darkGlaze, russetIron, ironSpot * 0.75);

        // Subtle golden-amber accumulation in crazing cracks
        float crackGlow = glazeCrackle(p * 5.2 + fbm(p * 2.0) * 0.35);
        float kintsugiHint = exp(-crackGlow * 55.0);
        albedo += vec3(0.32, 0.19, 0.08) * kintsugiHint * 0.35;

        vec3 candleColor = vec3(1.0, 0.73, 0.44);
        vec3 ambient = albedo * vec3(0.22, 0.20, 0.22);
        vec3 lit = albedo * candleColor * diff * 2.6 * atten;
        vec3 specular = candleColor * (spec * 0.52 + rimSpec * 0.14) * atten;

        vec3 col = ambient + lit + specular;
        col *= smoothstep(1.18, 0.25, length(p * 0.88));
        // Gentle filmic tone curve
        col = col / (col + vec3(0.75));
        col = pow(col, vec3(0.92));

        gl_FragColor = vec4(col, 1.0);
      }
    `;

    const ctxObj = createGLQuad(canvas, frag);
    if (!ctxObj) return null;
    const { gl, prog } = ctxObj;
    const uRes = gl.getUniformLocation(prog, 'u_res');
    const uTime = gl.getUniformLocation(prog, 'u_time');
    const uLight = gl.getUniformLocation(prog, 'u_light');

    return function render(timeSec) {
      if (!isVisible(canvas)) return;
      resizeCanvas(canvas, 1.75);
      if (!userMoved) {
        // Slow grazing candle orbit so raking relief breathes on its own
        targetLx = 0.5 + Math.cos(timeSec * 0.38) * 0.38;
        targetLy = 0.5 + Math.sin(timeSec * 0.29) * 0.32;
      }
      lx += (targetLx - lx) * 0.08;
      ly += (targetLy - ly) * 0.08;

      gl.viewport(0, 0, canvas.width, canvas.height);
      gl.useProgram(prog);
      gl.uniform2f(uRes, canvas.width, canvas.height);
      gl.uniform1f(uTime, timeSec);
      gl.uniform2f(uLight, lx, 1.0 - ly);
      gl.drawArrays(gl.TRIANGLES, 0, 6);
    };
  }

  /* =========================================================================
   * 5. CHAPTER 04: 7 Harmonic Strings & Acoustic-to-Thermal Energy Conservation
   * ========================================================================= */
  function initStringsStage() {
    const canvas = document.getElementById('strings-canvas');
    const energyEl = document.getElementById('acoustic-thermal-readout');
    if (!canvas) return null;
    observeVisibility(canvas);
    const ctx = canvas.getContext('2d');

    const NUM_STRINGS = 7;
    const noteNames = ['D3 · 146.8 Hz', 'E3 · 164.8 Hz', 'F#3 · 185.0 Hz', 'G#3 · 207.7 Hz', 'A3 · 220.0 Hz', 'B3 · 246.9 Hz', 'C#4 · 277.2 Hz'];
    const strings = Array.from({ length: NUM_STRINGS }, (_, idx) => ({
      index: idx,
      label: noteNames[idx],
      amp: 0,
      vel: 0,
      phase: 0,
      freq: 0.22 + idx * 0.045,
      pluckX: 0.5,
      glow: 0
    }));

    const dust = Array.from({ length: 140 }, () => ({
      x: Math.random(),
      y: Math.random(),
      vx: (Math.random() - 0.5) * 0.0006,
      vy: (Math.random() - 0.5) * 0.0006,
      heat: 0,
      size: 0.8 + Math.random() * 1.6
    }));

    let cumulativeNanoKelvin = 0;
    let lastY = null;
    let autoStrummed = false;

    function triggerPluck(s, normX, velocity = 0.7) {
      const clampedVel = Math.min(1.0, Math.max(0.2, velocity));
      s.amp = (Math.random() > 0.5 ? 1 : -1) * (14 + clampedVel * 20);
      s.pluckX = Math.max(0.12, Math.min(0.88, normX));
      s.glow = 1.0;
      cumulativeNanoKelvin += clampedVel * 1.42;

      // Excite nearby air molecules (acoustic wave -> molecular kinetic heat)
      const sy = (s.index + 1) / (NUM_STRINGS + 1);
      for (let i = 0; i < dust.length; i++) {
        const p = dust[i];
        const dy = p.y - sy;
        if (Math.abs(dy) < 0.14) {
          const impulse = (1 - Math.abs(dy) / 0.14) * clampedVel * 0.0042;
          p.vy += (dy >= 0 ? 1 : -1) * impulse + (Math.random() - 0.5) * impulse;
          p.vx += (Math.random() - 0.5) * impulse * 1.4;
          p.heat = Math.min(1, p.heat + clampedVel * 0.85);
        }
      }

      if (window.thermalSound) {
        window.thermalSound.pluckString(s.index, clampedVel);
      }
    }

    // Gentle auto-strum once when user first scrolls into Chapter 04
    const ch4Observer = new IntersectionObserver(
      (entries) => {
        entries.forEach((entry) => {
          if (entry.isIntersecting && !autoStrummed) {
            autoStrummed = true;
            [0, 2, 4, 6].forEach((sIdx, step) => {
              setTimeout(() => triggerPluck(strings[sIdx], 0.38 + step * 0.08, 0.48), step * 210);
            });
          }
        });
      },
      { threshold: 0.45 }
    );
    ch4Observer.observe(canvas);

    function handlePointerMove(clientX, clientY) {
      const r = canvas.getBoundingClientRect();
      const nx = (clientX - r.left) / r.width;
      const ny = (clientY - r.top) / r.height;
      if (lastY !== null) {
        const minY = Math.min(lastY, ny);
        const maxY = Math.max(lastY, ny);
        const speed = Math.min(1, Math.abs(ny - lastY) * 16 + 0.32);
        strings.forEach((s) => {
          const sy = (s.index + 1) / (NUM_STRINGS + 1);
          if (sy >= minY && sy <= maxY && Math.abs(ny - lastY) > 0.002) {
            triggerPluck(s, nx, speed);
          }
        });
      }
      lastY = ny;
    }

    canvas.addEventListener('pointermove', (e) => handlePointerMove(e.clientX, e.clientY));
    canvas.addEventListener('pointerdown', (e) => {
      const r = canvas.getBoundingClientRect();
      const nx = (e.clientX - r.left) / r.width;
      const ny = (e.clientY - r.top) / r.height;
      lastY = ny;
      // Also pluck closest string on click/tap
      let closest = strings[0];
      let bestDist = 99;
      strings.forEach((s) => {
        const sy = (s.index + 1) / (NUM_STRINGS + 1);
        const d = Math.abs(sy - ny);
        if (d < bestDist) {
          bestDist = d;
          closest = s;
        }
      });
      if (bestDist < 0.1) triggerPluck(closest, nx, 0.72);
    });
    canvas.addEventListener('pointerleave', () => {
      lastY = null;
    });

    return function render(timeSec) {
      if (!isVisible(canvas)) return;
      resizeCanvas(canvas, 1.75);
      const w = canvas.width;
      const h = canvas.height;
      const dpr = w / Math.max(1, canvas.clientWidth);

      ctx.clearRect(0, 0, w, h);

      // Update & draw thermal air molecules
      for (let i = 0; i < dust.length; i++) {
        const p = dust[i];
        p.x += p.vx;
        p.y += p.vy;
        // Viscous damping turns macro wave velocity into ambient thermal equilibrium
        p.vx *= 0.985;
        p.vy *= 0.985;
        p.vx += (Math.random() - 0.5) * 0.00008;
        p.vy += (Math.random() - 0.5) * 0.00008;
        p.heat *= 0.988;

        if (p.x < 0) p.x += 1;
        if (p.x > 1) p.x -= 1;
        if (p.y < 0) p.y += 1;
        if (p.y > 1) p.y -= 1;

        const rCol = Math.round(150 + p.heat * 95);
        const gCol = Math.round(165 + p.heat * 10);
        const bCol = Math.round(180 - p.heat * 95);
        const alpha = 0.14 + p.heat * 0.65;
        ctx.fillStyle = `rgba(${rCol}, ${gCol}, ${bCol}, ${alpha.toFixed(3)})`;
        ctx.beginPath();
        ctx.arc(p.x * w, p.y * h, p.size * dpr * (1 + p.heat * 0.6), 0, Math.PI * 2);
        ctx.fill();
      }

      const padX = w * 0.055;
      const usableW = w - padX * 2;

      // Render 7 standing-wave strings
      strings.forEach((s) => {
        const baseY = ((s.index + 1) / (NUM_STRINGS + 1)) * h;
        s.phase += s.freq * 2.4;
        s.amp *= 0.968; // exponential acoustic damping -> heat
        s.glow *= 0.955;

        // Subtle label on left bridge
        ctx.font = `${Math.max(10, Math.round(10.5 * dpr))}px "JetBrains Mono", monospace`;
        ctx.fillStyle = `rgba(222, 185, 142, ${(0.26 + s.glow * 0.55).toFixed(3)})`;
        ctx.fillText(s.label, padX, baseY - 7 * dpr);

        // Bridge termination pins
        ctx.fillStyle = 'rgba(222, 155, 88, 0.55)';
        ctx.beginPath();
        ctx.arc(padX, baseY, 2.2 * dpr, 0, Math.PI * 2);
        ctx.arc(w - padX, baseY, 2.2 * dpr, 0, Math.PI * 2);
        ctx.fill();

        // Standing wave curve (superposition of n=1, 2, 3 normal modes)
        const segments = 64;
        ctx.beginPath();
        for (let k = 0; k <= segments; k++) {
          const t = k / segments;
          const x = padX + t * usableW;
          let disp = 0;
          if (Math.abs(s.amp) > 0.05) {
            const m1 = Math.sin(Math.PI * t) * Math.cos(s.phase);
            const m2 = 0.32 * Math.sin(2 * Math.PI * t) * Math.cos(s.phase * 2.01) * Math.sin(Math.PI * s.pluckX * 2);
            const m3 = 0.14 * Math.sin(3 * Math.PI * t) * Math.cos(s.phase * 3.02);
            disp = s.amp * dpr * (m1 + m2 + m3);
          }
          if (k === 0) ctx.moveTo(x, baseY + disp);
          else ctx.lineTo(x, baseY + disp);
        }

        const warmAlpha = 0.28 + s.glow * 0.72;
        ctx.strokeStyle =
          s.glow > 0.08
            ? `rgba(232, 168, 98, ${warmAlpha.toFixed(3)})`
            : 'rgba(235, 230, 221, 0.24)';
        ctx.lineWidth = (1.0 + s.glow * 1.3) * dpr;
        ctx.stroke();

        // Motion afterglow ghost wave
        if (Math.abs(s.amp) > 1.2) {
          ctx.strokeStyle = `rgba(222, 145, 76, ${(s.glow * 0.22).toFixed(3)})`;
          ctx.lineWidth = 3.5 * dpr;
          ctx.stroke();
        }
      });

      if (energyEl) {
        const deltaK = (cumulativeNanoKelvin * 1e-9).toFixed(9);
        energyEl.textContent = `声能耗散 → 室温累积微增 +ΔT = ${deltaK} K`;
      }
    };
  }

  /* =========================================================================
   * 6. CHAPTER 05: 37.0°C Frosted Glass & Newton's Law of Cooling
   * ========================================================================= */
  function initGlassPlate() {
    const canvas = document.getElementById('glass-canvas');
    const tempReadout = document.getElementById('glass-temp-readout');
    if (!canvas) return null;
    observeVisibility(canvas);

    // Up to 16 cooling thermal touch imprints stored in uniform vec3(x, y, tempDelta)
    const MAX_TRACES = 16;
    const traces = Array.from({ length: MAX_TRACES }, () => ({ x: -5, y: -5, heat: 0 }));
    let writePtr = 0;

    let pointerDown = false;
    let curX = 0.5;
    let curY = 0.5;
    let contactHeat = 0; // 0 -> 1 (22.2°C -> 37.0°C)
    let lastDropTime = 0;

    function addTrace(nx, ny, strength) {
      traces[writePtr] = { x: nx, y: 1.0 - ny, heat: strength };
      writePtr = (writePtr + 1) % MAX_TRACES;
    }

    // Seed two faint lingering traces so the glass already feels inhabited
    addTrace(0.46, 0.52, 0.42);
    addTrace(0.55, 0.47, 0.30);

    function updatePointer(e) {
      const r = canvas.getBoundingClientRect();
      curX = (e.clientX - r.left) / r.width;
      curY = (e.clientY - r.top) / r.height;
    }

    canvas.addEventListener('pointerdown', (e) => {
      pointerDown = true;
      updatePointer(e);
      addTrace(curX, curY, 0.95);
      if (window.thermalSound) window.thermalSound.startThermalTouch();
    });

    canvas.addEventListener('pointermove', (e) => {
      updatePointer(e);
      const now = performance.now();
      if (now - lastDropTime > (pointerDown ? 55 : 130)) {
        addTrace(curX, curY, pointerDown ? 0.9 : 0.42);
        lastDropTime = now;
      }
    });

    window.addEventListener('pointerup', () => {
      if (pointerDown) {
        pointerDown = false;
        if (window.thermalSound) window.thermalSound.endThermalTouch();
      }
    });

    const frag = `
      precision highp float;
      varying vec2 v_uv;
      uniform vec2 u_res;
      uniform float u_time;
      uniform vec3 u_traces[${MAX_TRACES}];
      uniform vec3 u_live; // x, y, activeHeat

      float hash(vec2 p) {
        return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453);
      }

      float noise(vec2 p) {
        vec2 i = floor(p);
        vec2 f = fract(p);
        vec2 u = f * f * (3.0 - 2.0 * f);
        return mix(
          mix(hash(i), hash(i + vec2(1.0, 0.0)), u.x),
          mix(hash(i + vec2(0.0, 1.0)), hash(i + vec2(1.0, 1.0)), u.x),
          u.y
        );
      }

      void main() {
        float aspect = u_res.x / max(u_res.y, 1.0);
        vec2 uv = v_uv;
        vec2 p = (uv - 0.5) * vec2(aspect, 1.0);

        // Sum Newton-cooling thermal field from recent touches
        float heat = 0.0;
        for (int i = 0; i < ${MAX_TRACES}; i++) {
          vec3 tr = u_traces[i];
          if (tr.z > 0.005) {
            vec2 d = (uv - tr.xy) * vec2(aspect, 1.0);
            heat += tr.z * exp(-dot(d, d) * 26.0);
          }
        }
        if (u_live.z > 0.01) {
          vec2 dL = (uv - u_live.xy) * vec2(aspect, 1.0);
          heat += u_live.z * exp(-dot(dL, dL) * 18.0);
        }
        heat = clamp(heat, 0.0, 1.25);

        // Frosted condensation micro-droplet grain on cool glass
        float frostNoise = noise(p * 95.0) * 0.5 + noise(p * 230.0) * 0.35 + noise(p * 28.0) * 0.15;
        float frostAmount = clamp(1.0 - heat * 0.85, 0.12, 1.0);

        // Warm 37°C backlit amber core behind frosted optical glass
        float breathPulse = 0.92 + 0.08 * sin(u_time * 0.85);
        float centerGlow = exp(-dot(p, p) * 2.4) * breathPulse;

        vec3 coolGlass = vec3(0.042, 0.045, 0.052) + frostNoise * 0.032 * frostAmount;
        vec3 ambientAmber = vec3(0.32, 0.17, 0.085) * centerGlow * 0.65;
        vec3 bodyWarmth = vec3(0.94, 0.62, 0.32) * smoothstep(0.05, 1.1, heat) * 0.82;
        vec3 coreIvory = vec3(1.0, 0.88, 0.72) * pow(clamp(heat, 0.0, 1.0), 2.4) * 0.42;

        // Subtle Newton cooling isothermal contour rings
        float rings = sin(heat * 22.0 - u_time * 1.4);
        float ringMask = smoothstep(0.92, 1.0, rings) * smoothstep(0.08, 0.45, heat) * 0.14;

        vec3 col = coolGlass + ambientAmber + bodyWarmth + coreIvory;
        col += vec3(0.92, 0.72, 0.48) * ringMask;

        // Vignette
        col *= smoothstep(1.15, 0.28, length(p * 0.85));

        gl_FragColor = vec4(col, 1.0);
      }
    `;

    const ctxObj = createGLQuad(canvas, frag);
    if (!ctxObj) return null;
    const { gl, prog } = ctxObj;
    const uRes = gl.getUniformLocation(prog, 'u_res');
    const uTime = gl.getUniformLocation(prog, 'u_time');
    const uLive = gl.getUniformLocation(prog, 'u_live');
    const uTracesLoc = gl.getUniformLocation(prog, 'u_traces[0]');
    const flatTraces = new Float32Array(MAX_TRACES * 3);

    return function render(timeSec) {
      if (!isVisible(canvas)) return;
      resizeCanvas(canvas, 1.75);

      // Newton's Law of Cooling: dT/dt = -k(T - T_env)
      for (let i = 0; i < MAX_TRACES; i++) {
        traces[i].heat *= 0.991;
        flatTraces[i * 3] = traces[i].x;
        flatTraces[i * 3 + 1] = traces[i].y;
        flatTraces[i * 3 + 2] = traces[i].heat;
      }

      if (pointerDown) {
        contactHeat += (1.0 - contactHeat) * 0.06;
      } else {
        contactHeat *= 0.975;
      }

      // Compute peak surface temperature for live telemetry
      let peakHeat = contactHeat;
      for (let i = 0; i < MAX_TRACES; i++) {
        if (traces[i].heat > peakHeat) peakHeat = traces[i].heat;
      }
      if (tempReadout) {
        const envC = 22.2;
        const curC = envC + Math.min(1, peakHeat) * (37.0 - envC);
        const curK = curC + 273.15;
        tempReadout.textContent = `玻璃表面温度 ${curC.toFixed(2)} °C (${curK.toFixed(2)} K) · T(t) = T_env + ΔT·e^(-kt)`;
      }

      gl.viewport(0, 0, canvas.width, canvas.height);
      gl.useProgram(prog);
      gl.uniform2f(uRes, canvas.width, canvas.height);
      gl.uniform1f(uTime, timeSec);
      gl.uniform3fv(uTracesLoc, flatTraces);
      gl.uniform3f(uLive, curX, 1.0 - curY, contactHeat);
      gl.drawArrays(gl.TRIANGLES, 0, 6);
    };
  }

  window.ThermalVisuals = {
    initAll(sharedState) {
      const renderers = [
        initCosmosShader(sharedState),
        initStarlightPlate(),
        initPhaseSimulation(sharedState),
        initKilnPlate(),
        initStringsStage(),
        initGlassPlate()
      ].filter(Boolean);

      const start = performance.now();
      function frame(now) {
        const t = (now - start) * 0.001;
        for (let i = 0; i < renderers.length; i++) {
          renderers[i](t);
        }
        requestAnimationFrame(frame);
      }
      requestAnimationFrame(frame);
    }
  };
})();
