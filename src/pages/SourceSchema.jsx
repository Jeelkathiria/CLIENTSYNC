import React, { useState, useMemo } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  FileSpreadsheet,
  CheckCircle2,
  AlertTriangle,
  AlertCircle,
  ArrowRight,
  RotateCcw,
  Sliders,
  Check,
  Eye,
  EyeOff,
  Layers,
  HelpCircle,
  Database,
  Search,
  Sparkles
} from 'lucide-react';
import PageHeader from '../components/common/PageHeader';
import EmptyState from '../components/common/EmptyState';
import MigrationStepIndicator from '../components/common/MigrationStepIndicator';
import { useApp } from '../context/AppContext';
import { DATA_TYPES } from '../utils/schemaDetection';
import { PIPELINE_STAGES, STAGE_STATUS } from '../utils/pipelineLifecycle';

export default function SourceSchema() {
  const navigate = useNavigate();
  const {
    activeImport,
    updateSourceSchema,
    invalidateDownstream,
    addToast
  } = useApp();

  const [searchTerm, setSearchTerm] = useState('');
  const [filterMode, setFilterMode] = useState('all'); // 'all', 'inconsistencies', 'ignored'

  // Editable columns state initialized from activeImport.sourceSchema
  const initialColumns = useMemo(() => {
    return activeImport?.sourceSchema?.columns || [];
  }, [activeImport]);

  const [columnsState, setColumnsState] = useState(() => initialColumns);
  const [hasUnsavedChanges, setHasUnsavedChanges] = useState(false);

  // Sync when activeImport changes
  React.useEffect(() => {
    if (activeImport?.sourceSchema?.columns) {
      setColumnsState(activeImport.sourceSchema.columns);
      setHasUnsavedChanges(false);
    }
  }, [activeImport?.id, activeImport?.sourceSchema]);

  // Handle column name rename
  const handleRenameColumn = (colIndex, newName) => {
    setColumnsState(prev => prev.map((col, idx) => {
      if (idx === colIndex) {
        return { ...col, customName: newName, name: newName };
      }
      return col;
    }));
    setHasUnsavedChanges(true);
  };

  // Handle data type override
  const handleTypeOverride = (colIndex, newType) => {
    setColumnsState(prev => prev.map((col, idx) => {
      if (idx === colIndex) {
        return { ...col, customType: newType, detectedType: newType };
      }
      return col;
    }));
    setHasUnsavedChanges(true);
  };

  // Toggle ignore column
  const handleToggleIgnore = (colIndex) => {
    setColumnsState(prev => prev.map((col, idx) => {
      if (idx === colIndex) {
        const nextIgnored = !col.isIgnored;
        return { ...col, isIgnored: nextIgnored };
      }
      return col;
    }));
    setHasUnsavedChanges(true);
  };

  // Reset to auto-detected values
  const handleReset = () => {
    if (activeImport?.sourceSchema?.columns) {
      setColumnsState(activeImport.sourceSchema.columns.map(c => ({
        ...c,
        customName: c.suggestedName || c.originalName,
        customType: c.detectedType,
        isIgnored: false,
      })));
      setHasUnsavedChanges(true);
      addToast('Reset columns to automatic detection recommendations', 'info');
    }
  };

  // Save changes and proceed to Step 3: Destination
  const handleConfirmAndProceed = () => {
    if (!activeImport) return;

    const updatedSourceSchema = {
      ...activeImport.sourceSchema,
      columns: columnsState,
      updatedAt: new Date().toISOString(),
    };

    updateSourceSchema(updatedSourceSchema);

    if (hasUnsavedChanges) {
      invalidateDownstream(PIPELINE_STAGES.SOURCE_SCHEMA, 'Source schema columns modified by user');
      addToast('Source schema updated. Downstream mappings flagged for synchronization.', 'info');
    } else {
      addToast('Source schema confirmed.', 'success');
    }

    navigate('/app/destination');
  };

  // Empty state if no CSV uploaded
  if (!activeImport || !activeImport.rows || activeImport.rows.length === 0) {
    return (
      <div className="space-y-6">
        <PageHeader
          title="Source Schema Extraction"
          subtitle="Analyze dataset-level data types, formatting consistency, and sample distributions."
        />
        <div className="bg-white rounded-card border border-border p-8 shadow-card">
          <EmptyState
            icon={FileSpreadsheet}
            title="No CSV Dataset Loaded"
            description="Upload a CSV file first to extract column definitions, evaluate completeness, and detect data types."
            actionText="Upload Source CSV"
            onAction={() => navigate('/app/import')}
          />
        </div>
      </div>
    );
  }

  // Filter columns
  const filteredColumns = columnsState.filter(c => {
    if (filterMode === 'inconsistencies' && !c.hasInconsistencies) return false;
    if (filterMode === 'ignored' && !c.isIgnored) return false;
    if (searchTerm.trim()) {
      const q = searchTerm.toLowerCase();
      return (
        c.originalName.toLowerCase().includes(q) ||
        (c.customName && c.customName.toLowerCase().includes(q)) ||
        c.detectedType.toLowerCase().includes(q)
      );
    }
    return true;
  });

  const totalCols = columnsState.length;
  const activeCols = columnsState.filter(c => !c.isIgnored).length;
  const inconsistentCols = columnsState.filter(c => c.hasInconsistencies).length;

  const getTypeBadgeClass = (type) => {
    switch (type) {
      case DATA_TYPES.EMAIL:
        return 'bg-blue-50 text-blue-700 border-blue-200';
      case DATA_TYPES.PHONE:
        return 'bg-purple-50 text-purple-700 border-purple-200';
      case DATA_TYPES.URL:
        return 'bg-cyan-50 text-cyan-700 border-cyan-200';
      case DATA_TYPES.DATE:
        return 'bg-emerald-50 text-emerald-700 border-emerald-200';
      case DATA_TYPES.BOOLEAN:
        return 'bg-amber-50 text-amber-700 border-amber-200';
      case DATA_TYPES.INTEGER:
      case DATA_TYPES.DECIMAL:
        return 'bg-indigo-50 text-indigo-700 border-indigo-200';
      default:
        return 'bg-slate-100 text-slate-700 border-slate-200';
    }
  };

  return (
    <div className="space-y-6">
      {/* Persistent Migration Wizard Step Indicator */}
      <MigrationStepIndicator currentStage={PIPELINE_STAGES.SOURCE_SCHEMA} />

      {/* Page Header */}
      <PageHeader
        title="Source Schema Extraction & Review"
        subtitle={`Dataset-wide analysis of ${activeImport.fileName} (${activeImport.rows.length} records analyzed)`}
        actions={
          <div className="flex items-center gap-2.5 flex-wrap">
            <button
              type="button"
              onClick={handleReset}
              className="inline-flex items-center gap-1.5 px-3 py-2 text-xs font-medium text-content-secondary bg-white border border-border rounded-lg hover:bg-surface-subtle transition-colors"
            >
              <RotateCcw className="w-3.5 h-3.5" />
              <span>Reset Recommendations</span>
            </button>

            <button
              type="button"
              onClick={handleConfirmAndProceed}
              className="inline-flex items-center gap-1.5 px-4 py-2 text-xs font-semibold text-white bg-teal hover:bg-teal-hover rounded-lg shadow-teal-sm transition-all"
            >
              <span>Confirm & Select Destination</span>
              <ArrowRight className="w-3.5 h-3.5" />
            </button>
          </div>
        }
      />

      {/* Dataset Overview Summary Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <div className="p-4 rounded-xl border border-border bg-white shadow-card">
          <span className="text-[10px] uppercase font-semibold text-content-muted">Source Columns</span>
          <div className="flex items-baseline gap-2 mt-1">
            <span className="text-xl font-bold text-content-primary">{activeCols}</span>
            <span className="text-xs text-content-muted">of {totalCols} included</span>
          </div>
        </div>

        <div className="p-4 rounded-xl border border-border bg-white shadow-card">
          <span className="text-[10px] uppercase font-semibold text-content-muted">Total Dataset Rows</span>
          <div className="flex items-baseline gap-2 mt-1">
            <span className="text-xl font-bold text-content-primary">{activeImport.rows.length.toLocaleString()}</span>
            <span className="text-xs text-emerald-600 font-medium">100% evaluated</span>
          </div>
        </div>

        <div className="p-4 rounded-xl border border-border bg-white shadow-card">
          <span className="text-[10px] uppercase font-semibold text-content-muted">Mixed / Inconsistent Columns</span>
          <div className="flex items-baseline gap-2 mt-1">
            <span className={`text-xl font-bold ${inconsistentCols > 0 ? 'text-amber-600' : 'text-emerald-600'}`}>
              {inconsistentCols}
            </span>
            <span className="text-xs text-content-muted">
              {inconsistentCols > 0 ? 'Review advised' : 'Clean data types'}
            </span>
          </div>
        </div>

        <div className="p-4 rounded-xl border border-border bg-white shadow-card">
          <span className="text-[10px] uppercase font-semibold text-content-muted">Dominant Types Detected</span>
          <div className="flex items-center gap-1.5 mt-2 flex-wrap">
            {Object.values(DATA_TYPES).map(t => {
              const count = columnsState.filter(c => c.detectedType === t && !c.isIgnored).length;
              if (count === 0) return null;
              return (
                <span key={t} className={`text-[10px] px-1.5 py-0.5 rounded font-mono border ${getTypeBadgeClass(t)}`}>
                  {t}: {count}
                </span>
              );
            })}
          </div>
        </div>
      </div>

      {/* Filter and Search Bar */}
      <div className="bg-white rounded-card border border-border p-4 shadow-card flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-2">
          <span className="text-xs font-semibold text-content-primary">Filter:</span>
          <button
            type="button"
            onClick={() => setFilterMode('all')}
            className={`px-2.5 py-1 text-xs font-medium rounded-lg transition-colors ${
              filterMode === 'all' ? 'bg-navy-900 text-white' : 'text-content-secondary hover:bg-surface-subtle'
            }`}
          >
            All Columns ({totalCols})
          </button>
          <button
            type="button"
            onClick={() => setFilterMode('inconsistencies')}
            className={`px-2.5 py-1 text-xs font-medium rounded-lg transition-colors ${
              filterMode === 'inconsistencies' ? 'bg-amber-600 text-white' : 'text-amber-700 bg-amber-50 hover:bg-amber-100'
            }`}
          >
            Inconsistencies ({inconsistentCols})
          </button>
          <button
            type="button"
            onClick={() => setFilterMode('ignored')}
            className={`px-2.5 py-1 text-xs font-medium rounded-lg transition-colors ${
              filterMode === 'ignored' ? 'bg-navy-900 text-white' : 'text-content-secondary hover:bg-surface-subtle'
            }`}
          >
            Ignored ({columnsState.filter(c => c.isIgnored).length})
          </button>
        </div>

        <div className="relative min-w-[240px]">
          <Search className="w-3.5 h-3.5 text-content-muted absolute left-3 top-1/2 -translate-y-1/2" />
          <input
            type="text"
            placeholder="Search column or type..."
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
            className="w-full pl-8 pr-3 py-1.5 text-xs bg-surface-subtle border border-border rounded-lg text-content-primary focus:outline-none focus:border-teal"
          />
        </div>
      </div>

      {/* Interactive Columns Table */}
      <div className="bg-white rounded-card border border-border shadow-card overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse text-xs">
            <thead>
              <tr className="bg-surface-subtle text-[11px] font-semibold text-content-secondary uppercase border-b border-border">
                <th className="py-3 px-4 w-12 text-center">Active</th>
                <th className="py-3 px-4">Original CSV Header</th>
                <th className="py-3 px-4">Suggested Field Name</th>
                <th className="py-3 px-4">Inferred Type</th>
                <th className="py-3 px-4 text-center">Completeness</th>
                <th className="py-3 px-4 text-center">Distinct</th>
                <th className="py-3 px-4">Sample Values</th>
                <th className="py-3 px-4">Data Quality Notes</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-border">
              {filteredColumns.map((col) => {
                return (
                  <tr
                    key={col.index}
                    className={`transition-colors ${
                      col.isIgnored ? 'bg-slate-50 opacity-60' : 'hover:bg-surface-subtle/50'
                    }`}
                  >
                    {/* Active Checkbox */}
                    <td className="py-3 px-4 text-center">
                      <input
                        type="checkbox"
                        checked={!col.isIgnored}
                        onChange={() => handleToggleIgnore(col.index)}
                        className="rounded border-border text-teal focus:ring-teal cursor-pointer"
                        title={col.isIgnored ? 'Click to include column' : 'Click to ignore column'}
                      />
                    </td>

                    {/* Original CSV Header */}
                    <td className="py-3 px-4 font-mono font-medium text-content-primary">
                      <span>{col.originalName}</span>
                    </td>

                    {/* Editable Suggested Name */}
                    <td className="py-3 px-4">
                      <input
                        type="text"
                        value={col.customName || col.name}
                        disabled={col.isIgnored}
                        onChange={(e) => handleRenameColumn(col.index, e.target.value)}
                        className="px-2.5 py-1 text-xs border border-border rounded-md w-full max-w-[200px] focus:outline-none focus:border-teal bg-white"
                        placeholder={col.suggestedName}
                      />
                    </td>

                    {/* Inferred Type Dropdown */}
                    <td className="py-3 px-4">
                      <select
                        value={col.customType || col.detectedType}
                        disabled={col.isIgnored}
                        onChange={(e) => handleTypeOverride(col.index, e.target.value)}
                        className={`px-2.5 py-1 text-xs font-semibold rounded-md border focus:outline-none cursor-pointer ${getTypeBadgeClass(col.customType || col.detectedType)}`}
                      >
                        {Object.values(DATA_TYPES).map(t => (
                          <option key={t} value={t}>{t}</option>
                        ))}
                      </select>
                    </td>

                    {/* Completeness Rate */}
                    <td className="py-3 px-4 text-center">
                      <div className="flex flex-col items-center">
                        <span className="font-semibold text-content-primary text-[11px]">
                          {col.completenessPercent}%
                        </span>
                        <div className="w-16 h-1.5 bg-slate-200 rounded-full overflow-hidden mt-1">
                          <div
                            className={`h-full ${col.completenessPercent > 80 ? 'bg-teal' : col.completenessPercent > 40 ? 'bg-amber-500' : 'bg-rose-500'}`}
                            style={{ width: `${col.completenessPercent}%` }}
                          />
                        </div>
                        <span className="text-[9px] text-content-muted mt-0.5">
                          {col.filledCount} / {col.filledCount + col.emptyCount}
                        </span>
                      </div>
                    </td>

                    {/* Distinct Values */}
                    <td className="py-3 px-4 text-center font-mono text-[11px] text-content-secondary">
                      {col.distinctCount}
                    </td>

                    {/* Sample Values */}
                    <td className="py-3 px-4">
                      <div className="flex items-center gap-1 flex-wrap max-w-xs font-mono text-[11px] text-content-secondary">
                        {col.sampleValues && col.sampleValues.length > 0 ? (
                          col.sampleValues.slice(0, 3).map((val, vIdx) => (
                            <span key={vIdx} className="px-1.5 py-0.5 bg-surface-subtle border border-border/70 rounded truncate max-w-[120px]" title={val}>
                              {val}
                            </span>
                          ))
                        ) : (
                          <span className="text-content-muted italic">Empty column</span>
                        )}
                      </div>
                    </td>

                    {/* Data Quality Notes */}
                    <td className="py-3 px-4">
                      {col.hasInconsistencies ? (
                        <div className="flex items-center gap-1.5 text-amber-700 text-[11px]">
                          <AlertTriangle className="w-3.5 h-3.5 flex-shrink-0" />
                          <span>
                            {col.inconsistenciesCount} mixed value(s) (e.g. "{col.inconsistentSamples?.[0]}")
                          </span>
                        </div>
                      ) : col.isEmpty ? (
                        <span className="text-rose-600 text-[11px]">All values empty</span>
                      ) : (
                        <span className="text-emerald-600 text-[11px] flex items-center gap-1">
                          <Check className="w-3 h-3" />
                          <span>Consistent {col.detectedType}</span>
                        </span>
                      )}
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}
