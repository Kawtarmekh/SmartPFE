/**
 * Scène WebGL 3D interactive de l'amphithéâtre de soutenance (Three.js + OrbitControls).
 * Affiche dynamiquement le nom de la salle, le titre du projet, les étudiants et l'horaire
 * sur l'écran géant de la salle, avec caméras préréglées et contrôle de l'éclairage.
 */
import React, { useEffect, useRef, useState } from 'react';
import * as THREE from 'three';
import { OrbitControls } from 'three/examples/jsm/controls/OrbitControls.js';
import { Maximize2, RotateCcw, Eye, Monitor, Lightbulb } from 'lucide-react';

interface ThreeAmphitheaterProps {
  roomName?: string;
  projectTitle?: string;
  studentNames?: string;
  defenseDate?: string;
}

export const ThreeAmphitheater: React.FC<ThreeAmphitheaterProps> = ({
  roomName = "Amphithéâtre Ibn Khaldoun",
  projectTitle = "SmartPFE — Système de Gestion des PFE",
  studentNames = "Kawtar Mekhfioui · Afaf Amghar · Imane Hassani",
  defenseDate = "27 Juin 2026 à 10:00"
}) => {
  const mountRef = useRef<HTMLDivElement>(null);
  const [controlsRef, setControlsRef] = useState<OrbitControls | null>(null);
  const [cameraRef, setCameraRef] = useState<THREE.PerspectiveCamera | null>(null);
  const [lightsOn, setLightsOn] = useState<boolean>(true);
  const spotLightRef = useRef<THREE.SpotLight | null>(null);

  useEffect(() => {
    if (!mountRef.current) return;
    const currentMount = mountRef.current;
    const width = currentMount.clientWidth;
    const height = currentMount.clientHeight || 520;

    // 1. Scene
    const scene = new THREE.Scene();
    scene.background = new THREE.Color(0x0f172a); // dark navy slate
    scene.fog = new THREE.FogExp2(0x0f172a, 0.025);

    // 2. Camera
    const camera = new THREE.PerspectiveCamera(50, width / height, 0.1, 1000);
    camera.position.set(0, 7, 16);
    setCameraRef(camera);

    // 3. Renderer
    const renderer = new THREE.WebGLRenderer({ antialias: true, alpha: true });
    renderer.setSize(width, height);
    renderer.setPixelRatio(window.devicePixelRatio);
    renderer.shadowMap.enabled = true;
    renderer.shadowMap.type = THREE.PCFSoftShadowMap;
    currentMount.appendChild(renderer.domElement);

    // 4. Controls
    const controls = new OrbitControls(camera, renderer.domElement);
    controls.enableDamping = true;
    controls.dampingFactor = 0.05;
    controls.maxPolarAngle = Math.PI / 2 - 0.05; // don't go below floor
    controls.minDistance = 3;
    controls.maxDistance = 30;
    controls.target.set(0, 2, 0);
    setControlsRef(controls);

    // 5. Lighting
    const ambientLight = new THREE.AmbientLight(0xffffff, 0.6);
    scene.add(ambientLight);

    const mainSpot = new THREE.SpotLight(0x38bdf8, 3.5);
    mainSpot.position.set(0, 12, 4);
    mainSpot.angle = Math.PI / 4;
    mainSpot.penumbra = 0.5;
    mainSpot.castShadow = true;
    scene.add(mainSpot);
    spotLightRef.current = mainSpot;

    const fillLight = new THREE.DirectionalLight(0xe2e8f0, 0.8);
    fillLight.position.set(10, 10, 10);
    scene.add(fillLight);

    // 6. Floor & Stage
    // Main Floor
    const floorGeo = new THREE.PlaneGeometry(35, 35);
    const floorMat = new THREE.MeshStandardMaterial({ color: 0x1e293b, roughness: 0.8, metalness: 0.2 });
    const floor = new THREE.Mesh(floorGeo, floorMat);
    floor.rotation.x = -Math.PI / 2;
    floor.receiveShadow = true;
    scene.add(floor);

    // Stage (Podium)
    const stageGeo = new THREE.BoxGeometry(16, 0.6, 7);
    const stageMat = new THREE.MeshStandardMaterial({ color: 0x0284c7, roughness: 0.4 });
    const stage = new THREE.Mesh(stageGeo, stageMat);
    stage.position.set(0, 0.3, -2);
    stage.receiveShadow = true;
    stage.castShadow = true;
    scene.add(stage);

    // Presentation Desk / Lectern
    const lecternGeo = new THREE.BoxGeometry(1.2, 1.4, 0.8);
    const lecternMat = new THREE.MeshStandardMaterial({ color: 0x0f172a, roughness: 0.3 });
    const lectern = new THREE.Mesh(lecternGeo, lecternMat);
    lectern.position.set(-3.5, 1.3, -1.5);
    lectern.castShadow = true;
    scene.add(lectern);

    // Laptop on Lectern
    const laptopBase = new THREE.Mesh(
      new THREE.BoxGeometry(0.5, 0.03, 0.35),
      new THREE.MeshStandardMaterial({ color: 0x94a3b8, metalness: 0.8 })
    );
    laptopBase.position.set(-3.5, 2.02, -1.5);
    scene.add(laptopBase);

    // Jury Table
    const juryTable = new THREE.Mesh(
      new THREE.BoxGeometry(6, 0.9, 1.2),
      new THREE.MeshStandardMaterial({ color: 0x334155, roughness: 0.5 })
    );
    juryTable.position.set(0, 0.45, 4.5);
    juryTable.castShadow = true;
    juryTable.receiveShadow = true;
    scene.add(juryTable);

    // Jury Chairs (3 chairs for Tripartite Jury)
    for (let j = -2; j <= 2; j += 2) {
      const chair = new THREE.Mesh(
        new THREE.BoxGeometry(0.7, 1.0, 0.6),
        new THREE.MeshStandardMaterial({ color: 0x0369a1 })
      );
      chair.position.set(j, 0.5, 5.5);
      scene.add(chair);
    }

    // 7. Dynamic CanvasTexture for Projection Screen
    const canvas = document.createElement('canvas');
    canvas.width = 1024;
    canvas.height = 576;
    const ctx = canvas.getContext('2d');
    if (ctx) {
      // Background gradient
      const grad = ctx.createLinearGradient(0, 0, 1024, 576);
      grad.addColorStop(0, '#0c4a6e');
      grad.addColorStop(1, '#082f49');
      ctx.fillStyle = grad;
      ctx.fillRect(0, 0, 1024, 576);

      // Border glow
      ctx.strokeStyle = '#38bdf8';
      ctx.lineWidth = 12;
      ctx.strokeRect(20, 20, 984, 536);

      // Header
      ctx.fillStyle = '#7dd3fc';
      ctx.font = 'bold 28px Inter, sans-serif';
      ctx.textAlign = 'center';
      ctx.fillText('SOUTENANCE DE FIN D’ÉTUDES — ' + roomName.toUpperCase(), 512, 90);

      // Divider
      ctx.strokeStyle = '#0284c7';
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.moveTo(100, 120);
      ctx.lineTo(924, 120);
      ctx.stroke();

      // Title
      ctx.fillStyle = '#ffffff';
      ctx.font = 'bold 36px Inter, sans-serif';
      ctx.fillText(projectTitle.length > 55 ? projectTitle.substring(0, 52) + '...' : projectTitle, 512, 220);

      // Subtitle / Presenters
      ctx.fillStyle = '#cbd5e1';
      ctx.font = '24px Inter, sans-serif';
      ctx.fillText('Présenté par : ' + studentNames, 512, 310);

      // Date & Jury Info
      ctx.fillStyle = '#38bdf8';
      ctx.font = 'italic 22px Inter, sans-serif';
      ctx.fillText('Séance officielle : ' + defenseDate, 512, 380);

      // Footer badge
      ctx.fillStyle = '#0284c7';
      ctx.beginPath();
      ctx.roundRect(380, 430, 264, 45, [8]);
      ctx.fill();
      ctx.fillStyle = '#ffffff';
      ctx.font = 'bold 18px Inter, sans-serif';
      ctx.fillText('Jury Tripartite Officiel', 512, 460);
    }

    const screenTexture = new THREE.CanvasTexture(canvas);
    const screenGeo = new THREE.PlaneGeometry(10, 5.625);
    const screenMat = new THREE.MeshBasicMaterial({ map: screenTexture });
    const screenMesh = new THREE.Mesh(screenGeo, screenMat);
    screenMesh.position.set(0, 4.8, -5.4);
    scene.add(screenMesh);

    // Screen frame
    const frameGeo = new THREE.BoxGeometry(10.4, 6.0, 0.2);
    const frameMat = new THREE.MeshStandardMaterial({ color: 0x020617, roughness: 0.3 });
    const frameMesh = new THREE.Mesh(frameGeo, frameMat);
    frameMesh.position.set(0, 4.8, -5.5);
    scene.add(frameMesh);

    // 8. Tiered Amphitheater Seating Rows (Curved Rows)
    const rowRadii = [8, 10.5, 13, 15.5];
    rowRadii.forEach((radius, rIdx) => {
      const rowElevation = (rIdx + 1) * 0.55;
      const arcCount = 10 + rIdx * 2;
      for (let i = 0; i < arcCount; i++) {
        const angle = Math.PI / 4 + (i / (arcCount - 1)) * (Math.PI / 2);
        const x = Math.cos(angle) * radius;
        const z = Math.sin(angle) * radius;

        // Seat
        const seatGeo = new THREE.BoxGeometry(0.65, 0.5, 0.5);
        const seatMat = new THREE.MeshStandardMaterial({ color: 0x0369a1, roughness: 0.6 });
        const seat = new THREE.Mesh(seatGeo, seatMat);
        seat.position.set(x, rowElevation, z);
        seat.lookAt(0, 2, -2);
        seat.castShadow = true;
        scene.add(seat);
      }
    });

    // Animation Loop
    let animationFrameId: number;
    const animate = () => {
      animationFrameId = requestAnimationFrame(animate);
      controls.update();
      renderer.render(scene, camera);
    };
    animate();

    const handleResize = () => {
      if (!currentMount) return;
      const newW = currentMount.clientWidth;
      const newH = currentMount.clientHeight || 520;
      camera.aspect = newW / newH;
      camera.updateProjectionMatrix();
      renderer.setSize(newW, newH);
    };
    window.addEventListener('resize', handleResize);

    return () => {
      window.removeEventListener('resize', handleResize);
      cancelAnimationFrame(animationFrameId);
      currentMount.removeChild(renderer.domElement);
      renderer.dispose();
    };
  }, [roomName, projectTitle, studentNames, defenseDate]);

  const resetCamera = () => {
    if (cameraRef && controlsRef) {
      cameraRef.position.set(0, 7, 16);
      controlsRef.target.set(0, 2, 0);
      controlsRef.update();
    }
  };

  const setJuryView = () => {
    if (cameraRef && controlsRef) {
      cameraRef.position.set(0, 2.2, 5.0);
      controlsRef.target.set(0, 3.5, -5.0);
      controlsRef.update();
    }
  };

  const setPodiumView = () => {
    if (cameraRef && controlsRef) {
      cameraRef.position.set(-3.5, 2.4, -1.2);
      controlsRef.target.set(0, 2.0, 6.0);
      controlsRef.update();
    }
  };

  const toggleLights = () => {
    if (spotLightRef.current) {
      spotLightRef.current.intensity = lightsOn ? 0.8 : 3.5;
      setLightsOn(!lightsOn);
    }
  };

  return (
    <div className="relative w-full h-[540px] rounded-2xl overflow-hidden shadow-2xl border border-slate-700 bg-slate-950">
      <div ref={mountRef} className="w-full h-full cursor-grab active:cursor-grabbing" />

      {/* Floating Header */}
      <div className="absolute top-4 left-4 bg-slate-900/80 backdrop-blur-md border border-slate-700 text-white px-4 py-2 rounded-xl pointer-events-none flex items-center space-x-3">
        <div className="w-3 h-3 rounded-full bg-emerald-500 animate-pulse" />
        <div>
          <div className="text-xs text-sky-400 font-semibold tracking-wider uppercase">Jumeau Numérique 3D</div>
          <div className="text-sm font-bold">{roomName}</div>
        </div>
      </div>

      {/* Floating Interactive Controls */}
      <div className="absolute bottom-4 left-4 right-4 flex items-center justify-between pointer-events-auto">
        <div className="flex items-center space-x-2 bg-slate-900/85 backdrop-blur-md p-1.5 rounded-xl border border-slate-700">
          <button
            onClick={resetCamera}
            className="flex items-center space-x-1.5 px-3 py-1.5 text-xs font-medium text-slate-200 hover:text-white hover:bg-slate-800 rounded-lg transition"
            title="Vue d'ensemble"
          >
            <RotateCcw className="w-3.5 h-3.5 text-sky-400" />
            <span>Vue globale</span>
          </button>
          <button
            onClick={setJuryView}
            className="flex items-center space-x-1.5 px-3 py-1.5 text-xs font-medium text-slate-200 hover:text-white hover:bg-slate-800 rounded-lg transition"
            title="Vue depuis la table du jury"
          >
            <Eye className="w-3.5 h-3.5 text-emerald-400" />
            <span>Vue Jury</span>
          </button>
          <button
            onClick={setPodiumView}
            className="flex items-center space-x-1.5 px-3 py-1.5 text-xs font-medium text-slate-200 hover:text-white hover:bg-slate-800 rounded-lg transition"
            title="Vue depuis l'estrade candidat"
          >
            <Monitor className="w-3.5 h-3.5 text-amber-400" />
            <span>Vue Candidat</span>
          </button>
          <button
            onClick={toggleLights}
            className={`flex items-center space-x-1.5 px-3 py-1.5 text-xs font-medium rounded-lg transition ${lightsOn ? 'text-yellow-300 bg-slate-800' : 'text-slate-400'}`}
            title="Activer/Éteindre les projecteurs"
          >
            <Lightbulb className="w-3.5 h-3.5" />
            <span>Éclairage</span>
          </button>
        </div>

        <div className="text-xs text-slate-400 bg-slate-900/80 backdrop-blur px-3 py-1.5 rounded-lg border border-slate-800 hidden sm:block">
          Faites glisser pour tourner à 360° · Molette pour zoomer
        </div>
      </div>
    </div>
  );
};
