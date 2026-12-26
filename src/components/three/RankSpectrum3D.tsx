import * as THREE from 'three';
import { ThreeSceneCanvas } from './ThreeSceneCanvas';

interface RankSpectrum3DProps {
  singularValues: Float64Array;
  rank: number;
}

export default function RankSpectrum3D({ singularValues, rank }: RankSpectrum3DProps) {
  return (
    <ThreeSceneCanvas
      title={`3D Rank-k Spectrum (k = ${rank})`}
      legend="Cyan = retained singular values (1..k); Muted = discarded singular values."
      cameraPosition={[0, 8, 16]}
      deps={[singularValues, rank]}
      buildScene={(scene) => {
        const count = Math.min(32, singularValues.length);
        const maxS = singularValues[0] || 1;
        const barGeo = new THREE.BoxGeometry(0.35, 1, 0.6);

        for (let i = 0; i < count; i++) {
          const h = Math.max(0.12, (singularValues[i] / maxS) * 5.5);
          const isRetained = i < rank;
          const mat = new THREE.MeshStandardMaterial({
            color: isRetained ? '#4CD7F6' : '#4A4455',
            emissive: isRetained ? new THREE.Color('#007184') : new THREE.Color(0x000000),
            emissiveIntensity: isRetained ? 0.35 : 0,
          });
          const mesh = new THREE.Mesh(barGeo, mat);
          mesh.scale.y = h;
          mesh.position.set((i - count / 2) * 0.48, h / 2, 0);
          scene.add(mesh);
        }
      }}
    />
  );
}
