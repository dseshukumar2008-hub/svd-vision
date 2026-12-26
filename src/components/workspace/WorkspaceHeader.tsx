import { ArrowLeft, RotateCcw, Sigma } from 'lucide-react';

interface WorkspaceHeaderProps {
  onBackToLanding: () => void;
  onResetExperiment: () => void;
  activeView: 'pipeline' | 'history';
  onChangeView: (view: 'pipeline' | 'history') => void;
  historyCount: number;
}

export function WorkspaceHeader({
  onBackToLanding,
  onResetExperiment,
  activeView,
  onChangeView,
  historyCount,
}: WorkspaceHeaderProps) {
  return (
    <header className="sticky top-0 z-40 border-b border-outline-variant bg-background/85 backdrop-blur-md">
      <div className="mx-auto flex max-w-7xl items-center justify-between px-6 py-3.5">
        <div className="flex items-center gap-4">
          <button
            type="button"
            onClick={onBackToLanding}
            className="inline-flex items-center gap-2 rounded-full border border-outline-variant bg-surface-container-low px-3.5 py-1.5 font-label text-xs font-medium text-on-surface-variant transition hover:border-tertiary/50 hover:text-tertiary"
          >
            <ArrowLeft className="h-3.5 w-3.5" />
            <span>Landing</span>
          </button>

          <div className="flex items-center gap-2.5">
            <div className="flex h-8 w-8 items-center justify-center rounded-lg border border-primary/30 bg-primary-container/20">
              <Sigma className="h-4 w-4 text-tertiary" />
            </div>
            <div>
              <span className="font-display text-sm font-bold tracking-tight text-on-surface">
                SVD <span className="text-primary">VISION</span>
              </span>
              <span className="ml-2 hidden rounded-full border border-tertiary/30 bg-tertiary-container/20 px-2 py-0.5 font-mono text-[10px] text-tertiary sm:inline-block">
                EXPERIMENT WORKSPACE
              </span>
            </div>
          </div>
        </div>

        <div className="flex items-center gap-2">
          <div className="flex rounded-full border border-outline-variant bg-surface-container-low p-0.5">
            <button
              type="button"
              onClick={() => onChangeView('pipeline')}
              className={`rounded-full px-3 py-1 font-label text-xs font-medium transition ${
                activeView === 'pipeline'
                  ? 'bg-primary-container text-on-primary-container'
                  : 'text-on-surface-variant hover:text-on-surface'
              }`}
            >
              Pipeline
            </button>
            <button
              type="button"
              onClick={() => onChangeView('history')}
              className={`rounded-full px-3 py-1 font-label text-xs font-medium transition ${
                activeView === 'history'
                  ? 'bg-tertiary text-on-tertiary'
                  : 'text-on-surface-variant hover:text-on-surface'
              }`}
            >
              History ({historyCount})
            </button>
          </div>

          <button
            type="button"
            onClick={onResetExperiment}
            className="inline-flex items-center gap-1.5 rounded-full border border-outline-variant bg-surface-container-low px-3.5 py-1.5 font-label text-xs font-medium text-on-surface-variant transition hover:border-primary/50 hover:text-primary"
          >
            <RotateCcw className="h-3.5 w-3.5" />
            <span>Reset</span>
          </button>
        </div>
      </div>
    </header>
  );
}
