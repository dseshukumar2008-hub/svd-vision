import { ArrowDown, ArrowRight } from 'lucide-react';
import { WORKFLOW_STAGES } from '../../constants/workflow';

export function HowItWorksSection() {
  return (
    <section id="how-it-works" className="border-b border-outline-variant bg-background py-12 md:py-20">
      <div className="mx-auto max-w-7xl px-6">
        <div className="max-w-3xl">
          <span className="font-mono text-xs font-bold uppercase tracking-widest text-tertiary">
            How It Works
          </span>
          <h2 className="mt-3 font-display text-3xl font-semibold tracking-tight text-on-surface sm:text-4xl">
            The 9-Stage Mathematical Pipeline
          </h2>
          <p className="mt-4 font-body text-base text-on-surface-variant">
            Every experiment follows a strict, transparent sequence from raw image pixels to
            low-rank matrix reconstruction and quantitative error analysis.
          </p>
        </div>

        {/* 3x3 Responsive Grid (3 cols desktop, 2 cols tablet, 1 col mobile) */}
        <div className="mt-10 grid grid-cols-1 gap-5 sm:grid-cols-2 lg:grid-cols-3">
          {WORKFLOW_STAGES.map((stage, index) => {
            const isEndOfDesktopRow = (index + 1) % 3 === 0;
            const isLast = index === WORKFLOW_STAGES.length - 1;

            return (
              <div key={stage.id} className="relative flex flex-col">
                <div className="flex h-full flex-col justify-between rounded-2xl border border-outline-variant bg-surface-container-low p-5 transition hover:border-primary/50 hover:bg-surface-container">
                  <div>
                    <div className="flex items-center justify-between gap-2">
                      <span className="inline-flex h-7 w-7 items-center justify-center rounded-lg bg-primary-container/20 font-mono text-xs font-bold text-primary">
                        {String(stage.stepNumber).padStart(2, '0')}
                      </span>
                      {stage.mathNotation && (
                        <span className="font-mono text-[11px] text-tertiary">
                          {stage.mathNotation}
                        </span>
                      )}
                    </div>
                    <h3 className="mt-4 font-display text-sm font-semibold text-on-surface">
                      {stage.title}
                    </h3>
                    <p className="mt-1.5 font-body text-xs leading-relaxed text-on-surface-variant">
                      {stage.description}
                    </p>
                  </div>
                </div>

                {/* Right arrow between columns in the same desktop row */}
                {!isEndOfDesktopRow && !isLast && (
                  <ArrowRight
                    aria-hidden="true"
                    className="pointer-events-none absolute -right-4 top-1/2 hidden h-4 w-4 -translate-y-1/2 text-tertiary/75 lg:block"
                  />
                )}

                {/* Downward arrow at the end of Row 1 and Row 2 on desktop */}
                {isEndOfDesktopRow && !isLast && (
                  <div className="mt-2 hidden justify-center lg:flex">
                    <ArrowDown aria-hidden="true" className="h-4 w-4 text-tertiary/75" />
                  </div>
                )}
              </div>
            );
          })}
        </div>
      </div>
    </section>
  );
}
