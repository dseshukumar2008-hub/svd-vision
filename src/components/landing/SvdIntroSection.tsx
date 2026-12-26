export function SvdIntroSection() {
  const factors = [
    {
      symbol: 'U',
      name: 'Left Singular Vectors',
      dimensions: 'm × m Orthogonal Matrix',
      accent: 'border-primary/30 bg-primary-container/20 text-primary',
      description:
        'Captures the orthonormal basis of the column space—representing vertical spatial patterns and dominant row-wise structures in the image.',
    },
    {
      symbol: 'Σ',
      name: 'Singular Value Matrix',
      dimensions: 'm × n Diagonal Matrix',
      accent: 'border-tertiary/30 bg-tertiary-container/20 text-tertiary',
      description:
        'Contains non-negative singular values σ₁ ≥ σ₂ ≥ … ≥ σᵣ ≥ 0 ordered by decreasing energy, quantifying the importance of each rank-1 layer.',
    },
    {
      symbol: 'Vᵀ',
      name: 'Right Singular Vectors',
      dimensions: 'n × n Orthogonal Matrix',
      accent: 'border-secondary/30 bg-secondary-container/20 text-secondary',
      description:
        'Captures the orthonormal basis of the row space—representing horizontal spatial patterns that pair with U through Σ.',
    },
  ];

  return (
    <section id="mathematics" className="border-b border-outline-variant bg-surface-container-lowest py-12 md:py-20">
      <div className="mx-auto max-w-7xl px-6">
        <div className="mx-auto max-w-3xl text-center">
          <span className="font-mono text-xs font-bold uppercase tracking-widest text-primary">
            Mathematical Foundation
          </span>
          <h2 className="mt-3 font-display text-3xl font-semibold tracking-tight text-on-surface sm:text-4xl">
            What is Singular Value Decomposition?
          </h2>
          <p className="mt-4 font-body text-base text-on-surface-variant">
            Any real matrix <span className="font-mono text-tertiary">A ∈ ℝᵐˣⁿ</span> can be
            factorized into three structured matrices: <span className="font-mono text-on-surface">A = U Σ Vᵀ</span>.
            In image processing, this reveals the hidden hierarchy of visual information.
          </p>
        </div>

        <div className="mt-12 grid gap-6 md:grid-cols-3">
          {factors.map((factor) => (
            <div
              key={factor.symbol}
              className="rounded-2xl border border-outline-variant bg-surface-container-low p-7 transition hover:border-primary/40"
            >
              <div
                className={`inline-flex h-12 w-12 items-center justify-center rounded-xl border font-mono text-xl font-bold ${factor.accent}`}
              >
                {factor.symbol}
              </div>
              <h3 className="mt-5 font-display text-lg font-semibold text-on-surface">
                {factor.name}
              </h3>
              <p className="mt-1 font-mono text-xs text-tertiary">
                {factor.dimensions}
              </p>
              <p className="mt-3 font-body text-sm leading-relaxed text-on-surface-variant">
                {factor.description}
              </p>
            </div>
          ))}
        </div>
      </div>
    </section>
  );
}
