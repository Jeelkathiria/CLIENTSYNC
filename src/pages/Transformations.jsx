import React, { useState, useMemo, useEffect, useRef } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  ArrowRight,
  CheckCircle2,
  AlertTriangle,
  AlertCircle,
  RefreshCw,
  Sliders,
  Filter,
  Check,
  X,
  FileSpreadsheet,
  Download,
  Info,
  Layers,
  Sparkles,
  ArrowUpDown,
  Search,
  Eye,
  Settings2,
  ShieldCheck,
  Edit2
} from 'lucide-react';
import PageHeader from '../components/common/PageHeader';
import SearchInput from '../components/common/SearchInput';
import Pagination from '../components/common/Pagination';
import EmptyState from '../components/common/EmptyState';
import MigrationStepIndicator from '../components/common/MigrationStepIndicator';
import { useApp } from '../context/AppContext';
import {
  executeTransformationPipeline,
  generateDefaultTransformationRules,
  analyzeDateColumnProfile,
} from '../utils/transformationEngine';
import { PIPELINE_STAGES } from '../utils/pipelineLifecycle';
import RuleConfigModal from '../components/transformations/RuleConfigModal';

export default function Transformations() {
  const navigate = useNavigate();
  const {
    activeImport,
    activeMappingConfig,
    schemas,
    transformationRules,
    setTransformationRules,
    applyTransformationsToActiveImport,
    runDestinationValidation,
    updateCell,
    harmonizeDatesToPassedFormat,
    restoreOriginalRows,
    propagatePatternCorrection,
    addToast,
  } = useApp();

  // Pattern batch propagation banner state
  const [propagateCandidate, setPropagateCandidate] = useState(null);

  // Selected Field for Rule Config Modal
  const [selectedFieldMapping, setSelectedFieldMapping] = useState(null);
  const [isRuleModalOpen, setIsRuleModalOpen] = useState(false);

  // Filter and Search State
  const [filterMode, setFilterMode] = useState('all'); // 'all', 'changed', 'errors', 'warnings'
  const [searchTerm, setSearchTerm] = useState('');
  const [currentPage, setCurrentPage] = useState(1);
  const [pageSize, setPageSize] = useState(15);
  const [defaultCountryCode, setDefaultCountryCode] = useState('');

  // FEATURE: Inline Cell Editing in Transformation Diff
  const [editingCell, setEditingCell] = useState(null); // { rowNumber, sourceField, destinationField }
  const [editValue, setEditValue] = useState('');
  const editInputRef = useRef(null);

  useEffect(() => {
    if (editingCell && editInputRef.current) {
      editInputRef.current.focus();
      editInputRef.current.select();
    }
  }, [editingCell]);

  const startEditing = (rowNumber, sourceField, destinationField, currentVal) => {
    setEditingCell({ rowNumber, sourceField, destinationField });
    setEditValue(currentVal !== undefined && currentVal !== null ? String(currentVal) : '');
  };

  const saveEditing = () => {
    if (editingCell) {
      const fieldKey = editingCell.sourceField || editingCell.destinationField;
      const targetRow = activeImport?.rows?.find(r =>
        r._rowNumber == editingCell.rowNumber || r.id == editingCell.rowNumber
      );
      const origVal = targetRow ? targetRow[fieldKey] : null;

      updateCell(
        editingCell.rowNumber,
        fieldKey,
        editValue,
        editingCell.destinationField
      );

      // Check if other records have identical value for pattern batch propagation
      if (origVal !== null && origVal !== undefined && editValue !== origVal) {
        const matchingRows = activeImport?.rows?.filter(r =>
          String(r[fieldKey] || '').trim() === String(origVal).trim() &&
          r._rowNumber != editingCell.rowNumber
        ) || [];

        if (matchingRows.length > 0) {
          setPropagateCandidate({
            sourceField: fieldKey,
            destinationField: editingCell.destinationField,
            originalValue: origVal,
            correctedValue: editValue,
            count: matchingRows.length,
          });
        }
      }

      setEditingCell(null);
      setEditValue('');
      addToast(`Updated row #${editingCell.rowNumber} (${editingCell.destinationField})`, 'success');
    }
  };

  const cancelEditing = () => {
    setEditingCell(null);
    setEditValue('');
  };

  const handleEditKeyDown = (e) => {
    if (e.key === 'Enter') {
      e.preventDefault();
      saveEditing();
    } else if (e.key === 'Escape') {
      e.preventDefault();
      cancelEditing();
    }
  };

  // Retrieve destination schema fields
  const destinationFields = useMemo(() => {
    if (!activeMappingConfig?.destinationSchemaId || !schemas) return [];
    const schema = schemas.find(s => s.id === activeMappingConfig.destinationSchemaId);
    return schema?.fields || [];
  }, [activeMappingConfig, schemas]);

  // Confirmed Mappings
  const mappings = useMemo(() => {
    return activeMappingConfig?.fieldMappings || activeMappingConfig?.mappings || [];
  }, [activeMappingConfig]);

  // Auto-initialize default rules if none configured yet
  useEffect(() => {
    if (
      destinationFields.length > 0 &&
      (!transformationRules || Object.keys(transformationRules).length === 0)
    ) {
      const defaults = generateDefaultTransformationRules(destinationFields);
      setTransformationRules(defaults);
    }
  }, [destinationFields, transformationRules, setTransformationRules]);

  // Execute Transformation Pipeline deterministically on real CSV records
  const pipelineResult = useMemo(() => {
    if (!activeImport || !activeImport.rows || mappings.length === 0) {
      return {
        transformedRows: [],
        previewDiff: [],
        errors: [],
        warnings: [],
        stats: { totalRows: 0, changedCount: 0, errorCount: 0, warningCount: 0 },
      };
    }

    return executeTransformationPipeline({
      rows: activeImport.rows,
      mappings,
      fieldRules: transformationRules || {},
      options: { defaultCountryCode },
    });
  }, [activeImport, mappings, transformationRules, defaultCountryCode]);

  const { previewDiff, errors, warnings, stats } = pipelineResult;

  // Filter & Search Diff Records
  const filteredDiff = useMemo(() => {
    return previewDiff.filter((item) => {
      // 1. Filter Tab
      if (filterMode === 'changed' && !item.isChanged) return false;
      if (filterMode === 'errors' && !item.hasError) return false;
      if (filterMode === 'warnings' && !item.hasWarning) return false;

      // 2. Search Term
      if (searchTerm.trim()) {
        const term = searchTerm.toLowerCase();
        const src = String(item.sourceField || '').toLowerCase();
        const dest = String(item.destinationField || '').toLowerCase();
        const orig = String(item.originalValue || '').toLowerCase();
        const trans = String(item.transformedValue !== null ? item.transformedValue : 'null').toLowerCase();

        return src.includes(term) || dest.includes(term) || orig.includes(term) || trans.includes(term);
      }

      return true;
    });
  }, [previewDiff, filterMode, searchTerm]);

  // Paginated Rows
  const paginatedDiff = useMemo(() => {
    const start = (currentPage - 1) * pageSize;
    return filteredDiff.slice(start, start + pageSize);
  }, [filteredDiff, currentPage, pageSize]);

  // Detected Passed Date Format & Issues
  const dateColInfo = useMemo(() => {
    if (!pipelineResult?.columnDateFormats) return null;
    const entries = Object.entries(pipelineResult.columnDateFormats);
    if (entries.length === 0) return null;
    const [field, info] = entries[0];
    return { field, ...info };
  }, [pipelineResult?.columnDateFormats]);

  const hasDateIssues = useMemo(() => {
    const hasErr = errors.some(e => /date|calendar|month/i.test(e.message));
    const hasWarn = warnings.some(w => /date|ambiguous/i.test(w.message));
    return hasErr || hasWarn;
  }, [errors, warnings]);

  // Handle Saving Rules from Modal
  const handleSaveFieldRules = (destFieldName, updatedRules) => {
    setTransformationRules(prev => ({
      ...prev,
      [destFieldName]: updatedRules,
    }));
    addToast(`Updated rules for "${destFieldName}"`, 'success');
  };

  // Confirm Transformations and Save
  const handleConfirmAndApply = () => {
    if (stats.errorCount > 0) {
      addToast(`Dataset has ${stats.errorCount} transformation error(s). Please review highlighted rows.`, 'warning');
    }

    applyTransformationsToActiveImport(pipelineResult);
    addToast(`Transformations applied successfully (${stats.changedRowsCount} rows transformed)`, 'success');
    navigate('/app/preview');
  };

  // Proceed to Final Validation
  const handleProceedToValidation = () => {
    applyTransformationsToActiveImport(pipelineResult);
    runDestinationValidation();
    addToast(`Transformations applied. Running destination CRM validation...`, 'info');
    navigate('/app/validation');
  };

  // If no CSV file is uploaded, render clear Empty State
  if (!activeImport || !activeImport.rows || activeImport.rows.length === 0) {
    return (
      <div className="space-y-6">
        <PageHeader
          title="Data Transformation Engine"
          subtitle="Field-level data type casting, string manipulation, and normalization."
        />
        <div className="bg-white rounded-card border border-border p-8 shadow-card">
          <EmptyState
            icon={FileSpreadsheet}
            title="No Active Dataset Found"
            description="Upload a CSV file and complete CRM schema mapping to configure transformations."
            actionText="Upload CRM CSV"
            onAction={() => navigate('/app/import')}
          />
        </div>
      </div>
    );
  }

  // If schema mappings are not yet confirmed
  if (mappings.length === 0) {
    return (
      <div className="space-y-6">
        <PageHeader
          title="Data Transformation Engine"
          subtitle="Field-level data type casting, string manipulation, and normalization."
        />
        <div className="bg-white rounded-card border border-border p-8 shadow-card">
          <EmptyState
            icon={Layers}
            title="Schema Mapping Not Configured"
            description="Please map source CSV columns to your destination CRM fields before applying transformations."
            actionText="Go to Schema Mapping"
            onAction={() => navigate('/app/mapping')}
          />
        </div>
      </div>
    );
  }

  // Column-level Date Profiles
  const dateProfiles = useMemo(() => {
    if (!activeImport || !activeImport.rows || activeImport.rows.length === 0) return [];
    const dateMappings = mappings.filter(m => {
      const destField = destinationFields.find(f => f.name === m.destinationField);
      return destField?.dataType === 'Date' || /(date|birthday|dob|created|joined|expiry)/i.test(m.sourceColumn);
    });

    return dateMappings.map(m => {
      const colValues = activeImport.rows.map(r => r[m.sourceColumn]);
      return analyzeDateColumnProfile(colValues, m.sourceColumn);
    });
  }, [activeImport, mappings, destinationFields]);

  return (
    <div className="space-y-6">
      {/* 7-Step Migration Indicator */}
      <MigrationStepIndicator currentStage={PIPELINE_STAGES.TRANSFORMATION} />

      {/* Page Header */}
      <PageHeader
        title="Data Transformation Engine"
        subtitle="Before-and-after conversion preview, string formatting, date standardization, and type casting."
        actions={
          <div className="flex items-center gap-2 flex-wrap">
            <button
              onClick={() => navigate('/app/mapping')}
              className="inline-flex items-center gap-1.5 px-3 py-2 text-xs font-medium text-content-primary bg-white border border-border rounded-lg hover:bg-surface-subtle transition-colors"
            >
              <Layers className="w-3.5 h-3.5 text-content-secondary" />
              <span>Back to Schema Mapping</span>
            </button>

            {activeImport?.originalRows && (
              <button
                type="button"
                onClick={restoreOriginalRows}
                className="inline-flex items-center gap-1.5 px-3 py-2 text-xs font-medium text-rose-700 bg-rose-50 border border-rose-200 rounded-lg hover:bg-rose-100 transition-colors"
                title="Undo transformations and revert back to immutable original uploaded records"
              >
                <span>Restore Original Records</span>
              </button>
            )}

            <button
              onClick={handleConfirmAndApply}
              className="inline-flex items-center gap-1.5 px-3 py-2 text-xs font-medium text-content-primary bg-white border border-border rounded-lg hover:bg-surface-subtle transition-colors shadow-xs"
            >
              <span>Preview Table</span>
            </button>

            <button
              onClick={handleProceedToValidation}
              className="inline-flex items-center gap-1.5 px-4 py-2 text-xs font-semibold text-white bg-teal hover:bg-teal-hover rounded-lg shadow-teal-sm transition-all cursor-pointer"
            >
              <ShieldCheck className="w-3.5 h-3.5" />
              <span>Proceed to Final Validation</span>
              <ArrowRight className="w-3.5 h-3.5" />
            </button>
          </div>
        }
      />

      {/* Pattern Batch Propagation Toast/Banner */}
      {propagateCandidate && (
        <div className="p-4 bg-teal/10 border border-teal/30 rounded-xl flex items-center justify-between gap-4 shadow-xs">
          <div className="flex items-center gap-3">
            <div className="w-9 h-9 rounded-lg bg-teal text-white flex items-center justify-center flex-shrink-0">
              <Sparkles className="w-5 h-5" />
            </div>
            <div>
              <h4 className="text-xs font-bold text-teal-900">Pattern Batch Propagation Available</h4>
              <p className="text-xs text-teal-800">
                Found <strong>{propagateCandidate.count}</strong> other record(s) with identical value <code className="font-mono font-bold bg-white/70 px-1 py-0.5 rounded">"{propagateCandidate.originalValue}"</code> in column <strong>"{propagateCandidate.sourceField}"</strong>. Apply your manual correction to all matching records with one click?
              </p>
            </div>
          </div>
          <div className="flex items-center gap-2 flex-shrink-0">
            <button
              onClick={() => {
                propagatePatternCorrection(
                  propagateCandidate.sourceField,
                  propagateCandidate.originalValue,
                  propagateCandidate.correctedValue
                );
                setPropagateCandidate(null);
              }}
              className="px-3.5 py-1.5 text-xs font-semibold text-white bg-teal hover:bg-teal-hover rounded-lg shadow-teal-sm cursor-pointer"
            >
              Apply to all {propagateCandidate.count} records
            </button>
            <button
              onClick={() => setPropagateCandidate(null)}
              className="p-1.5 text-teal-700 hover:text-teal-900 rounded-lg hover:bg-teal/20 transition-colors"
              title="Dismiss"
            >
              <X className="w-4 h-4" />
            </button>
          </div>
        </div>
      )}

      {/* Date Column Profile Diagnostics */}
      {dateProfiles.length > 0 && (
        <div className="space-y-2">
          <div className="flex items-center justify-between text-xs font-semibold text-content-primary">
            <span>Date Columns Analysis & Format Profiles</span>
            <span className="text-[11px] text-content-muted font-normal">Dataset-level format consistency</span>
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
            {dateProfiles.map(dp => (
              <div key={dp.columnHeader} className="p-3.5 bg-white border border-border rounded-xl shadow-xs space-y-2">
                <div className="flex items-center justify-between">
                  <span className="font-semibold text-xs text-content-primary font-mono">{dp.columnHeader}</span>
                  <span className="text-[10px] font-semibold px-2 py-0.5 rounded-full bg-emerald-50 text-emerald-700 border border-emerald-200">
                    Format: {dp.dominantFormat}
                  </span>
                </div>
                <div className="grid grid-cols-3 gap-1.5 text-center text-xs">
                  <div className="p-1 bg-surface-subtle rounded">
                    <span className="text-[9px] text-content-muted block uppercase">Valid</span>
                    <span className="font-mono font-bold text-emerald-600">{dp.normalizedCount}</span>
                  </div>
                  <div className="p-1 bg-surface-subtle rounded">
                    <span className="text-[9px] text-content-muted block uppercase">Ambiguous</span>
                    <span className="font-mono font-bold text-amber-600">{dp.ambiguousCount}</span>
                  </div>
                  <div className="p-1 bg-surface-subtle rounded">
                    <span className="text-[9px] text-content-muted block uppercase">Invalid</span>
                    <span className="font-mono font-bold text-rose-600">{dp.invalidCount}</span>
                  </div>
                </div>
                {dp.textMonthCount > 0 && (
                  <p className="text-[11px] text-content-secondary leading-tight">
                    Contains {dp.textMonthCount} textual months (e.g. "03-Aug-2026") harmonized to {dp.dominantFormat}.
                  </p>
                )}
              </div>
            ))}
          </div>
        </div>
      )}

      {/* Metrics Summary Bar */}
      <div className="bg-white rounded-card border border-border p-4 shadow-card flex flex-wrap items-center justify-between gap-4">
        <div className="flex items-center gap-4 flex-wrap">
          <div>
            <span className="text-[10px] font-semibold text-content-muted uppercase">Target CRM Schema</span>
            <p className="text-xs font-semibold text-content-primary flex items-center gap-1.5">
              <span className="font-mono text-teal">{activeMappingConfig?.destinationSchemaName || 'Target CRM'}</span>
              <span className="text-content-muted font-normal">({mappings.length} mapped fields)</span>
            </p>
          </div>

          <div className="h-7 w-px bg-border hidden sm:block" />

          <div>
            <span className="text-[10px] font-semibold text-content-muted uppercase">Total Rows</span>
            <p className="text-sm font-bold text-content-primary font-mono">
              {stats.totalRows.toLocaleString()}
            </p>
          </div>

          <div className="h-7 w-px bg-border hidden sm:block" />

          <div>
            <span className="text-[10px] font-semibold text-content-muted uppercase">Values Transformed</span>
            <p className="text-sm font-bold text-teal font-mono">
              {stats.changedFieldsCount.toLocaleString()} values ({stats.changedRowsCount} rows)
            </p>
          </div>

          <div className="h-7 w-px bg-border hidden sm:block" />

          <div>
            <span className="text-[10px] font-semibold text-content-muted uppercase">Transformation Errors</span>
            <p className={`text-sm font-bold font-mono ${stats.errorCount > 0 ? 'text-rose-600' : 'text-brand-success'}`}>
              {stats.errorCount} {stats.errorCount === 0 ? '✓' : ''}
            </p>
          </div>

          <div className="h-7 w-px bg-border hidden sm:block" />

          <div>
            <span className="text-[10px] font-semibold text-content-muted uppercase">Ambiguity Warnings</span>
            <p className={`text-sm font-bold font-mono ${stats.warningCount > 0 ? 'text-amber-600' : 'text-content-muted'}`}>
              {stats.warningCount}
            </p>
          </div>
        </div>

        {/* Global Pipeline Options */}
        <div className="flex items-center gap-2 text-xs">
          <span className="text-content-muted font-medium">Default Country Code:</span>
          <input
            type="text"
            value={defaultCountryCode}
            onChange={(e) => setDefaultCountryCode(e.target.value)}
            placeholder="+1, +44, +91"
            className="w-24 px-2 py-1 bg-surface-subtle border border-border rounded text-xs font-mono text-content-primary focus:outline-none focus:border-teal"
            title="Applied only when phone numbers lack an international country prefix"
          />
        </div>
      </div>

      {/* Date Format Detection & Harmonization Banner */}
      {dateColInfo && (
        <div className="bg-gradient-to-r from-teal-50/90 via-emerald-50/80 to-teal-50/90 border border-teal-200/90 rounded-card p-4 shadow-card flex flex-col md:flex-row md:items-center justify-between gap-3">
          <div className="flex items-start md:items-center gap-3">
            <div className="p-2.5 bg-teal text-white rounded-xl shadow-xs flex-shrink-0">
              <Sparkles className="w-4 h-4" />
            </div>
            <div>
              <div className="flex items-center gap-2 flex-wrap">
                <span className="text-xs font-bold text-teal-950">Detected Passed Date Format:</span>
                <span className="px-2 py-0.5 bg-teal text-white text-xs font-mono font-bold rounded-md shadow-xs">
                  {dateColInfo.formatPattern}
                </span>
                <span className="text-xs text-teal-800 font-medium">
                  (from valid dates e.g. <code className="font-mono bg-teal-100/70 px-1 py-0.2 rounded text-teal-900 font-semibold">{dateColInfo.samplePassed || '25-11-2026'}</code>)
                </span>
              </div>
              <p className="text-xs text-teal-800/90 mt-1">
                Dates with month names (<code className="font-mono bg-teal-100/70 px-1 rounded">03-Aug-2026</code>), alternative delimiters, numbers, or ambiguous orders will be aligned to match this passed format.
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2 flex-shrink-0">
            <button
              type="button"
              onClick={() => harmonizeDatesToPassedFormat()}
              className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-semibold text-white bg-teal hover:bg-teal-hover rounded-lg shadow-teal-sm transition-all"
              title={`Aligns all dates in this column to match the passed format (${dateColInfo.formatPattern})`}
            >
              <Sparkles className="w-3.5 h-3.5" />
              <span>Change Error Dates to {dateColInfo.formatPattern}</span>
            </button>
          </div>
        </div>
      )}

      {/* Issues Banner (Errors and Warnings) */}
      {(errors.length > 0 || warnings.length > 0) && (
        <div className="space-y-2">
          {hasDateIssues && (
            <div className="p-3 bg-amber-50 border border-amber-300 rounded-xl flex items-center justify-between gap-3 text-xs text-amber-900 shadow-xs">
              <div className="flex items-center gap-2">
                <Sparkles className="w-4 h-4 text-teal flex-shrink-0" />
                <span>
                  <strong>Date Format Inconsistency Detected:</strong> Some dates have month names or ambiguous notation. Align them to the column's passed format (<code className="font-mono bg-amber-100 px-1 rounded font-bold">{dateColInfo?.formatPattern || 'DD-MM-YYYY'}</code>).
                </span>
              </div>
              <button
                type="button"
                onClick={() => harmonizeDatesToPassedFormat()}
                className="inline-flex items-center gap-1 px-3 py-1 bg-teal hover:bg-teal-hover text-white rounded font-semibold text-xs transition-colors shadow-xs flex-shrink-0"
              >
                <Sparkles className="w-3 h-3" />
                <span>Auto-Format to {dateColInfo?.formatPattern || 'Passed Format'}</span>
              </button>
            </div>
          )}

          {errors.slice(0, 3).map((err, i) => (
            <div key={`err-${i}`} className="p-3 bg-rose-50 border border-rose-200 rounded-xl flex items-center justify-between gap-3 text-xs text-rose-800">
              <div className="flex items-center gap-2">
                <AlertCircle className="w-4 h-4 text-rose-600 flex-shrink-0" />
                <span>
                  <strong>Row {err.rowNumber}:</strong> {err.message} (Source: <code className="font-mono bg-rose-100/70 px-1 rounded">{err.sourceField}</code> = <code className="font-mono bg-rose-100/70 px-1 rounded">"{err.originalValue}"</code>)
                </span>
              </div>
              <button
                type="button"
                onClick={() => {
                  const mapItem = mappings.find(m => m.destinationField === err.destinationField);
                  if (mapItem) {
                    setSelectedFieldMapping(mapItem);
                    setIsRuleModalOpen(true);
                  }
                }}
                className="text-[11px] font-semibold underline hover:text-rose-900 flex-shrink-0"
              >
                Configure Rule
              </button>
            </div>
          ))}

          {warnings.slice(0, 2).map((warn, i) => (
            <div key={`warn-${i}`} className="p-3 bg-amber-50 border border-amber-200 rounded-xl flex items-center justify-between gap-3 text-xs text-amber-800">
              <div className="flex items-center gap-2">
                <AlertTriangle className="w-4 h-4 text-amber-600 flex-shrink-0" />
                <span>
                  <strong>Row {warn.rowNumber}:</strong> {warn.message}
                </span>
              </div>
              <button
                type="button"
                onClick={() => {
                  const mapItem = mappings.find(m => m.destinationField === warn.destinationField);
                  if (mapItem) {
                    setSelectedFieldMapping(mapItem);
                    setIsRuleModalOpen(true);
                  }
                }}
                className="text-[11px] font-semibold underline hover:text-amber-900 flex-shrink-0"
              >
                Select Input Format
              </button>
            </div>
          ))}
        </div>
      )}

      {/* Filter and Search Bar */}
      <div className="bg-white rounded-card border border-border p-3.5 shadow-card flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div className="flex items-center gap-2 flex-wrap text-xs">
          <span className="font-semibold text-content-primary mr-1">Preview Filter:</span>
          <button
            type="button"
            onClick={() => { setFilterMode('all'); setCurrentPage(1); }}
            className={`px-3 py-1.5 rounded-lg font-medium transition-colors ${
              filterMode === 'all' ? 'bg-navy-900 text-white' : 'text-content-secondary hover:bg-surface-subtle'
            }`}
          >
            All Values ({previewDiff.length})
          </button>
          <button
            type="button"
            onClick={() => { setFilterMode('changed'); setCurrentPage(1); }}
            className={`px-3 py-1.5 rounded-lg font-medium transition-colors ${
              filterMode === 'changed' ? 'bg-teal text-white' : 'text-teal bg-teal/10 hover:bg-teal/20'
            }`}
          >
            Changed Only ({stats.changedFieldsCount})
          </button>
          {stats.errorCount > 0 && (
            <button
              type="button"
              onClick={() => { setFilterMode('errors'); setCurrentPage(1); }}
              className={`px-3 py-1.5 rounded-lg font-medium transition-colors ${
                filterMode === 'errors' ? 'bg-rose-600 text-white' : 'text-rose-600 bg-rose-50 hover:bg-rose-100'
              }`}
            >
              Errors ({stats.errorCount})
            </button>
          )}
          {stats.warningCount > 0 && (
            <button
              type="button"
              onClick={() => { setFilterMode('warnings'); setCurrentPage(1); }}
              className={`px-3 py-1.5 rounded-lg font-medium transition-colors ${
                filterMode === 'warnings' ? 'bg-amber-600 text-white' : 'text-amber-700 bg-amber-50 hover:bg-amber-100'
              }`}
            >
              Ambiguous / Warnings ({stats.warningCount})
            </button>
          )}
        </div>

        <div className="w-full sm:w-64">
          <SearchInput
            value={searchTerm}
            onChange={(val) => { setSearchTerm(val); setCurrentPage(1); }}
            placeholder="Search field or value..."
          />
        </div>
      </div>

      {/* Side-by-Side Before-and-After Preview Table */}
      <div className="bg-white rounded-card border border-border shadow-card overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse text-xs">
            <thead>
              <tr className="bg-surface-subtle text-[11px] font-semibold text-content-secondary uppercase border-b border-border">
                <th className="py-3 px-3 w-12 text-center">Row</th>
                <th className="py-3 px-4">Source Field</th>
                <th className="py-3 px-4">Original Value</th>
                <th className="py-3 px-4">Destination Field</th>
                <th className="py-3 px-4">Transformed Value</th>
                <th className="py-3 px-3">Applied Rules</th>
                <th className="py-3 px-3 text-center">Status</th>
                <th className="py-3 px-2 text-center w-12"></th>
              </tr>
            </thead>
            <tbody className="divide-y divide-border">
              {paginatedDiff.length === 0 ? (
                <tr>
                  <td colSpan={8} className="py-8 text-center text-content-muted">
                    No records match the current filter or search criteria.
                  </td>
                </tr>
              ) : (
                paginatedDiff.map((item, idx) => {
                  const mapItem = mappings.find(m => m.destinationField === item.destinationField);

                  return (
                    <tr
                      key={`${item.rowNumber}-${item.destinationField}-${idx}`}
                      className={`hover:bg-surface-subtle/40 transition-colors ${
                        item.hasError
                          ? 'bg-rose-50/50'
                          : item.hasWarning
                          ? 'bg-amber-50/40'
                          : item.isChanged
                          ? 'bg-teal/5'
                          : ''
                      }`}
                    >
                      {/* Row Number */}
                      <td className="py-3 px-3 text-center font-mono text-content-muted text-[11px]">
                        {item.rowNumber}
                      </td>

                      {/* Source Field */}
                      <td className="py-3 px-4">
                        <span className="font-mono font-semibold text-content-primary">
                          {item.sourceField}
                        </span>
                      </td>

                      {/* Original CSV Value */}
                      <td className="py-3 px-4 font-mono text-content-secondary max-w-[200px] truncate" title={String(item.originalValue)}>
                        {item.originalValue === '' ? (
                          <span className="text-content-muted italic">empty</span>
                        ) : item.originalValue === null ? (
                          <span className="text-content-muted italic">null</span>
                        ) : (
                          String(item.originalValue)
                        )}
                      </td>

                      {/* Destination Field */}
                      <td className="py-3 px-4">
                        <span className="font-mono font-semibold text-teal">
                          {item.destinationField}
                        </span>
                      </td>

                      {/* Transformed Value (Click to Edit / Override) */}
                      {editingCell &&
                      editingCell.rowNumber === item.rowNumber &&
                      editingCell.destinationField === item.destinationField ? (
                        <td className="p-1 border-r border-teal bg-teal-50/50">
                          <div className="flex items-center gap-1">
                            <input
                              ref={editInputRef}
                              type="text"
                              value={editValue}
                              onChange={(e) => setEditValue(e.target.value)}
                              onKeyDown={handleEditKeyDown}
                              className="w-full px-2 py-1 bg-white border border-teal rounded text-xs text-content-primary focus:outline-none shadow-xs font-mono font-medium"
                              placeholder="Enter corrected value..."
                            />
                            <button
                              type="button"
                              onMouseDown={(e) => e.stopPropagation()}
                              onClick={(e) => {
                                e.stopPropagation();
                                saveEditing();
                              }}
                              className="p-1 rounded bg-teal text-white hover:bg-teal-hover transition-colors shadow-xs"
                              title="Save correction (Enter)"
                            >
                              <Check className="w-3 h-3" />
                            </button>
                            <button
                              type="button"
                              onMouseDown={(e) => e.stopPropagation()}
                              onClick={(e) => {
                                e.stopPropagation();
                                cancelEditing();
                              }}
                              className="p-1 rounded bg-slate-200 text-slate-700 hover:bg-slate-300 transition-colors"
                              title="Cancel editing (Esc)"
                            >
                              <X className="w-3 h-3" />
                            </button>
                          </div>
                        </td>
                      ) : (
                        <td
                          onClick={() =>
                            startEditing(
                              item.rowNumber,
                              item.sourceField,
                              item.destinationField,
                              item.transformedValue
                            )
                          }
                          className="py-3 px-4 font-mono max-w-[220px] truncate cursor-pointer group hover:ring-1 hover:ring-teal/60 transition-all"
                          title="Click to edit or override auto-correction"
                        >
                          <div className="flex items-center justify-between gap-1.5">
                            <div className="truncate">
                              {item.hasError ? (
                                <div className="flex items-center gap-1.5 text-rose-700 font-semibold">
                                  <AlertCircle className="w-3.5 h-3.5 flex-shrink-0" />
                                  <span className="truncate">{item.error}</span>
                                </div>
                              ) : item.transformedValue === null ? (
                                <span className="px-1.5 py-0.5 rounded bg-slate-100 text-slate-500 font-sans italic text-[11px]">
                                  null
                                </span>
                              ) : item.isChanged ? (
                                <span className="font-semibold text-emerald-700 bg-emerald-50 px-1.5 py-0.5 rounded border border-emerald-200">
                                  {String(item.transformedValue)}
                                </span>
                              ) : (
                                <span className="text-content-primary">
                                  {String(item.transformedValue || '—')}
                                </span>
                              )}
                            </div>
                            <Edit2 className="w-3 h-3 text-content-muted opacity-0 group-hover:opacity-100 group-hover:text-teal transition-opacity flex-shrink-0" />
                          </div>
                        </td>
                      )}

                      {/* Applied Rules Pills */}
                      <td className="py-3 px-3">
                        {item.appliedRules && item.appliedRules.length > 0 ? (
                          <div className="flex flex-wrap gap-1">
                            {item.appliedRules.map((r, i) => (
                              <span
                                key={i}
                                className="text-[9px] px-1.5 py-0.2 rounded bg-surface-subtle font-mono text-content-secondary border border-border"
                              >
                                {r}
                              </span>
                            ))}
                          </div>
                        ) : (
                          <span className="text-content-muted text-[11px]">None</span>
                        )}
                      </td>

                      {/* Status */}
                      <td className="py-3 px-3 text-center">
                        {item.hasError ? (
                          <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[10px] font-semibold bg-rose-100 text-rose-700">
                            Error
                          </span>
                        ) : item.hasWarning ? (
                          <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[10px] font-semibold bg-amber-100 text-amber-800">
                            Ambiguous
                          </span>
                        ) : item.isChanged ? (
                          <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[10px] font-semibold bg-emerald-100 text-emerald-800">
                            Changed
                          </span>
                        ) : (
                          <span className="inline-flex items-center px-2 py-0.5 rounded-full text-[10px] font-medium bg-slate-100 text-slate-600">
                            Unchanged
                          </span>
                        )}
                      </td>

                      {/* Quick Edit Action */}
                      <td className="py-3 px-2 text-center">
                        <button
                          type="button"
                          onClick={() => {
                            if (mapItem) {
                              setSelectedFieldMapping(mapItem);
                              setIsRuleModalOpen(true);
                            }
                          }}
                          className="p-1 rounded text-content-muted hover:text-teal hover:bg-surface-subtle transition-colors"
                          title="Configure field transformations"
                        >
                          <Sliders className="w-3.5 h-3.5" />
                        </button>
                      </td>
                    </tr>
                  );
                })
              )}
            </tbody>
          </table>
        </div>

        {/* Pagination Controls */}
        {filteredDiff.length > 0 && (
          <Pagination
            currentPage={currentPage}
            totalPages={Math.ceil(filteredDiff.length / pageSize)}
            totalItems={filteredDiff.length}
            pageSize={pageSize}
            onPageChange={setCurrentPage}
            onPageSizeChange={(newSize) => {
              setPageSize(newSize);
              setCurrentPage(1);
            }}
          />
        )}
      </div>

      {/* Field Rule Config Modal */}
      <RuleConfigModal
        isOpen={isRuleModalOpen}
        onClose={() => setIsRuleModalOpen(false)}
        fieldMapping={selectedFieldMapping}
        initialRules={selectedFieldMapping ? (transformationRules[selectedFieldMapping.destinationField] || []) : []}
        onSave={handleSaveFieldRules}
      />
    </div>
  );
}
