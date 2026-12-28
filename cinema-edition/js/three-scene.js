/**
 * Sai Chhaya Photography — 3D WebGL Photorealistic Cinema Camera & Liquid Caustic Stage
 * Features Hooke's Law second-order spring-damper momentum physics synced to Lenis scroll velocity,
 * dynamic dolly FOV breathing, velocity-reactive studio softbox specular sweep, 3D lens halo,
 * and continuous 8-beat EaseInOutCubic spatial choreography.
 */

(function () {
  'use strict';

  let scene, camera, renderer, clock;
  let cameraRig, cameraMesh, opticalHaloRing, haloMat, cameraUniforms, causticUniforms, causticPlane, dustPoints;
  let mouse = { x: 0, y: 0, targetX: 0, targetY: 0 };
  let scrollY = 0;
  let prevScrollY = 0;
  let scrollProgress = 0;
  let smoothProgress = 0;
  let progressVel = 0;
  let smoothVel = 0;
  let elapsedAccum = 0;
  let rafId = null;
  let baseAquaIntensity = 1.0;
  const baseFov = 40;
  const prefersReducedMotion = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;

  // 8-Beat Continuous Scroll Choreography (sweeps cleanly across open viewport pockets at high studio contrast)
  const KEYFRAMES = [
    { p: 0.00, x:  0.00, y:  0.56, z:  0.24, rx:  0.00, ry:  0.00, rz:  0.00, scale: 0.98, opacity: 0.98 },
    { p: 0.11, x:  1.88, y:  0.14, z: -0.95, rx:  0.09, ry: -0.52, rz: -0.04, scale: 0.84, opacity: 0.68 },
    { p: 0.25, x:  2.28, y: -0.02, z: -0.82, rx:  0.06, ry: -0.46, rz:  0.03, scale: 0.80, opacity: 0.62 },
    { p: 0.42, x: -2.28, y:  0.10, z: -0.78, rx: -0.08, ry:  0.54, rz: -0.03, scale: 0.82, opacity: 0.62 },
    { p: 0.59, x:  2.05, y:  0.22, z: -0.98, rx:  0.06, ry: -0.42, rz:  0.03, scale: 0.78, opacity: 0.58 },
    { p: 0.76, x:  0.00, y:  0.34, z: -1.45, rx:  0.10, ry:  0.00, rz:  0.00, scale: 0.90, opacity: 0.54 },
    { p: 0.91, x: -1.95, y:  0.18, z: -0.88, rx:  0.07, ry:  0.46, rz:  0.02, scale: 0.82, opacity: 0.64 },
    { p: 1.00, x:  0.00, y:  0.42, z: -1.25, rx:  0.02, ry:  0.00, rz:  0.00, scale: 0.78, opacity: 0.52 }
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
    camera = new THREE.PerspectiveCamera(baseFov, window.innerWidth / window.innerHeight, 0.1, 100);
    camera.position.set(0, 0, window.innerWidth < 768 ? 8.5 : 7.1);

    clock = new THREE.Clock();

    const maxDpr = window.innerWidth < 768 ? 1 : 1.5;
    renderer.setSize(window.innerWidth, window.innerHeight);
    renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, maxDpr));
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 1.28;
    container.appendChild(renderer.domElement);

    setupLiquidShaderBackdrop();
    setupCinemaCameraStage();
    setupBokehParticles();
    bindEvents();

    if (prefersReducedMotion) {
      applyPose(KEYFRAMES[0], 0, 0);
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
          float t = uTime * 0.30 + uScroll * 2.8;

          float w1 = sin(uv.x * 2.8 + t + uMouse.x * 0.65) * cos(uv.y * 2.4 - t * 0.75);
          float w2 = sin((uv.x + uv.y) * 3.8 - t + uMouse.y * 0.55);
          float caustic = smoothstep(0.30, 0.96, (w1 + w2) * 0.5 + 0.5);

          float radial = smoothstep(1.28, 0.08, length(uv - uMouse * 0.18));
          vec3 base = vec3(0.027, 0.027, 0.035);
          vec3 aqua = vec3(0.49, 0.85, 1.0);
          vec3 gold = vec3(0.92, 0.78, 0.54);

          vec3 col = base + aqua * caustic * radial * 0.115 * uAqua + gold * pow(caustic, 3.0) * radial * 0.048;
          gl_FragColor = vec4(col, 0.90);
        }
      `
    });

    causticPlane = new THREE.Mesh(new THREE.PlaneGeometry(26, 16), mat);
    causticPlane.position.z = -3.8;
    scene.add(causticPlane);
  }

  function setupCinemaCameraStage() {
    cameraRig = new THREE.Group();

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
      uOpacity: { value: 0.98 }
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
          pos.z += (1.0 - smoothstep(0.0, 0.74, dist)) * 0.44;
          // Velocity wave flexure on optical rig during rapid flick scrolls
          pos.z += sin(uv.y * 3.14159 + uv.x * 1.4 + uTime * 0.8) * clamp(uVelocity * 0.018, -0.32, 0.32);
          pos.x += uMouse.x * (0.24 - dist * 0.16);
          pos.y += uMouse.y * (0.18 - dist * 0.12);

          gl_Position = projectionMatrix * modelViewMatrix * vec4(pos, 1.0);
        }
      `,
      fragmentShader: `
        uniform sampler2D uTexture;
        uniform float uTime;
        uniform vec2 uMouse;
        uniform float uVelocity;
        uniform float uScroll;
        uniform float uAqua;
        uniform float uOpacity;
        varying vec2 vUv;

        void main() {
          float speedGlow = clamp(abs(uVelocity) * 0.055, 0.0, 1.0);
          vec2 shift = uMouse * 0.0024 + vec2(uVelocity * 0.00025, 0.0);
          float r = texture2D(uTexture, vUv + shift).r;
          float g = texture2D(uTexture, vUv).g;
          float b = texture2D(uTexture, vUv - shift).b;
          vec3 texCol = vec3(r, g, b);

          // Punchy studio contrast lift so matte graphite & titanium bevels never look dull
          float luma = dot(texCol, vec3(0.299, 0.587, 0.114));
          texCol = mix(texCol, pow(max(texCol, 0.0001), vec3(0.84)) * 1.24, smoothstep(0.04, 0.55, luma));

          // Liquid-aqua optical coating & champagne brass ring highlight anchored to the lens
          vec2 lensCenter = vec2(0.61, 0.48);
          float dLens = length((vUv - lensCenter) * vec2(1.77, 1.0));
          float ring = smoothstep(0.27, 0.17, dLens) * smoothstep(0.04, 0.15, dLens);
          float goldRim = smoothstep(0.32, 0.255, dLens) * smoothstep(0.20, 0.255, dLens);
          float glint = (0.55 + 0.45 * sin(uTime * 1.8 + uScroll * 6.5 + uMouse.x * 3.4 - dLens * 12.0));

          // Traveling diagonal softbox reflection sweep tied to scroll + time
          float sweepCoord = vUv.x * 0.85 + vUv.y * 0.45 - fract(uTime * 0.11 + uScroll * 1.8) * 1.8 + 0.4;
          float sweep = exp(-sweepCoord * sweepCoord * 42.0) * smoothstep(0.04, 0.22, luma);

          texCol += vec3(0.44, 0.90, 1.0) * (
            smoothstep(0.30, 0.02, dLens) * (0.14 + speedGlow * 0.12) +
            ring * glint * (0.20 + speedGlow * 0.14) +
            sweep * (0.22 + speedGlow * 0.18)
          ) * uAqua;
          texCol += vec3(0.95, 0.78, 0.48) * goldRim * (0.14 + glint * 0.14);

          float edgeX = smoothstep(0.02, 0.22, vUv.x) * smoothstep(0.98, 0.78, vUv.x);
          float edgeY = smoothstep(0.02, 0.20, vUv.y) * smoothstep(0.98, 0.80, vUv.y);
          float alpha = edgeX * edgeY * smoothstep(0.012, 0.095, luma) * uOpacity;

          gl_FragColor = vec4(texCol, clamp(alpha, 0.0, 0.98));
        }
      `
    });

    cameraMesh = new THREE.Mesh(new THREE.PlaneGeometry(8.8, 4.95, 48, 48), mat);
    cameraRig.add(cameraMesh);

    // Subtle 3D floating optical halo around the front element for unmistakable physical depth
    haloMat = new THREE.MeshBasicMaterial({
      color: 0xbae6fd,
      transparent: true,
      opacity: 0.22,
      blending: THREE.AdditiveBlending,
      depthWrite: false
    });
    opticalHaloRing = new THREE.Mesh(new THREE.TorusGeometry(1.36, 0.015, 16, 120), haloMat);
    opticalHaloRing.position.set(0.96, -0.06, 0.36);
    opticalHaloRing.rotation.y = -0.22;
    cameraRig.add(opticalHaloRing);

    cameraRig.position.set(0, 0.56, 0.24);
    scene.add(cameraRig);
  }

  function setupBokehParticles() {
    const count = 150;
    const geo = new THREE.BufferGeometry();
    const pos = new Float32Array(count * 3);
    for (let i = 0; i < count; i++) {
      pos[i * 3] = (Math.random() - 0.5) * 16;
      pos[i * 3 + 1] = (Math.random() - 0.5) * 12;
      pos[i * 3 + 2] = (Math.random() - 0.5) * 7 - 0.4;
    }
    geo.setAttribute('position', new THREE.BufferAttribute(pos, 3));
    const mat = new THREE.PointsMaterial({
      color: 0xbae6fd,
      size: 0.06,
      transparent: true,
      opacity: 0.46,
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
      camera.position.z = window.innerWidth < 768 ? 8.5 : 7.1;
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
        clock.getDelta();
        animate();
      }
    });
  }

  function startLoop() {
    if (rafId !== null) return;
    clock.start();
    prevScrollY = window.scrollY || window.pageYOffset || 0;
    animate();
  }

  function applyPose(pose, t, vel) {
    if (!cameraRig) return;
    const xScale = window.innerWidth < 768 ? 0.36 : 1.0;

    // Velocity-based banking & float momentum
    const bankRoll = Math.max(-0.14, Math.min(0.14, -vel * 0.0085));
    const pitchKick = Math.max(-0.08, Math.min(0.08, vel * 0.0045));
    const zoomPunch = Math.max(-0.35, Math.min(0.25, -Math.abs(vel) * 0.018));

    cameraRig.position.x = pose.x * xScale + mouse.x * 0.16;
    cameraRig.position.y = pose.y + Math.sin(t * 0.78) * 0.085 + mouse.y * 0.10;
    cameraRig.position.z = pose.z + zoomPunch;

    cameraRig.rotation.y = pose.ry + mouse.x * 0.16;
    cameraRig.rotation.x = pose.rx + pitchKick - mouse.y * 0.10;
    cameraRig.rotation.z = pose.rz + bankRoll;
    cameraRig.scale.setScalar(pose.scale);

    if (opticalHaloRing && haloMat) {
      opticalHaloRing.rotation.z = t * 0.18 + smoothProgress * 3.14;
      haloMat.opacity = (0.18 + Math.min(0.26, Math.abs(vel) * 0.012)) * pose.opacity;
    }

    if (cameraUniforms) {
      cameraUniforms.uOpacity.value = pose.opacity;
    }
  }

  function animate() {
    rafId = requestAnimationFrame(animate);
    const dt = Math.min(0.045, Math.max(0.004, clock.getDelta()));
    elapsedAccum += dt;
    const t = elapsedAccum;

    scrollY = window.scrollY || window.pageYOffset || 0;
    const maxScroll = Math.max(1, document.documentElement.scrollHeight - window.innerHeight);
    scrollProgress = Math.min(1, Math.max(0, scrollY / maxScroll));

    // Read Lenis real-time momentum velocity, falling back to smoothed scroll delta
    const lenisVel = (window.SaiChhayaScroll && window.SaiChhayaScroll.getVelocity)
      ? window.SaiChhayaScroll.getVelocity()
      : ((scrollY - prevScrollY) / Math.max(dt * 60, 0.2));
    prevScrollY = scrollY;

    // Hooke's Law spring-damper physics (silky weight + effortless ease-out inertia)
    const stiffness = 36.0;
    const damping = 9.8;
    const force = (scrollProgress - smoothProgress) * stiffness;
    progressVel += force * dt;
    progressVel *= Math.exp(-damping * dt);
    smoothProgress = Math.min(1, Math.max(0, smoothProgress + progressVel * dt));

    const combinedVel = (lenisVel * 0.65) + (progressVel * 32.0);
    smoothVel += (combinedVel - smoothVel) * Math.min(1, dt * 8.5);

    mouse.x += (mouse.targetX - mouse.x) * Math.min(1, dt * 5.2);
    mouse.y += (mouse.targetY - mouse.y) * Math.min(1, dt * 5.2);

    // Subtle dynamic FOV breathing when scrolling fast
    if (camera) {
      const targetFov = baseFov + Math.min(4.8, Math.abs(smoothVel) * 0.22);
      if (Math.abs(camera.fov - targetFov) > 0.01) {
        camera.fov += (targetFov - camera.fov) * Math.min(1, dt * 7.0);
        camera.updateProjectionMatrix();
      }
    }

    if (causticUniforms) {
      causticUniforms.uTime.value = t;
      causticUniforms.uMouse.value.set(mouse.x, mouse.y);
      causticUniforms.uScroll.value = smoothProgress;
      causticUniforms.uAqua.value = baseAquaIntensity;
    }

    if (causticPlane) {
      causticPlane.position.y = (smoothProgress - 0.5) * -0.85;
    }

    if (cameraUniforms) {
      cameraUniforms.uTime.value = t;
      cameraUniforms.uMouse.value.set(mouse.x, mouse.y);
      cameraUniforms.uVelocity.value = smoothVel;
      cameraUniforms.uScroll.value = smoothProgress;
      cameraUniforms.uAqua.value = baseAquaIntensity;
    }

    const pose = sampleKeyframes(smoothProgress);
    applyPose(pose, t, smoothVel);

    if (dustPoints) {
      dustPoints.rotation.y = t * 0.018 + mouse.x * 0.07 + smoothProgress * 0.55;
      dustPoints.rotation.x = -mouse.y * 0.045 + smoothProgress * 0.24;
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
