# SVD Vision — 15-Slide Presentation Deck

1. **Slide 1 — Project Title**: *SVD Vision: Image Compression and Reconstruction Using Singular Value Decomposition*
2. **Slide 2 — Problem Introduction**: Digital images require $3mn$ raw RGB scalars; understanding how linear algebra compresses images is often hidden behind black-box tools.
3. **Slide 3 — Motivation**: Make $A = U\Sigma V^T$ tangible, visual, and interactive directly in the browser with zero backend setup.
4. **Slide 4 — Project Objectives**: 9-stage horizontal pipeline, real client-side SVD, 2D/3D visualizations, quantitative metrics, and IndexedDB experiment comparison.
5. **Slide 5 — Introduction to SVD**: Factorizing any $m \times n$ matrix into orthogonal spatial bases and ordered singular values.
6. **Slide 6 — Mathematical Formulation ($A = U\Sigma V^T$)**: Roles of $U$ (left singular vectors), $\Sigma$ (singular values), and $V^T$ (right singular vectors).
7. **Slide 7 — System Architecture**: React + TypeScript + Tailwind CSS + HTML5 Canvas + Web Worker (`ml-matrix`) + Three.js + IndexedDB.
8. **Slide 8 — Nine-Stage Workflow**: `Upload Image → Pixel Extraction → Matrix Formation → SVD Decomposition → Rank Selection → Low-Rank Approximation → Image Reconstruction → Mathematical Analysis → Final Result`.
9. **Slide 9 — Rank Selection & Low-Rank Approximation**: $A_k = U_k \Sigma_k V_k^T = \sum_{i=1}^k \sigma_i u_i v_i^T$; retained vs. discarded singular values.
10. **Slide 10 — Image Reconstruction**: Combining `R`, `G`, `B` approximations, rounding/clamping to `[0, 255]`, preserving alpha, and viewing the residual map.
11. **Slide 11 — MSE, PSNR & Storage Analysis**: Frobenius error, pixel-level MSE, PSNR (dB), and theoretical scalar storage $3mn$ vs. $3k(m+n+1)$.
12. **Slide 12 — 3D Mathematical Visualizations**: Lazy-loaded Three.js 3D Pixel Grid, 3D Matrix Surface, 3D $U\Sigma V^T$ Factors, and 3D Rank Spectrum.
13. **Slide 13 — Experimental Results**: Verified `4×3` matrix accuracy (`reconErr = 5.58e-15`, `orthoU = 7.00e-16`, `orthoV = 9.59e-16`) and multi-rank comparison in IndexedDB.
14. **Slide 14 — Conclusion & Future Scope**: Complete browser-native SVD lab; future WASM/WebGPU acceleration.
15. **Slide 15 — Questions**: Thank you! Live demo & Q&A.
