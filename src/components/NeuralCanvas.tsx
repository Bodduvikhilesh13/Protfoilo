import { useEffect, useRef } from 'react';
import * as THREE from 'three';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';

interface NeuralCanvasProps {
  theme: 'dark' | 'light';
}

// Reusable module-scope math objects (zero GC inside animation loop)
const _dummy = new THREE.Object3D();
const _targetPointer = { x: 0, y: 0 };
const _smoothedPointer = { x: 0, y: 0 };

function detectSoftwareGl(): boolean {
  try {
    const gl = document.createElement('canvas').getContext('webgl2');
    if (!gl) return true;
    const ext = gl.getExtension('WEBGL_debug_renderer_info');
    const param = ext ? ext.UNMASKED_RENDERER_WEBGL : gl.RENDERER;
    const gpu = String(gl.getParameter(param));
    gl.getExtension('WEBGL_lose_context')?.loseContext();
    return /SwiftShader|llvmpipe|softpipe|Software|Basic Render/i.test(gpu);
  } catch {
    return true;
  }
}

export function NeuralCanvas({ theme }: NeuralCanvasProps) {
  const mountRef = useRef<HTMLDivElement>(null);
  const themeRef = useRef(theme);
  const materialsRef = useRef<{
    core?: THREE.MeshPhysicalMaterial;
    cage?: THREE.LineBasicMaterial;
    ringTitanium?: THREE.MeshStandardMaterial;
    ringAccent?: THREE.MeshStandardMaterial;
    filament?: THREE.LineBasicMaterial;
    node?: THREE.MeshStandardMaterial;
  }>({});

  // Live theme adaptation without rebuilding WebGL context
  useEffect(() => {
    themeRef.current = theme;
    const m = materialsRef.current;
    const isDark = theme === 'dark';
    if (m.core) {
      m.core.color.set(isDark ? 0x0b1020 : 0x1e293b);
      m.core.emissive.set(isDark ? 0x1d4ed8 : 0x2563eb);
      m.core.emissiveIntensity = isDark ? 0.35 : 0.16;
    }
    if (m.cage) {
      m.cage.color.set(isDark ? 0x60a5fa : 0x2563eb);
      m.cage.opacity = isDark ? 0.45 : 0.32;
    }
    if (m.ringTitanium) {
      m.ringTitanium.color.set(isDark ? 0x94a3b8 : 0x334155);
      m.ringTitanium.metalness = 0.92;
      m.ringTitanium.roughness = 0.24;
    }
    if (m.ringAccent) {
      m.ringAccent.color.set(isDark ? 0x3b82f6 : 0x2563eb);
      m.ringAccent.emissive.set(isDark ? 0x1d4ed8 : 0x1e40af);
      m.ringAccent.emissiveIntensity = isDark ? 0.5 : 0.2;
    }
    if (m.filament) {
      m.filament.color.set(isDark ? 0x60a5fa : 0x2563eb);
      m.filament.opacity = isDark ? 0.24 : 0.18;
    }
    if (m.node) {
      m.node.color.set(isDark ? 0xe2e8f0 : 0x0f172a);
      m.node.emissive.set(isDark ? 0x3b82f6 : 0x2563eb);
      m.node.emissiveIntensity = isDark ? 0.65 : 0.25;
    }
  }, [theme]);

  useEffect(() => {
    const mount = mountRef.current;
    if (!mount) return;

    const prefersReduced =
      typeof window !== 'undefined' &&
      window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    const isSoftwareGl = detectSoftwareGl();

    const width = mount.clientWidth || window.innerWidth;
    const height = mount.clientHeight || window.innerHeight;

    const scene = new THREE.Scene();
    const camera = new THREE.PerspectiveCamera(40, width / height, 0.1, 100);
    camera.position.set(0, 0.1, 9.2);

    const renderer = new THREE.WebGLRenderer({
      antialias: !isSoftwareGl,
      alpha: true,
      powerPreference: 'high-performance',
    });
    renderer.outputColorSpace = THREE.SRGBColorSpace;
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 1.18;
    renderer.setPixelRatio(isSoftwareGl ? 1 : Math.min(window.devicePixelRatio, 2));
    renderer.setSize(width, height);
    renderer.setClearColor(0x000000, 0);
    mount.appendChild(renderer.domElement);

    // Procedural studio environment map for crisp metallic reflections
    const pmrem = new THREE.PMREMGenerator(renderer);
    scene.environment = pmrem.fromScene(new RoomEnvironment(), 0.04).texture;
    pmrem.dispose();

    // Three-point + interactive cursor light rig
    const hemi = new THREE.HemisphereLight(0xdbeafe, 0x090b10, 0.7);
    scene.add(hemi);

    const keyLight = new THREE.DirectionalLight(0xf8fafc, 2.1);
    keyLight.position.set(6, 7, 8);
    scene.add(keyLight);

    const rimLight = new THREE.DirectionalLight(0x3b82f6, 1.8);
    rimLight.position.set(-7, -3, -5);
    scene.add(rimLight);

    const cursorLight = new THREE.PointLight(0x60a5fa, 3.2, 16, 1.6);
    cursorLight.position.set(2, 2, 5);
    scene.add(cursorLight);

    // Composite Metallic Gyroscopic AI Sculpture (THREE.Group)
    const sculpture = new THREE.Group();
    scene.add(sculpture);

    const isDarkInit = themeRef.current === 'dark';

    // 1. Inner faceted obsidian core + glowing wireframe edge cage
    const coreGeo = new THREE.IcosahedronGeometry(1.18, 1);
    const coreMat = new THREE.MeshPhysicalMaterial({
      color: isDarkInit ? 0x0b1020 : 0x1e293b,
      emissive: isDarkInit ? 0x1d4ed8 : 0x2563eb,
      emissiveIntensity: isDarkInit ? 0.35 : 0.16,
      metalness: 0.75,
      roughness: 0.18,
      clearcoat: 1.0,
      clearcoatRoughness: 0.08,
      flatShading: true,
    });
    const coreMesh = new THREE.Mesh(coreGeo, coreMat);
    sculpture.add(coreMesh);

    const coreEdgesGeo = new THREE.EdgesGeometry(new THREE.IcosahedronGeometry(1.24, 1));
    const cageMat = new THREE.LineBasicMaterial({
      color: isDarkInit ? 0x60a5fa : 0x2563eb,
      transparent: true,
      opacity: isDarkInit ? 0.45 : 0.32,
    });
    const cageLines = new THREE.LineSegments(coreEdgesGeo, cageMat);
    sculpture.add(cageLines);

    // 2. Three counter-rotating precision metallic gimbal rings
    const ringTitaniumMat = new THREE.MeshStandardMaterial({
      color: isDarkInit ? 0x94a3b8 : 0x334155,
      metalness: 0.92,
      roughness: 0.24,
    });
    const ringDarkMat = new THREE.MeshStandardMaterial({
      color: 0x1f2937,
      metalness: 0.85,
      roughness: 0.48,
    });
    const ringAccentMat = new THREE.MeshStandardMaterial({
      color: isDarkInit ? 0x3b82f6 : 0x2563eb,
      emissive: isDarkInit ? 0x1d4ed8 : 0x1e40af,
      emissiveIntensity: isDarkInit ? 0.5 : 0.2,
      metalness: 0.82,
      roughness: 0.2,
    });

    const ring1Geo = new THREE.TorusGeometry(1.78, 0.036, 16, 128);
    const ring1 = new THREE.Mesh(ring1Geo, ringTitaniumMat);
    ring1.rotation.set(Math.PI * 0.36, 0.2, 0);

    const ring2Geo = new THREE.TorusGeometry(2.26, 0.024, 16, 128);
    const ring2 = new THREE.Mesh(ring2Geo, ringAccentMat);
    ring2.rotation.set(-Math.PI * 0.28, Math.PI * 0.35, 0.2);

    const ring3Geo = new THREE.TorusGeometry(2.74, 0.042, 16, 128);
    const ring3 = new THREE.Mesh(ring3Geo, ringDarkMat);
    ring3.rotation.set(Math.PI * 0.14, -Math.PI * 0.24, 0.4);

    // Accent machined ticks on outer ring (InstancedMesh)
    const tickGeo = new THREE.BoxGeometry(0.06, 0.12, 0.09);
    const TICK_COUNT = 24;
    const ticksMesh = new THREE.InstancedMesh(tickGeo, ringTitaniumMat, TICK_COUNT);
    for (let i = 0; i < TICK_COUNT; i++) {
      const a = (i / TICK_COUNT) * Math.PI * 2;
      _dummy.position.set(Math.cos(a) * 2.74, Math.sin(a) * 2.74, 0);
      _dummy.rotation.set(0, 0, a + Math.PI / 2);
      _dummy.scale.setScalar(i % 6 === 0 ? 1.55 : 0.85);
      _dummy.updateMatrix();
      ticksMesh.setMatrixAt(i, _dummy.matrix);
    }
    ticksMesh.instanceMatrix.needsUpdate = true;
    ticksMesh.computeBoundingSphere();
    ring3.add(ticksMesh);

    const gimbals = new THREE.Group();
    gimbals.add(ring1, ring2, ring3);
    sculpture.add(gimbals);

    // 3. Outer neural constellation shell (InstancedMesh + filaments)
    const NODE_COUNT = 64;
    const nodePositions: THREE.Vector3[] = [];
    const goldenAngle = Math.PI * (3 - Math.sqrt(5));
    for (let i = 0; i < NODE_COUNT; i++) {
      const y = 1 - (i / (NODE_COUNT - 1)) * 2;
      const rAtY = Math.sqrt(1 - y * y);
      const theta = goldenAngle * i;
      const radius = 3.25 + (i % 3) * 0.42;
      nodePositions.push(
        new THREE.Vector3(
          Math.cos(theta) * rAtY * radius,
          y * radius * 0.92,
          Math.sin(theta) * rAtY * radius
        )
      );
    }

    const nodeGeo = new THREE.OctahedronGeometry(0.048, 0);
    const nodeMat = new THREE.MeshStandardMaterial({
      color: isDarkInit ? 0xe2e8f0 : 0x0f172a,
      emissive: isDarkInit ? 0x3b82f6 : 0x2563eb,
      emissiveIntensity: isDarkInit ? 0.65 : 0.25,
      metalness: 0.78,
      roughness: 0.2,
    });
    const nodesMesh = new THREE.InstancedMesh(nodeGeo, nodeMat, NODE_COUNT);
    for (let i = 0; i < NODE_COUNT; i++) {
      _dummy.position.copy(nodePositions[i]);
      _dummy.rotation.set(i * 0.4, i * 0.7, 0);
      _dummy.scale.setScalar(i % 7 === 0 ? 1.5 : 0.8 + (i % 3) * 0.18);
      _dummy.updateMatrix();
      nodesMesh.setMatrixAt(i, _dummy.matrix);
    }
    nodesMesh.instanceMatrix.needsUpdate = true;
    nodesMesh.computeBoundingSphere();

    const lineVerts: number[] = [];
    for (let i = 0; i < NODE_COUNT; i++) {
      for (let j = i + 1; j < NODE_COUNT; j++) {
        if (nodePositions[i].distanceTo(nodePositions[j]) <= 1.78) {
          lineVerts.push(
            nodePositions[i].x, nodePositions[i].y, nodePositions[i].z,
            nodePositions[j].x, nodePositions[j].y, nodePositions[j].z
          );
        }
      }
    }
    const filamentGeo = new THREE.BufferGeometry();
    filamentGeo.setAttribute('position', new THREE.Float32BufferAttribute(lineVerts, 3));
    const filamentMat = new THREE.LineBasicMaterial({
      color: isDarkInit ? 0x60a5fa : 0x2563eb,
      transparent: true,
      opacity: isDarkInit ? 0.24 : 0.18,
    });
    const filaments = new THREE.LineSegments(filamentGeo, filamentMat);

    const neuralShell = new THREE.Group();
    neuralShell.add(nodesMesh, filaments);
    sculpture.add(neuralShell);

    // 4. Deep ambient star dust (subtle depth particles)
    const DUST_COUNT = 180;
    const dustVerts = new Float32Array(DUST_COUNT * 3);
    for (let i = 0; i < DUST_COUNT; i++) {
      dustVerts[i * 3] = (Math.random() - 0.5) * 18;
      dustVerts[i * 3 + 1] = (Math.random() - 0.5) * 12;
      dustVerts[i * 3 + 2] = -2 - Math.random() * 10;
    }
    const dustGeo = new THREE.BufferGeometry();
    dustGeo.setAttribute('position', new THREE.BufferAttribute(dustVerts, 3));
    const dustMat = new THREE.PointsMaterial({
      color: 0x93c5fd,
      size: 0.032,
      transparent: true,
      opacity: 0.45,
      sizeAttenuation: true,
    });
    const dustPoints = new THREE.Points(dustGeo, dustMat);
    scene.add(dustPoints);

    materialsRef.current = {
      core: coreMat,
      cage: cageMat,
      ringTitanium: ringTitaniumMat,
      ringAccent: ringAccentMat,
      filament: filamentMat,
      node: nodeMat,
    };

    const handleResize = () => {
      if (!mount) return;
      const w = mount.clientWidth || window.innerWidth;
      const h = mount.clientHeight || window.innerHeight;
      camera.aspect = w / h;
      camera.updateProjectionMatrix();
      renderer.setSize(w, h);
      sculpture.position.x = w < 1024 ? 0 : 2.35;
      sculpture.scale.setScalar(w < 640 ? 0.72 : w < 1024 ? 0.88 : 1.05);
      if (prefersReduced) renderer.render(scene, camera);
    };

    const handlePointerMove = (e: PointerEvent) => {
      _targetPointer.x = (e.clientX / Math.max(window.innerWidth, 1)) * 2 - 1;
      _targetPointer.y = -(e.clientY / Math.max(window.innerHeight, 1)) * 2 + 1;
    };

    window.addEventListener('resize', handleResize);
    window.addEventListener('pointermove', handlePointerMove, { passive: true });
    handleResize();

    let frameId = 0;
    let disposed = false;
    const clock = new THREE.Clock();

    function afterDraw(cb: () => void) {
      const gl = renderer.getContext() as WebGL2RenderingContext;
      if (!gl || typeof gl.fenceSync !== 'function') {
        frameId = window.setTimeout(cb, 80);
        return;
      }
      const sync = gl.fenceSync(gl.SYNC_GPU_COMMANDS_COMPLETE, 0);
      gl.flush();
      const poll = () => {
        if (disposed) {
          if (sync) gl.deleteSync(sync);
          return;
        }
        const state = sync && gl.getSyncParameter(sync, gl.SYNC_STATUS);
        if (state === gl.UNSIGNALED) {
          frameId = window.setTimeout(poll, 5);
        } else {
          if (sync) gl.deleteSync(sync);
          frameId = window.setTimeout(cb, 80);
        }
      };
      frameId = window.setTimeout(poll, 5);
    }

    if (prefersReduced) {
      renderer.render(scene, camera);
    } else {
      const tick = () => {
        if (disposed) return;
        const dt = Math.min(clock.getDelta(), 0.05);
        const scrollRatio = Math.min(window.scrollY / Math.max(window.innerHeight, 1), 1.4);

        _smoothedPointer.x = THREE.MathUtils.damp(_smoothedPointer.x, _targetPointer.x, 3.2, dt);
        _smoothedPointer.y = THREE.MathUtils.damp(_smoothedPointer.y, _targetPointer.y, 3.2, dt);

        // Counter-rotating precision mechanical choreography
        coreMesh.rotation.y += dt * 0.24;
        coreMesh.rotation.x += dt * 0.14;
        cageLines.rotation.copy(coreMesh.rotation);
        cageLines.scale.setScalar(1 + scrollRatio * 0.35);

        ring1.rotation.z += dt * 0.22;
        ring2.rotation.x -= dt * 0.18;
        ring3.rotation.y += dt * 0.12;
        neuralShell.rotation.y -= dt * 0.08;
        neuralShell.rotation.x += dt * 0.03;
        neuralShell.scale.setScalar(1 + scrollRatio * 0.28);

        dustPoints.rotation.y += dt * 0.02;

        // Mouse parallax + scroll-linked camera depth
        sculpture.rotation.y = THREE.MathUtils.damp(
          sculpture.rotation.y,
          _smoothedPointer.x * 0.38 + scrollRatio * 0.85,
          3.0,
          dt
        );
        sculpture.rotation.x = THREE.MathUtils.damp(
          sculpture.rotation.x,
          -_smoothedPointer.y * 0.26 + scrollRatio * 0.25,
          3.0,
          dt
        );
        sculpture.position.y = THREE.MathUtils.damp(
          sculpture.position.y,
          _smoothedPointer.y * 0.22 - scrollRatio * 0.55,
          2.6,
          dt
        );
        camera.position.z = THREE.MathUtils.damp(
          camera.position.z,
          9.2 - scrollRatio * 1.8,
          2.6,
          dt
        );

        // Interactive cursor light sweeping metallic bevels
        cursorLight.position.x = _smoothedPointer.x * 5.2;
        cursorLight.position.y = _smoothedPointer.y * 3.8;

        renderer.render(scene, camera);
        if (isSoftwareGl) afterDraw(tick);
        else frameId = window.requestAnimationFrame(tick);
      };
      frameId = window.requestAnimationFrame(tick);
    }

    return () => {
      disposed = true;
      window.cancelAnimationFrame(frameId);
      window.clearTimeout(frameId);
      window.removeEventListener('resize', handleResize);
      window.removeEventListener('pointermove', handlePointerMove);

      coreGeo.dispose();
      coreMat.dispose();
      coreEdgesGeo.dispose();
      cageMat.dispose();
      ring1Geo.dispose();
      ring2Geo.dispose();
      ring3Geo.dispose();
      ringTitaniumMat.dispose();
      ringDarkMat.dispose();
      ringAccentMat.dispose();
      tickGeo.dispose();
      nodeGeo.dispose();
      nodeMat.dispose();
      filamentGeo.dispose();
      filamentMat.dispose();
      dustGeo.dispose();
      dustMat.dispose();
      renderer.dispose();
      if (renderer.domElement.parentNode === mount) {
        mount.removeChild(renderer.domElement);
      }
    };
  }, []);

  return (
    <div
      ref={mountRef}
      aria-hidden="true"
      className="pointer-events-none absolute inset-0 overflow-hidden"
    />
  );
}
