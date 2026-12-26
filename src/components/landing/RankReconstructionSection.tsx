export function RankReconstructionSection() {
  const comparisons = [
    {
      label: 'Original',
      badge: 'Full Rank',
      filterClass: '',
      caption: '100% Reference',
    },
    {
      label: 'Rank k = 5',
      badge: 'Coarse',
      filterClass: 'rank-preview-low',
      caption: 'Global Structure',
    },
    {
      label: 'Rank k = 25',
      badge: 'Balanced',
      filterClass: 'rank-preview-mid',
      caption: 'Mid-Frequency Detail',
    },
    {
      label: 'Rank k = 80',
      badge: 'High Fidelity',
      filterClass: 'rank-preview-high',
      caption: 'Sharp Edges Restored',
    },
  ];

  return (
    <section id="low-rank" className="border-b border-outline-variant bg-surface-container-lowest py-12 md:py-20">
      <div className="mx-auto max-w-7xl px-6">
        <div className="mx-auto max-w-3xl text-center">
          <span className="font-mono text-xs font-bold uppercase tracking-widest text-primary">
            Low-Rank Approximation
          </span>
          <h2 className="mt-3 font-display text-3xl font-semibold tracking-tight text-on-surface sm:text-4xl">
            Rank Selection &amp; Image Reconstruction
          </h2>
          <p className="mt-4 font-body text-base text-on-surface-variant">
            By keeping only the top <span className="font-mono text-tertiary">k</span> singular
            values and their corresponding vectors, we form the optimal rank-k approximation{' '}
            <span className="font-mono text-on-surface">Aₖ = Uₖ Σₖ Vₖᵀ</span>—trading tiny
            high-frequency details for dramatic storage reduction.
          </p>
        </div>

        <div id="experiment-comparison" className="mt-12 grid gap-6 sm:grid-cols-2 lg:grid-cols-4">
          {comparisons.map((item) => (
            <div
              key={item.label}
              className="flex flex-col rounded-2xl border border-outline-variant bg-surface-container-low p-4"
            >
              <div className="flex items-center justify-between gap-2 pb-3">
                <span className="font-display text-sm font-semibold text-on-surface">
                  {item.label}
                </span>
                <span className="rounded-full border border-primary/30 bg-primary-container/20 px-2.5 py-0.5 font-mono text-[11px] text-primary">
                  {item.badge}
                </span>
              </div>
              <div className="aspect-square overflow-hidden rounded-xl border border-outline-variant bg-surface-container-lowest">
                <img
                  src="/images/image_1.png"
                  alt={`Qualitative visualization of ${item.label} reconstruction`}
                  className={`h-full w-full object-cover ${item.filterClass}`}
                />
              </div>
              <div className="mt-3 flex items-center justify-between border-t border-outline-variant pt-3 font-mono text-xs text-on-surface-variant">
                <span>{item.caption}</span>
                <span className="text-tertiary">Aₖ</span>
              </div>
            </div>
          ))}
        </div>
      </div>
    </section>
  );
}
