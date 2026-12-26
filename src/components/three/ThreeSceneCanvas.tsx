import { useEffect, useRef, useState } from 'react';
import * as THREE from 'three';
import { OrbitControls } from 'three/examples/jsm/controls/OrbitControls.js';
import { RotateCcw } from 'lucide-react';

interface ThreeSceneCanvasProps {
  title: string;
  legend?: string;
  cameraPosition?: [number, number, number];
  buildScene: (scene: THREE.Scene) => void;
  deps: unknown[];
}

function isWebGLAvailable(): boolean {
  try {
    const canvas = document.createElement('canvas');
    return Boolean(
      window.WebGLRenderingContext &&
        (canvas.getContext('webgl2') || canvas.getContext('webgl'))
    );
  } catch {
    return false;
  }
}

export function ThreeSceneCanvas({
  title,
  legend,
  cameraPosition = [0, 12, 18],
  buildScene,
  deps,
}: ThreeSceneCanvasProps) {
  const containerRef = useRef<HTMLDivElement>(null);
  const controlsRef = useRef<OrbitControls | null>(null);
  const cameraRef = useRef<THREE.PerspectiveCamera | null>(null);
  const [webglSupported] = useState<boolean>(() => isWebGLAvailable());

  const handleResetView = () => {
    if (cameraRef.current && controlsRef.current) {
      cameraRef.current.position.set(...cameraPosition);
      controlsRef.current.target.set(0, 0, 0);
      controlsRef.current.update();
    }
  };

  useEffect(() => {
    if (!webglSupported || !containerRef.current) return;

    const container = containerRef.current;
    const width = container.clientWidth || 480;
    const height = 260;

    const scene = new THREE.Scene();
    scene.background = new THREE.Color('#0A0E19');

    const camera = new THREE.PerspectiveCamera(45, width / height, 0.1, 200);
    camera.position.set(...cameraPosition);
    cameraRef.current = camera;

    const renderer = new THREE.WebGLRenderer({ antialias: true });
    renderer.setSize(width, height);
    renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
    container.innerHTML = '';
    container.appendChild(renderer.domElement);

    const controls = new OrbitControls(camera, renderer.domElement);
    controls.enableDamping = true;
    controls.dampingFactor = 0.08;
    controlsRef.current = controls;

    const ambient = new THREE.AmbientLight(0xffffff, 0.85);
    const directional = new THREE.DirectionalLight(0xffffff, 0.9);
    directional.position.set(10, 20, 12);
    scene.add(ambient, directional);

    buildScene(scene);

    let animId = 0;
    const animate = () => {
      animId = requestAnimationFrame(animate);
      controls.update();
      renderer.render(scene, camera);
    };
    animate();

    const handleResize = () => {
      if (!containerRef.current) return;
      const w = containerRef.current.clientWidth || width;
      camera.aspect = w / height;
      camera.updateProjectionMatrix();
      renderer.setSize(w, height);
    };
    window.addEventListener('resize', handleResize);

    return () => {
      cancelAnimationFrame(animId);
      window.removeEventListener('resize', handleResize);
      controls.dispose();
      scene.traverse((obj) => {
        if (obj instanceof THREE.Mesh) {
          obj.geometry.dispose();
          if (Array.isArray(obj.material)) {
            obj.material.forEach((m) => m.dispose());
          } else {
            obj.material.dispose();
          }
        }
      });
      renderer.dispose();
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [webglSupported, ...deps]);

  if (!webglSupported) {
    return (
      <div className="rounded-xl border border-outline-variant bg-surface-container-lowest p-4 text-center font-mono text-xs text-outline">
        WebGL is not supported on this device. Using 2D mathematical views.
      </div>
    );
  }

  return (
    <div className="rounded-xl border border-outline-variant bg-surface-container-lowest p-3.5">
      <div className="mb-2 flex flex-wrap items-center justify-between gap-2">
        <div>
          <span className="font-mono text-xs font-bold text-tertiary">{title}</span>
          {legend && (
            <p className="font-body text-[11px] text-on-surface-variant">{legend}</p>
          )}
        </div>
        <button
          type="button"
          onClick={handleResetView}
          className="inline-flex items-center gap-1 rounded-full border border-outline-variant bg-surface-container px-2.5 py-1 font-mono text-[10px] text-on-surface-variant hover:border-tertiary/50 hover:text-tertiary"
        >
          <RotateCcw className="h-3 w-3" />
          <span>Reset View</span>
        </button>
      </div>
      <div ref={containerRef} className="w-full overflow-hidden rounded-lg border border-outline-variant/60" />
    </div>
  );
}
