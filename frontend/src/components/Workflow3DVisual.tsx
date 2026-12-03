import React, { useEffect, useRef } from 'react';
import * as THREE from 'three';

export const Workflow3DVisual: React.FC = () => {
  const containerRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!containerRef.current) return;
    const container = containerRef.current;
    const width = container.clientWidth;
    const height = container.clientHeight || 380;

    const scene = new THREE.Scene();
    const camera = new THREE.PerspectiveCamera(45, width / height, 0.1, 1000);
    camera.position.set(0, 2.5, 19);
    camera.lookAt(0, 0, 0);

    const renderer = new THREE.WebGLRenderer({ antialias: true, alpha: true });
    renderer.setSize(width, height);
    renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
    renderer.setClearColor(0x000000, 0);
    container.appendChild(renderer.domElement);

    // Lumières
    const ambient = new THREE.AmbientLight(0xfffdf9, 0.9);
    scene.add(ambient);

    const lightAzure = new THREE.PointLight(0x38bdf8, 3, 40);
    lightAzure.position.set(8, 8, 8);
    scene.add(lightAzure);

    const lightCoral = new THREE.PointLight(0xff6f61, 2.8, 40);
    lightCoral.position.set(-8, -6, 6);
    scene.add(lightCoral);

    const mainGroup = new THREE.Group();
    scene.add(mainGroup);

    // Noyau Central : Torus Knot (Symbole du moteur Zéro-Conflit)
    const knotGeo = new THREE.TorusKnotGeometry(2.6, 0.55, 100, 16);
    const knotMat = new THREE.MeshStandardMaterial({
      color: 0x1e40af, // Royal Blue
      emissive: 0x0a192f,
      roughness: 0.25,
      metalness: 0.8,
    });
    const knotMesh = new THREE.Mesh(knotGeo, knotMat);
    mainGroup.add(knotMesh);

    // Anneaux Gyroscopiques (Azure & Coral)
    const torus1Geo = new THREE.TorusGeometry(5.2, 0.08, 16, 80);
    const torus1Mat = new THREE.MeshBasicMaterial({ color: 0x38bdf8, transparent: true, opacity: 0.65 });
    const torus1 = new THREE.Mesh(torus1Geo, torus1Mat);
    torus1.rotation.x = Math.PI / 3;
    mainGroup.add(torus1);

    const torus2Geo = new THREE.TorusGeometry(6.4, 0.07, 16, 80);
    const torus2Mat = new THREE.MeshBasicMaterial({ color: 0xff6f61, transparent: true, opacity: 0.7 });
    const torus2 = new THREE.Mesh(torus2Geo, torus2Mat);
    torus2.rotation.y = Math.PI / 4;
    torus2.rotation.x = -Math.PI / 5;
    mainGroup.add(torus2);

    // 3 Jalons Orbitaux (Cristaux Octaèdres : Cadrage, Intermédiaire, Final)
    const milestoneColors = [0x2563eb, 0x38bdf8, 0xff6f61];
    const milestones: THREE.Mesh[] = [];
    const orbitGroup = new THREE.Group();
    mainGroup.add(orbitGroup);

    milestoneColors.forEach((col, i) => {
      const mGeo = new THREE.OctahedronGeometry(0.95, 0);
      const mMat = new THREE.MeshStandardMaterial({
        color: col,
        emissive: col,
        emissiveIntensity: 0.45,
        roughness: 0.2,
        metalness: 0.7,
      });
      const mesh = new THREE.Mesh(mGeo, mMat);
      const angle = (i / 3) * Math.PI * 2;
      mesh.position.set(Math.cos(angle) * 6.0, Math.sin(angle * 2) * 1.4, Math.sin(angle) * 6.0);
      orbitGroup.add(mesh);
      milestones.push(mesh);

      // Petit halo crème autour de chaque jalon
      const haloGeo = new THREE.RingGeometry(1.15, 1.25, 24);
      const haloMat = new THREE.MeshBasicMaterial({ color: 0xfffdf9, side: THREE.DoubleSide, transparent: true, opacity: 0.6 });
      const halo = new THREE.Mesh(haloGeo, haloMat);
      halo.rotation.x = Math.PI / 2;
      mesh.add(halo);
    });

    // Interaction souris
    let mouseX = 0;
    let mouseY = 0;
    const onMouseMove = (e: MouseEvent) => {
      const rect = container.getBoundingClientRect();
      mouseX = ((e.clientX - rect.left) / width - 0.5) * 1.5;
      mouseY = -((e.clientY - rect.top) / height - 0.5) * 1.5;
    };
    window.addEventListener('mousemove', onMouseMove);

    const onResize = () => {
      if (!container) return;
      const newW = container.clientWidth;
      const newH = container.clientHeight || 380;
      camera.aspect = newW / newH;
      camera.updateProjectionMatrix();
      renderer.setSize(newW, newH);
    };
    window.addEventListener('resize', onResize);

    let frameId: number;
    const clock = new THREE.Clock();

    const animate = () => {
      frameId = requestAnimationFrame(animate);
      const t = clock.getElapsedTime();

      knotMesh.rotation.y = t * 0.4;
      knotMesh.rotation.x = t * 0.25;

      torus1.rotation.z = t * 0.3;
      torus2.rotation.z = -t * 0.22;

      orbitGroup.rotation.y = t * 0.35 + mouseX * 0.5;
      orbitGroup.rotation.x = mouseY * 0.25;

      milestones.forEach((m, idx) => {
        m.rotation.y = t * (0.7 + idx * 0.15);
      });

      renderer.render(scene, camera);
    };

    animate();

    return () => {
      cancelAnimationFrame(frameId);
      window.removeEventListener('mousemove', onMouseMove);
      window.removeEventListener('resize', onResize);
      renderer.dispose();
      if (container.contains(renderer.domElement)) {
        container.removeChild(renderer.domElement);
      }
    };
  }, []);

  return (
    <div className="relative w-full h-[360px] sm:h-[400px] flex items-center justify-center">
      <div ref={containerRef} className="absolute inset-0 cursor-grab active:cursor-grabbing" />

      {/* Légendes flottantes des 3 jalons & Quitus */}
      <div className="absolute top-4 left-4 bg-navy-900/85 backdrop-blur-md border border-royal-500/40 px-3 py-1.5 rounded-xl text-[11px] font-bold text-azure-300 pointer-events-none">
        Jalon 1 · Cadrage CDCF
      </div>
      <div className="absolute top-4 right-4 bg-navy-900/85 backdrop-blur-md border border-azure-400/40 px-3 py-1.5 rounded-xl text-[11px] font-bold text-cream-100 pointer-events-none">
        Jalon 2 · Rapport & Code
      </div>
      <div className="absolute bottom-4 left-1/2 -translate-x-1/2 bg-navy-900/90 backdrop-blur-md border border-coral-500/50 px-4 py-1.5 rounded-full text-[11px] font-bold text-coral-300 pointer-events-none">
        Jalon 3 · Mémoire Final ➔ Quitus ➔ Soutenance
      </div>
    </div>
  );
};
