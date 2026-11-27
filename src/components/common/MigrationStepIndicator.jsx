import React from 'react';
import { useNavigate, useLocation } from 'react-router-dom';
import {
  Check,
  AlertTriangle,
  RefreshCw,
  Clock,
  ArrowRight,
  Circle,
  AlertCircle
} from 'lucide-react';
import { useApp } from '../../context/AppContext';
import { PIPELINE_STAGES, STAGE_CONFIG, STAGE_STATUS } from '../../utils/pipelineLifecycle';

export default function MigrationStepIndicator({ currentStage }) {
  const navigate = useNavigate();
  const location = useLocation();
  const { activeImport } = useApp();

  const stageStatuses = activeImport?.stageStatuses || {
    [PIPELINE_STAGES.UPLOAD]: STAGE_STATUS.COMPLETED,
    [PIPELINE_STAGES.SOURCE_SCHEMA]: STAGE_STATUS.NOT_STARTED,
    [PIPELINE_STAGES.DESTINATION]: STAGE_STATUS.NOT_STARTED,
    [PIPELINE_STAGES.MAPPING]: STAGE_STATUS.NOT_STARTED,
    [PIPELINE_STAGES.TRANSFORMATION]: STAGE_STATUS.NOT_STARTED,
    [PIPELINE_STAGES.VALIDATION]: STAGE_STATUS.NOT_STARTED,
    [PIPELINE_STAGES.EXPORT]: STAGE_STATUS.NOT_STARTED,
  };

  const outdatedReasons = activeImport?.outdatedReasons || {};

  const handleStepClick = (step) => {
    // Allow navigation if step is completed, outdated, or current
    const status = stageStatuses[step.id];
    const isCurrent = currentStage === step.id;
    if (isCurrent) return;

    if (
      status === STAGE_STATUS.COMPLETED ||
      status === STAGE_STATUS.OUTDATED ||
      status === STAGE_STATUS.IN_PROGRESS ||
      step.id === PIPELINE_STAGES.UPLOAD
    ) {
      navigate(step.path);
    }
  };

  return (
    <div className="bg-white rounded-card border border-border p-3.5 shadow-card select-none">
      <div className="flex items-center justify-between gap-1 overflow-x-auto pb-1 sm:pb-0 scrollbar-thin">
        {STAGE_CONFIG.map((step, idx) => {
          const isCurrent = currentStage === step.id;
          const status = stageStatuses[step.id] || STAGE_STATUS.NOT_STARTED;
          const isOutdated = status === STAGE_STATUS.OUTDATED;
          const isCompleted = status === STAGE_STATUS.COMPLETED;
          const isNeedsAttention = status === STAGE_STATUS.NEEDS_ATTENTION;
          const isClickable = isCompleted || isOutdated || isCurrent || step.id === PIPELINE_STAGES.UPLOAD;
          const outdatedReason = outdatedReasons[step.id];

          return (
            <React.Fragment key={step.id}>
              {/* Step Item */}
              <div
                onClick={() => isClickable && handleStepClick(step)}
                className={`flex items-center gap-2 px-2.5 py-1.5 rounded-lg transition-all flex-shrink-0 ${
                  isClickable ? 'cursor-pointer hover:bg-surface-subtle' : 'cursor-not-allowed opacity-50'
                } ${isCurrent ? 'bg-navy-900 text-white font-semibold shadow-xs' : ''}`}
                title={isOutdated ? `Outdated: ${outdatedReason || 'Upstream data changed'}` : step.label}
              >
                {/* Step Circle / Icon */}
                <div
                  className={`w-5 h-5 rounded-full flex items-center justify-center text-[10px] font-bold flex-shrink-0 ${
                    isCurrent
                      ? 'bg-teal text-white'
                      : isOutdated
                      ? 'bg-amber-100 text-amber-800 border border-amber-300'
                      : isCompleted
                      ? 'bg-emerald-50 text-emerald-600 border border-emerald-300'
                      : isNeedsAttention
                      ? 'bg-rose-50 text-rose-600 border border-rose-300'
                      : 'bg-slate-100 text-slate-500 border border-slate-200'
                  }`}
                >
                  {isOutdated ? (
                    <RefreshCw className="w-3 h-3 text-amber-600 animate-spin-slow" />
                  ) : isCompleted ? (
                    <Check className="w-3 h-3 text-emerald-600" />
                  ) : isNeedsAttention ? (
                    <AlertCircle className="w-3 h-3 text-rose-600" />
                  ) : (
                    <span>{step.stepNumber}</span>
                  )}
                </div>

                {/* Step Label */}
                <div className="flex flex-col min-w-0">
                  <div className="flex items-center gap-1.5">
                    <span className={`text-xs truncate ${isCurrent ? 'text-white font-semibold' : 'text-content-primary'}`}>
                      {step.shortLabel}
                    </span>

                    {/* Status Pill */}
                    {isOutdated && (
                      <span className="text-[9px] font-bold px-1.5 py-0.2 rounded bg-amber-500/20 text-amber-700 border border-amber-300 uppercase tracking-tight">
                        Outdated
                      </span>
                    )}
                  </div>
                </div>
              </div>

              {/* Separator Arrow */}
              {idx < STAGE_CONFIG.length - 1 && (
                <div className="text-slate-300 flex-shrink-0 px-0.5">
                  <ArrowRight className="w-3 h-3" />
                </div>
              )}
            </React.Fragment>
          );
        })}
      </div>

      {/* Outdated Notice Banner if current step is outdated */}
      {stageStatuses[currentStage] === STAGE_STATUS.OUTDATED && (
        <div className="mt-3 p-2.5 rounded-lg bg-amber-50 border border-amber-200 flex items-center justify-between text-xs text-amber-900">
          <div className="flex items-center gap-2 min-w-0">
            <AlertTriangle className="w-4 h-4 text-amber-600 flex-shrink-0" />
            <span className="truncate">
              <strong>Notice:</strong> This stage is outdated ({outdatedReasons[currentStage] || 'Upstream configuration changed'}). Re-running is required before final export.
            </span>
          </div>
        </div>
      )}
    </div>
  );
}
