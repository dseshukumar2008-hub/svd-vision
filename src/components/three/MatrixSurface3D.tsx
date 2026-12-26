import * as THREE from 'three';
import { ThreeSceneCanvas } from './ThreeSceneCanvas';
import type { ColorChannel, ExtractedImageData, PixelCoordinate } from '../../utils/imageProcessing';

interface MatrixSurface3DProps {
  extractedData: ExtractedImageData;
  channel: ColorChannel;
  selectedPixel: PixelCoordinate;
}

export default function MatrixSurface3D({
  extractedData,
  channel,
  selectedPixel,
}: MatrixSurface3DProps) {
  const size = 14;
  const half = Math.floor(size / 2);

  return (
    <ThreeSceneCanvas
      title={`3D ${channel} Matrix Surface (${size}×${size} window)`}
      legend="Each bar height represents the actual [0–255] intensity entry in the selected channel matrix."
      cameraPosition={[0, 12, 16]}
      deps={[extractedData, channel, selectedPixel.x, selectedPixel.y]}
      buildScene={(scene) => {
        const { width, height, rMatrix, gMatrix, bMatrix } = extractedData;
        const matData = channel === 'R' ? rMatrix : channel === 'G' ? gMatrix : bMatrix;
        const cx = Math.max(0, Math.min(width - 1, selectedPixel.x));
        const cy = Math.max(0, Math.min(height - 1, selectedPixel.y));
        const boxGeo = new THREE.BoxGeometry(0.82, 1, 0.82);

        for (let dy = -half; dy < half; dy++) {
          for (let dx = -half; dx < half; dx++) {
            const px = cx + dx;
            const py = cy + dy;
            if (px < 0 || px >= width || py < 0 || py >= height) continue;

            const val = matData[py * width + px] / 255;
            const h = Math.max(0.12, val * 5);
            const isSelected = dx === 0 && dy === 0;

            const color =
              channel === 'R'
                ? new THREE.Color(val, 0.15, 0.25)
                : channel === 'G'
                  ? new THREE.Color(0.15, val, 0.35)
                  : new THREE.Color(0.2, 0.45, val);

            const mat = new THREE.MeshStandardMaterial({
              color,
              emissive: isSelected ? new THREE.Color('#4CD7F6') : new THREE.Color(0x000000),
              emissiveIntensity: isSelected ? 0.7 : 0,
            });

            const mesh = new THREE.Mesh(boxGeo, mat);
            mesh.scale.y = h;
            mesh.position.set(dx + 0.5, h / 2, dy + 0.5);
            scene.add(mesh);
          }
        }
      }}
    />
  );
}
