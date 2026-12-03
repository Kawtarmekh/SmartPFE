import React, { useEffect, useRef } from 'react';
import * as THREE from 'three';

export const Hero3DVisual: React.FC = () => {
  const containerRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!containerRef.current) return;
    const container = containerRef.current;
    const width = container.clientWidth;
    const height = container.clientHeight || 450;

    // 1. Scene, Camera, Renderer
    const scene = new THREE.Scene();
    const camera = new THREE.PerspectiveCamera(45, width / height, 0.1, 1000);
    camera.position.z = 24;

    const renderer = new THREE.WebGLRenderer({ antialias: true, alpha: true });
    renderer.setSize(width, height);
    renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
    renderer.setClearColor(0x000000, 0); // Transparent
    container.appendChild(renderer.domElement);

    // 2. Lighting
    const ambientLight = new THREE.AmbientLight(0xfffdf9, 0.8);
    scene.add(ambientLight);

    const dirLight1 = new THREE.DirectionalLight(0x38bdf8, 2.5); // Azure light
    dirLight1.position.set(10, 15, 10);
    scene.add(dirLight1);

    const dirLight2 = new THREE.DirectionalLight(0xff6f61, 2.0); // Coral light
    dirLight2.position.set(-10, -10, -5);
    scene.add(dirLight2);

    const pointLight = new THREE.PointLight(0x2563eb, 3, 50); // Royal blue central glow
    pointLight.position.set(0, 0, 0);
    scene.add(pointLight);

    // 3. Central Polyhedron / Academic Crystal (Navy, Royal, Azure, Cream)
    const coreGroup = new THREE.Group();
    scene.add(coreGroup);

    // Solid Icosahedron
    const icoGeometry = new THREE.IcosahedronGeometry(5.2, 1);
    const icoMaterial = new THREE.MeshStandardMaterial({
      color: 0x0a192f, // Navy
      roughness: 0.25,
      metalness: 0.75,
      flatShading: true,
      wireframe: false,
    });
    const icoMesh = new THREE.Mesh(icoGeometry, icoMaterial);
    coreGroup.add(icoMesh);

    // Outer Wireframe Cage (Azure)
    const wireGeo = new THREE.IcosahedronGeometry(6.4, 1);
    const wireMat = new THREE.MeshBasicMaterial({
      color: 0x38bdf8,
      wireframe: true,
      transparent: true,
      opacity: 0.55,
    });
    const wireMesh = new THREE.Mesh(wireGeo, wireMat);
    coreGroup.add(wireMesh);

    // Inner Glowing Core (Coral)
    const innerGeo = new THREE.OctahedronGeometry(2.8, 0);
    const innerMat = new THREE.MeshStandardMaterial({
      color: 0xff6f61, // Coral
      emissive: 0xff6f61,
      emissiveIntensity: 0.6,
      roughness: 0.2,
      metalness: 0.8,
    });
    const innerMesh = new THREE.Mesh(innerGeo, innerMat);
    coreGroup.add(innerMesh);

    // 4. Orbital Ring 1: Coral Particles
    const ring1Geo = new THREE.BufferGeometry();
    const ring1Count = 140;
    const ring1Positions = new Float32Array(ring1Count * 3);
    const radius1 = 9.5;
    for (let i = 0; i < ring1Count; i++) {
      const angle = (i / ring1Count) * Math.PI * 2;
      ring1Positions[i * 3] = Math.cos(angle) * radius1 + (Math.random() - 0.5) * 0.4;
      ring1Positions[i * 3 + 1] = Math.sin(angle) * radius1 + (Math.random() - 0.5) * 0.4;
      ring1Positions[i * 3 + 2] = (Math.random() - 0.5) * 1.5;
    }
    ring1Geo.setAttribute('position', new THREE.BufferAttribute(ring1Positions, 3));
    const ring1Mat = new THREE.PointsMaterial({
      color: 0xff6f61, // Coral
      size: 0.28,
      transparent: true,
      opacity: 0.9,
    });
    const ring1Mesh = new THREE.Points(ring1Geo, ring1Mat);
    ring1Mesh.rotation.x = Math.PI / 3;
    ring1Mesh.rotation.y = Math.PI / 6;
    scene.add(ring1Mesh);

    // 5. Orbital Ring 2: Azure & Cream Particles
    const ring2Geo = new THREE.BufferGeometry();
    const ring2Count = 180;
    const ring2Positions = new Float32Array(ring2Count * 3);
    const radius2 = 12.0;
    for (let i = 0; i < ring2Count; i++) {
      const angle = (i / ring2Count) * Math.PI * 2;
      ring2Positions[i * 3] = Math.cos(angle) * radius2 + (Math.random() - 0.5) * 0.5;
      ring2Positions[i * 3 + 1] = Math.sin(angle) * radius2 + (Math.random() - 0.5) * 0.5;
      ring2Positions[i * 3 + 2] = (Math.random() - 0.5) * 2.0;
    }
    ring2Geo.setAttribute('position', new THREE.BufferAttribute(ring2Positions, 3));
    const ring2Mat = new THREE.PointsMaterial({
      color: 0x38bdf8, // Azure
      size: 0.22,
      transparent: true,
      opacity: 0.8,
    });
    const ring2Mesh = new THREE.Points(ring2Geo, ring2Mat);
    ring2Mesh.rotation.x = -Math.PI / 4;
    ring2Mesh.rotation.y = Math.PI / 4;
    scene.add(ring2Mesh);

    // 6. Floating Milestone Nodes (Cream spheres with glowing coral rings)
    const nodesGroup = new THREE.Group();
    scene.add(nodesGroup);
    const nodeCount = 5;
    const nodes: THREE.Mesh[] = [];
    for (let i = 0; i < nodeCount; i++) {
      const nodeGeo = new THREE.SphereGeometry(0.55, 16, 16);
      const nodeMat = new THREE.MeshStandardMaterial({
        color: i % 2 === 0 ? 0xff6f61 : 0xfffdf9,
        emissive: i % 2 === 0 ? 0xff6f61 : 0x38bdf8,
        emissiveIntensity: 0.5,
      });
      const nodeMesh = new THREE.Mesh(nodeGeo, nodeMat);
      const angle = (i / nodeCount) * Math.PI * 2;
      const d = 10.5;
      nodeMesh.position.set(Math.cos(angle) * d, Math.sin(angle) * (d * 0.5), Math.sin(angle * 2) * 3);
      nodesGroup.add(nodeMesh);
      nodes.push(nodeMesh);
    }

    // Mouse Interaction
    let mouseX = 0;
    let mouseY = 0;
    let targetX = 0;
    let targetY = 0;

    const onMouseMove = (e: MouseEvent) => {
      const rect = container.getBoundingClientRect();
      mouseX = ((e.clientX - rect.left) / width - 0.5) * 2;
      mouseY = -((e.clientY - rect.top) / height - 0.5) * 2;
    };
    window.addEventListener('mousemove', onMouseMove);

    // Resize Handler
    const onResize = () => {
      if (!container) return;
      const newW = container.clientWidth;
      const newH = container.clientHeight || 450;
      camera.aspect = newW / newH;
      camera.updateProjectionMatrix();
      renderer.setSize(newW, newH);
    };
    window.addEventListener('resize', onResize);

    // Animation Loop
    let animationFrameId: number;
    let clock = new THREE.Clock();

    const animate = () => {
      animationFrameId = requestAnimationFrame(animate);
      const elapsedTime = clock.getElapsedTime();

      // Smooth mouse follow
      targetX += (mouseX * 0.8 - targetX) * 0.05;
      targetY += (mouseY * 0.8 - targetY) * 0.05;

      // Polyhedron Rotations
      coreGroup.rotation.y = elapsedTime * 0.35 + targetX;
      coreGroup.rotation.x = Math.sin(elapsedTime * 0.2) * 0.2 + targetY;

      innerMesh.rotation.y = -elapsedTime * 0.6;
      innerMesh.rotation.z = elapsedTime * 0.4;

      wireMesh.rotation.y = elapsedTime * 0.2;
      wireMesh.rotation.x = -elapsedTime * 0.15;

      // Rings Rotations
      ring1Mesh.rotation.z = elapsedTime * 0.25;
      ring2Mesh.rotation.z = -elapsedTime * 0.18;

      // Floating Nodes
      nodesGroup.rotation.y = elapsedTime * 0.15;
      nodes.forEach((n, idx) => {
        n.position.y += Math.sin(elapsedTime * 2 + idx) * 0.01;
      });

      renderer.render(scene, camera);
    };

    animate();

    return () => {
      cancelAnimationFrame(animationFrameId);
      window.removeEventListener('mousemove', onMouseMove);
      window.removeEventListener('resize', onResize);
      renderer.dispose();
      if (container.contains(renderer.domElement)) {
        container.removeChild(renderer.domElement);
      }
    };
  }, []);

  return (
    <div className="relative w-full h-[420px] sm:h-[480px] lg:h-[520px] flex items-center justify-center">
      {/* Three.js Canvas Container */}
      <div ref={containerRef} className="absolute inset-0 cursor-grab active:cursor-grabbing" />

      {/* Badges Flottants HTML autour de la sphère 3D */}
      <div className="absolute top-6 left-4 sm:left-8 bg-navy-900/80 backdrop-blur-md border border-royal-500/40 text-cream-100 px-3.5 py-2 rounded-2xl shadow-xl shadow-navy-950/40 pointer-events-none transform -rotate-1 hidden sm:flex items-center gap-2">
        <span className="w-2.5 h-2.5 rounded-full bg-coral-500 animate-pulse" />
        <span className="text-xs font-bold text-cream-50">3 Jalons Pédagogiques Cadrés</span>
      </div>

      <div className="absolute bottom-10 left-6 sm:left-12 bg-navy-900/80 backdrop-blur-md border border-azure-400/40 text-cream-100 px-3.5 py-2 rounded-2xl shadow-xl shadow-navy-950/40 pointer-events-none transform rotate-1 hidden sm:flex items-center gap-2">
        <span className="w-2 h-2 rounded-full bg-azure-400" />
        <span className="text-xs font-bold text-cream-50">Validation Souveraine des Professeurs (R2)</span>
      </div>

      <div className="absolute top-12 right-4 sm:right-10 bg-navy-900/80 backdrop-blur-md border border-coral-500/40 text-cream-100 px-3.5 py-2 rounded-2xl shadow-xl shadow-navy-950/40 pointer-events-none transform rotate-2 hidden sm:flex items-center gap-2">
        <span className="w-2.5 h-2.5 rounded-full bg-coral-500" />
        <span className="text-xs font-bold text-coral-300">0 Conflit Horaire Garanti (R8)</span>
      </div>

      <div className="absolute bottom-8 right-6 sm:right-14 bg-navy-900/80 backdrop-blur-md border border-royal-500/40 text-cream-100 px-3.5 py-2 rounded-2xl shadow-xl shadow-navy-950/40 pointer-events-none transform -rotate-2 hidden sm:flex items-center gap-2">
        <span className="w-2 h-2 rounded-full bg-cream-300" />
        <span className="text-xs font-bold text-cream-50">Verrou Obligatoire du Quitus (R7)</span>
      </div>
    </div>
  );
};
