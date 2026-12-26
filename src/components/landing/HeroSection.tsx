import { ArrowRight, Cpu, Layers, Lock } from 'lucide-react';

interface HeroSectionProps {
  onStartExperiment: () => void;
}

export function HeroSection({ onStartExperiment }: HeroSectionProps) {
  return (
    <section className="relative overflow-hidden border-b border-outline-variant bg-surface-container-lowest bg-math-grid py-16 sm:py-24 lg:py-28">
      <div className="pointer-events-none absolute -top-28 left-1/4 h-96 w-96 rounded-full bg-primary-container/20 blur-[120px]" />
      <div className="pointer-events-none absolute -bottom-28 right-1/4 h-96 w-96 rounded-full bg-tertiary/15 blur-[120px]" />

      <div className="relative mx-auto max-w-7xl px-6">
        <div className="grid items-center gap-12 lg:grid-cols-12">
          {/* Left column */}
          <div className="lg:col-span-6">
            <div className="inline-flex items-center gap-2 rounded-full border border-primary/30 bg-primary-container/15 px-3.5 py-1.5 font-mono text-xs text-primary">
              <span className="h-2 w-2 rounded-full bg-tertiary" />
              <span>A = U &Sigma; V&#x1D40; &bull; Browser-Native SVD Lab</span>
            </div>

            <h1 className="mt-6 font-display text-4xl font-bold tracking-tight text-on-surface sm:text-5xl lg:text-[56px] lg:leading-[62px] lg:tracking-[-1.2px]">
              See the Mathematics Behind{' '}
              <span className="bg-gradient-to-r from-primary via-secondary to-tertiary bg-clip-text text-transparent">
                Every Pixel.
              </span>
            </h1>

            <p className="mt-6 max-w-xl font-body text-base leading-relaxed text-on-surface-variant sm:text-lg">
              SVD Vision is a scientific research and educational platform that decomposes digital
              images into singular value components—revealing how low-rank matrix approximations
              compress visual information entirely inside your browser.
            </p>

            <div className="mt-8 flex flex-wrap items-center gap-4">
              <button
                type="button"
                onClick={onStartExperiment}
                className="group inline-flex items-center gap-2.5 rounded-full bg-primary-container px-7 py-3.5 font-label text-base font-semibold text-on-primary-container shadow-xl shadow-primary-container/25 transition hover:scale-[1.02] hover:brightness-110 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-tertiary"
              >
                <span>Start Experiment</span>
                <ArrowRight className="h-5 w-5 transition-transform group-hover:translate-x-1" />
              </button>

              <a
                href="#how-it-works"
                className="inline-flex items-center gap-2 rounded-full border border-outline-variant bg-surface-container-low px-6 py-3.5 font-label text-base font-medium text-on-surface transition hover:border-tertiary/50 hover:bg-surface-container"
              >
                Explore How It Works
              </a>
            </div>

            <div className="mt-10 grid grid-cols-1 gap-4 border-t border-outline-variant pt-7 sm:grid-cols-3">
              <div className="flex items-center gap-2.5">
                <Cpu className="h-4 w-4 shrink-0 text-tertiary" />
                <span className="font-body text-xs text-on-surface-variant">
                  100% Client-Side Math
                </span>
              </div>
              <div className="flex items-center gap-2.5">
                <Layers className="h-4 w-4 shrink-0 text-primary" />
                <span className="font-body text-xs text-on-surface-variant">
                  9-Stage Pipeline
                </span>
              </div>
              <div className="flex items-center gap-2.5">
                <Lock className="h-4 w-4 shrink-0 text-tertiary" />
                <span className="font-body text-xs text-on-surface-variant">
                  IndexedDB Persistence
                </span>
              </div>
            </div>
          </div>

          {/* Right column: Stitch visual preview of image -> matrix -> SVD */}
          <div className="lg:col-span-6">
            <div className="animate-matrix-float rounded-2xl border border-outline-variant bg-surface-container-low/90 p-5 backdrop-blur-md">
              <div className="flex items-center justify-between border-b border-outline-variant pb-3">
                <span className="font-mono text-xs font-bold uppercase tracking-wider text-tertiary">
                  Specimen: Suspension Bridge (Twilight)
                </span>
                <span className="rounded-full border border-primary/30 bg-primary-container/20 px-2.5 py-0.5 font-mono text-[11px] text-primary">
                  A ∈ ℝᵐˣⁿ
                </span>
              </div>

              <div className="mt-4 grid grid-cols-3 gap-3">
                <div className="flex flex-col gap-2">
                  <div className="aspect-square overflow-hidden rounded-lg border border-outline-variant bg-surface-container-lowest">
                    <img
                      src="/images/image_1.png"
                      alt="Original suspension bridge photograph prior to pixel sampling"
                      className="h-full w-full object-cover"
                    />
                  </div>
                  <span className="text-center font-mono text-[11px] text-on-surface-variant">
                    1. Original Image
                  </span>
                </div>

                <div className="flex flex-col gap-2">
                  <div className="relative aspect-square overflow-hidden rounded-lg border border-primary/40 bg-surface-container-lowest">
                    <img
                      src="/images/image_1.png"
                      alt="Discrete pixel grid sampling of the bridge photograph"
                      className="h-full w-full object-cover opacity-70"
                    />
                    <div className="bg-math-grid pointer-events-none absolute inset-0" />
                  </div>
                  <span className="text-center font-mono text-[11px] text-primary">
                    2. Matrix A
                  </span>
                </div>

                <div className="flex flex-col gap-2">
                  <div className="aspect-square overflow-hidden rounded-lg border border-tertiary/40 bg-surface-container-lowest">
                    <img
                      src="/images/image_1.png"
                      alt="Reconstructed suspension bridge photograph synthesized from rank-k SVD"
                      className="rank-preview-mid h-full w-full object-cover"
                    />
                  </div>
                  <span className="text-center font-mono text-[11px] text-tertiary">
                    3. Rank-k Aₖ
                  </span>
                </div>
              </div>

              <div className="mt-4 rounded-xl border border-outline-variant bg-surface-container-lowest p-4 text-center">
                <div className="font-mono text-xl font-bold tracking-wider text-on-surface sm:text-2xl">
                  A <span className="text-outline">=</span>{' '}
                  <span className="text-primary">U</span>{' '}
                  <span className="text-tertiary">&Sigma;</span>{' '}
                  <span className="text-secondary">V&#x1D40;</span>
                </div>
                <p className="mt-1 font-mono text-[11px] text-outline">
                  A&#x2096; = &Sigma;&#x1D62;&#x208C;&#x2081;&#x1D4F; &sigma;&#x1D62; u&#x1D62; v&#x1D62;&#x1D40;
                </p>
              </div>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
