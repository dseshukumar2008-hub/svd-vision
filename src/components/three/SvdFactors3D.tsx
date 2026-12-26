import * as THREE from 'three';
import { ThreeSceneCanvas } from './ThreeSceneCanvas';
import type { ChannelSVDResult } from '../../types/svd';

interface SvdFactors3DProps {
  channelResult: ChannelSVDResult;
  channelName: string;
}

export default function SvdFactors3D({ channelResult, channelName }: SvdFactors3DProps) {
  return (
    <ThreeSceneCanvas
      title={`3D SVD Factor Relationship: ${channelName} = U Σ Vᵀ`}
      legend="Violet plane = U, Cyan bars = actual singular values Σ, Indigo plane = Vᵀ."
      cameraPosition={[0, 7, 16]}
      deps={[channelResult, channelName]}
      buildScene={(scene) => {
        // U plane
        const uGeo = new THREE.BoxGeometry(3.2, 4.2, 0.25);
        const uMat = new THREE.MeshStandardMaterial({ color: '#7C3AED', transparent: true, opacity: 0.85 });
        const uMesh = new THREE.Mesh(uGeo, uMat);
        uMesh.position.set(-5, 2.1, 0);
        scene.add(uMesh);

        // Sigma singular value bars (first 12)
        const S = channelResult.S;
        const count = Math.min(12, S.length);
        const maxS = S[0] || 1;
        const barGeo = new THREE.BoxGeometry(0.32, 1, 0.32);
        const barMat = new THREE.MeshStandardMaterial({ color: '#4CD7F6' });

        for (let i = 0; i < count; i++) {
          const h = Math.max(0.15, (S[i] / maxS) * 4.2);
          const bar = new THREE.Mesh(barGeo, barMat);
          bar.scale.y = h;
          bar.position.set(-2.2 + i * 0.4, h / 2, 0);
          scene.add(bar);
        }

        // V^T plane
        const vtGeo = new THREE.BoxGeometry(4.2, 3.2, 0.25);
        const vtMat = new THREE.MeshStandardMaterial({ color: '#3626CE', transparent: true, opacity: 0.85 });
        const vtMesh = new THREE.Mesh(vtGeo, vtMat);
        vtMesh.position.set(5, 1.6, 0);
        scene.add(vtMesh);
      }}
    />
  );
}
