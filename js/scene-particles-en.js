(() => {
  const canvas = document.getElementById("canvas-particles");
  if (!canvas || typeof THREE === "undefined") return;

  const renderer = new THREE.WebGLRenderer({ canvas, antialias: true, alpha: false });
  renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
  renderer.setSize(window.innerWidth, window.innerHeight);
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.toneMappingExposure = 1.3;
  renderer.outputColorSpace = THREE.SRGBColorSpace;

  const scene = new THREE.Scene();
  scene.background = new THREE.Color(0x000000);

  const camera = new THREE.PerspectiveCamera(55, window.innerWidth / window.innerHeight, 0.1, 120);
  camera.position.set(0, 3, 16);
  camera.lookAt(0, 0, 0);

  scene.add(new THREE.AmbientLight(0x111133, 0.2));

  const keyLight = new THREE.DirectionalLight(0x888888, 1);
  keyLight.position.set(8, 10, 8);
  scene.add(keyLight);

  const TOTAL = 11000;
  const SPHERE_N = 7000;
  const RING_N = 4000;
  const RING_TILT = 26.7 * Math.PI / 180;
  const SPHERE_RADIUS = 1.5;
  const RING_INNER = 2.3;
  const RING_OUTER = 3.6;
  const EXPLODE_THRESHOLD = 0.55;
  const RETURN_THRESHOLD = 0.25;

  const basePos = new Float32Array(TOTAL * 3);
  const curPos = new Float32Array(TOTAL * 3);
  const explodeTargets = new Float32Array(TOTAL * 3);
  const colors = new Float32Array(TOTAL * 3);
  const sizes = new Float32Array(TOTAL);
  const fadeThresholds = new Float32Array(TOTAL);

  for (let i = 0; i < SPHERE_N; i++) {
    const phi = Math.acos(2 * Math.random() - 1);
    const theta = Math.random() * Math.PI * 2;
    const radius = SPHERE_RADIUS + (Math.random() - 0.5) * 0.4;
    const idx = i * 3;

    basePos[idx] = Math.sin(phi) * Math.cos(theta) * radius;
    basePos[idx + 1] = Math.sin(phi) * Math.sin(theta) * radius;
    basePos[idx + 2] = Math.cos(phi) * radius;

    const color = new THREE.Color().setHSL(
      0.12 + Math.random() * 0.04,
      0.7 + Math.random() * 0.3,
      0.5 + Math.random() * 0.25
    );
    colors[idx] = color.r;
    colors[idx + 1] = color.g;
    colors[idx + 2] = color.b;
    sizes[i] = 0.1 + Math.random() * 0.042;
    fadeThresholds[i] = Math.random();
  }

  for (let j = 0; j < RING_N; j++) {
    const idx = (SPHERE_N + j) * 3;
    const angle = Math.random() * Math.PI * 2;
    const ringRadius = RING_INNER + Math.random() * (RING_OUTER - RING_INNER);
    const flatY = (Math.random() - 0.5) * 0.15;

    const localX = Math.cos(angle) * ringRadius;
    const localY = flatY;
    const localZ = Math.sin(angle) * ringRadius;
    const cosTilt = Math.cos(RING_TILT);
    const sinTilt = Math.sin(RING_TILT);

    basePos[idx] = localX;
    basePos[idx + 1] = localY * cosTilt - localZ * sinTilt;
    basePos[idx + 2] = localY * sinTilt + localZ * cosTilt;

    const color = new THREE.Color().setHSL(
      0.12 + Math.random() * 0.04,
      0.7 + Math.random() * 0.3,
      0.5 + Math.random() * 0.25
    );
    colors[idx] = color.r;
    colors[idx + 1] = color.g;
    colors[idx + 2] = color.b;
    sizes[SPHERE_N + j] = 0.1 + Math.random() * 0.028;
    fadeThresholds[SPHERE_N + j] = Math.random();
  }

  curPos.set(basePos);

  for (let k = 0; k < TOTAL; k++) {
    const idx = k * 3;
    const baseX = basePos[idx];
    const baseY = basePos[idx + 1];
    const baseZ = basePos[idx + 2];
    const baseDistance = Math.sqrt(baseX * baseX + baseY * baseY + baseZ * baseZ) + 0.01;
    const spreadDistance = 8 + Math.random() * 20;

    explodeTargets[idx] = (baseX / baseDistance) * spreadDistance + (Math.random() - 0.5) * 6;
    explodeTargets[idx + 1] = (baseY / baseDistance) * spreadDistance + (Math.random() - 0.5) * 6;
    explodeTargets[idx + 2] = (baseZ / baseDistance) * spreadDistance + (Math.random() - 0.5) * 6;
  }

  const particlesGeo = new THREE.BufferGeometry();
  particlesGeo.setAttribute("position", new THREE.BufferAttribute(curPos, 3));
  particlesGeo.setAttribute("color", new THREE.BufferAttribute(colors, 3));
  particlesGeo.setAttribute("size", new THREE.BufferAttribute(sizes, 1));
  particlesGeo.setAttribute("fadeThreshold", new THREE.BufferAttribute(fadeThresholds, 1));

  const particlesMat = new THREE.ShaderMaterial({
    uniforms: {
      uTime: { value: 0 },
      uSpread: { value: 0 }
    },
    vertexShader: [
      "attribute float size;",
      "attribute float fadeThreshold;",
      "varying vec3 vColor;",
      "varying float vAlpha;",
      "uniform float uSpread;",
      "void main() {",
      "  vec4 mv = modelViewMatrix * vec4(position, 1.0);",
      "  float keep = 1.0 - smoothstep(fadeThreshold, fadeThreshold + 0.05, uSpread);",
      "  float effSize = mix(size, 0.2 + size * 3.0, uSpread);",
      "  float s = effSize * (380.0 / -mv.z);",
      "  gl_PointSize = s * (0.55 + keep * 0.45);",
      "  gl_Position = projectionMatrix * mv;",
      "  vColor = color;",
      "  vAlpha = 0.45 + keep * 0.55;",
      "}"
    ].join("\n"),
    fragmentShader: [
      "varying vec3 vColor;",
      "varying float vAlpha;",
      "void main() {",
      "  float d = length(gl_PointCoord - 0.5) * 2.0;",
      "  if (d > 1.0) discard;",
      "  float a = 1.0 - smoothstep(0.0, 1.0, d);",
      "  gl_FragColor = vec4(vColor, pow(a, 1.5) * vAlpha);",
      "}"
    ].join("\n"),
    blending: THREE.AdditiveBlending,
    depthWrite: false,
    transparent: true,
    vertexColors: true
  });

  const particleGroup = new THREE.Points(particlesGeo, particlesMat);
  scene.add(particleGroup);

  let exploded = false;
  let handOpenness = 0;
  let targetOpenness = 0;
  let isCameraActive = false;
  let useMouseMode = true;
  let handsInstance = null;

  const videoEl = document.getElementById("webcam");
  const gsEl = document.getElementById("gesture-state");
  const obEl = document.getElementById("openness-bar");
  const ovEl = document.getElementById("openness-value");
  const ptEl = document.getElementById("phrase-text");
  const btnCam = document.getElementById("btn-camera");
  const btnFs = document.getElementById("btn-fullscreen");
  const btnMm = document.getElementById("btn-mouse-mode");

  function updateGestureUI(text) {
    if (gsEl) gsEl.textContent = text;
  }

  function updateCameraBtn() {
    if (btnCam) btnCam.textContent = isCameraActive ? "Stop camera" : "Start camera";
  }

  function updateMouseBtn() {
    if (!btnMm) return;
    btnMm.classList.toggle("active", useMouseMode);
    btnMm.textContent = useMouseMode ? "Mouse mode active" : "Mouse mode";
  }

  function initHandTracking() {
    if (typeof Hands === "undefined") return;

    handsInstance = new Hands({
      locateFile(file) {
        return `https://cdn.jsdelivr.net/npm/@mediapipe/hands/${file}`;
      }
    });

    handsInstance.setOptions({
      maxNumHands: 1,
      modelComplexity: 1,
      minDetectionConfidence: 0.7,
      minTrackingConfidence: 0.5
    });

    handsInstance.onResults(onHandResults);
  }

  function onHandResults(results) {
    if (!results.multiHandLandmarks || results.multiHandLandmarks.length === 0) {
      targetOpenness = Math.max(0, targetOpenness - 0.03);
      updateGestureUI("No hand detected");
      return;
    }

    const landmarks = results.multiHandLandmarks[0];
    const wrist = landmarks[0];
    const tips = [4, 8, 12, 16, 20];
    let distance = 0;

    for (const tip of tips) {
      const dx = landmarks[tip].x - wrist.x;
      const dy = landmarks[tip].y - wrist.y;
      const dz = landmarks[tip].z - wrist.z;
      distance += Math.sqrt(dx * dx + dy * dy + dz * dz);
    }

    distance /= tips.length;
    targetOpenness = Math.max(0, Math.min(1, (distance - 0.15) / 0.35));

    if (targetOpenness < 0.2) updateGestureUI("Closed hand");
    else if (targetOpenness < 0.5) updateGestureUI("Half open");
    else if (targetOpenness < 0.8) updateGestureUI("Open hand");
    else updateGestureUI("Fully open");
  }

  async function startCamera() {
    if (!navigator.mediaDevices?.getUserMedia) {
      alert("Camera access is not available in this browser. Mouse mode will stay active.");
      useMouseMode = true;
      updateMouseBtn();
      return;
    }

    try {
      const stream = await navigator.mediaDevices.getUserMedia({ video: { width: 640, height: 480 } });
      videoEl.srcObject = stream;
      await videoEl.play();
      isCameraActive = true;
      useMouseMode = false;
      updateCameraBtn();
      updateMouseBtn();
      updateGestureUI("Camera tracking");

      if (!handsInstance) initHandTracking();

      function loop() {
        if (!isCameraActive) return;
        if (handsInstance && videoEl.readyState >= 2) handsInstance.send({ image: videoEl });
        requestAnimationFrame(() => window.setTimeout(loop, 50));
      }

      loop();
    } catch (error) {
      alert("Camera access was blocked or unavailable. Mouse mode will stay active.");
      useMouseMode = true;
      updateMouseBtn();
      updateGestureUI("Mouse control");
    }
  }

  function stopCamera() {
    isCameraActive = false;
    if (videoEl.srcObject) {
      videoEl.srcObject.getTracks().forEach((track) => track.stop());
      videoEl.srcObject = null;
    }

    useMouseMode = true;
    targetOpenness = 0;
    updateGestureUI("Mouse control");
    updateCameraBtn();
    updateMouseBtn();
  }

  let phraseVisible = false;
  let phraseTimeout = null;
  let phraseCooldown = 0;

  function showPhrase() {
    if (phraseVisible || !ptEl) return;

    const phrase = window.PhraseManager ? window.PhraseManager.getRandom() : "Signal acquired.";
    ptEl.textContent = phrase;
    ptEl.classList.add("visible");
    phraseVisible = true;

    if (phraseTimeout) clearTimeout(phraseTimeout);
    phraseTimeout = window.setTimeout(hidePhrase, 4500);
  }

  function hidePhrase() {
    if (!ptEl) return;
    ptEl.classList.remove("visible");
    phraseVisible = false;
    if (phraseTimeout) clearTimeout(phraseTimeout);
  }

  document.addEventListener("mousemove", (event) => {
    if (!useMouseMode) return;
    targetOpenness = 1 - event.clientY / window.innerHeight;
    updateGestureUI("Mouse control");
  });

  document.addEventListener(
    "touchmove",
    (event) => {
      if (!useMouseMode || event.touches.length === 0) return;
      targetOpenness = 1 - event.touches[0].clientY / window.innerHeight;
      updateGestureUI("Touch control");
    },
    { passive: true }
  );

  btnCam?.addEventListener("click", () => {
    if (isCameraActive) stopCamera();
    else startCamera();
  });

  btnFs?.addEventListener("click", () => {
    if (document.fullscreenElement) {
      document.exitFullscreen();
      btnFs.textContent = "Enter fullscreen";
    } else {
      document.documentElement.requestFullscreen();
      btnFs.textContent = "Exit fullscreen";
    }
  });

  document.addEventListener("fullscreenchange", () => {
    if (btnFs) btnFs.textContent = document.fullscreenElement ? "Exit fullscreen" : "Enter fullscreen";
  });

  btnMm?.addEventListener("click", () => {
    if (isCameraActive) stopCamera();
    useMouseMode = true;
    updateMouseBtn();
    updateGestureUI("Mouse control");
  });

  updateCameraBtn();
  updateMouseBtn();

  const clock = new THREE.Clock();

  function animate() {
    requestAnimationFrame(animate);

    const dt = Math.min(clock.getDelta(), 0.1);
    const elapsed = clock.getElapsedTime();

    handOpenness += (targetOpenness - handOpenness) * Math.min(dt * 5, 1);
    handOpenness = Math.max(0, Math.min(1, handOpenness));

    if (!exploded && handOpenness > EXPLODE_THRESHOLD) {
      exploded = true;
    } else if (exploded && handOpenness < RETURN_THRESHOLD) {
      exploded = false;
    }

    const percent = Math.round(handOpenness * 100);
    if (obEl) obEl.style.width = `${percent}%`;
    if (ovEl) ovEl.textContent = `${percent}%`;

    particlesMat.uniforms.uSpread.value = exploded ? 1 : 0;

    const positions = particlesGeo.attributes.position.array;

    if (exploded) {
      for (let i = 0; i < TOTAL; i++) {
        const idx = i * 3;
        positions[idx] += (explodeTargets[idx] - positions[idx]) * Math.min(dt, 0.02);
        positions[idx + 1] += (explodeTargets[idx + 1] - positions[idx + 1]) * Math.min(dt, 0.02);
        positions[idx + 2] += (explodeTargets[idx + 2] - positions[idx + 2]) * Math.min(dt, 0.02);
      }
    } else {
      for (let j = 0; j < TOTAL; j++) {
        const idx = j * 3;
        positions[idx] += (basePos[idx] - positions[idx]) * Math.min(dt * 3, 0.05);
        positions[idx + 1] += (basePos[idx + 1] - positions[idx + 1]) * Math.min(dt * 3, 0.05);
        positions[idx + 2] += (basePos[idx + 2] - positions[idx + 2]) * Math.min(dt * 3, 0.05);
      }

      particleGroup.rotation.y += dt * 0.12;
    }

    particlesGeo.attributes.position.needsUpdate = true;

    phraseCooldown -= dt;
    if (exploded && !phraseVisible && phraseCooldown <= 0) {
      showPhrase();
      phraseCooldown = 6 + Math.random() * 10;
    }
    if (!exploded && phraseVisible) hidePhrase();

    particlesMat.uniforms.uTime.value = elapsed;
    camera.position.x = Math.sin(elapsed * 0.06) * 4;
    camera.position.z = 16 + Math.cos(elapsed * 0.06) * 2;
    camera.lookAt(0, 0, 0);

    renderer.render(scene, camera);
  }

  animate();

  window.addEventListener("resize", () => {
    camera.aspect = window.innerWidth / window.innerHeight;
    camera.updateProjectionMatrix();
    renderer.setSize(window.innerWidth, window.innerHeight);
  });
})();
