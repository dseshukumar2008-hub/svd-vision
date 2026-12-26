# SVD Vision — Image Compression & Reconstruction Using Singular Value Decomposition

A 100% client-side, browser-native mathematical laboratory for exploring **Singular Value Decomposition ($A = U\Sigma V^T$)** and low-rank image compression.

## Technology Stack
- **Frontend**: React 19, TypeScript, Vite
- **Styling**: Tailwind CSS v4 (midnight navy, electric violet, indigo, and cyan design system)
- **Numerical SVD**: `ml-matrix` (Golub–Reinsch bidiagonalization + QR iteration) inside a dedicated Web Worker
- **3D Visualizations**: Three.js (`OrbitControls`) with lazy loading and WebGL fallback
- **Persistence**: Browser IndexedDB (`svd_vision_db`)

## 9-Stage Mathematical Pipeline
1. **Upload Image** — Drag-and-drop, file browser, or sample specimens (`/images/image_1.png`, `/images/image_2.png`).
2. **Pixel Extraction** — HTML5 Canvas `getImageData()` RGBA extraction, zoomable pixel grid, and 3D pixel intensity grid.
3. **Matrix Formation** — Separate `R`, `G`, `B` `Uint8Array` channel matrices, interactive matrix viewer, and 3D matrix surface.
4. **SVD Decomposition** — Web Worker Golub–Reinsch SVD for `R`, `G`, and `B`, 5-step educational walkthrough, orthogonality & reconstruction verification, and 3D $U\Sigma V^T$ view.
5. **Rank Selection** — Interactive rank $k$ slider, retained vs. discarded singular value spectrum (2D + 3D).
6. **Low-Rank Approximation** — Computes $A_k = U_k \Sigma_k V_k^T = \sum_{i=1}^k \sigma_i u_i v_i^T$ from existing SVD factors.
7. **Image Reconstruction** — Reconstructs RGB channels, rounds & clamps to `[0, 255]`, preserves alpha, and shows residual difference map.
8. **Mathematical Analysis** — Frobenius error, relative error, MSE, PSNR ($\infty$ dB when MSE = 0), theoretical matrix storage ($3mn$ vs. $3k(m+n+1)$), and data-driven charts.
9. **Final Result** — Side-by-side comparison, IndexedDB saving, PNG download, JSON summary export, and multi-rank comparison.

## Project Structure
```text
src/
├── components/
│   ├── landing/       # Landing page sections
│   ├── layout/        # Navbar & Footer
│   ├── three/         # Lazy-loaded Three.js 3D visualizations
│   └── workspace/     # 9-stage pipeline & history components
├── constants/         # 9-stage workflow definition
├── pages/             # LandingPage & WorkspacePage
├── types/             # TypeScript interfaces
├── utils/             # Canvas extraction, low-rank math, reconstruction, analysis, IndexedDB
└── workers/           # Web Worker for non-blocking RGB SVD
```

## Running Locally
```bash
npm install
npm run dev
```

## Production Build
```bash
npm run build
npm run preview
```

## Demonstration Sequence
1. **Introduce the Problem**: Digital images store $3mn$ raw RGB scalars; Singular Value Decomposition ($A = U\Sigma V^T$) reveals which spatial patterns carry the most visual energy.
2. **Upload an Image**: Select a sample specimen or drag-and-drop any PNG/JPG/WebP image in Stage 01.
3. **Show Pixels & Matrix Formation**: Inspect the RGBA pixel grid in Stage 02 (2D & 3D) and the resulting `R`, `G`, `B` intensity matrices in Stage 03.
4. **Explain $A = U\Sigma V^T$**: Run the Web Worker SVD in Stage 04 to compute $U$, $\Sigma$, and $V^T$ and verify orthogonality and $\|A - U\Sigma V^T\|_F \approx 0$.
5. **Change Selected Rank $k$**: Adjust the rank slider in Stage 05 to see retained vs. discarded singular values in 2D and 3D.
6. **Show Reconstructed Image**: View $A_k = U_k\Sigma_k V_k^T$ in Stage 06 and the clamped `[0, 255]` RGB reconstruction + residual map in Stage 07.
7. **Explain MSE, PSNR & Storage**: Review Frobenius error, MSE, PSNR (dB), and theoretical scalar reduction in Stage 08.
8. **Compare Multiple Experiments**: Save multiple ranks to IndexedDB in Stage 09 and compare them side by side in Experiment History.

## Known Limitations & Future Scope
- Full thin SVD of large images (e.g., `1024 × 1024` across 3 channels) is computationally intensive in JavaScript; running in `svdWorker.ts` keeps the UI responsive and supports cancellation.
- Theoretical storage metrics compare scalar counts ($3mn$ vs. $3k(m+n+1)$), not compressed PNG file sizes.
