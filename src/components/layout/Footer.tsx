import { Sigma } from 'lucide-react';

export function Footer() {
  return (
    <footer className="border-t border-outline-variant bg-surface-container-lowest">
      <div className="mx-auto max-w-7xl px-6 py-12">
        <div className="flex flex-col items-start justify-between gap-8 md:flex-row md:items-center">
          <div className="flex items-center gap-3">
            <div className="flex h-9 w-9 items-center justify-center rounded-lg border border-primary/30 bg-primary-container/20">
              <Sigma className="h-4 w-4 text-tertiary" />
            </div>
            <div>
              <p className="font-display text-sm font-semibold text-on-surface">
                SVD VISION
              </p>
              <p className="font-body text-xs text-on-surface-variant">
                Image Compression &amp; Reconstruction Using Singular Value Decomposition
              </p>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-6 font-label text-xs text-on-surface-variant">
            <a href="#how-it-works" className="transition hover:text-tertiary">
              Workflow
            </a>
            <a href="#mathematics" className="transition hover:text-tertiary">
              SVD Theory
            </a>
            <a href="#matrix-preview" className="transition hover:text-tertiary">
              Matrix Formation
            </a>
            <a href="#low-rank" className="transition hover:text-tertiary">
              Rank Approximation
            </a>
          </div>
        </div>

        <div className="mt-8 flex flex-col items-start justify-between gap-4 border-t border-outline-variant pt-8 font-body text-xs text-outline sm:flex-row sm:items-center">
          <p>
            100% Client-Side Mathematical Computing &bull; Built with React, TypeScript &amp; Tailwind CSS
          </p>
          <p className="font-mono text-outline">
            A = U &Sigma; V&#x1D40;
          </p>
        </div>
      </div>
    </footer>
  );
}
