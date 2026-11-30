/**
 * Sai Chhaya Photography — 3D WebGL Photorealistic Cinema Camera & Liquid Caustic Stage
 * Renders the studio-lit Matte Black Cinema Camera onto a depth-curved 3D WebGL mesh
 * with seamless radial edge feathering, optical lens aqua shimmer, scroll zoom/orbit,
 * atmospheric bokeh particles, and GPU-gated 60fps performance.
 */

(function () {
  'use strict';

  let scene, camera, renderer, clock;
  let cameraMesh, cameraUniforms, causticUniforms, causticPlane, dustPoints;
  let mouse = { x: 0, y: 0, targetX: 0, targetY: 0 };
  let scrollY = 0;
  let smoothScroll = 0;
  let scrollProgress = 0;
  let rafId = null;
  let baseAquaIntensity = 1.0;
  const prefersReducedMotion = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;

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
    camera.position.set(0, 0, 7.2);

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
          float t = uTime * 0.28 + uScroll * 1.3;

          float w1 = sin(uv.x * 2.8 + t + uMouse.x * 0.65) * cos(uv.y * 2.4 - t * 0.75);
          float w2 = sin((uv.x + uv.y) * 3.8 - t + uMouse.y * 0.55);
          float caustic = smoothstep(0.32, 0.96, (w1 + w2) * 0.5 + 0.5);

          float radial = smoothstep(1.25, 0.1, length(uv - uMouse * 0.16));
          vec3 base = vec3(0.027, 0.027, 0.035);
          vec3 aqua = vec3(0.49, 0.85, 1.0);
          vec3 gold = vec3(0.89, 0.76, 0.52);

          vec3 col = base + aqua * caustic * radial * 0.09 * uAqua + gold * pow(caustic, 3.0) * 0.035;
          gl_FragColor = vec4(col, 0.88);
        }
      `
    });

    causticPlane = new THREE.Mesh(new THREE.PlaneGeometry(24, 15), mat);
    causticPlane.position.z = -3.4;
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
      uAqua: { value: 1.0 }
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
          pos.z += sin(uv.y * 3.14159 + uTime * 0.6) * clamp(uVelocity * 0.0025, -0.35, 0.35);
          pos.x += uMouse.x * (0.24 - dist * 0.18);
          pos.y += uMouse.y * (0.18 - dist * 0.14);

          gl_Position = projectionMatrix * modelViewMatrix * vec4(pos, 1.0);
        }
      `,
      fragmentShader: `
        uniform sampler2D uTexture;
        uniform float uTime;
        uniform vec2 uMouse;
        uniform float uScroll;
        uniform float uAqua;
        varying vec2 vUv;

        void main() {
          vec2 shift = uMouse * 0.0022;
          float r = texture2D(uTexture, vUv + shift).r;
          float g = texture2D(uTexture, vUv).g;
          float b = texture2D(uTexture, vUv - shift).b;
          vec3 texCol = vec3(r, g, b);

          // Liquid-aqua optical lens specular shimmer aligned with camera front glass
          vec2 lensCenter = vec2(0.61, 0.48);
          float dLens = length((vUv - lensCenter) * vec2(1.77, 1.0));
          float ring = smoothstep(0.26, 0.16, dLens) * smoothstep(0.04, 0.14, dLens);
          float glint = (0.5 + 0.5 * sin(uTime * 1.6 + uMouse.x * 3.2 - dLens * 12.0));
          texCol += vec3(0.42, 0.88, 1.0) * (smoothstep(0.28, 0.02, dLens) * 0.11 + ring * glint * 0.16) * uAqua;

          // Seamless studio fade into matte #070709 with zero visible box edges
          float edgeX = smoothstep(0.02, 0.22, vUv.x) * smoothstep(0.98, 0.78, vUv.x);
          float edgeY = smoothstep(0.02, 0.20, vUv.y) * smoothstep(0.98, 0.80, vUv.y);
          float luma = dot(texCol, vec3(0.299, 0.587, 0.114));
          float alpha = edgeX * edgeY * smoothstep(0.015, 0.11, luma) * (0.94 - uScroll * 0.4);

          gl_FragColor = vec4(texCol, clamp(alpha, 0.0, 0.96));
        }
      `
    });

    cameraMesh = new THREE.Mesh(new THREE.PlaneGeometry(8.6, 4.84, 40, 40), mat);
    cameraMesh.position.set(0, 0.22, -0.35);
    scene.add(cameraMesh);
  }

  function setupBokehParticles() {
    const count = 130;
    const geo = new THREE.BufferGeometry();
    const pos = new Float32Array(count * 3);
    for (let i = 0; i < count; i++) {
      pos[i * 3] = (Math.random() - 0.5) * 15;
      pos[i * 3 + 1] = (Math.random() - 0.5) * 11;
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

  function animate() {
    rafId = requestAnimationFrame(animate);
    if (scrollProgress > 0.48) return;

    const t = clock.getElapsedTime();

    mouse.x += (mouse.targetX - mouse.x) * 0.05;
    mouse.y += (mouse.targetY - mouse.y) * 0.05;
    smoothScroll += (scrollY - smoothScroll) * 0.09;
    const velocity = scrollY - smoothScroll;

    if (causticUniforms) {
      causticUniforms.uTime.value = t;
      causticUniforms.uMouse.value.set(mouse.x, mouse.y);
      causticUniforms.uScroll.value = scrollProgress;
      causticUniforms.uAqua.value = baseAquaIntensity;
    }

    if (cameraUniforms && cameraMesh) {
      cameraUniforms.uTime.value = t;
      cameraUniforms.uMouse.value.set(mouse.x, mouse.y);
      cameraUniforms.uVelocity.value = velocity;
      cameraUniforms.uScroll.value = scrollProgress;
      cameraUniforms.uAqua.value = baseAquaIntensity;

      cameraMesh.rotation.y = mouse.x * 0.16 - scrollProgress * 0.32;
      cameraMesh.rotation.x = -mouse.y * 0.1 + scrollProgress * 0.12;
      cameraMesh.position.y = 0.22 + Math.sin(t * 0.7) * 0.09 - scrollProgress * 0.4;
      cameraMesh.position.z = -0.35 + scrollProgress * 1.15;
      cameraMesh.scale.setScalar(1.0 + scrollProgress * 0.12);
    }

    if (dustPoints) {
      dustPoints.rotation.y = t * 0.015 + mouse.x * 0.06;
      dustPoints.rotation.x = -mouse.y * 0.04;
    }

    renderer.render(scene, camera);
  }

  window.SaiChhaya3D = {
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
