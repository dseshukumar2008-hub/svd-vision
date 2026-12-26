import { Sparkles, Sigma } from 'lucide-react';

interface NavbarProps {
  onStartExperiment: () => void;
}

export function Navbar({ onStartExperiment }: NavbarProps) {
  return (
    <header className="sticky top-0 z-40 border-b border-outline-variant bg-background/85 backdrop-blur-md">
      <div className="mx-auto flex max-w-7xl items-center justify-between px-6 py-4">
        <a href="#" className="group flex items-center gap-3">
          <div className="flex h-10 w-10 items-center justify-center rounded-lg border border-primary/30 bg-primary-container/20 transition group-hover:border-tertiary/60">
            <Sigma className="h-5 w-5 text-tertiary" />
          </div>
          <div className="flex flex-col">
            <span className="font-display text-base font-bold tracking-tight text-on-surface">
              SVD <span className="text-primary">VISION</span>
            </span>
            <span className="font-mono text-[10px] uppercase tracking-widest text-outline">
              Linear Algebra Lab
            </span>
          </div>
        </a>

        <nav className="hidden items-center gap-8 md:flex">
          <a
            href="#how-it-works"
            className="font-label text-sm font-medium text-on-surface-variant transition hover:text-tertiary"
          >
            How It Works
          </a>
          <a
            href="#mathematics"
            className="font-label text-sm font-medium text-on-surface-variant transition hover:text-tertiary"
          >
            SVD Theory
          </a>
          <a
            href="#low-rank"
            className="font-label text-sm font-medium text-on-surface-variant transition hover:text-tertiary"
          >
            Low-Rank
          </a>
          <a
            href="#experiment-comparison"
            className="font-label text-sm font-medium text-on-surface-variant transition hover:text-tertiary"
          >
            Comparison
          </a>
        </nav>

        <button
          type="button"
          onClick={onStartExperiment}
          className="inline-flex items-center gap-2 rounded-full bg-primary-container px-5 py-2.5 font-label text-sm font-semibold text-on-primary-container shadow-lg shadow-primary-container/25 transition hover:brightness-110 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-tertiary"
        >
          <Sparkles className="h-4 w-4" />
          <span>Start Experiment</span>
        </button>
      </div>
    </header>
  );
}
