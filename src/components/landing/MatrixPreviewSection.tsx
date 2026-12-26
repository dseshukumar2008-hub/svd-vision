import { ArrowRight, Grid3X3 } from 'lucide-react';

const SAMPLE_INTENSITIES = [
  [24, 58, 112, 164],
  [42, 96, 178, 215],
  [84, 148, 224, 240],
  [120, 186, 236, 252],
];

export function MatrixPreviewSection() {
  return (
    <section id="matrix-preview" className="border-b border-outline-variant bg-background py-12 md:py-20">
      <div className="mx-auto max-w-7xl px-6">
        <div className="grid items-center gap-12 lg:grid-cols-12">
          <div className="lg:col-span-5">
            <span className="font-mono text-xs font-bold uppercase tracking-widest text-tertiary">
              Image-to-Matrix Transformation
            </span>
            <h2 className="mt-3 font-display text-3xl font-semibold tracking-tight text-on-surface sm:text-4xl">
              From Visual Pixels to Numerical Matrices
            </h2>
            <p className="mt-4 font-body text-base leading-relaxed text-on-surface-variant">
              Before SVD can operate, a digital image is sampled into discrete pixel intensities
              between <span className="font-mono text-tertiary">0</span> and{' '}
              <span className="font-mono text-tertiary">255</span>. Each color channel (or
              grayscale luminance) forms an <span className="font-mono text-primary">m &times; n</span>{' '}
              matrix ready for algebraic decomposition.
            </p>
            <div className="mt-6 flex items-center gap-3 font-body text-sm text-on-surface-variant">
              <Grid3X3 className="h-5 w-5 text-primary" />
              <span>Every pixel coordinate (i, j) maps directly to matrix entry Aᵢⱼ.</span>
            </div>
          </div>

          <div className="lg:col-span-7">
            <div className="rounded-2xl border border-outline-variant bg-surface-container-low p-6 sm:p-8">
              <div className="flex flex-col items-center justify-between gap-6 sm:flex-row">
                <div className="flex flex-col items-center">
                  <span className="mb-3 font-mono text-xs uppercase tracking-wider text-on-surface-variant">
                    4&times;4 Pixel Patch
                  </span>
                  <div className="grid grid-cols-4 gap-1.5 rounded-xl border border-outline-variant bg-surface-container-lowest p-3">
                    {SAMPLE_INTENSITIES.flat().map((val, idx) => (
                      <div
                        key={idx}
                        className="h-11 w-11 rounded-md border border-outline-variant/60"
                        style={{
                          backgroundColor: `rgb(${val}, ${val}, ${Math.min(255, val + 18)})`,
                        }}
                        title={`Intensity: ${val}`}
                      />
                    ))}
                  </div>
                </div>

                <ArrowRight className="h-6 w-6 shrink-0 rotate-90 text-tertiary sm:rotate-0" />

                <div className="flex flex-col items-center">
                  <span className="mb-3 font-mono text-xs uppercase tracking-wider text-on-surface-variant">
                    Intensity Matrix A
                  </span>
                  <div className="rounded-xl border border-primary/30 bg-surface-container-lowest px-5 py-4 font-mono text-sm text-tertiary">
                    {SAMPLE_INTENSITIES.map((row, rIdx) => (
                      <div key={rIdx} className="grid grid-cols-4 gap-4 py-1.5 text-right">
                        {row.map((val, cIdx) => (
                          <span key={cIdx} className="w-8">
                            {val}
                          </span>
                        ))}
                      </div>
                    ))}
                  </div>
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
