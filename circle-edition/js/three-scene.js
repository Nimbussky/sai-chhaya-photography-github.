/**
 * Sai Chhaya Photography — 3D WebGL Liquid Aqua Glass Circle & Prism Stage
 * Features continuous 8-beat EaseInOutCubic spatial scroll choreography across the full page,
 * sculpted liquid aqua crystal torus ring, faceted inner prism, titanium halo, and GLSL caustics.
 */

(function () {
  'use strict';

  let scene, camera, renderer, clock;
  let glassGroup, glassTorus, innerPrism, outerRing, particleSystem;
  let causticPlane, causticUniforms;
  let pointLight1, pointLight2, goldAccent;
  let mouse = { x: 0, y: 0, targetX: 0, targetY: 0 };
  let scrollY = 0;
  let scrollProgress = 0;
  let smoothProgress = 0;
  let rafId = null;
  let baseAquaIntensity = 1.0;
  let pulseTimer = null;

  const prefersReducedMotion = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;

  const glassConfig = {
    transmission: 0.78,
    opacity: 0.96,
    transparent: true,
    roughness: 0.045,
    ior: 1.54,
    thickness: 2.4,
    specularIntensity: 1.6,
    specularColor: 0xbae6fd,
    attenuationColor: 0x38bdf8,
    attenuationDistance: 2.2,
    metalness: 0.1,
    autoRotateSpeed: 0.0055
  };

  // 8-Beat Continuous Scroll Choreography matching layout pockets
  const KEYFRAMES = [
    { p: 0.00, x:  0.00, y:  0.55, z:  0.00, rx:  0.05, ry:  0.00, scale: 0.94, opacity: 0.98 },
    { p: 0.11, x:  1.75, y:  0.08, z: -1.10, rx:  0.18, ry:  0.55, scale: 0.78, opacity: 0.76 },
    { p: 0.25, x:  2.15, y: -0.05, z: -1.15, rx:  0.22, ry:  0.95, scale: 0.72, opacity: 0.64 },
    { p: 0.42, x: -2.15, y:  0.10, z: -1.10, rx: -0.15, ry: -0.85, scale: 0.74, opacity: 0.64 },
    { p: 0.59, x:  1.85, y:  0.24, z: -1.30, rx:  0.16, ry:  0.65, scale: 0.72, opacity: 0.60 },
    { p: 0.76, x:  0.00, y:  0.34, z: -1.85, rx:  0.24, ry:  0.00, scale: 0.85, opacity: 0.52 },
    { p: 0.91, x: -1.85, y:  0.15, z: -1.15, rx: -0.12, ry: -0.60, scale: 0.76, opacity: 0.66 },
    { p: 1.00, x:  0.00, y:  0.35, z: -1.60, rx:  0.05, ry:  0.00, scale: 0.70, opacity: 0.46 }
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
          scale: a.scale + (b.scale - a.scale) * e,
          opacity: a.opacity + (b.opacity - a.opacity) * e
        };
      }
    }
    return last;
  }

  function buildStudioEnvMap(webglRenderer) {
    try {
      const pmremGenerator = new THREE.PMREMGenerator(webglRenderer);
      pmremGenerator.compileEquirectangularShader();

      const envScene = new THREE.Scene();
      envScene.background = new THREE.Color(0x090d14);

      const stripGeo = new THREE.PlaneGeometry(18, 3.8);

      const topIce = new THREE.Mesh(stripGeo, new THREE.MeshBasicMaterial({ color: 0xe0f2fe, side: THREE.DoubleSide }));
      topIce.position.set(0, 7.5, -4);
      topIce.rotation.x = Math.PI / 4;
      envScene.add(topIce);

      const cyanRim = new THREE.Mesh(stripGeo, new THREE.MeshBasicMaterial({ color: 0x38bdf8, side: THREE.DoubleSide }));
      cyanRim.position.set(7.5, 1.5, 4.5);
      cyanRim.rotation.y = -Math.PI / 3;
      envScene.add(cyanRim);

      const goldFill = new THREE.Mesh(stripGeo, new THREE.MeshBasicMaterial({ color: 0xe5c185, side: THREE.DoubleSide }));
      goldFill.position.set(-7.5, -4.5, 4);
      goldFill.rotation.y = Math.PI / 3;
      envScene.add(goldFill);

      const bottomFill = new THREE.Mesh(stripGeo, new THREE.MeshBasicMaterial({ color: 0x0284c7, side: THREE.DoubleSide }));
      bottomFill.position.set(0, -8, -3);
      bottomFill.rotation.x = -Math.PI / 3;
      envScene.add(bottomFill);

      const envRT = pmremGenerator.fromScene(envScene, 0.035);
      pmremGenerator.dispose();
      return envRT.texture;
    } catch {
      return null;
    }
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
    const envTexture = buildStudioEnvMap(renderer);
    if (envTexture) scene.environment = envTexture;

    camera = new THREE.PerspectiveCamera(42, window.innerWidth / window.innerHeight, 0.1, 100);
    camera.position.set(0, 0, window.innerWidth < 768 ? 8.8 : 7.6);

    clock = new THREE.Clock();

    const maxDpr = window.innerWidth < 768 ? 1 : 1.5;
    renderer.setSize(window.innerWidth, window.innerHeight);
    renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, maxDpr));
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 1.28;
    container.appendChild(renderer.domElement);

    setupLights();
    setupCausticField();
    setupGlassCircleMeshes();
    setupAtmosphericDust();
    bindEvents();

    if (prefersReducedMotion) {
      applyPose(KEYFRAMES[0], 0);
      renderer.render(scene, camera);
    } else {
      startLoop();
    }
  }

  function setupLights() {
    scene.add(new THREE.AmbientLight(0x1e293b, 1.3));

    pointLight1 = new THREE.PointLight(0x7dd3fc, 4.2, 24);
    pointLight1.position.set(4, 5, 5);
    scene.add(pointLight1);

    pointLight2 = new THREE.PointLight(0x38bdf8, 3.2, 20);
    pointLight2.position.set(-5, -3, 4);
    scene.add(pointLight2);

    goldAccent = new THREE.PointLight(0xe5c185, 2.2, 18);
    goldAccent.position.set(0, -5, 3);
    scene.add(goldAccent);
  }

  function setupCausticField() {
    causticUniforms = {
      uTime: { value: 0 },
      uMouse: { value: new THREE.Vector2(0, 0) },
      uScroll: { value: 0 }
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
        varying vec2 vUv;

        void main() {
          vec2 uv = vUv - 0.5;
          uv.x *= 1.6;
          float t = uTime * 0.35 + uScroll * 2.4;

          float w1 = sin(uv.x * 3.4 + t + uMouse.x * 0.8) * cos(uv.y * 2.8 - t * 0.8);
          float w2 = sin((uv.x + uv.y) * 4.4 - t * 1.1 + uMouse.y * 0.6);
          float caustic = smoothstep(0.32, 0.96, (w1 + w2) * 0.5 + 0.5);

          float dist = length(uv - uMouse * 0.14);
          float coreHalo = smoothstep(0.85, 0.0, dist);
          vec3 base = vec3(0.027, 0.027, 0.035);
          vec3 aqua = vec3(0.45, 0.84, 1.0);
          vec3 gold = vec3(0.90, 0.76, 0.52);

          vec3 col = base + aqua * (caustic * coreHalo * 0.22 + coreHalo * 0.08) + gold * pow(caustic, 3.0) * coreHalo * 0.09;
          gl_FragColor = vec4(col, 0.92 * smoothstep(1.35, 0.25, dist));
        }
      `
    });

    causticPlane = new THREE.Mesh(new THREE.PlaneGeometry(22, 14), mat);
    causticPlane.position.z = -3.4;
    scene.add(causticPlane);
  }

  function setupGlassCircleMeshes() {
    glassGroup = new THREE.Group();
    glassGroup.name = 'glassGroup';

    const torusGeo = new THREE.TorusGeometry(1.92, 0.42, 64, 140);
    const torusMat = new THREE.MeshPhysicalMaterial({
      color: 0xdcf4ff,
      emissive: 0x082f49,
      emissiveIntensity: 0.42,
      transmission: glassConfig.transmission,
      opacity: glassConfig.opacity,
      transparent: true,
      roughness: glassConfig.roughness,
      ior: glassConfig.ior,
      thickness: glassConfig.thickness,
      specularIntensity: glassConfig.specularIntensity,
      specularColor: new THREE.Color(glassConfig.specularColor),
      attenuationColor: new THREE.Color(glassConfig.attenuationColor),
      attenuationDistance: glassConfig.attenuationDistance,
      metalness: glassConfig.metalness,
      clearcoat: 1.0,
      clearcoatRoughness: 0.04,
      envMapIntensity: 2.1
    });
    glassTorus = new THREE.Mesh(torusGeo, torusMat);
    glassGroup.add(glassTorus);

    const prismGeo = new THREE.IcosahedronGeometry(0.82, 1);
    const prismMat = new THREE.MeshPhysicalMaterial({
      color: 0xbae6fd,
      emissive: 0x0c4a6e,
      emissiveIntensity: 0.5,
      transmission: 0.72,
      opacity: 0.95,
      transparent: true,
      roughness: 0.08,
      metalness: 0.14,
      ior: 1.65,
      thickness: 1.8,
      clearcoat: 1.0,
      clearcoatRoughness: 0.05,
      specularColor: new THREE.Color(0xffffff),
      envMapIntensity: 2.2
    });
    innerPrism = new THREE.Mesh(prismGeo, prismMat);
    glassGroup.add(innerPrism);

    const prismWire = new THREE.Mesh(
      new THREE.IcosahedronGeometry(0.835, 1),
      new THREE.MeshBasicMaterial({ color: 0xbae6fd, wireframe: true, transparent: true, opacity: 0.16 })
    );
    innerPrism.add(prismWire);

    const ringGeo = new THREE.TorusGeometry(2.62, 0.022, 16, 140);
    const ringMat = new THREE.MeshStandardMaterial({
      color: 0x94a3b8,
      metalness: 0.92,
      roughness: 0.18,
      transparent: true,
      opacity: 0.95
    });
    outerRing = new THREE.Mesh(ringGeo, ringMat);
    outerRing.rotation.x = Math.PI / 3;
    glassGroup.add(outerRing);

    scene.add(glassGroup);
  }

  function setupAtmosphericDust() {
    const count = 200;
    const geo = new THREE.BufferGeometry();
    const pos = new Float32Array(count * 3);
    for (let i = 0; i < count; i++) {
      pos[i * 3] = (Math.random() - 0.5) * 16;
      pos[i * 3 + 1] = (Math.random() - 0.5) * 12;
      pos[i * 3 + 2] = (Math.random() - 0.5) * 8;
    }
    geo.setAttribute('position', new THREE.BufferAttribute(pos, 3));
    const mat = new THREE.PointsMaterial({
      color: 0xbae6fd,
      size: 0.06,
      transparent: true,
      opacity: 0.48,
      blending: THREE.AdditiveBlending,
      depthWrite: false
    });
    particleSystem = new THREE.Points(geo, mat);
    scene.add(particleSystem);
  }

  function bindEvents() {
    window.addEventListener('resize', () => {
      if (!camera || !renderer) return;
      camera.aspect = window.innerWidth / window.innerHeight;
      camera.position.z = window.innerWidth < 768 ? 8.8 : 7.6;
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

  function applyPose(pose, elapsedTime) {
    if (!glassGroup) return;
    const xScale = window.innerWidth < 768 ? 0.34 : 1.0;

    glassGroup.position.x = pose.x * xScale + Math.cos(elapsedTime * 0.6) * 0.07 + mouse.x * 0.16;
    glassGroup.position.y = pose.y + Math.sin(elapsedTime * 0.8) * 0.1 + mouse.y * 0.1;
    glassGroup.position.z = pose.z;

    glassGroup.rotation.y = pose.ry + mouse.x * 0.38;
    glassGroup.rotation.x = pose.rx - mouse.y * 0.28;
    glassGroup.scale.setScalar(pose.scale);

    if (glassTorus && glassTorus.material) glassTorus.material.opacity = pose.opacity;
    if (innerPrism && innerPrism.material) innerPrism.material.opacity = pose.opacity;
    if (outerRing && outerRing.material) outerRing.material.opacity = pose.opacity;
  }

  function animate() {
    rafId = requestAnimationFrame(animate);
    const elapsedTime = clock.getElapsedTime();

    scrollY = window.scrollY || window.pageYOffset || 0;
    const maxScroll = Math.max(1, document.documentElement.scrollHeight - window.innerHeight);
    scrollProgress = Math.min(1, Math.max(0, scrollY / maxScroll));

    mouse.x += (mouse.targetX - mouse.x) * 0.055;
    mouse.y += (mouse.targetY - mouse.y) * 0.055;
    smoothProgress += (scrollProgress - smoothProgress) * 0.115;

    if (causticUniforms) {
      causticUniforms.uTime.value = elapsedTime;
      causticUniforms.uMouse.value.set(mouse.x, mouse.y);
      causticUniforms.uScroll.value = smoothProgress;
    }

    if (glassGroup) {
      glassTorus.rotation.x += glassConfig.autoRotateSpeed;
      glassTorus.rotation.y += glassConfig.autoRotateSpeed * 1.3;

      innerPrism.rotation.x -= glassConfig.autoRotateSpeed * 0.85;
      innerPrism.rotation.y -= glassConfig.autoRotateSpeed * 1.45;

      outerRing.rotation.z += glassConfig.autoRotateSpeed * 0.6;
    }

    const pose = sampleKeyframes(smoothProgress);
    applyPose(pose, elapsedTime);

    if (pointLight1 && pointLight2) {
      pointLight1.position.x = 4 + Math.sin(elapsedTime * 1.2) * 2 + mouse.x * 2;
      pointLight1.position.y = 5 + Math.cos(elapsedTime * 1.0) * 1.5 + mouse.y * 2;
      pointLight2.position.x = -5 + Math.cos(elapsedTime * 0.9) * 2;
    }

    if (particleSystem) {
      particleSystem.rotation.y = elapsedTime * 0.02 + mouse.x * 0.08 + smoothProgress * 0.5;
      particleSystem.rotation.x = elapsedTime * 0.015 - mouse.y * 0.06 + smoothProgress * 0.25;
    }

    renderer.render(scene, camera);
  }

  window.SaiChhaya3D = {
    getPoseProgress: () => smoothProgress,
    setAquaIntensity: function (val) {
      baseAquaIntensity = parseFloat(val) || 1.0;
      if (pointLight1 && !pulseTimer) {
        pointLight1.intensity = baseAquaIntensity * 4.2;
      }
    },
    triggerPulse: function () {
      if (!pointLight1) return;
      if (pulseTimer) clearTimeout(pulseTimer);
      pointLight1.intensity = 9.0;
      pulseTimer = setTimeout(() => {
        pointLight1.intensity = baseAquaIntensity * 4.2;
        pulseTimer = null;
      }, 380);
    }
  };

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', initThree);
  } else {
    initThree();
  }
})();
