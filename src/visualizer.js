import * as THREE from 'three';
import { EffectComposer } from 'three/addons/postprocessing/EffectComposer.js';
import { RenderPass } from 'three/addons/postprocessing/RenderPass.js';
import { UnrealBloomPass } from 'three/addons/postprocessing/UnrealBloomPass.js';

export class Visualizer {
  constructor() {
    this.scene = new THREE.Scene();
    this.scene.fog = new THREE.FogExp2(0x000000, 0.02);

    this.camera = new THREE.PerspectiveCamera(75, window.innerWidth / window.innerHeight, 0.1, 1000);
    this.camera.position.z = 40;

    this.renderer = new THREE.WebGLRenderer({ antialias: false, alpha: true, powerPreference: "high-performance" });
    this.renderer.setSize(window.innerWidth, window.innerHeight);
    this.renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
    this.renderer.toneMapping = THREE.ReinhardToneMapping;
    this.renderer.toneMappingExposure = 1.5;
    document.body.appendChild(this.renderer.domElement);

    this.composer = new EffectComposer(this.renderer);
    const renderPass = new RenderPass(this.scene, this.camera);
    this.composer.addPass(renderPass);

    this.bloomPass = new UnrealBloomPass(new THREE.Vector2(window.innerWidth, window.innerHeight), 1.5, 0.4, 0.85);
    this.bloomPass.threshold = 0.0;
    this.bloomPass.strength = 2.0;
    this.bloomPass.radius = 0.5;
    this.composer.addPass(this.bloomPass);

    this.settings = {
      mode: 'Core Reactor',
      color: '#ff00cc',
      secondaryColor: '#3333ff',
      intensity: 1.5,
      rotationSpeed: 1.0
    };

    this.objects = [];
    this.clock = new THREE.Clock();
    this.pixelImageData = null;

    this.initLights();
    this.setupModes();
    this.setMode(this.settings.mode);

    window.addEventListener('resize', this.onWindowResize.bind(this));
  }

  initLights() {
    const ambientLight = new THREE.AmbientLight(0xffffff, 0.2);
    this.scene.add(ambientLight);

    this.pointLight = new THREE.PointLight(this.settings.color, 2, 100);
    this.scene.add(this.pointLight);
  }

  setImage(img) {
    const canvas = document.createElement('canvas');
    const ctx = canvas.getContext('2d');

    // Scale image down for performance (e.g., max 150x150)
    const maxSize = 150;
    let width = img.width;
    let height = img.height;
    if (width > height) {
      if (width > maxSize) {
        height *= maxSize / width;
        width = maxSize;
      }
    } else {
      if (height > maxSize) {
        width *= maxSize / height;
        height = maxSize;
      }
    }

    width = Math.floor(width);
    height = Math.floor(height);

    canvas.width = width;
    canvas.height = height;
    ctx.drawImage(img, 0, 0, width, height);

    this.pixelImageData = {
      data: ctx.getImageData(0, 0, width, height).data,
      width: width,
      height: height
    };

    if (this.settings.mode === 'Pixel Dancer') {
      this.setMode('Pixel Dancer');
    }
  }

  setupModes() {
    this.modes = {
      'Core Reactor': this.createCoreReactor.bind(this),
      'Liquid Ocean': this.createLiquidOcean.bind(this),
      'Hyperspace': this.createHyperspace.bind(this),
      'Stage Spectrogram': this.createStageSpectrogram.bind(this),
      'Pixel Dancer': this.createPixelDancer.bind(this),
      'Neon Sphere': this.createNeonSphere.bind(this),
      'Equalizer Grid': this.createEqualizerGrid.bind(this),
      'Particle Tunnel': this.createParticleTunnel.bind(this),
      'Cyber Ring': this.createCyberRing.bind(this),
      'Fractal Wave': this.createFractalWave.bind(this)
    };
  }

  clearScene() {
    this.objects.forEach(obj => {
      this.scene.remove(obj);
      if (obj.geometry) obj.geometry.dispose();
      if (obj.material) {
        if (Array.isArray(obj.material)) obj.material.forEach(m => m.dispose());
        else obj.material.dispose();
      }
    });
    this.objects = [];
  }

  setMode(modeName) {
    this.clearScene();
    this.settings.mode = modeName;
    if (this.modes[modeName]) {
      this.modes[modeName]();
    }
    const bloomModes = ['Core Reactor', 'Liquid Ocean', 'Hyperspace', 'Stage Spectrogram'];
    if (this.bloomPass) {
      this.bloomPass.enabled = bloomModes.includes(modeName);
      if (modeName === 'Hyperspace') {
         this.bloomPass.strength = 1.0;
      } else {
         this.bloomPass.strength = 2.0;
      }
    }
  }

  createCoreReactor() {
    console.trace("here!");
    // Inner solid core
    const coreGeo = new THREE.IcosahedronGeometry(8, 3);
    const coreMat = new THREE.MeshPhysicalMaterial({
      color: 0x000000,
      emissive: new THREE.Color(this.settings.color),
      // emissiveIntensity: 1.0,
      roughness: 0.2,
      metalness: 1.0
    });
    this.coreMesh = new THREE.Mesh(coreGeo, coreMat);
    this.scene.add(this.coreMesh);
    this.objects.push(this.coreMesh);

    // Outer wireframe reactive shell
    const shellGeo = new THREE.IcosahedronGeometry(12, 3);
    shellGeo.userData.originalPositions = new Float32Array(shellGeo.attributes.position.array);
    const shellMat = new THREE.MeshStandardMaterial({
      color: new THREE.Color(this.settings.secondaryColor),
      emissive: new THREE.Color(this.settings.secondaryColor),
      // emissiveIntensity: 0.5,
      wireframe: true,
      transparent: true,
      opacity: 0.8
    });
    this.shellMesh = new THREE.Mesh(shellGeo, shellMat);
    this.scene.add(this.shellMesh);
    this.objects.push(this.shellMesh);

    // Floating debris
    const debrisGeo = new THREE.BufferGeometry();
    const debrisCount = 1000;
    const debrisPos = new Float32Array(debrisCount * 3);
    for (let i = 0; i < debrisCount * 3; i++) debrisPos[i] = (Math.random() - 0.5) * 100;
    debrisGeo.setAttribute('position', new THREE.BufferAttribute(debrisPos, 3));
    const debrisMat = new THREE.PointsMaterial({ color: 0xffffff, size: 0.2 });
    this.debrisSystem = new THREE.Points(debrisGeo, debrisMat);
    this.scene.add(this.debrisSystem);
    this.objects.push(this.debrisSystem);

    this.camera.position.set(0, 0, 40);
  }

  createLiquidOcean() {
    this.oceanLayers = [];
    const size = 200;
    const segments = 60;

    const geoMesh = new THREE.PlaneGeometry(size, size, segments, segments);
    geoMesh.rotateX(-Math.PI / 2);
    geoMesh.userData.originalPositions = new Float32Array(geoMesh.attributes.position.array);
    const matMesh = new THREE.MeshStandardMaterial({
      color: new THREE.Color(this.settings.secondaryColor),
      emissive: new THREE.Color(this.settings.color),
      emissiveIntensity: 0.2,
      wireframe: true,
      transparent: true,
      opacity: 0.6
    });
    const oceanMesh = new THREE.Mesh(geoMesh, matMesh);
    oceanMesh.position.y = -15;
    this.scene.add(oceanMesh);
    this.objects.push(oceanMesh);
    this.oceanLayers.push({ type: 'mesh', obj: oceanMesh });

    const matPoints = new THREE.PointsMaterial({
      color: new THREE.Color(this.settings.color),
      size: 0.5,
      transparent: true,
      blending: THREE.AdditiveBlending
    });
    const oceanPoints = new THREE.Points(geoMesh, matPoints);
    oceanPoints.position.y = -14.5;
    this.scene.add(oceanPoints);
    this.objects.push(oceanPoints);
    this.oceanLayers.push({ type: 'points', obj: oceanPoints });

    const sunGeo = new THREE.CircleGeometry(30, 64);
    const sunMat = new THREE.MeshBasicMaterial({
      color: new THREE.Color(this.settings.color),
      fog: false
    });
    this.oceanSun = new THREE.Mesh(sunGeo, sunMat);
    this.oceanSun.position.set(0, 10, -90);
    this.scene.add(this.oceanSun);
    this.objects.push(this.oceanSun);

    this.camera.position.set(0, -5, 60);
    this.camera.lookAt(0, 0, 0);
  }

  createHyperspace() {
    const particleCount = 10000;
    const geometry = new THREE.BufferGeometry();
    const positions = new Float32Array(particleCount * 3);
    const colors = new Float32Array(particleCount * 3);

    const color1 = new THREE.Color(this.settings.color);
    const color2 = new THREE.Color(this.settings.secondaryColor);

    for (let i = 0; i < particleCount; i++) {
      const theta = Math.random() * Math.PI * 2;
      const radius = 10 + Math.random() * 30;
      const z = (Math.random() - 0.5) * 400;

      positions[i * 3] = Math.cos(theta) * radius;
      positions[i * 3 + 1] = Math.sin(theta) * radius;
      positions[i * 3 + 2] = z;

      const mixedColor = color1.clone().lerp(color2, Math.random());
      colors[i * 3] = mixedColor.r;
      colors[i * 3 + 1] = mixedColor.g;
      colors[i * 3 + 2] = mixedColor.b;
    }

    geometry.setAttribute('position', new THREE.BufferAttribute(positions, 3));
    geometry.setAttribute('color', new THREE.BufferAttribute(colors, 3));
    geometry.userData.originalPositions = new Float32Array(positions);

    const material = new THREE.PointsMaterial({
      size: 0.5,
      vertexColors: true,
      blending: THREE.AdditiveBlending,
      transparent: true
    });

    this.hyperSystem = new THREE.Points(geometry, material);
    this.scene.add(this.hyperSystem);
    this.objects.push(this.hyperSystem);

    this.camera.position.set(0, 0, 50);
  }

  createStageSpectrogram() {
    const barsCount = 256;
    const radius = 30;
    const geometry = new THREE.CylinderGeometry(0.5, 0.5, 1, 10);
    // Move pivot to bottom
    geometry.translate(0, 0.5, 0);

    const material = new THREE.MeshStandardMaterial({
      color: new THREE.Color(this.settings.color),
      // emissive: new THREE.Color(this.settings.secondaryColor),
      emissiveIntensity: 0.5,
      roughness: 0.2,
      metalness: 0.8
    });

    this.spectroInstanced = new THREE.InstancedMesh(geometry, material, barsCount);

    const dummy = new THREE.Object3D();
    for (let i = 0; i < barsCount; i++) {
      const theta = (i / barsCount) * Math.PI * 2;
      dummy.position.set(Math.cos(theta) * radius, -10, Math.sin(theta) * radius);
      // Look away from center
      dummy.rotation.y = -theta;
      dummy.updateMatrix();
      this.spectroInstanced.setMatrixAt(i, dummy.matrix);
    }

    this.scene.add(this.spectroInstanced);
    this.objects.push(this.spectroInstanced);

    // Floor grid
    const grid = new THREE.GridHelper(100, 50, this.settings.color, 0x111111);
    grid.position.y = -10;
    this.scene.add(grid);
    this.objects.push(grid);

    this.camera.position.set(0, 0, 0);
  }

  createPixelDancer() {
    if (!this.pixelImageData) {
      // Dummy particles if no image
      const geo = new THREE.BufferGeometry();
      const pos = new Float32Array(3);
      geo.setAttribute('position', new THREE.BufferAttribute(pos, 3));
      this.pixelSystem = new THREE.Points(geo, new THREE.PointsMaterial());
      this.scene.add(this.pixelSystem);
      this.objects.push(this.pixelSystem);
      return;
    }

    const { data, width, height } = this.pixelImageData;
    const particleCount = width * height;

    const geometry = new THREE.BufferGeometry();
    const positions = new Float32Array(particleCount * 3);
    const colors = new Float32Array(particleCount * 3);

    // Scale factors to fit on screen
    const scale = 40 / Math.max(width, height);
    const offsetX = (width * scale) / 2;
    const offsetY = (height * scale) / 2;

    for (let y = 0; y < height; y++) {
      for (let x = 0; x < width; x++) {
        const i = (y * width + x);
        const i4 = i * 4;

        // Skip fully transparent pixels
        if (data[i4 + 3] === 0) continue;

        positions[i * 3] = (x * scale) - offsetX;
        positions[i * 3 + 1] = -(y * scale) + offsetY; // Flip Y
        positions[i * 3 + 2] = 0;

        colors[i * 3] = data[i4] / 255;
        colors[i * 3 + 1] = data[i4 + 1] / 255;
        colors[i * 3 + 2] = data[i4 + 2] / 255;
      }
    }

    geometry.setAttribute('position', new THREE.BufferAttribute(positions, 3));
    geometry.setAttribute('color', new THREE.BufferAttribute(colors, 3));
    geometry.userData.originalPositions = new Float32Array(positions);

    const material = new THREE.PointsMaterial({
      size: scale * 1.0,
      vertexColors: true,
      blending: THREE.NormalBlending,
      transparent: true,
      depthWrite: false
    });

    this.pixelSystem = new THREE.Points(geometry, material);
    this.scene.add(this.pixelSystem);
    this.objects.push(this.pixelSystem);

    this.camera.position.set(0, 0, 40);
    this.camera.lookAt(0, 0, 0);
  }

  createNeonSphere() {
    const geometry = new THREE.IcosahedronGeometry(10, 4);
    const positionAttribute = geometry.attributes.position;
    geometry.userData.originalPositions = new Float32Array(positionAttribute.count * 3);
    for (let i = 0; i < positionAttribute.count; i++) {
      geometry.userData.originalPositions[i * 3] = positionAttribute.getX(i);
      geometry.userData.originalPositions[i * 3 + 1] = positionAttribute.getY(i);
      geometry.userData.originalPositions[i * 3 + 2] = positionAttribute.getZ(i);
    }
    const material = new THREE.MeshPhysicalMaterial({
      color: new THREE.Color(this.settings.color),
      emissive: new THREE.Color(this.settings.color),
      emissiveIntensity: 0.1,
      wireframe: true,
      transparent: true,
      opacity: 0.8,
      roughness: 0.2,
      metalness: 0.8
    });
    this.mainObject = new THREE.Mesh(geometry, material);
    this.scene.add(this.mainObject);
    this.objects.push(this.mainObject);
    this.camera.position.set(0, 0, 30);
    this.camera.lookAt(0, 0, 0);
  }

  createEqualizerGrid() {
    this.bars = [];
    const gridSize = 20;
    const spacing = 1.5;
    const offset = (gridSize * spacing) / 2;
    const geometry = new THREE.BoxGeometry(1, 1, 1);
    const material = new THREE.MeshPhysicalMaterial({
      color: new THREE.Color(this.settings.secondaryColor),
      emissive: new THREE.Color(this.settings.secondaryColor),
      emissiveIntensity: 0.5,
      roughness: 0.1,
      metalness: 0.8
    });
    for (let i = 0; i < gridSize; i++) {
      for (let j = 0; j < gridSize; j++) {
        const mesh = new THREE.Mesh(geometry, material);
        mesh.position.x = (i * spacing) - offset;
        mesh.position.z = (j * spacing) - offset;
        mesh.position.y = 0;
        const dx = mesh.position.x;
        const dz = mesh.position.z;
        mesh.userData.dist = Math.sqrt(dx * dx + dz * dz);
        this.scene.add(mesh);
        this.objects.push(mesh);
        this.bars.push(mesh);
      }
    }
    this.camera.position.set(0, 20, 30);
    this.camera.lookAt(0, 0, 0);
  }

  createParticleTunnel() {
    this.tunnelParticles = [];
    const color1 = new THREE.Color(this.settings.color);
    const color2 = new THREE.Color(this.settings.secondaryColor);
    for (let layer = 0; layer < 3; layer++) {
      const particleCount = 1500 + (layer * 500);
      const geometry = new THREE.BufferGeometry();
      const positions = new Float32Array(particleCount * 3);
      const colors = new Float32Array(particleCount * 3);
      const baseRadius = 5 + (layer * 8);
      for (let i = 0; i < particleCount; i++) {
        const theta = Math.random() * Math.PI * 2;
        const radius = baseRadius + (Math.random() - 0.5) * 4;
        const z = (Math.random() - 0.5) * 150;
        positions[i * 3] = Math.cos(theta) * radius;
        positions[i * 3 + 1] = Math.sin(theta) * radius;
        positions[i * 3 + 2] = z;
        const mixedColor = color1.clone().lerp(color2, Math.random());
        colors[i * 3] = mixedColor.r;
        colors[i * 3 + 1] = mixedColor.g;
        colors[i * 3 + 2] = mixedColor.b;
      }
      geometry.setAttribute('position', new THREE.BufferAttribute(positions, 3));
      geometry.setAttribute('color', new THREE.BufferAttribute(colors, 3));
      const material = new THREE.PointsMaterial({
        size: 0.3 + (layer * 0.2),
        vertexColors: true,
        transparent: true,
        opacity: 0.9,
        blending: THREE.AdditiveBlending
      });
      const system = new THREE.Points(geometry, material);
      this.scene.add(system);
      this.objects.push(system);
      this.tunnelParticles.push({ system, baseRadius });
    }
    this.tunnelRings = [];
    for (let i = 0; i < 10; i++) {
      const ringGeo = new THREE.TorusGeometry(15, 0.2, 8, 64);
      const ringMat = new THREE.MeshBasicMaterial({ color: this.settings.color, transparent: true, opacity: 0.3, blending: THREE.AdditiveBlending });
      const ring = new THREE.Mesh(ringGeo, ringMat);
      ring.position.z = -150 + (i * 30);
      this.scene.add(ring);
      this.objects.push(ring);
      this.tunnelRings.push(ring);
    }
    this.camera.position.set(0, 0, 40);
    this.camera.lookAt(0, 0, 0);
  }

  createCyberRing() {
    this.cyberRings = [];
    const ringRadii = [15, 20, 25];
    ringRadii.forEach((radius, index) => {
      const segments = 128 + (index * 64);
      const geometry = new THREE.BufferGeometry();
      const positions = new Float32Array(segments * 3);
      for (let i = 0; i < segments; i++) {
        const theta = (i / segments) * Math.PI * 2;
        positions[i * 3] = Math.cos(theta) * radius;
        positions[i * 3 + 1] = Math.sin(theta) * radius;
        positions[i * 3 + 2] = 0;
      }
      geometry.setAttribute('position', new THREE.BufferAttribute(positions, 3));
      geometry.userData.originalPositions = new Float32Array(positions);
      const material = new THREE.LineBasicMaterial({
        color: index % 2 === 0 ? new THREE.Color(this.settings.color) : new THREE.Color(this.settings.secondaryColor),
        linewidth: 2,
        transparent: true,
        opacity: 0.9
      });
      const ring = new THREE.LineLoop(geometry, material);
      ring.rotation.x = index * 0.2;
      ring.rotation.y = index * 0.1;
      this.scene.add(ring);
      this.objects.push(ring);
      this.cyberRings.push(ring);
    });
    const spikeGeo = new THREE.ConeGeometry(0.5, 5, 4);
    const spikeMat = new THREE.MeshBasicMaterial({ color: this.settings.secondaryColor, wireframe: true });
    this.spikes = [];
    for (let i = 0; i < 8; i++) {
      const spike = new THREE.Mesh(spikeGeo, spikeMat);
      const angle = (i / 8) * Math.PI * 2;
      spike.position.x = Math.cos(angle) * 5;
      spike.position.y = Math.sin(angle) * 5;
      spike.rotation.z = angle - Math.PI / 2;
      this.scene.add(spike);
      this.objects.push(spike);
      this.spikes.push({ mesh: spike, angle: angle });
    }
    this.bgGrid = new THREE.GridHelper(200, 40, this.settings.color, 0x222222);
    this.bgGrid.position.z = -50;
    this.bgGrid.rotation.x = Math.PI / 2;
    this.scene.add(this.bgGrid);
    this.objects.push(this.bgGrid);
    this.camera.position.set(0, 0, 40);
    this.camera.lookAt(0, 0, 0);
  }

  createFractalWave() {
    this.wavePlanes = [];
    const bottomGeo = new THREE.PlaneGeometry(150, 150, 100, 100);
    bottomGeo.rotateX(-Math.PI / 2);
    bottomGeo.userData.originalPositions = new Float32Array(bottomGeo.attributes.position.array);
    const matBottom = new THREE.MeshStandardMaterial({
      color: new THREE.Color(this.settings.secondaryColor),
      emissive: new THREE.Color(this.settings.color),
      emissiveIntensity: 0.2,
      wireframe: true,
      roughness: 0.2,
      metalness: 1.0
    });
    const bottomPlane = new THREE.Mesh(bottomGeo, matBottom);
    bottomPlane.position.y = -15;
    this.scene.add(bottomPlane);
    this.objects.push(bottomPlane);
    this.wavePlanes.push(bottomPlane);

    const topGeo = new THREE.PlaneGeometry(150, 150, 100, 100);
    topGeo.rotateX(Math.PI / 2);
    topGeo.userData.originalPositions = new Float32Array(topGeo.attributes.position.array);
    const matTop = new THREE.MeshStandardMaterial({
      color: new THREE.Color(this.settings.color),
      emissive: new THREE.Color(this.settings.secondaryColor),
      emissiveIntensity: 0.1,
      wireframe: true,
      roughness: 0.5,
      metalness: 0.8
    });
    const topPlane = new THREE.Mesh(topGeo, matTop);
    topPlane.position.y = 15;
    this.scene.add(topPlane);
    this.objects.push(topPlane);
    this.wavePlanes.push(topPlane);

    this.waveOrbs = [];
    const orbGeo = new THREE.SphereGeometry(1, 16, 16);
    const orbMat = new THREE.MeshBasicMaterial({ color: 0xffffff });
    for (let i = 0; i < 15; i++) {
      const orb = new THREE.Mesh(orbGeo, orbMat);
      orb.position.set((Math.random() - 0.5) * 100, (Math.random() - 0.5) * 10, (Math.random() - 0.5) * 100);
      this.scene.add(orb);
      this.objects.push(orb);
      this.waveOrbs.push(orb);
    }
    this.camera.position.set(0, 0, 40);
    this.camera.lookAt(0, 0, 0);
  }

  update(audioData) {
    const delta = this.clock.getDelta();
    const time = this.clock.getElapsedTime();

    if (!audioData) return;

    this.pointLight.intensity = 2 + audioData.bass * 10 * this.settings.intensity;
    this.pointLight.color.set(this.settings.color);

    if (this.settings.mode === 'Core Reactor' && this.coreMesh) {
      this.coreMesh.rotation.y += delta * this.settings.rotationSpeed;
      this.coreMesh.material.emissive.set(this.settings.color);
      this.coreMesh.material.emissiveIntensity = 1 + audioData.bass * 5 * this.settings.intensity;

      this.shellMesh.rotation.y -= delta * this.settings.rotationSpeed * 1.5;
      this.shellMesh.material.color.set(this.settings.secondaryColor);
      this.shellMesh.material.emissive.set(this.settings.secondaryColor);

      const positions = this.shellMesh.geometry.attributes.position;
      const originals = this.shellMesh.geometry.userData.originalPositions;

      for (let i = 0; i < positions.count; i++) {
        const ox = originals[i * 3];
        const oy = originals[i * 3 + 1];
        const oz = originals[i * 3 + 2];
        const freqIdx = Math.floor((i / positions.count) * audioData.raw.length * 0.5);
        const freq = audioData.raw[freqIdx] / 255;

        const scale = 1 + (audioData.bass * 0.5 * this.settings.intensity) + (freq * 0.5 * this.settings.intensity);
        positions.setXYZ(i, ox * scale, oy * scale, oz * scale);
      }
      positions.needsUpdate = true;

      this.debrisSystem.rotation.y += delta * 0.2;
      this.debrisSystem.material.color.set(this.settings.secondaryColor);

    } else if (this.settings.mode === 'Liquid Ocean' && this.oceanLayers) {
      this.oceanSun.material.color.set(this.settings.color);
      const sunScale = 1 + (audioData.bass * 0.3 * this.settings.intensity);
      this.oceanSun.scale.set(sunScale, sunScale, 1);
      this.oceanSun.position.y = 10 + (audioData.bass * 5);

      this.oceanLayers.forEach(layer => {
        const positions = layer.obj.geometry.attributes.position;
        const originals = layer.obj.geometry.userData.originalPositions;

        if (layer.type === 'mesh') {
          layer.obj.material.color.set(this.settings.secondaryColor);
          layer.obj.material.emissive.set(this.settings.color);
          layer.obj.material.emissiveIntensity = audioData.bass * this.settings.intensity;
        } else {
          layer.obj.material.color.set(this.settings.color);
        }

        for (let i = 0; i < positions.count; i++) {
          const ox = originals[i * 3];
          const oz = originals[i * 3 + 2];

          const scrollZ = oz + time * 20 * this.settings.rotationSpeed;
          const waveX = Math.sin(ox * 0.05) * 2;
          const waveZ = Math.cos(scrollZ * 0.05) * 3;

          const bassImpact = audioData.bass * 10 * this.settings.intensity;
          const centerPulse = Math.exp(-Math.abs(ox) * 0.02) * Math.sin(scrollZ * 0.1) * bassImpact;

          positions.setY(i, waveX + waveZ + centerPulse);
        }
        positions.needsUpdate = true;
      });

      this.camera.position.x = Math.sin(time * 0.2) * 10;
      this.camera.position.y = -5 + (audioData.mid * 5);
      this.camera.position.z = 60;
      this.camera.lookAt(0, 0, -50);

    } else if (this.settings.mode === 'Hyperspace' && this.hyperSystem) {
      const positions = this.hyperSystem.geometry.attributes.position.array;
      const originals = this.hyperSystem.geometry.userData.originalPositions;
      const speed = 100 * this.settings.rotationSpeed * (1 + audioData.bass * 2);

      for (let i = 0; i < positions.length / 3; i++) {
        originals[i * 3 + 2] += delta * speed;
        if (originals[i * 3 + 2] > 200) {
          originals[i * 3 + 2] = -200;
        }

        // Swirl effect
        const radiusPulse = 1 + (audioData.mid * 0.05 * this.settings.intensity);
        positions[i * 3] = originals[i * 3] * radiusPulse;
        positions[i * 3 + 1] = originals[i * 3 + 1] * radiusPulse;
        positions[i * 3 + 2] = originals[i * 3 + 2];
      }
      this.hyperSystem.geometry.attributes.position.needsUpdate = true;
      this.hyperSystem.rotation.z += delta * this.settings.rotationSpeed;

    } else if (this.settings.mode === 'Stage Spectrogram' && this.spectroInstanced) {
      const dummy = new THREE.Object3D();
      const barsCount = 256;
      const radius = 30;

      for (let i = 0; i < barsCount; i++) {
        const theta = (i / barsCount) * Math.PI * 2;
        const freqIdx = Math.floor(Math.abs(i - barsCount / 2) / (barsCount / 2) * (audioData.raw.length * 0.5));
        const freq = audioData.raw[freqIdx] / 255.0;

        const height = Math.max(0.1, freq * 30 * this.settings.intensity);

        dummy.position.set(Math.cos(theta) * radius, -10, Math.sin(theta) * radius);
        dummy.rotation.y = -theta;
        dummy.scale.set(1, height, 1);
        dummy.updateMatrix();
        this.spectroInstanced.setMatrixAt(i, dummy.matrix);
      }
      this.spectroInstanced.instanceMatrix.needsUpdate = true;
      this.spectroInstanced.material.color.set(this.settings.color);
      this.spectroInstanced.material.emissive.set(this.settings.secondaryColor);
      this.spectroInstanced.material.emissiveIntensity = audioData.bass * this.settings.intensity;

      // Camera spins in center
      this.camera.position.x = Math.sin(time * 0.5 * this.settings.rotationSpeed) * 5;
      this.camera.position.z = Math.cos(time * 0.5 * this.settings.rotationSpeed) * 5;
      this.camera.lookAt(0, 0, 0);

    } else if (this.settings.mode === 'Pixel Dancer' && this.pixelSystem && this.pixelImageData) {
      const positions = this.pixelSystem.geometry.attributes.position.array;
      const originals = this.pixelSystem.geometry.userData.originalPositions;
      const particleCount = positions.length / 3;

      // Simple physics/dance simulation
      for (let i = 0; i < particleCount; i++) {
        const ox = originals[i * 3];
        const oy = originals[i * 3 + 1];
        const oz = originals[i * 3 + 2];

        // Randomize frequency bin for a chaotic dance
        const freqIdx = Math.floor((i % 1024) / 1024 * audioData.raw.length * 0.5);
        const freq = audioData.raw[freqIdx] / 255;

        // Base displacement based on bass
        const zDisplacement = freq * 20 * this.settings.intensity * (audioData.bass * 2);

        // Add some noise based on time
        const noiseX = Math.sin(time * 5 + oy) * audioData.mid * 5 * this.settings.intensity;
        const noiseY = Math.cos(time * 5 + ox) * audioData.mid * 5 * this.settings.intensity;

        // Smooth return to original
        positions[i * 3] += (ox + noiseX - positions[i * 3]) * 0.2;
        positions[i * 3 + 1] += (oy + noiseY - positions[i * 3 + 1]) * 0.2;
        positions[i * 3 + 2] += (oz + zDisplacement - positions[i * 3 + 2]) * 0.2;
      }
      this.pixelSystem.geometry.attributes.position.needsUpdate = true;

      // Gentle camera sway
      this.camera.position.x = Math.sin(time * 0.5) * 10;
      this.camera.position.y = Math.cos(time * 0.3) * 5;
      this.camera.lookAt(0, 0, 0);
    } else if (this.settings.mode === 'Neon Sphere' && this.mainObject) {
      this.mainObject.rotation.y += delta * this.settings.rotationSpeed;
      this.mainObject.rotation.x += delta * this.settings.rotationSpeed * 0.5;
      
      this.mainObject.material.color.set(this.settings.color);
      this.mainObject.material.emissive.set(this.settings.color);
      this.mainObject.material.emissiveIntensity = 0.1 + (audioData.bass * this.settings.intensity * 0.2);
      const positionAttribute = this.mainObject.geometry.attributes.position;
      const originalPositions = this.mainObject.geometry.userData.originalPositions;
      const vertexCount = positionAttribute.count;
      for (let i = 0; i < vertexCount; i++) {
        const ox = originalPositions[i * 3];
        const oy = originalPositions[i * 3 + 1];
        const oz = originalPositions[i * 3 + 2];
        const freqIndex = Math.floor((i / vertexCount) * audioData.raw.length * 0.5);
        const freqValue = audioData.raw[freqIndex] / 255;
        const displacement = 1 + (audioData.bass * 0.5 * this.settings.intensity) + (freqValue * 0.3 * this.settings.intensity);
        positionAttribute.setXYZ(i, ox * displacement, oy * displacement, oz * displacement);
      }
      positionAttribute.needsUpdate = true;
      this.mainObject.geometry.computeVertexNormals();

    } else if (this.settings.mode === 'Equalizer Grid' && this.bars) {
      const maxDist = 20;

      if (this.bars.length > 0) {
        this.bars[0].material.color.set(this.settings.secondaryColor);
        this.bars[0].material.emissive.set(this.settings.secondaryColor);
        this.bars[0].material.emissiveIntensity = 0.2 + (audioData.bass * this.settings.intensity);
      }

      this.bars.forEach((bar) => {
        const distNorm = bar.userData.dist / maxDist;
        let freqValue = 0;
        if (distNorm < 0.3) freqValue = audioData.bass;
        else if (distNorm < 0.7) freqValue = audioData.mid;
        else freqValue = audioData.high;
        const wave = Math.sin(distNorm * 10 - time * 5) * 0.5 + 0.5;
        const targetScaleY = 1 + (freqValue * 15 * this.settings.intensity) + wave;
        bar.scale.y += (targetScaleY - bar.scale.y) * 0.2;
        bar.position.y = bar.scale.y / 2;
      });
      this.camera.position.x = Math.sin(time * 0.2) * 35;
      this.camera.position.z = Math.cos(time * 0.2) * 35;
      this.camera.lookAt(0, 0, 0);

    } else if (this.settings.mode === 'Particle Tunnel' && this.tunnelParticles) {
      const speed = 30 * this.settings.rotationSpeed * (1 + audioData.bass * 2);
      this.tunnelParticles.forEach((layer, idx) => {
        const positions = layer.system.geometry.attributes.position.array;
        for (let i = 0; i < positions.length / 3; i++) {
          positions[i * 3 + 2] += delta * speed * (1 + idx * 0.2);
          if (positions[i * 3 + 2] > 50) {
            positions[i * 3 + 2] = -150;
          }
          const radiusPulse = 1 + (audioData.mid * 0.15 * this.settings.intensity);
          positions[i * 3] *= radiusPulse;
          positions[i * 3 + 1] *= radiusPulse;
          const dist = Math.sqrt(positions[i * 3] * positions[i * 3] + positions[i * 3 + 1] * positions[i * 3 + 1]);
          if (dist > layer.baseRadius + 15) {
            positions[i * 3] *= 0.9;
            positions[i * 3 + 1] *= 0.9;
          }
        }
        layer.system.geometry.attributes.position.needsUpdate = true;
        layer.system.rotation.z += delta * 0.2 * this.settings.rotationSpeed * (idx % 2 === 0 ? 1 : -1);
      });
      if (this.tunnelRings) {
        this.tunnelRings.forEach(ring => {
          ring.position.z += delta * speed * 1.5;
          if (ring.position.z > 50) ring.position.z = -150;
          ring.scale.setScalar(1 + audioData.bass * this.settings.intensity);
          ring.material.color.set(this.settings.color);
        });
      }
      if (audioData.bass > 0.8 && this.settings.intensity > 1) {
        this.camera.position.x = (Math.random() - 0.5) * audioData.bass * 3;
        this.camera.position.y = (Math.random() - 0.5) * audioData.bass * 3;
      } else {
        this.camera.position.x += (0 - this.camera.position.x) * 0.1;
        this.camera.position.y += (0 - this.camera.position.y) * 0.1;
      }

    } else if (this.settings.mode === 'Cyber Ring' && this.cyberRings) {
      this.cyberRings.forEach((ring, idx) => {
        const positions = ring.geometry.attributes.position;
        const originals = ring.geometry.userData.originalPositions;
        const segments = positions.count;
        ring.rotation.z -= delta * this.settings.rotationSpeed * (0.5 + idx * 0.2) * (idx % 2 === 0 ? 1 : -1);
        ring.material.color.set(idx === 1 ? this.settings.secondaryColor : this.settings.color);
        for (let i = 0; i < segments; i++) {
          const ox = originals[i * 3];
          const oy = originals[i * 3 + 1];
          const oz = originals[i * 3 + 2];
          const freqIdx = Math.floor(Math.abs(i - segments / 2) / (segments / 2) * (audioData.raw.length * 0.4));
          const freq = audioData.raw[freqIdx] / 255.0;
          const scale = 1 + (freq * (1.5 + idx * 0.5) * this.settings.intensity);
          positions.setXYZ(i, ox * scale, oy * scale, oz * scale);
        }
        positions.needsUpdate = true;
      });
      if (this.spikes) {
        this.spikes.forEach(spike => {
          const targetX = Math.cos(spike.angle) * (5 + audioData.bass * 15 * this.settings.intensity);
          const targetY = Math.sin(spike.angle) * (5 + audioData.bass * 15 * this.settings.intensity);
          spike.mesh.position.x += (targetX - spike.mesh.position.x) * 0.2;
          spike.mesh.position.y += (targetY - spike.mesh.position.y) * 0.2;
          spike.mesh.material.color.set(this.settings.secondaryColor);
        });
      }
      if (this.bgGrid) {
        this.bgGrid.material.color.set(this.settings.color);
        this.bgGrid.position.z = -50 + audioData.bass * 10 * this.settings.intensity;
      }
      if (audioData.bass > 0.7) {
        this.camera.position.z = 40 + Math.sin(time * 20) * audioData.bass * 3;
      } else {
        this.camera.position.z += (40 - this.camera.position.z) * 0.1;
      }

    } else if (this.settings.mode === 'Fractal Wave' && this.wavePlanes) {
      this.wavePlanes.forEach((plane, idx) => {
        const positions = plane.geometry.attributes.position;
        const originals = plane.geometry.userData.originalPositions;
        plane.material.color.set(idx === 0 ? this.settings.secondaryColor : this.settings.color);
        plane.material.emissive.set(idx === 0 ? this.settings.color : this.settings.secondaryColor);
        plane.material.emissiveIntensity = audioData.bass * this.settings.intensity * 2;
        for (let i = 0; i < positions.count; i++) {
          const ox = originals[i * 3];
          const oz = originals[i * 3 + 2];
          const dist = Math.sqrt(ox * ox + oz * oz);
          const wave1 = Math.sin(dist * 0.2 - time * 8 * this.settings.rotationSpeed) * (audioData.bass * 8 * this.settings.intensity);
          const noise1 = Math.cos(ox * 0.3 + time * 2) * Math.sin(oz * 0.3 + time * 2) * (audioData.mid * 5 * this.settings.intensity);
          const height = wave1 + noise1;
          positions.setY(i, idx === 0 ? height : -height);
        }
        positions.needsUpdate = true;
        plane.geometry.computeVertexNormals();
      });
      if (this.waveOrbs) {
        this.waveOrbs.forEach((orb, i) => {
          orb.material.color.set(i % 2 === 0 ? this.settings.color : this.settings.secondaryColor);
          orb.scale.setScalar(1 + audioData.high * 3 * this.settings.intensity);
          orb.position.y = Math.sin(time * 2 + i) * 10 * audioData.mid;
        });
      }
      this.camera.position.x = Math.sin(time * 0.2) * 40;
      this.camera.position.z = Math.cos(time * 0.2) * 40;
      this.camera.lookAt(0, 0, 0);
    }
  }

  render() {
    this.composer.render();
  }

  onWindowResize() {
    this.camera.aspect = window.innerWidth / window.innerHeight;
    this.camera.updateProjectionMatrix();
    this.renderer.setSize(window.innerWidth, window.innerHeight);
    this.composer.setSize(window.innerWidth, window.innerHeight);
  }
}
