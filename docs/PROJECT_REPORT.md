# SVD Vision — Image Compression and Reconstruction Using Singular Value Decomposition

**Academic Project Report**

---

## 1. Title Page
- **Project Title**: SVD Vision — Image Compression and Reconstruction Using Singular Value Decomposition
- **Architecture**: 100% Client-Side Web Application (React, TypeScript, Vite, Tailwind CSS, Three.js, `ml-matrix`, IndexedDB)
- **Date**: December 2026

---

## 2. Abstract
**SVD Vision** is an interactive, browser-native mathematical laboratory designed to demonstrate how **Singular Value Decomposition ($A = U\Sigma V^T$)** enables low-rank image compression and reconstruction. All image pixel extraction, RGB channel matrix formation, Golub–Reinsch SVD computation, rank-$k$ approximation, image reconstruction, quantitative error analysis (Frobenius norm, MSE, PSNR, theoretical scalar storage), 3D Three.js visualizations, and IndexedDB experiment persistence execute entirely in the user's browser without any backend server.

---

## 3. Introduction
Digital images are stored as dense 2D arrays of pixel intensities. For an $m \times n$ RGB image, $3mn$ scalar values are required. Linear algebra provides a principled way to factorize each channel matrix into orthogonal spatial bases ($U$, $V^T$) weighted by singular values ($\Sigma$) ordered by decreasing energy, making it possible to approximate the image using only the top $k$ components.

---

## 4. Problem Statement
Students and practitioners often treat Singular Value Decomposition as an abstract algebraic formula without seeing how individual pixels become matrices, how singular values decay, or how truncating rank $k$ trades visual fidelity for storage reduction. Existing tools either hide intermediate steps or require backend Python/MATLAB environments.

---

## 5. Objectives
1. Implement a 100% frontend-only SVD image compression laboratory.
2. Present a strict, transparent 9-stage horizontal mathematical pipeline:
   `Upload Image → Pixel Extraction → Matrix Formation → SVD Decomposition → Rank Selection → Low-Rank Approximation → Image Reconstruction → Mathematical Analysis → Final Result`.
3. Compute real SVD, low-rank approximations, and error metrics without fabricated data.
4. Provide interactive 2D and 3D (Three.js) mathematical visualizations.
5. Persist multi-rank experiments in IndexedDB for side-by-side comparison.

---

## 6. Existing System and Proposed System
- **Existing System**: Command-line scripts (Python/NumPy, MATLAB) that output a final compressed image without interactive stage-by-stage inspection or browser accessibility.
- **Proposed System**: A zero-backend React + TypeScript web application using HTML5 Canvas, Web Workers (`ml-matrix`), Three.js, and IndexedDB to make every mathematical stage inspectable in real time.

---

## 7. Mathematical Background of SVD
Any real matrix $A \in \mathbb{R}^{m \times n}$ can be factorized as:

$$A = U \Sigma V^T$$

where:
- $U \in \mathbb{R}^{m \times m}$ (or $m \times r$ in thin SVD) has orthonormal columns (left singular vectors).
- $\Sigma \in \mathbb{R}^{m \times n}$ is diagonal with non-negative singular values $\sigma_1 \ge \sigma_2 \ge \dots \ge \sigma_r \ge 0$.
- $V^T \in \mathbb{R}^{n \times n}$ (or $r \times n$) has orthonormal rows (right singular vectors).

By the **Eckart–Young–Mirsky theorem**, the optimal rank-$k$ approximation minimizing $\|A - A_k\|_F$ is:

$$A_k = U_k \Sigma_k V_k^T = \sum_{i=1}^{k} \sigma_i u_i v_i^T$$

---

## 8. SVD Computation Methodology
SVD Vision uses `ml-matrix`'s `SingularValueDecomposition` with `autoTranspose: true`, which implements **Golub–Reinsch bidiagonalization followed by QR iteration**. Computations run inside a dedicated Web Worker (`src/workers/svdWorker.ts`) independently for `R`, `G`, and `B` channel matrices.

---

## 9. System Architecture
```text
Browser UI (React + Tailwind CSS)
 ├── Stage 01–03: HTML5 Canvas getImageData() -> Uint8Array R, G, B matrices
 ├── Stage 04: Web Worker (ml-matrix Golub-Reinsch SVD) -> U, S, Vt
 ├── Stage 05–06: Rank-k Truncation -> Float64Array A_k
 ├── Stage 07: Clamped [0, 255] RGBA Reconstruction + Residual Map
 ├── Stage 08: Frobenius Error, MSE, PSNR, Theoretical Storage, Charts
 └── Stage 09 & History: IndexedDB (svd_vision_db) + PNG/JSON Export
```

---

## 10. Technology Stack
- **Frontend**: React 19, TypeScript, Vite
- **Styling**: Tailwind CSS v4
- **Numerical Computing**: `ml-matrix`
- **3D Visualization**: Three.js (`OrbitControls`)
- **Storage**: Browser IndexedDB

---

## 11. Implementation Details
- **Pixel Extraction**: `src/utils/imageProcessing.ts` extracts exact RGBA buffers via `CanvasRenderingContext2D.getImageData()`.
- **SVD Worker**: `src/workers/svdWorker.ts` computes `R`, `G`, `B` SVD and verifies $\|A - U\Sigma V^T\|_F$, $\|U^T U - I\|_F$, and $\|V^T V - I\|_F$.
- **Low-Rank & Reconstruction**: `src/utils/lowRankApproximation.ts` and `src/utils/imageReconstruction.ts` compute $A_k$, round/clamp to `[0, 255]`, and preserve the original alpha channel.
- **Analysis**: `src/utils/mathematicalAnalysis.ts` computes Frobenius error, relative error, MSE, PSNR ($\infty$ dB when MSE = 0), and theoretical scalar storage.

---

## 12. Screenshots of Major Stages
> *Insert captured screenshots from `http://localhost:5174/` and `http://localhost:5174/workspace` (Landing Page, Stages 01–09, 3D Views, and Multi-Rank Comparison) before final PDF export.*

---

## 13. Mathematical Calculations and Sample Results
Verified on a known $4 \times 3$ rectangular matrix $A = \begin{bmatrix} 3 & 2 & 2 \\ 2 & 3 & -2 \\ 1 & 0 & 4 \\ 0 & 1 & 1 \end{bmatrix}$:
- **Singular Values**: `[5.429705, 4.749633, 0.979431]` (non-negative & descending)
- **Full Reconstruction Error $\|A - U\Sigma V^T\|_F$**: `5.58e-15`
- **Orthogonality $\|U^T U - I\|_F$**: `7.00e-16`
- **Orthogonality $\|V^T V - I\|_F$**: `9.59e-16`
- **Monotonic Frobenius Error by Rank ($k = 1, 2, 3$)**: `[4.849567, 0.979431, 0]`

---

## 14. Testing and Validation
- **TypeScript Check**: `npx tsc --noEmit` passed with exit code `0`.
- **Production Build**: `npm run build` (`vite build`) passed with exit code `0` in `601ms`.
- **Numerical Edge Cases**: Verified `MSE = 0 → PSNR = Infinity`, `[0, 255]` clamping, and theoretical storage reduction (`79.9%` for `100×100` RGB at `k = 10`).

---

## 15. Results and Discussion
Low ranks ($k \ll \min(m, n)$) capture global structure and luminance with high theoretical scalar reduction, while increasing $k$ monotonically reduces Frobenius error and increases PSNR.

---

## 16. Limitations
1. Full thin SVD of large images (`1024 × 1024` × 3 channels) in JavaScript requires several seconds per channel.
2. Theoretical storage ($3k(m+n+1)$) measures scalar counts rather than compressed PNG file sizes.

---

## 17. Future Enhancements
- WebAssembly (WASM) / WebGPU accelerated SVD for instant 4K image decomposition.
- Randomized SVD option for ultra-fast low-rank approximation.

---

## 18. Conclusion
SVD Vision successfully bridges linear algebra theory and visual intuition in a 100% client-side web application, faithfully implementing all nine stages of SVD-based image compression and analysis.

---

## 19. References
1. Golub, G. H., & Van Loan, C. F. (2013). *Matrix Computations* (4th ed.). Johns Hopkins University Press.
2. Eckart, C., & Young, G. (1936). The approximation of one matrix by another of lower rank. *Psychometrika*, 1(3), 211–218.
3. `ml-matrix` Documentation — https://github.com/mljs/matrix
4. Three.js Documentation — https://threejs.org/docs/
