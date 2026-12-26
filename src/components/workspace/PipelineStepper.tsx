import { ArrowRight, Check } from 'lucide-react';
import { WORKFLOW_STAGES } from '../../constants/workflow';

interface PipelineStepperProps {
  activeStageIndex: number;
  experimentStarted: boolean;
  onSelectStage: (index: number) => void;
}

export function PipelineStepper({
  activeStageIndex,
  experimentStarted,
  onSelectStage,
}: PipelineStepperProps) {
  return (
    <div className="overflow-x-auto pb-1 [scrollbar-width:none] [-ms-overflow-style:none] [&::-webkit-scrollbar]:hidden">
      <div className="flex min-w-max items-center gap-1.5">
        {WORKFLOW_STAGES.map((stage, index) => {
          const isCompleted = experimentStarted && index < activeStageIndex;
          const isActive = experimentStarted && index === activeStageIndex;

          return (
            <div key={stage.id} className="flex items-center gap-2.5">
              <button
                type="button"
                onClick={() => onSelectStage(index)}
                aria-current={isActive ? 'step' : undefined}
                className={`flex items-center gap-2.5 rounded-xl border px-3.5 py-2.5 text-left transition ${
                  isActive
                    ? 'border-tertiary bg-surface-container-high shadow-md shadow-tertiary/10'
                    : isCompleted
                      ? 'border-primary/40 bg-primary-container/15 hover:border-primary'
                      : 'border-outline-variant bg-surface-container-low opacity-70 hover:opacity-100'
                }`}
              >
                <span
                  className={`flex h-6 w-6 shrink-0 items-center justify-center rounded-md font-mono text-[11px] font-bold ${
                    isActive
                      ? 'bg-tertiary text-on-tertiary'
                      : isCompleted
                        ? 'bg-primary text-on-primary'
                        : 'bg-surface-container-highest text-on-surface-variant'
                  }`}
                >
                  {isCompleted ? (
                    <Check className="h-3.5 w-3.5" />
                  ) : (
                    String(stage.stepNumber).padStart(2, '0')
                  )}
                </span>

                <div className="flex flex-col">
                  <span
                    className={`font-display text-xs font-semibold whitespace-nowrap ${
                      isActive
                        ? 'text-tertiary'
                        : isCompleted
                          ? 'text-primary'
                          : 'text-on-surface-variant'
                    }`}
                  >
                    {stage.title}
                  </span>
                  <span className="font-mono text-[10px] text-outline">
                    {isActive ? 'Active' : isCompleted ? 'Completed' : 'Upcoming'}
                  </span>
                </div>
              </button>

              {index < WORKFLOW_STAGES.length - 1 && (
                <ArrowRight
                  className={`h-4 w-4 shrink-0 ${
                    isCompleted ? 'text-primary' : 'text-outline-variant'
                  }`}
                />
              )}
            </div>
          );
        })}
      </div>
    </div>
  );
}
