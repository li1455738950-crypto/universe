// Page 2: Interactive Saturn Particle System
// Binary explode, zero jitter when idle

(function() {
  var canvas = document.getElementById('canvas-particles');
  if (!canvas) return;

  var renderer = new THREE.WebGLRenderer({ canvas: canvas, antialias: true, alpha: false });
  renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
  renderer.setSize(window.innerWidth, window.innerHeight);
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.toneMappingExposure = 1.3;
  renderer.outputColorSpace = THREE.SRGBColorSpace;

  var scene = new THREE.Scene();
  scene.background = new THREE.Color(0x000000);

  var camera = new THREE.PerspectiveCamera(55, window.innerWidth / window.innerHeight, 0.1, 120);
  camera.position.set(0, 3, 16);
  camera.lookAt(0, 0, 0);

  scene.add(new THREE.AmbientLight(0x111133, 0.2));
  var keyLight = new THREE.DirectionalLight(0x888888, 1);
  keyLight.position.set(8, 10, 8);
  scene.add(keyLight);

  // ========== PARAMETERS ==========
  var TOTAL = 11000;
  var SPHERE_N = 7000;
  var RING_N = 4000;
  var RING_TILT = 26.7 * Math.PI / 180;
  var SPHERE_RADIUS = 1.5;
  var RING_INNER = 2.3;
  var RING_OUTER = 3.6;
  var EXPLODE_THRESHOLD = 0.55;
  var RETURN_THRESHOLD = 0.25;

  var basePos = new Float32Array(TOTAL * 3);
  var curPos = new Float32Array(TOTAL * 3);
  var explodeTargets = new Float32Array(TOTAL * 3);  // Where each particle flies to when exploded
  var colors = new Float32Array(TOTAL * 3);
  var sizes = new Float32Array(TOTAL);
  var fadeThresholds = new Float32Array(TOTAL);

  // Generate sphere
  for (var i = 0; i < SPHERE_N; i++) {
    var phi = Math.acos(2 * Math.random() - 1);
    var theta = Math.random() * Math.PI * 2;
    var r = SPHERE_RADIUS + (Math.random() - 0.5) * 0.4;
    var idx = i * 3;
    basePos[idx]     = Math.sin(phi) * Math.cos(theta) * r;
    basePos[idx + 1] = Math.sin(phi) * Math.sin(theta) * r;
    basePos[idx + 2] = Math.cos(phi) * r;

    var col = new THREE.Color().setHSL(0.12 + Math.random() * 0.04, 0.7 + Math.random() * 0.3, 0.5 + Math.random() * 0.25);
    colors[idx] = col.r; colors[idx + 1] = col.g; colors[idx + 2] = col.b;

    sizes[i] = 0.1 + Math.random() * 0.042;
    fadeThresholds[i] = Math.random();
  }

  // Generate ring
  for (var j = 0; j < RING_N; j++) {
    var idx2 = (SPHERE_N + j) * 3;
    var angle2 = Math.random() * Math.PI * 2;
    var ringR = RING_INNER + Math.random() * (RING_OUTER - RING_INNER);
    var flatY = (Math.random() - 0.5) * 0.15;

    var lx = Math.cos(angle2) * ringR;
    var ly = flatY;
    var lz = Math.sin(angle2) * ringR;

    var cosT = Math.cos(RING_TILT);
    var sinT = Math.sin(RING_TILT);
    basePos[idx2]     = lx;
    basePos[idx2 + 1] = ly * cosT - lz * sinT;
    basePos[idx2 + 2] = ly * sinT + lz * cosT;

    var col = new THREE.Color().setHSL(0.12 + Math.random() * 0.04, 0.7 + Math.random() * 0.3, 0.5 + Math.random() * 0.25);
    colors[idx2] = col.r; colors[idx2 + 1] = col.g; colors[idx2 + 2] = col.b;

    sizes[SPHERE_N + j] = 0.1 + Math.random() * 0.028;
    fadeThresholds[SPHERE_N + j] = Math.random();
  }

  // Copy base to current
  curPos.set(basePos);

  // Pre-compute explode targets (random far positions)
  for (var k = 0; k < TOTAL; k++) {
    var ki = k * 3;
    var bx2 = basePos[ki], by2 = basePos[ki + 1], bz2 = basePos[ki + 2];
    var bd = Math.sqrt(bx2 * bx2 + by2 * by2 + bz2 * bz2) + 0.01;
    var spreadDist = 8 + Math.random() * 20;
    explodeTargets[ki]     = (bx2 / bd) * spreadDist + (Math.random() - 0.5) * 6;
    explodeTargets[ki + 1] = (by2 / bd) * spreadDist + (Math.random() - 0.5) * 6;
    explodeTargets[ki + 2] = (bz2 / bd) * spreadDist + (Math.random() - 0.5) * 6;
  }

  var particlesGeo = new THREE.BufferGeometry();
  particlesGeo.setAttribute('position', new THREE.BufferAttribute(curPos, 3));
  particlesGeo.setAttribute('color', new THREE.BufferAttribute(colors, 3));
  particlesGeo.setAttribute('size', new THREE.BufferAttribute(sizes, 1));
  particlesGeo.setAttribute('fadeThreshold', new THREE.BufferAttribute(fadeThresholds, 1));

  var particlesMat = new THREE.ShaderMaterial({
    uniforms: { uTime: { value: 0 }, uSpread: { value: 0 } },
    vertexShader: [
      'attribute float size;',
      'attribute float fadeThreshold;',
      'varying vec3 vColor;',
      'varying float vAlpha;',
      'uniform float uSpread;',
      'void main() {',
      '  vec4 mv = modelViewMatrix * vec4(position, 1.0);',
      '  float keep = 1.0 - smoothstep(fadeThreshold + 0.0, fadeThreshold + 0.05, uSpread);',
      '    float effSize = mix(size, 0.2 + size * 3.0, uSpread);',
      '    float s = effSize * (380.0 / -mv.z);',
      '  gl_PointSize = s * (0.55 + keep * 0.45);',
      '  gl_Position = projectionMatrix * mv;',
      '  vColor = color;',
      '  vAlpha = 0.45 + keep * 0.55;',
      '}'
    ].join('\n'),
    fragmentShader: [
      'varying vec3 vColor; varying float vAlpha;',
      'void main() {',
      '  float d = length(gl_PointCoord - 0.5) * 2.0;',
      '  if (d > 1.0) discard;',
      '  float a = 1.0 - smoothstep(0.0, 1.0, d);',
      '  gl_FragColor = vec4(vColor, pow(a, 1.5) * vAlpha);',
      '}'
    ].join('\n'),
    blending: THREE.AdditiveBlending, depthWrite: false,
    transparent: true, vertexColors: true,
  });

  var particleGroup = new THREE.Points(particlesGeo, particlesMat);
  scene.add(particleGroup);

  // ========== STATE ==========
  var exploded = false;
  var handOpenness = 0;
  var targetOpenness = 0;
  var isCameraActive = false;
  var useMouseMode = true;

  // ========== MEDIAPIPE ==========
  var videoEl = document.getElementById('webcam');
  var handsInstance = null;

  function initHandTracking() {
    if (typeof Hands === 'undefined') return;
    handsInstance = new Hands({
      locateFile: function(f) { return 'https://cdn.jsdelivr.net/npm/@mediapipe/hands/' + f; }
    });
    handsInstance.setOptions({
      maxNumHands: 1, modelComplexity: 1,
      minDetectionConfidence: 0.7, minTrackingConfidence: 0.5,
    });
    handsInstance.onResults(onHandResults);
  }

  function onHandResults(results) {
    if (!results.multiHandLandmarks || results.multiHandLandmarks.length === 0) {
      targetOpenness = Math.max(0, targetOpenness - 0.03);
      updateGestureUI('未检测到手');
      return;
    }
    var lm = results.multiHandLandmarks[0];
    var wrist = lm[0];
    var tips = [4, 8, 12, 16, 20];
    var dist = 0;
    for (var ti = 0; ti < tips.length; ti++) {
      var dx = lm[tips[ti]].x - wrist.x;
      var dy = lm[tips[ti]].y - wrist.y;
      var dz = lm[tips[ti]].z - wrist.z;
      dist += Math.sqrt(dx * dx + dy * dy + dz * dz);
    }
    dist /= tips.length;
    targetOpenness = Math.max(0, Math.min(1, (dist - 0.15) / 0.35));
    updateGestureUI(targetOpenness < 0.2 ? '握拳' : targetOpenness < 0.5 ? '半开' : targetOpenness < 0.8 ? '张开' : '完全展开');
  }

  async function startCamera() {
    try {
      var stream = await navigator.mediaDevices.getUserMedia({ video: { width: 640, height: 480 } });
      videoEl.srcObject = stream;
      await videoEl.play();
      isCameraActive = true; useMouseMode = false;
      updateCameraBtn(); updateMouseBtn();
      if (!handsInstance) initHandTracking();
      (function loop() {
        if (!isCameraActive) return;
        if (handsInstance && videoEl.readyState >= 2) handsInstance.send({ image: videoEl });
        requestAnimationFrame(function() { setTimeout(loop, 50); });
      })();
    } catch (e) {
      alert('无法访问摄像头，使用鼠标模式');
      useMouseMode = true; updateMouseBtn();
    }
  }

  function stopCamera() {
    isCameraActive = false;
    if (videoEl.srcObject) { videoEl.srcObject.getTracks().forEach(function(t){t.stop();}); videoEl.srcObject = null; }
    useMouseMode = true; targetOpenness = 0;
    updateGestureUI('鼠标控制'); updateCameraBtn(); updateMouseBtn();
  }

  // ========== UI ==========
  var gsEl = document.getElementById('gesture-state');
  var obEl = document.getElementById('openness-bar');
  var ovEl = document.getElementById('openness-value');
  var ptEl = document.getElementById('phrase-text');
  var btnCam = document.getElementById('btn-camera');
  var btnFs = document.getElementById('btn-fullscreen');
  var btnMm = document.getElementById('btn-mouse-mode');

  function updateGestureUI(t) { if (gsEl) gsEl.textContent = t; }
  function updateCameraBtn() { if (btnCam) btnCam.textContent = isCameraActive ? '关闭摄像头' : '开启摄像头'; }
  function updateMouseBtn() { if (btnMm) btnMm.classList.toggle('active', useMouseMode); }

  // ========== PHRASES ==========
  var phraseVis = false;
  var phraseTO = null;
  var phraseCD = 0;

  function showPhrase() {
    if (phraseVis) return;
    var p = window.PhraseManager ? window.PhraseManager.getRandom() : '✨';
    ptEl.textContent = p;
    ptEl.classList.add('visible');
    phraseVis = true;
    if (phraseTO) clearTimeout(phraseTO);
    phraseTO = setTimeout(hidePhrase, 4500);
  }

  function hidePhrase() {
    ptEl.classList.remove('visible');
    phraseVis = false;
    if (phraseTO) clearTimeout(phraseTO);
  }

  // ========== MOUSE ==========
  var mouseY = 0.5;
  document.addEventListener('mousemove', function(e) {
    if (!useMouseMode) return;
    mouseY = e.clientY / window.innerHeight;
    targetOpenness = 1 - mouseY;
  });
  document.addEventListener('touchmove', function(e) {
    if (!useMouseMode) return;
    mouseY = e.touches[0].clientY / window.innerHeight;
    targetOpenness = 1 - mouseY;
  }, { passive: true });

  // ========== BUTTONS ==========
  if (btnCam) btnCam.addEventListener('click', function() { isCameraActive ? stopCamera() : startCamera(); });
  if (btnFs) btnFs.addEventListener('click', function() {
    if (document.fullscreenElement) { document.exitFullscreen(); btnFs.textContent = '全屏模式'; }
    else { document.documentElement.requestFullscreen(); btnFs.textContent = '退出全屏'; }
  });
  document.addEventListener('fullscreenchange', function() {
    if (btnFs) btnFs.textContent = document.fullscreenElement ? '退出全屏' : '全屏模式';
  });
  if (btnMm) btnMm.addEventListener('click', function() {
    if (isCameraActive) stopCamera();
    useMouseMode = true; updateMouseBtn(); updateGestureUI('鼠标控制');
  });

  // ========== ANIMATION ==========
  var clock2 = new THREE.Clock();

  function animate() {
    requestAnimationFrame(animate);
    var dt = Math.min(clock2.getDelta(), 0.1);
    var t = clock2.getElapsedTime();

    // Smooth openness
    handOpenness += (targetOpenness - handOpenness) * Math.min(dt * 5, 1);
    handOpenness = Math.max(0, Math.min(1, handOpenness));

    // Binary explode / return
    var wasExploded = exploded;
    if (!exploded && handOpenness > EXPLODE_THRESHOLD) {
      exploded = true;
    } else if (exploded && handOpenness < RETURN_THRESHOLD) {
      exploded = false;
    }

    var pct = Math.round(handOpenness * 100);
    if (obEl) obEl.style.width = pct + '%';
    if (ovEl) ovEl.textContent = pct + '%';

    particlesMat.uniforms.uSpread.value = exploded ? 1.0 : 0.0;

    var pa = particlesGeo.attributes.position.array;

    if (exploded) {
      // Lerp toward explode targets
      for (var i = 0; i < TOTAL; i++) {
        var idx = i * 3;
        var tx = explodeTargets[idx], ty = explodeTargets[idx + 1], tz = explodeTargets[idx + 2];
        var speed = 1.0;
        pa[idx]     += (tx - pa[idx]) * Math.min(dt * speed, 0.02);
        pa[idx + 1] += (ty - pa[idx + 1]) * Math.min(dt * speed, 0.02);
        pa[idx + 2] += (tz - pa[idx + 2]) * Math.min(dt * speed, 0.02);
      }
    } else {
      // Lerp back to base positions
      for (var j = 0; j < TOTAL; j++) {
        var jdx = j * 3;
        var bx = basePos[jdx], by = basePos[jdx + 1], bz = basePos[jdx + 2];
        var spd = 3.0;
        pa[jdx]     += (bx - pa[jdx]) * Math.min(dt * spd, 0.05);
        pa[jdx + 1] += (by - pa[jdx + 1]) * Math.min(dt * spd, 0.05);
        pa[jdx + 2] += (bz - pa[jdx + 2]) * Math.min(dt * spd, 0.05);
      }
      // Slow rotation
      particleGroup.rotation.y += dt * 0.12;
    }

    particlesGeo.attributes.position.needsUpdate = true;

    // Phrases
    phraseCD -= dt;
    if (exploded && !phraseVis && phraseCD <= 0) {
      showPhrase();
      phraseCD = 6 + Math.random() * 10;
    }
    if (!exploded && phraseVis) hidePhrase();

    particlesMat.uniforms.uTime.value = t;

    camera.position.x = Math.sin(t * 0.06) * 4;
    camera.position.z = 16 + Math.cos(t * 0.06) * 2;
    camera.lookAt(0, 0, 0);

    renderer.render(scene, camera);
  }

  animate();

  window.addEventListener('resize', function() {
    camera.aspect = window.innerWidth / window.innerHeight;
    camera.updateProjectionMatrix();
    renderer.setSize(window.innerWidth, window.innerHeight);
  });

})();
