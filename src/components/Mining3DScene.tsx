import { useEffect, useRef } from 'react';
import * as THREE from 'three';

interface Props {
  miningActive: boolean;
  hashRate: number;
}

export function Mining3DScene({ miningActive, hashRate }: Props) {
  const containerRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!containerRef.current) return;
    const container = containerRef.current;
    const width = container.clientWidth;
    const height = container.clientHeight || 360;

    // Scene, Camera, Renderer
    const scene = new THREE.Scene();
    scene.fog = new THREE.FogExp2(0x0a0f1d, 0.035);

    const camera = new THREE.PerspectiveCamera(45, width / height, 0.1, 100);
    camera.position.set(0, 2.5, 7.5);

    const renderer = new THREE.WebGLRenderer({ antialias: true, alpha: true });
    renderer.setSize(width, height);
    renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
    renderer.shadowMap.enabled = true;
    container.replaceChildren(renderer.domElement);

    // Lights
    const ambientLight = new THREE.AmbientLight(0x223344, 1.2);
    scene.add(ambientLight);

    const cyanLight = new THREE.PointLight(0x06b6d4, 3, 15);
    cyanLight.position.set(-3, 3, 3);
    scene.add(cyanLight);

    const greenLight = new THREE.PointLight(0x10b981, 4, 15);
    greenLight.position.set(3, 2, 2);
    scene.add(greenLight);

    const goldLight = new THREE.PointLight(0xf59e0b, 2.5, 12);
    goldLight.position.set(0, 1, 4);
    scene.add(goldLight);

    // --- 1. MINING RIG CHASSIS ---
    const rigGroup = new THREE.Group();

    // Main metallic chassis
    const chassisGeo = new THREE.BoxGeometry(4.2, 1.6, 2.4);
    const chassisMat = new THREE.MeshStandardMaterial({
      color: 0x111827,
      metalness: 0.85,
      roughness: 0.25,
    });
    const chassis = new THREE.Mesh(chassisGeo, chassisMat);
    chassis.position.y = -0.6;
    rigGroup.add(chassis);

    // Cooling fan vents & blades
    const fans: THREE.Group[] = [];
    for (let i = -1.3; i <= 1.3; i += 1.3) {
      const fanGroup = new THREE.Group();
      fanGroup.position.set(i, -0.6, 1.22);

      // Fan ring
      const ringGeo = new THREE.TorusGeometry(0.48, 0.04, 16, 32);
      const ringMat = new THREE.MeshStandardMaterial({
        color: 0x10b981,
        emissive: 0x059669,
        emissiveIntensity: 0.6,
      });
      const ring = new THREE.Mesh(ringGeo, ringMat);
      fanGroup.add(ring);

      // Blades
      const bladesGroup = new THREE.Group();
      const bladeGeo = new THREE.BoxGeometry(0.12, 0.42, 0.02);
      const bladeMat = new THREE.MeshStandardMaterial({ color: 0x374151, metalness: 0.9 });
      for (let b = 0; b < 4; b++) {
        const blade = new THREE.Mesh(bladeGeo, bladeMat);
        blade.rotation.z = (b * Math.PI) / 2;
        bladesGroup.add(blade);
      }
      fanGroup.add(bladesGroup);
      fans.push(bladesGroup);
      rigGroup.add(fanGroup);
    }

    // Top circuit board glow lines
    const pcbGeo = new THREE.BoxGeometry(4.0, 0.05, 2.2);
    const pcbMat = new THREE.MeshStandardMaterial({
      color: 0x064e3b,
      roughness: 0.4,
      metalness: 0.6,
    });
    const pcb = new THREE.Mesh(pcbGeo, pcbMat);
    pcb.position.y = 0.22;
    rigGroup.add(pcb);

    scene.add(rigGroup);

    // --- 2. 3D ROTATING USDT COIN ---
    const coinGroup = new THREE.Group();
    coinGroup.position.set(0, 1.5, 0);

    const coinGeo = new THREE.CylinderGeometry(1.1, 1.1, 0.16, 64);
    const coinMat = new THREE.MeshStandardMaterial({
      color: 0x26a17b,
      metalness: 0.9,
      roughness: 0.2,
      emissive: 0x10b981,
      emissiveIntensity: 0.25,
    });
    const coin = new THREE.Mesh(coinGeo, coinMat);
    coin.rotation.x = Math.PI / 2;
    coinGroup.add(coin);

    // Outer gold border ring
    const goldRimGeo = new THREE.TorusGeometry(1.12, 0.07, 16, 64);
    const goldRimMat = new THREE.MeshStandardMaterial({
      color: 0xf59e0b,
      metalness: 0.95,
      roughness: 0.1,
      emissive: 0xd97706,
      emissiveIntensity: 0.4,
    });
    const goldRim = new THREE.Mesh(goldRimGeo, goldRimMat);
    coinGroup.add(goldRim);

    // Center "T" Symbol Representation for USDT
    const tStemGeo = new THREE.BoxGeometry(0.18, 0.9, 0.2);
    const tBarGeo = new THREE.BoxGeometry(0.7, 0.18, 0.2);
    const tMat = new THREE.MeshStandardMaterial({
      color: 0xffffff,
      metalness: 0.6,
      roughness: 0.2,
      emissive: 0xffffff,
      emissiveIntensity: 0.4,
    });
    const tStem = new THREE.Mesh(tStemGeo, tMat);
    const tBar = new THREE.Mesh(tBarGeo, tMat);
    tBar.position.y = 0.35;
    coinGroup.add(tStem);
    coinGroup.add(tBar);

    scene.add(coinGroup);

    // --- 3. SWIRLING ENERGY PARTICLES ---
    const particleCount = 180;
    const particleGeo = new THREE.BufferGeometry();
    const positions = new Float32Array(particleCount * 3);
    const colors = new Float32Array(particleCount * 3);

    for (let p = 0; p < particleCount; p++) {
      const angle = (p / particleCount) * Math.PI * 2;
      const radius = 1.4 + Math.random() * 2.2;
      positions[p * 3] = Math.cos(angle) * radius;
      positions[p * 3 + 1] = (Math.random() - 0.5) * 3 + 0.5;
      positions[p * 3 + 2] = Math.sin(angle) * radius;

      // Cyan to Emerald gradient
      colors[p * 3] = p % 2 === 0 ? 0.05 : 0.95;
      colors[p * 3 + 1] = 0.85;
      colors[p * 3 + 2] = p % 2 === 0 ? 0.95 : 0.1;
    }

    particleGeo.setAttribute('position', new THREE.BufferAttribute(positions, 3));
    particleGeo.setAttribute('color', new THREE.BufferAttribute(colors, 3));

    const particleMat = new THREE.PointsMaterial({
      size: 0.09,
      vertexColors: true,
      transparent: true,
      opacity: 0.8,
      blending: THREE.AdditiveBlending,
    });

    const particleSystem = new THREE.Points(particleGeo, particleMat);
    scene.add(particleSystem);

    // Grid Floor
    const gridHelper = new THREE.GridHelper(16, 24, 0x10b981, 0x1e293b);
    gridHelper.position.y = -1.45;
    scene.add(gridHelper);

    // Mouse Interaction
    let mouseX = 0;
    let mouseY = 0;
    let targetRotationX = 0;
    let targetRotationY = 0;

    const handleMouseMove = (e: MouseEvent) => {
      const rect = container.getBoundingClientRect();
      mouseX = ((e.clientX - rect.left) / rect.width) * 2 - 1;
      mouseY = -(((e.clientY - rect.top) / rect.height) * 2 - 1);
    };

    container.addEventListener('mousemove', handleMouseMove);

    // Animation Loop
    let animationFrameId: number;
    let clock = new THREE.Clock();

    const animate = () => {
      animationFrameId = requestAnimationFrame(animate);
      const delta = clock.getDelta();
      const elapsedTime = clock.getElapsedTime();

      // Coin rotation & bobbing
      coinGroup.rotation.y += delta * 1.2;
      coinGroup.position.y = 1.4 + Math.sin(elapsedTime * 2.5) * 0.15;

      // Fans spinning
      const fanSpeed = miningActive ? (hashRate > 0 ? 25 : 12) : 2;
      fans.forEach((fan) => {
        fan.rotation.z += delta * fanSpeed;
      });

      // Swirling particles
      particleSystem.rotation.y += delta * (miningActive ? 0.6 : 0.15);
      const posAttr = particleGeo.attributes.position as THREE.BufferAttribute;
      for (let i = 0; i < particleCount; i++) {
        let y = posAttr.getY(i);
        y -= delta * (miningActive ? 0.8 : 0.2);
        if (y < -1.4) y = 2.8;
        posAttr.setY(i, y);
      }
      posAttr.needsUpdate = true;

      // Smooth camera orbit
      targetRotationY = mouseX * 0.4;
      targetRotationX = mouseY * 0.2;
      camera.position.x += (Math.sin(targetRotationY) * 7.5 - camera.position.x) * 0.05;
      camera.position.y += (2.5 + targetRotationX * 2 - camera.position.y) * 0.05;
      camera.lookAt(0, 0.4, 0);

      renderer.render(scene, camera);
    };

    animate();

    const handleResize = () => {
      if (!container) return;
      const w = container.clientWidth;
      const h = container.clientHeight || 360;
      camera.aspect = w / h;
      camera.updateProjectionMatrix();
      renderer.setSize(w, h);
    };

    window.addEventListener('resize', handleResize);

    return () => {
      cancelAnimationFrame(animationFrameId);
      window.removeEventListener('resize', handleResize);
      container.removeEventListener('mousemove', handleMouseMove);
      renderer.dispose();
      particleGeo.dispose();
      chassisGeo.dispose();
      coinGeo.dispose();
    };
  }, [miningActive, hashRate]);

  return (
    <div
      ref={containerRef}
      className="w-full h-80 sm:h-96 rounded-2xl relative overflow-hidden bg-gradient-to-b from-slate-950 via-[#0a0f1d] to-slate-950 border border-emerald-500/20 shadow-2xl flex items-center justify-center cursor-grab active:cursor-grabbing"
    >
      <div className="absolute top-4 left-4 z-10 flex items-center space-x-2 bg-slate-900/80 backdrop-blur-md px-3 py-1.5 rounded-lg border border-slate-700/60 text-xs">
        <span className="relative flex h-2 w-2">
          <span className={`animate-ping absolute inline-flex h-full w-full rounded-full ${miningActive ? 'bg-emerald-400' : 'bg-amber-400'} opacity-75`}></span>
          <span className={`relative inline-flex rounded-full h-2 w-2 ${miningActive ? 'bg-emerald-500' : 'bg-amber-500'}`}></span>
        </span>
        <span className="font-mono font-medium text-slate-300">
          {miningActive ? 'ASIC BEP-NODE ACTIVE' : 'NODE STANDBY'}
        </span>
      </div>

      <div className="absolute bottom-4 right-4 z-10 bg-slate-900/80 backdrop-blur-md px-3 py-1.5 rounded-lg border border-slate-700/60 text-[11px] text-slate-400 font-mono">
        💡 Drag cursor to orbit 3D Rig
      </div>
    </div>
  );
}
