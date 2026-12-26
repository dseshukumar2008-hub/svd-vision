import * as THREE from 'three';
import { ThreeSceneCanvas } from './ThreeSceneCanvas';
import type { ExtractedImageData, PixelCoordinate } from '../../utils/imageProcessing';

interface PixelGrid3DProps {
  extractedData: ExtractedImageData;
  selectedPixel: PixelCoordinate;
}

export default function PixelGrid3D({ extractedData, selectedPixel }: PixelGrid3DProps) {
  const size = 11;
  const half = Math.floor(size / 2);

  return (
    <ThreeSceneCanvas
      title="3D Pixel Intensity Grid (11×11)"
      legend="Drag to rotate, scroll to zoom. Height = luminance; cyan highlight = selected pixel."
      cameraPosition={[0, 10, 14]}
      deps={[extractedData, selectedPixel.x, selectedPixel.y]}
      buildScene={(scene) => {
        const { width, height, rgbaData } = extractedData;
        const cx = Math.max(0, Math.min(width - 1, selectedPixel.x));
        const cy = Math.max(0, Math.min(height - 1, selectedPixel.y));
        const boxGeo = new THREE.BoxGeometry(0.85, 1, 0.85);

        for (let dy = -half; dy <= half; dy++) {
          for (let dx = -half; dx <= half; dx++) {
            const px = cx + dx;
            const py = cy + dy;
            if (px < 0 || px >= width || py < 0 || py >= height) continue;

            const idx = (py * width + px) * 4;
            const r = rgbaData[idx];
            const g = rgbaData[idx + 1];
            const b = rgbaData[idx + 2];
            const lum = (0.299 * r + 0.587 * g + 0.114 * b) / 255;
            const h = Math.max(0.15, lum * 4.5);

            const isSelected = dx === 0 && dy === 0;
            const mat = new THREE.MeshStandardMaterial({
              color: new THREE.Color(r / 255, g / 255, b / 255),
              emissive: isSelected ? new THREE.Color('#4CD7F6') : new THREE.Color(0x000000),
              emissiveIntensity: isSelected ? 0.65 : 0,
            });

            const mesh = new THREE.Mesh(boxGeo, mat);
            mesh.scale.y = h;
            mesh.position.set(dx, h / 2, dy);
            scene.add(mesh);
          }
        }
      }}
    />
  );
}
