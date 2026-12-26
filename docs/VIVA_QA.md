# SVD Vision — Viva Preparation (Q&A)

### 1. What is SVD?
- **Simple**: A way to break any rectangular table of numbers (like an image) into three simpler tables that reveal its most important patterns.
- **Technical**: Singular Value Decomposition factorizes any real matrix $A \in \mathbb{R}^{m \times n}$ into $A = U \Sigma V^T$, where $U$ and $V$ have orthonormal columns and $\Sigma$ is a diagonal matrix of non-negative singular values.

### 2. Why is SVD useful for image compression?
- **Simple**: Most of an image's visual information is concentrated in a few dominant patterns, so we can discard the tiny details and keep only the top $k$ patterns.
- **Technical**: Singular values decay rapidly; by the Eckart–Young–Mirsky theorem, keeping the top $k$ singular triplets yields the mathematically optimal rank-$k$ approximation under the Frobenius norm.

### 3. What are $U$, $\Sigma$, and $V^T$?
- **Simple**: $U$ holds vertical patterns, $V^T$ holds horizontal patterns, and $\Sigma$ holds the importance weights for each pattern.
- **Technical**: $U \in \mathbb{R}^{m \times m}$ contains left singular vectors (eigenvectors of $AA^T$), $V^T \in \mathbb{R}^{n \times n}$ contains transposed right singular vectors (eigenvectors of $A^T A$), and $\Sigma$ holds $\sigma_i = \sqrt{\lambda_i}$.

### 4. What is a singular value?
- **Simple**: A non-negative number measuring how much visual "energy" or structure a specific layer contributes to the image.
- **Technical**: $\sigma_i = \sqrt{\lambda_i(A^T A)} \ge 0$, ordered $\sigma_1 \ge \sigma_2 \ge \dots \ge \sigma_r \ge 0$.

### 5. What is rank $k$?
- **Simple**: The number of pattern layers we choose to keep when rebuilding the image.
- **Technical**: The target truncation parameter $1 \le k \le \min(m, n)$ specifying how many singular triplets $(u_i, \sigma_i, v_i^T)$ are summed in $A_k$.

### 6. What happens when $k$ increases or decreases?
- **Simple**: Increasing $k$ makes the image sharper and closer to the original but uses more data; decreasing $k$ blurs fine details but saves more data.
- **Technical**: Increasing $k$ monotonically decreases $\|A - A_k\|_F$ and MSE while increasing PSNR and theoretical scalar storage $3k(m+n+1)$.

### 7. What is low-rank approximation?
- **Simple**: Rebuilding an image using only its top $k$ most important layers instead of all of them.
- **Technical**: $A_k = U_k \Sigma_k V_k^T = \sum_{i=1}^{k} \sigma_i u_i v_i^T$.

### 8. How are RGB images processed?
- **Simple**: The image is split into Red, Green, and Blue grids, each is compressed separately, and then they are combined back into a color image.
- **Technical**: Each channel forms an $m \times n$ `Uint8Array` matrix, decomposed independently via SVD, approximated at rank $k$, rounded/clamped to `[0, 255]`, and merged with the original alpha channel.

### 9. What is reconstruction error?
- **Simple**: A number measuring the overall difference between the original matrix and the approximated matrix.
- **Technical**: The Frobenius norm $\|A - A_k\|_F = \sqrt{\sum_{i,j} (A_{ij} - A_{k,ij})^2}$, and relative error $\|A - A_k\|_F / \|A\|_F$.

### 10. What are MSE and PSNR?
- **Simple**: MSE measures average pixel difference squared; PSNR converts that into decibels where higher means better quality.
- **Technical**: $\text{MSE} = \frac{1}{N}\sum (I_i - \hat{I}_i)^2$ and $\text{PSNR} = 10 \log_{10}(255^2 / \text{MSE})$ (infinite when $\text{MSE} = 0$).

### 11. What is theoretical storage reduction?
- **Simple**: Comparing how many numbers are needed to store the original image versus the compressed SVD factors.
- **Technical**: $S_{\text{original}} = 3mn$ vs. $S_{\text{SVD}} = 3k(m + n + 1)$, with reduction $\% = \frac{S_{\text{original}} - S_{\text{SVD}}}{S_{\text{original}}} \times 100$.

### 12. Why use a frontend-only architecture?
- **Simple**: Everything runs privately in the user's browser with zero server setup.
- **Technical**: HTML5 Canvas, Web Workers, Three.js, and IndexedDB provide full numerical, visual, and persistence capabilities client-side.

### 13. What are the limitations of SVD-based compression?
- **Simple**: It is slower than JPEG for large images and does not always produce smaller files at high ranks.
- **Technical**: $O(mn^2)$ decomposition cost in JavaScript and theoretical storage $3k(m+n+1) \ge 3mn$ when $k$ is large.
