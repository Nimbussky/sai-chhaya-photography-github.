/**
 * Sai Chhaya Photography — 3D WebGL Photorealistic Cinema Camera & Liquid Caustic Stage
 * Features continuous 8-beat EaseInOutCubic spatial scroll choreography across the full page,
 * smooth spring-damped Lenis velocity reactivity, seamless edge feathering, and optical aqua glint.
 */

(function () {
  'use strict';

  let scene, camera, renderer, clock;
  let cameraMesh, cameraUniforms, causticUniforms, causticPlane, dustPoints;
  let mouse = { x: 0, y: 0, targetX: 0, targetY: 0 };
  let scrollY = 0;
  let smoothScroll = 0;
  let scrollProgress = 0;
  let smoothProgress = 0;
  let rafId = null;
  let baseAquaIntensity = 1.0;
  const prefersReducedMotion = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;

  // 8-Beat Continuous Scroll Choreography (Hero -> Destinations -> Exhibition -> Collections -> Reel -> Book -> Footer)
  const KEYFRAMES = [
    { p: 0.00, x:  0.00, y:  0.58, z:  0.15, rx:  0.00, ry:  0.00, rz:  0.00, scale: 0.96, opacity: 0.96 },
    { p: 0.11, x:  1.65, y:  0.12, z: -1.45, rx:  0.08, ry: -0.44, rz: -0.03, scale: 0.78, opacity: 0.46 },
    { p: 0.25, x:  2.05, y: -0.05, z: -1.35, rx:  0.05, ry: -0.40, rz:  0.02, scale: 0.72, opacity: 0.36 },
    { p: 0.42, x: -2.05, y:  0.08, z: -1.30, rx: -0.06, ry:  0.44, rz: -0.02, scale: 0.74, opacity: 0.36 },
    { p: 0.59, x:  1.85, y:  0.22, z: -1.50, rx:  0.04, ry: -0.34, rz:  0.02, scale: 0.72, opacity: 0.34 },
    { p: 0.76, x:  0.00, y:  0.30, z: -2.15, rx:  0.08, ry:  0.00, rz:  0.00, scale: 0.85, opacity: 0.28 },
    { p: 0.91, x: -1.75, y:  0.16, z: -1.35, rx:  0.05, ry:  0.38, rz:  0.02, scale: 0.76, opacity: 0.42 },
    { p: 1.00, x:  0.00, y:  0.42, z: -1.80, rx:  0.00, ry:  0.00, rz:  0.00, scale: 0.72, opacity: 0.26 }
  ];

  function easeInOutCubic(t) {
    return t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2;
  }

  function sampleKeyframes(progress) {
    if (progress <= KEYFRAMES[0].p) return KEYFRAMES[0];
    const last = KEYFRAMES[KEYFRAMES.length - 1];
    if (progress >= last.p) return last;

    for (let i = 0; i < KEYFRAMES.length - 1; i++) {
      const a = KEYFRAMES[i];
      const b = KEYFRAMES[i + 1];
      if (progress >= a.p && progress <= b.p) {
        const localT = (progress - a.p) / Math.max(0.0001, b.p - a.p);
        const e = easeInOutCubic(localT);
        return {
          x: a.x + (b.x - a.x) * e,
          y: a.y + (b.y - a.y) * e,
          z: a.z + (b.z - a.z) * e,
          rx: a.rx + (b.rx - a.rx) * e,
          ry: a.ry + (b.ry - a.ry) * e,
          rz: a.rz + (b.rz - a.rz) * e,
          scale: a.scale + (b.scale - a.scale) * e,
          opacity: a.opacity + (b.opacity - a.opacity) * e
        };
      }
    }
    return last;
  }

  function initThree() {
    if (typeof THREE === 'undefined') return;
    const container = document.getElementById('webgl-canvas-container');
    if (!container) return;

    try {
      renderer = new THREE.WebGLRenderer({
        antialias: window.innerWidth >= 768,
        alpha: true,
        powerPreference: 'high-performance'
      });
    } catch {
      return;
    }

    scene = new THREE.Scene();
    camera = new THREE.PerspectiveCamera(40, window.innerWidth / window.innerHeight, 0.1, 100);
    camera.position.set(0, 0, window.innerWidth < 768 ? 8.5 : 7.2);

    clock = new THREE.Clock();

    const maxDpr = window.innerWidth < 768 ? 1 : 1.5;
    renderer.setSize(window.innerWidth, window.innerHeight);
    renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, maxDpr));
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 1.18;
    container.appendChild(renderer.domElement);

    setupLiquidShaderBackdrop();
    setupCinemaCameraStage();
    setupBokehParticles();
    bindEvents();

    if (prefersReducedMotion) {
      applyPose(KEYFRAMES[0], 0);
      renderer.render(scene, camera);
    } else {
      startLoop();
    }
  }

  function setupLiquidShaderBackdrop() {
    causticUniforms = {
      uTime: { value: 0 },
      uMouse: { value: new THREE.Vector2(0, 0) },
      uScroll: { value: 0 },
      uAqua: { value: 1.0 }
    };

    const mat = new THREE.ShaderMaterial({
      uniforms: causticUniforms,
      transparent: true,
      depthWrite: false,
      vertexShader: `
        varying vec2 vUv;
        void main() {
          vUv = uv;
          gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
        }
      `,
      fragmentShader: `
        uniform float uTime;
        uniform vec2 uMouse;
        uniform float uScroll;
        uniform float uAqua;
        varying vec2 vUv;

        void main() {
          vec2 uv = vUv - 0.5;
          uv.x *= 1.6;
          float t = uTime * 0.28 + uScroll * 2.2;

          float w1 = sin(uv.x * 2.8 + t + uMouse.x * 0.65) * cos(uv.y * 2.4 - t * 0.75);
          float w2 = sin((uv.x + uv.y) * 3.8 - t + uMouse.y * 0.55);
          float caustic = smoothstep(0.32, 0.96, (w1 + w2) * 0.5 + 0.5);

          float radial = smoothstep(1.25, 0.1, length(uv - uMouse * 0.16));
          vec3 base = vec3(0.027, 0.027, 0.035);
          vec3 aqua = vec3(0.49, 0.85, 1.0);
          vec3 gold = vec3(0.89, 0.76, 0.52);

          vec3 col = base + aqua * caustic * radial * 0.095 * uAqua + gold * pow(caustic, 3.0) * 0.038;
          gl_FragColor = vec4(col, 0.88);
        }
      `
    });

    causticPlane = new THREE.Mesh(new THREE.PlaneGeometry(24, 15), mat);
    causticPlane.position.z = -3.6;
    scene.add(causticPlane);
  }

  function setupCinemaCameraStage() {
    const loader = new THREE.TextureLoader();
    const camTex = loader.load(
      'assets/cinema-camera-hero.jpg',
      () => {
        if (renderer && scene && camera) renderer.render(scene, camera);
      },
      undefined,
      () => {}
    );
    camTex.generateMipmaps = false;
    camTex.minFilter = THREE.LinearFilter;
    camTex.magFilter = THREE.LinearFilter;

    cameraUniforms = {
      uTexture: { value: camTex },
      uTime: { value: 0 },
      uMouse: { value: new THREE.Vector2(0, 0) },
      uVelocity: { value: 0 },
      uScroll: { value: 0 },
      uAqua: { value: 1.0 },
      uOpacity: { value: 0.96 }
    };

    const mat = new THREE.ShaderMaterial({
      uniforms: cameraUniforms,
      transparent: true,
      depthWrite: false,
      vertexShader: `
        uniform float uTime;
        uniform vec2 uMouse;
        uniform float uVelocity;
        varying vec2 vUv;

        void main() {
          vUv = uv;
          vec3 pos = position;

          float dist = length(uv - 0.5);
          pos.z += (1.0 - smoothstep(0.0, 0.72, dist)) * 0.38;
          pos.z += sin(uv.y * 3.14159 + uTime * 0.6) * clamp(uVelocity * 0.0022, -0.3, 0.3);
          pos.x += uMouse.x * (0.22 - dist * 0.16);
          pos.y += uMouse.y * (0.16 - dist * 0.12);

          gl_Position = projectionMatrix * modelViewMatrix * vec4(pos, 1.0);
        }
      `,
      fragmentShader: `
        uniform sampler2D uTexture;
        uniform float uTime;
        uniform vec2 uMouse;
        uniform float uScroll;
        uniform float uAqua;
        uniform float uOpacity;
        varying vec2 vUv;

        void main() {
          vec2 shift = uMouse * 0.0022;
          float r = texture2D(uTexture, vUv + shift).r;
          float g = texture2D(uTexture, vUv).g;
          float b = texture2D(uTexture, vUv - shift).b;
          vec3 texCol = vec3(r, g, b);

          // Optical liquid-aqua specular glint aligned to front lens element
          vec2 lensCenter = vec2(0.61, 0.48);
          float dLens = length((vUv - lensCenter) * vec2(1.77, 1.0));
          float ring = smoothstep(0.26, 0.16, dLens) * smoothstep(0.04, 0.14, dLens);
          float glint = (0.5 + 0.5 * sin(uTime * 1.6 + uMouse.x * 3.2 - dLens * 12.0));
          texCol += vec3(0.42, 0.88, 1.0) * (smoothstep(0.28, 0.02, dLens) * 0.11 + ring * glint * 0.16) * uAqua;

          float edgeX = smoothstep(0.02, 0.22, vUv.x) * smoothstep(0.98, 0.78, vUv.x);
          float edgeY = smoothstep(0.02, 0.20, vUv.y) * smoothstep(0.98, 0.80, vUv.y);
          float luma = dot(texCol, vec3(0.299, 0.587, 0.114));
          float alpha = edgeX * edgeY * smoothstep(0.015, 0.11, luma) * uOpacity;

          gl_FragColor = vec4(texCol, clamp(alpha, 0.0, 0.96));
        }
      `
    });

    cameraMesh = new THREE.Mesh(new THREE.PlaneGeometry(8.6, 4.84, 40, 40), mat);
    cameraMesh.position.set(0, 0.58, 0.15);
    scene.add(cameraMesh);
  }

  function setupBokehParticles() {
    const count = 130;
    const geo = new THREE.BufferGeometry();
    const pos = new Float32Array(count * 3);
    for (let i = 0; i < count; i++) {
      pos[i * 3] = (Math.random() - 0.5) * 16;
      pos[i * 3 + 1] = (Math.random() - 0.5) * 12;
      pos[i * 3 + 2] = (Math.random() - 0.5) * 7 - 0.5;
    }
    geo.setAttribute('position', new THREE.BufferAttribute(pos, 3));
    const mat = new THREE.PointsMaterial({
      color: 0xbae6fd,
      size: 0.055,
      transparent: true,
      opacity: 0.38,
      blending: THREE.AdditiveBlending,
      depthWrite: false
    });
    dustPoints = new THREE.Points(geo, mat);
    scene.add(dustPoints);
  }

  function bindEvents() {
    window.addEventListener('resize', () => {
      if (!camera || !renderer) return;
      camera.aspect = window.innerWidth / window.innerHeight;
      camera.position.z = window.innerWidth < 768 ? 8.5 : 7.2;
      camera.updateProjectionMatrix();
      const maxDpr = window.innerWidth < 768 ? 1 : 1.5;
      renderer.setSize(window.innerWidth, window.innerHeight);
      renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, maxDpr));
    });

    window.addEventListener('mousemove', (e) => {
      mouse.targetX = (e.clientX / window.innerWidth) * 2 - 1;
      mouse.targetY = -(e.clientY / window.innerHeight) * 2 + 1;
    }, { passive: true });

    window.addEventListener('scroll', () => {
      scrollY = window.scrollY || window.pageYOffset || 0;
      const maxScroll = Math.max(1, document.documentElement.scrollHeight - window.innerHeight);
      scrollProgress = Math.min(1, Math.max(0, scrollY / maxScroll));
    }, { passive: true });

    document.addEventListener('visibilitychange', () => {
      if (document.hidden) {
        if (rafId !== null) {
          cancelAnimationFrame(rafId);
          rafId = null;
        }
      } else if (!prefersReducedMotion && rafId === null) {
        animate();
      }
    });
  }

  function startLoop() {
    if (rafId !== null) return;
    clock.start();
    animate();
  }

  function applyPose(pose, t) {
    if (!cameraMesh) return;
    const xScale = window.innerWidth < 768 ? 0.36 : 1.0;

    cameraMesh.position.x = pose.x * xScale + mouse.x * 0.14;
    cameraMesh.position.y = pose.y + Math.sin(t * 0.72) * 0.08 + mouse.y * 0.08;
    cameraMesh.position.z = pose.z;

    cameraMesh.rotation.y = pose.ry + mouse.x * 0.14;
    cameraMesh.rotation.x = pose.rx - mouse.y * 0.09;
    cameraMesh.rotation.z = pose.rz;
    cameraMesh.scale.setScalar(pose.scale);

    if (cameraUniforms) {
      cameraUniforms.uOpacity.value = pose.opacity;
    }
  }

  function animate() {
    rafId = requestAnimationFrame(animate);
    const t = clock.getElapsedTime();

    // Update scroll from live DOM scrollY continuously (syncs smoothly with Lenis)
    scrollY = window.scrollY || window.pageYOffset || 0;
    const maxScroll = Math.max(1, document.documentElement.scrollHeight - window.innerHeight);
    scrollProgress = Math.min(1, Math.max(0, scrollY / maxScroll));

    mouse.x += (mouse.targetX - mouse.x) * 0.055;
    mouse.y += (mouse.targetY - mouse.y) * 0.055;
    smoothScroll += (scrollY - smoothScroll) * 0.09;
    smoothProgress += (scrollProgress - smoothProgress) * 0.075;
    const velocity = scrollY - smoothScroll;

    if (causticUniforms) {
      causticUniforms.uTime.value = t;
      causticUniforms.uMouse.value.set(mouse.x, mouse.y);
      causticUniforms.uScroll.value = smoothProgress;
      causticUniforms.uAqua.value = baseAquaIntensity;
    }

    if (cameraUniforms) {
      cameraUniforms.uTime.value = t;
      cameraUniforms.uMouse.value.set(mouse.x, mouse.y);
      cameraUniforms.uVelocity.value = velocity;
      cameraUniforms.uScroll.value = smoothProgress;
      cameraUniforms.uAqua.value = baseAquaIntensity;
    }

    const pose = sampleKeyframes(smoothProgress);
    applyPose(pose, t);

    if (dustPoints) {
      dustPoints.rotation.y = t * 0.015 + mouse.x * 0.06 + smoothProgress * 0.45;
      dustPoints.rotation.x = -mouse.y * 0.04 + smoothProgress * 0.2;
    }

    renderer.render(scene, camera);
  }

  window.SaiChhaya3D = {
    getPoseProgress: () => smoothProgress,
    setAquaIntensity: function (val) {
      baseAquaIntensity = parseFloat(val) || 1.0;
    },
    triggerPulse: function () {
      baseAquaIntensity = 2.1;
      setTimeout(() => { baseAquaIntensity = 1.0; }, 420);
    }
  };

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', initThree);
  } else {
    initThree();
  }
})();
