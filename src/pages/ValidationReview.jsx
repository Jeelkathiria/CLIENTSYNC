import React, { useState, useMemo, useEffect, useRef } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  ShieldCheck,
  AlertTriangle,
  AlertCircle,
  CheckCircle2,
  Copy,
  Download,
  Filter,
  Search,
  ArrowRight,
  Eye,
  Edit2,
  RefreshCw,
  FileSpreadsheet,
  FileText,
  Sliders,
  Table as TableIcon,
  Layers,
  ChevronDown,
  Info,
  Check,
  X,
  ExternalLink
} from 'lucide-react';
import PageHeader from '../components/common/PageHeader';
import Modal from '../components/common/Modal';
import EmptyState from '../components/common/EmptyState';
import Pagination from '../components/common/Pagination';
import MigrationStepIndicator from '../components/common/MigrationStepIndicator';
import { useApp } from '../context/AppContext';
import { EXPORT_OPTIONS } from '../utils/exportEngine';
import { PIPELINE_STAGES, STAGE_STATUS } from '../utils/pipelineLifecycle';

export default function ValidationReview() {
  const navigate = useNavigate();
  const {
    activeImport,
    schemas,
    activeMappingConfig,
    activeValidationResult,
    runDestinationValidation,
    downloadMigrationExport,
    downloadValidationReport,
    updateCell,
    addToast
  } = useApp();

  // Local filter & search state
  const [statusFilter, setStatusFilter] = useState('all'); // 'all', 'READY', 'WARNING', 'BLOCKED', 'DUPLICATE'
  const [searchTerm, setSearchTerm] = useState('');
  const [currentPage, setCurrentPage] = useState(1);
  const [pageSize, setPageSize] = useState(15);
  const [isValidating, setIsValidating] = useState(false);

  // Selected Record Detail Modal
  const [selectedRecord, setSelectedRecord] = useState(null);
  const [isDetailModalOpen, setIsDetailModalOpen] = useState(false);

  // FEATURE: Inline Cell Editing in Validation Review Modal
  const [editingFieldName, setEditingFieldName] = useState(null);
  const [fieldEditValue, setFieldEditValue] = useState('');
  const fieldInputRef = useRef(null);

  useEffect(() => {
    if (editingFieldName && fieldInputRef.current) {
      fieldInputRef.current.focus();
      fieldInputRef.current.select();
    }
  }, [editingFieldName]);

  // Keep inspected record in sync with latest validation result
  useEffect(() => {
    if (selectedRecord && activeValidationResult?.validatedRecords) {
      const refreshed = activeValidationResult.validatedRecords.find(
        r => r._rowNumber === selectedRecord._rowNumber
      );
      if (refreshed) {
        setSelectedRecord(refreshed);
      }
    }
  }, [activeValidationResult]);

  const startEditingField = (fieldName, currentVal) => {
    setEditingFieldName(fieldName);
    setFieldEditValue(currentVal !== undefined && currentVal !== null ? String(currentVal) : '');
  };

  const saveEditingField = () => {
    if (editingFieldName && selectedRecord) {
      updateCell(selectedRecord._rowNumber, editingFieldName, fieldEditValue);
      // Immediately reflect in selectedRecord locally
      setSelectedRecord(prev => ({
        ...prev,
        [editingFieldName]: fieldEditValue,
        _transformed: {
          ...(prev?._transformed || {}),
          [editingFieldName]: fieldEditValue,
        },
      }));
      setEditingFieldName(null);
      setFieldEditValue('');
      addToast(`Updated ${editingFieldName} on record #${selectedRecord._rowNumber}. Revalidating...`, 'success');
    }
  };

  const cancelEditingField = () => {
    setEditingFieldName(null);
    setFieldEditValue('');
  };

  const handleFieldKeyDown = (e) => {
    if (e.key === 'Enter') {
      e.preventDefault();
      saveEditingField();
    } else if (e.key === 'Escape') {
      e.preventDefault();
      cancelEditingField();
    }
  };

  // Export Modal
  const [isExportModalOpen, setIsExportModalOpen] = useState(false);
  const [exportOption, setExportOption] = useState(EXPORT_OPTIONS.READY_AND_WARNING);
  const [isExporting, setIsExporting] = useState(false);

  // Destination schema being validated against
  const currentSchema = useMemo(() => {
    if (!activeMappingConfig?.destinationSchemaId) return schemas[0];
    return schemas.find(s => s.id === activeMappingConfig.destinationSchemaId) || schemas[0];
  }, [schemas, activeMappingConfig]);

  // Run validation automatically if not yet run or if refreshed
  useEffect(() => {
    if (activeImport && !activeValidationResult) {
      handleRevalidate();
    }
  }, [activeImport]);

  const handleRevalidate = () => {
    setIsValidating(true);
    setTimeout(() => {
      const res = runDestinationValidation(currentSchema, activeMappingConfig?.mappings || []);
      setIsValidating(false);
      if (res) {
        if (res.isMigrationReady) {
          addToast('Validation complete: Dataset is 100% migration-ready!', 'success');
        } else if (res.summary.blockedCount > 0) {
          addToast(`Validation complete: ${res.summary.blockedCount} blocked records need correction.`, 'warning');
        } else {
          addToast(`Validation complete: ${res.summary.readyCount} ready records.`, 'info');
        }
      }
    }, 200);
  };

  const validationResult = activeValidationResult || activeImport?.validationResult;
  const summary = validationResult?.summary || {
    totalRecords: activeImport?.rows?.length || 0,
    readyCount: 0,
    warningCount: 0,
    blockedCount: 0,
    totalErrors: 0,
    totalWarnings: 0,
    duplicateCount: 0,
  };

  const records = validationResult?.validatedRecords || activeImport?.transformedRows || activeImport?.rows || [];

  // Filtered and searched records
  const filteredRecords = useMemo(() => {
    let result = [...records];

    if (statusFilter !== 'all') {
      if (statusFilter === 'DUPLICATE') {
        result = result.filter(r => r._isDuplicate);
      } else {
        result = result.filter(r => r._validationStatus === statusFilter);
      }
    }

    if (searchTerm.trim()) {
      const q = searchTerm.toLowerCase();
      result = result.filter(r => {
        return Object.entries(r).some(([key, val]) => {
          if (key.startsWith('_')) return false;
          return String(val || '').toLowerCase().includes(q);
        });
      });
    }

    return result;
  }, [records, statusFilter, searchTerm]);

  // Paginated records
  const totalPages = Math.ceil(filteredRecords.length / pageSize) || 1;
  const paginatedRecords = useMemo(() => {
    const start = (currentPage - 1) * pageSize;
    return filteredRecords.slice(start, start + pageSize);
  }, [filteredRecords, currentPage, pageSize]);

  // Open Record Details
  const handleInspectRecord = (record) => {
    setSelectedRecord(record);
    setIsDetailModalOpen(true);
  };

  // Trigger Migration CSV Download
  const handleExecuteExport = () => {
    setIsExporting(true);
    setTimeout(() => {
      const res = downloadMigrationExport(exportOption);
      setIsExporting(false);
      if (res) {
        setIsExportModalOpen(false);
      }
    }, 200);
  };

  if (!activeImport) {
    return (
      <div className="space-y-6">
        <PageHeader
          title="Final Validation & Export"
          subtitle="Validate transformed records against destination CRM schema and export production-ready datasets."
        />
        <div className="bg-white rounded-card border border-border p-12 text-center shadow-card">
          <EmptyState
            icon={ShieldCheck}
            title="No Active Import Dataset"
            description="Upload a CSV file and complete field mapping and data transformations before running final validation."
            actionLabel="Start New Import"
            onAction={() => navigate('/app/import')}
          />
        </div>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      {/* 7-Step Migration Indicator */}
      <MigrationStepIndicator currentStage={PIPELINE_STAGES.VALIDATION} />

      {/* Page Header */}
      <PageHeader
        title="Final Destination Schema Validation"
        subtitle={`Validate transformed records against ${currentSchema?.name || 'Destination CRM'} constraints, required fields, and duplicate policies.`}
        actions={
          <div className="flex items-center gap-2 flex-wrap">
            <button
              onClick={() => navigate('/app/transformations')}
              className="inline-flex items-center gap-1.5 px-3 py-2 text-xs font-medium text-content-primary bg-white border border-border rounded-lg hover:bg-surface-subtle transition-colors"
            >
              <span>← Transformations</span>
            </button>

            <button
              type="button"
              onClick={handleRevalidate}
              disabled={isValidating}
              className="inline-flex items-center gap-1.5 px-3 py-2 text-xs font-medium text-content-secondary hover:text-content-primary bg-white border border-border rounded-lg hover:bg-surface-subtle transition-colors shadow-xs"
            >
              <RefreshCw className={`w-3.5 h-3.5 ${isValidating ? 'animate-spin text-teal' : ''}`} />
              <span>{isValidating ? 'Validating...' : 'Re-run Validation'}</span>
            </button>

            <button
              type="button"
              onClick={downloadValidationReport}
              className="inline-flex items-center gap-1.5 px-3 py-2 text-xs font-medium text-content-secondary hover:text-content-primary bg-white border border-border rounded-lg hover:bg-surface-subtle transition-colors shadow-xs"
            >
              <FileText className="w-3.5 h-3.5 text-content-muted" />
              <span>Download Report</span>
            </button>

            <button
              type="button"
              onClick={() => navigate('/app/export')}
              className="inline-flex items-center gap-1.5 px-4 py-2 text-xs font-semibold text-white bg-teal hover:bg-teal-hover rounded-lg shadow-teal-sm transition-all cursor-pointer"
            >
              <span>Proceed to Review & Export</span>
              <ArrowRight className="w-3.5 h-3.5" />
            </button>
          </div>
        }
      />

      {/* Target Schema & Readiness Status Banner */}
      <div className={`p-4 rounded-xl border flex flex-col md:flex-row md:items-center justify-between gap-4 transition-all ${
        validationResult?.isMigrationReady
          ? 'bg-emerald-500/10 border-emerald-500/30 text-emerald-900'
          : summary.blockedCount > 0
            ? 'bg-rose-50/70 border-rose-200 text-rose-900'
            : 'bg-amber-50/70 border-amber-200 text-amber-900'
      }`}>
        <div className="flex items-start gap-3">
          <div className={`p-2 rounded-lg flex-shrink-0 ${
            validationResult?.isMigrationReady
              ? 'bg-emerald-500 text-white'
              : summary.blockedCount > 0
                ? 'bg-rose-500 text-white'
                : 'bg-amber-500 text-white'
          }`}>
            {validationResult?.isMigrationReady ? (
              <CheckCircle2 className="w-5 h-5" />
            ) : (
              <AlertTriangle className="w-5 h-5" />
            )}
          </div>
          <div>
            <div className="flex items-center gap-2">
              <h4 className="font-semibold text-sm">
                {validationResult?.isMigrationReady
                  ? 'Dataset is 100% Migration-Ready'
                  : summary.blockedCount > 0
                    ? `${summary.blockedCount} Blocked Records Require Correction`
                    : 'Dataset Validated with Non-Blocking Warnings'}
              </h4>
              <span className="text-[10px] font-mono px-2 py-0.5 rounded-full bg-white/70 border border-current font-medium">
                Target: {currentSchema?.name || 'CRM Schema'}
              </span>
            </div>
            <p className="text-xs opacity-90 mt-0.5 leading-relaxed">
              {validationResult?.isMigrationReady
                ? 'All required destination fields, data types, and format constraints passed validation. You can now download the migration-ready CSV.'
                : summary.blockedCount > 0
                  ? 'Blocked records contain missing required fields or type violations. They will be excluded from the default export until corrected.'
                  : 'All blocking errors resolved. Minor warnings detected (e.g. duplicate contact info) but records are ready for export.'}
            </p>
          </div>
        </div>

        {summary.blockedCount > 0 && (
          <button
            type="button"
            onClick={() => navigate('/app/preview')}
            className="inline-flex items-center gap-1.5 px-3.5 py-1.5 text-xs font-semibold text-rose-700 bg-white border border-rose-300 rounded-lg hover:bg-rose-50 transition-colors shadow-xs whitespace-nowrap self-start md:self-auto"
          >
            <Edit2 className="w-3.5 h-3.5" />
            <span>Fix in Data Preview</span>
          </button>
        )}
      </div>

      {/* Schema-Level Issues Alert (if unmapped required fields or collisions exist) */}
      {validationResult?.schemaIssues && validationResult.schemaIssues.length > 0 && (
        <div className="p-3.5 rounded-xl bg-surface-subtle border border-border space-y-2">
          <div className="flex items-center gap-2 text-xs font-semibold text-content-primary">
            <Info className="w-4 h-4 text-teal" />
            <span>Destination Schema Completeness Checklist</span>
          </div>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-2 text-xs">
            {validationResult.schemaIssues.map((iss, i) => (
              <div
                key={i}
                className={`p-2.5 rounded-lg border flex items-start gap-2 ${
                  iss.severity === 'ERROR'
                    ? 'bg-rose-50 border-rose-200 text-rose-800'
                    : 'bg-amber-50 border-amber-200 text-amber-800'
                }`}
              >
                {iss.severity === 'ERROR' ? (
                  <AlertCircle className="w-3.5 h-3.5 text-rose-600 mt-0.5 flex-shrink-0" />
                ) : (
                  <AlertTriangle className="w-3.5 h-3.5 text-amber-600 mt-0.5 flex-shrink-0" />
                )}
                <span className="text-[11px] leading-snug">{iss.message}</span>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* 5 Summary KPI Cards */}
      <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-5 gap-3.5">
        {/* Total Records */}
        <button
          type="button"
          onClick={() => { setStatusFilter('all'); setCurrentPage(1); }}
          className={`p-4 rounded-xl border text-left transition-all ${
            statusFilter === 'all'
              ? 'bg-navy-900 border-navy-900 text-white shadow-md'
              : 'bg-white border-border text-content-primary hover:border-teal/50 shadow-card'
          }`}
        >
          <span className={`text-[10px] uppercase font-semibold tracking-wider ${statusFilter === 'all' ? 'text-teal' : 'text-content-secondary'}`}>
            Total Records
          </span>
          <p className="text-2xl font-bold mt-1">{summary.totalRecords}</p>
          <p className={`text-[11px] mt-0.5 ${statusFilter === 'all' ? 'text-slate-400' : 'text-content-muted'}`}>
            Transformed batch
          </p>
        </button>

        {/* Ready Records */}
        <button
          type="button"
          onClick={() => { setStatusFilter('READY'); setCurrentPage(1); }}
          className={`p-4 rounded-xl border text-left transition-all ${
            statusFilter === 'READY'
              ? 'bg-emerald-950 border-emerald-900 text-white shadow-md'
              : 'bg-white border-border text-content-primary hover:border-emerald-400 shadow-card'
          }`}
        >
          <span className={`text-[10px] uppercase font-semibold tracking-wider ${statusFilter === 'READY' ? 'text-emerald-400' : 'text-emerald-600'}`}>
            Ready to Export
          </span>
          <p className="text-2xl font-bold mt-1 text-emerald-500">{summary.readyCount}</p>
          <p className={`text-[11px] mt-0.5 ${statusFilter === 'READY' ? 'text-emerald-300' : 'text-content-muted'}`}>
            100% compliant
          </p>
        </button>

        {/* Warnings */}
        <button
          type="button"
          onClick={() => { setStatusFilter('WARNING'); setCurrentPage(1); }}
          className={`p-4 rounded-xl border text-left transition-all ${
            statusFilter === 'WARNING'
              ? 'bg-amber-950 border-amber-900 text-white shadow-md'
              : 'bg-white border-border text-content-primary hover:border-amber-400 shadow-card'
          }`}
        >
          <span className={`text-[10px] uppercase font-semibold tracking-wider ${statusFilter === 'WARNING' ? 'text-amber-400' : 'text-amber-600'}`}>
            Warnings
          </span>
          <p className="text-2xl font-bold mt-1 text-amber-500">{summary.warningCount}</p>
          <p className={`text-[11px] mt-0.5 ${statusFilter === 'WARNING' ? 'text-amber-300' : 'text-content-muted'}`}>
            Exportable with alerts
          </p>
        </button>

        {/* Blocked */}
        <button
          type="button"
          onClick={() => { setStatusFilter('BLOCKED'); setCurrentPage(1); }}
          className={`p-4 rounded-xl border text-left transition-all ${
            statusFilter === 'BLOCKED'
              ? 'bg-rose-950 border-rose-900 text-white shadow-md'
              : 'bg-white border-border text-content-primary hover:border-rose-400 shadow-card'
          }`}
        >
          <span className={`text-[10px] uppercase font-semibold tracking-wider ${statusFilter === 'BLOCKED' ? 'text-rose-400' : 'text-rose-600'}`}>
            Blocked Records
          </span>
          <p className="text-2xl font-bold mt-1 text-rose-600">{summary.blockedCount}</p>
          <p className={`text-[11px] mt-0.5 ${statusFilter === 'BLOCKED' ? 'text-rose-300' : 'text-content-muted'}`}>
            Must be resolved
          </p>
        </button>

        {/* Duplicates */}
        <button
          type="button"
          onClick={() => { setStatusFilter('DUPLICATE'); setCurrentPage(1); }}
          className={`p-4 rounded-xl border text-left transition-all col-span-2 sm:col-span-1 ${
            statusFilter === 'DUPLICATE'
              ? 'bg-indigo-950 border-indigo-900 text-white shadow-md'
              : 'bg-white border-border text-content-primary hover:border-indigo-400 shadow-card'
          }`}
        >
          <span className={`text-[10px] uppercase font-semibold tracking-wider ${statusFilter === 'DUPLICATE' ? 'text-indigo-400' : 'text-indigo-600'}`}>
            Duplicates
          </span>
          <p className="text-2xl font-bold mt-1 text-indigo-500">{summary.duplicateCount}</p>
          <p className={`text-[11px] mt-0.5 ${statusFilter === 'DUPLICATE' ? 'text-indigo-300' : 'text-content-muted'}`}>
            Email / phone matches
          </p>
        </button>
      </div>

      {/* Main Review Table Card */}
      <div className="bg-white rounded-card border border-border shadow-card overflow-hidden">
        {/* Table Toolbar */}
        <div className="p-4 border-b border-border flex flex-col sm:flex-row sm:items-center justify-between gap-3 bg-surface-subtle/40">
          {/* Status Filter Tabs */}
          <div className="flex items-center gap-1.5 overflow-x-auto pb-1 sm:pb-0">
            <button
              type="button"
              onClick={() => { setStatusFilter('all'); setCurrentPage(1); }}
              className={`px-3 py-1.5 text-xs font-medium rounded-lg transition-colors whitespace-nowrap ${
                statusFilter === 'all'
                  ? 'bg-navy-900 text-white'
                  : 'text-content-secondary hover:text-content-primary hover:bg-surface-subtle'
              }`}
            >
              All Records ({records.length})
            </button>
            <button
              type="button"
              onClick={() => { setStatusFilter('READY'); setCurrentPage(1); }}
              className={`px-3 py-1.5 text-xs font-medium rounded-lg transition-colors whitespace-nowrap ${
                statusFilter === 'READY'
                  ? 'bg-emerald-600 text-white'
                  : 'text-content-secondary hover:text-content-primary hover:bg-surface-subtle'
              }`}
            >
              Ready ({summary.readyCount})
            </button>
            <button
              type="button"
              onClick={() => { setStatusFilter('WARNING'); setCurrentPage(1); }}
              className={`px-3 py-1.5 text-xs font-medium rounded-lg transition-colors whitespace-nowrap ${
                statusFilter === 'WARNING'
                  ? 'bg-amber-600 text-white'
                  : 'text-content-secondary hover:text-content-primary hover:bg-surface-subtle'
              }`}
            >
              Warnings ({summary.warningCount})
            </button>
            <button
              type="button"
              onClick={() => { setStatusFilter('BLOCKED'); setCurrentPage(1); }}
              className={`px-3 py-1.5 text-xs font-medium rounded-lg transition-colors whitespace-nowrap ${
                statusFilter === 'BLOCKED'
                  ? 'bg-rose-600 text-white'
                  : 'text-content-secondary hover:text-content-primary hover:bg-surface-subtle'
              }`}
            >
              Blocked ({summary.blockedCount})
            </button>
            <button
              type="button"
              onClick={() => { setStatusFilter('DUPLICATE'); setCurrentPage(1); }}
              className={`px-3 py-1.5 text-xs font-medium rounded-lg transition-colors whitespace-nowrap ${
                statusFilter === 'DUPLICATE'
                  ? 'bg-indigo-600 text-white'
                  : 'text-content-secondary hover:text-content-primary hover:bg-surface-subtle'
              }`}
            >
              Duplicates ({summary.duplicateCount})
            </button>
          </div>

          {/* Search Input */}
          <div className="relative w-full sm:w-64">
            <Search className="w-3.5 h-3.5 absolute left-3 top-1/2 -translate-y-1/2 text-content-muted" />
            <input
              type="text"
              value={searchTerm}
              onChange={(e) => { setSearchTerm(e.target.value); setCurrentPage(1); }}
              placeholder="Search record values..."
              className="w-full pl-8 pr-3 py-1.5 text-xs bg-white border border-border rounded-lg text-content-primary placeholder-content-muted focus:outline-none focus:border-teal"
            />
            {searchTerm && (
              <button
                type="button"
                onClick={() => setSearchTerm('')}
                className="absolute right-2.5 top-1/2 -translate-y-1/2 text-content-muted hover:text-content-primary"
              >
                <X className="w-3 h-3" />
              </button>
            )}
          </div>
        </div>

        {/* Record Table */}
        {filteredRecords.length === 0 ? (
          <div className="p-12 text-center">
            <EmptyState
              icon={Filter}
              title="No records match current filter"
              description={`No records found matching status "${statusFilter}" and search query "${searchTerm}".`}
              actionLabel="Reset Filters"
              onAction={() => { setStatusFilter('all'); setSearchTerm(''); }}
            />
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead className="bg-surface-subtle text-content-secondary uppercase text-[10px] tracking-wider border-b border-border font-semibold">
                <tr>
                  <th className="py-3 px-4 w-12 text-center">#</th>
                  <th className="py-3 px-4">Status</th>
                  <th className="py-3 px-4">Key Destination Values</th>
                  <th className="py-3 px-4 text-center">Issues</th>
                  <th className="py-3 px-4 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-border/60">
                {paginatedRecords.map((record) => {
                  const status = record._validationStatus || 'READY';
                  const issues = record._validationIssues || [];
                  const errors = issues.filter(i => i.severity === 'ERROR');
                  const warnings = issues.filter(i => i.severity === 'WARNING');

                  // Extract key fields to preview
                  const previewFields = currentSchema?.fields?.slice(0, 4) || [];

                  return (
                    <tr
                      key={record._rowNumber || record.id}
                      onClick={() => handleInspectRecord(record)}
                      className="hover:bg-surface-subtle/70 transition-colors cursor-pointer group"
                    >
                      <td className="py-3 px-4 text-center font-mono text-content-muted text-[11px]">
                        {record._rowNumber}
                      </td>

                      <td className="py-3 px-4">
                        <span className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-md text-[11px] font-semibold tracking-wide uppercase ${
                          status === 'READY'
                            ? 'bg-emerald-50 text-emerald-700 border border-emerald-200'
                            : status === 'WARNING'
                              ? 'bg-amber-50 text-amber-700 border border-amber-200'
                              : 'bg-rose-50 text-rose-700 border border-rose-200'
                        }`}>
                          {status === 'READY' ? (
                            <Check className="w-3 h-3 text-emerald-600" />
                          ) : status === 'WARNING' ? (
                            <AlertTriangle className="w-3 h-3 text-amber-600" />
                          ) : (
                            <AlertCircle className="w-3 h-3 text-rose-600" />
                          )}
                          <span>{status}</span>
                        </span>
                      </td>

                      <td className="py-3 px-4">
                        <div className="grid grid-cols-2 md:grid-cols-4 gap-2 text-xs">
                          {previewFields.map(f => {
                            const val = record[f.name] ?? record._transformed?.[f.name] ?? f.defaultValue ?? '—';
                            const hasError = errors.some(e => e.field === f.name);
                            return (
                              <div key={f.name} className="truncate">
                                <span className="text-[10px] text-content-muted block truncate font-medium">
                                  {f.label || f.name}
                                </span>
                                <span className={`font-mono text-xs truncate block ${
                                  hasError ? 'text-rose-600 font-semibold' : 'text-content-primary'
                                }`}>
                                  {String(val || '—')}
                                </span>
                              </div>
                            );
                          })}
                        </div>
                      </td>

                      <td className="py-3 px-4 text-center">
                        <div className="flex items-center justify-center gap-1.5">
                          {errors.length > 0 && (
                            <span className="px-2 py-0.5 rounded text-[10px] font-bold bg-rose-100 text-rose-700">
                              {errors.length} err
                            </span>
                          )}
                          {warnings.length > 0 && (
                            <span className="px-2 py-0.5 rounded text-[10px] font-bold bg-amber-100 text-amber-800">
                              {warnings.length} warn
                            </span>
                          )}
                          {errors.length === 0 && warnings.length === 0 && (
                            <span className="text-content-muted text-[11px]">—</span>
                          )}
                        </div>
                      </td>

                      <td className="py-3 px-4 text-right">
                        <div className="flex items-center justify-end gap-1.5" onClick={(e) => e.stopPropagation()}>
                          <button
                            type="button"
                            onClick={() => handleInspectRecord(record)}
                            className="p-1.5 rounded-lg text-content-secondary hover:text-teal hover:bg-teal-50 transition-colors"
                            title="Inspect Record Details"
                          >
                            <Eye className="w-4 h-4" />
                          </button>
                          <button
                            type="button"
                            onClick={() => navigate('/app/preview')}
                            className="p-1.5 rounded-lg text-content-secondary hover:text-content-primary hover:bg-surface-subtle transition-colors"
                            title="Edit Record in Data Preview"
                          >
                            <Edit2 className="w-3.5 h-3.5" />
                          </button>
                        </div>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}

        {/* Pagination */}
        {filteredRecords.length > 0 && (
          <div className="border-t border-border">
            <Pagination
              currentPage={currentPage}
              totalPages={totalPages}
              totalItems={filteredRecords.length}
              pageSize={pageSize}
              onPageChange={setCurrentPage}
              onPageSizeChange={(newSize) => {
                setPageSize(newSize);
                setCurrentPage(1);
              }}
            />
          </div>
        )}
      </div>

      {/* Record Inspection Modal */}
      {selectedRecord && (
        <Modal
          isOpen={isDetailModalOpen}
          onClose={() => setIsDetailModalOpen(false)}
          title={`Record #${selectedRecord._rowNumber} Details`}
          subtitle={`Validation Status: ${selectedRecord._validationStatus || 'READY'}`}
        >
          <div className="space-y-5 text-xs max-h-[70vh] overflow-y-auto pr-1">
            {/* Active Issues Box */}
            {selectedRecord._validationIssues && selectedRecord._validationIssues.length > 0 ? (
              <div className="p-3.5 rounded-xl bg-surface-subtle border border-border space-y-2">
                <span className="text-[10px] font-semibold uppercase tracking-wider text-content-muted">
                  Validation Issues ({selectedRecord._validationIssues.length})
                </span>
                <div className="space-y-1.5">
                  {selectedRecord._validationIssues.map((iss, i) => (
                    <div
                      key={i}
                      className={`p-2.5 rounded-lg border flex items-start gap-2.5 ${
                        iss.severity === 'ERROR'
                          ? 'bg-rose-50 border-rose-200 text-rose-900'
                          : 'bg-amber-50 border-amber-200 text-amber-900'
                      }`}
                    >
                      {iss.severity === 'ERROR' ? (
                        <AlertCircle className="w-4 h-4 text-rose-600 mt-0.5 flex-shrink-0" />
                      ) : (
                        <AlertTriangle className="w-4 h-4 text-amber-600 mt-0.5 flex-shrink-0" />
                      )}
                      <div>
                        <div className="flex items-center gap-2">
                          <span className="font-semibold text-xs font-mono">{iss.field || 'General'}</span>
                          <span className="text-[10px] font-mono opacity-75">[{iss.issueType}]</span>
                        </div>
                        <p className="text-xs mt-0.5 leading-relaxed">{iss.message}</p>
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            ) : (
              <div className="p-3.5 rounded-xl bg-emerald-50 border border-emerald-200 text-emerald-800 flex items-center gap-2">
                <CheckCircle2 className="w-4 h-4 text-emerald-600 flex-shrink-0" />
                <span>No validation issues detected on this record. 100% compliant with destination schema.</span>
              </div>
            )}

            {/* Mapped Destination Fields Table */}
            <div>
              <span className="text-[10px] font-semibold uppercase tracking-wider text-content-muted block mb-2">
                Destination CRM Fields & Transformed Values
              </span>
              <div className="border border-border rounded-xl overflow-hidden">
                <table className="w-full text-left text-xs">
                  <thead className="bg-surface-subtle text-content-secondary uppercase text-[10px] border-b border-border">
                    <tr>
                      <th className="py-2.5 px-3">Destination Field</th>
                      <th className="py-2.5 px-3">Type</th>
                      <th className="py-2.5 px-3">Transformed Value</th>
                      <th className="py-2.5 px-3 text-right">Required</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-border/60">
                    {currentSchema?.fields?.map(f => {
                      const val = selectedRecord[f.name] ?? selectedRecord._transformed?.[f.name] ?? f.defaultValue ?? '';
                      const hasErr = (selectedRecord._validationIssues || []).some(
                        i => i.field === f.name && i.severity === 'ERROR'
                      );
                      return (
                        <tr key={f.name} className={hasErr ? 'bg-rose-50/50' : ''}>
                          <td className="py-2 px-3 font-semibold text-content-primary">
                            {f.label || f.name}
                            <span className="text-[10px] text-content-muted block font-mono">{f.name}</span>
                          </td>
                          <td className="py-2 px-3 text-content-secondary font-mono text-[11px]">
                            {f.dataType}
                          </td>
                          {editingFieldName === f.name ? (
                            <td className="p-1 border border-teal bg-teal-50/50">
                              <div className="flex items-center gap-1">
                                <input
                                  ref={fieldInputRef}
                                  type="text"
                                  value={fieldEditValue}
                                  onChange={(e) => setFieldEditValue(e.target.value)}
                                  onKeyDown={handleFieldKeyDown}
                                  className="w-full px-2 py-1 bg-white border border-teal rounded text-xs text-content-primary focus:outline-none shadow-xs font-mono font-medium"
                                  placeholder="Enter corrected value..."
                                />
                                <button
                                  type="button"
                                  onMouseDown={(e) => e.stopPropagation()}
                                  onClick={(e) => {
                                    e.stopPropagation();
                                    saveEditingField();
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
                                    cancelEditingField();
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
                              onClick={() => startEditingField(f.name, val)}
                              className={`py-2 px-3 font-mono text-xs cursor-pointer group hover:ring-1 hover:ring-teal/60 transition-all ${
                                hasErr ? 'text-rose-600 font-semibold' : 'text-content-primary'
                              }`}
                              title="Click to edit and correct this value"
                            >
                              <div className="flex items-center justify-between gap-1.5">
                                <span>{val !== '' ? String(val) : <span className="text-content-muted italic">empty</span>}</span>
                                <Edit2 className="w-2.5 h-2.5 text-content-muted opacity-0 group-hover:opacity-100 group-hover:text-teal transition-opacity flex-shrink-0" />
                              </div>
                            </td>
                          )}
                          <td className="py-2 px-3 text-right">
                            {f.isRequired ? (
                              <span className="text-[10px] font-bold text-rose-600 uppercase">Yes</span>
                            ) : (
                              <span className="text-[10px] text-content-muted">Optional</span>
                            )}
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>
            </div>

            {/* Actions */}
            <div className="pt-3 flex items-center justify-end gap-3 border-t border-border">
              <button
                type="button"
                onClick={() => setIsDetailModalOpen(false)}
                className="px-4 py-2 text-xs font-medium text-content-secondary hover:text-content-primary bg-white border border-border rounded-lg hover:bg-surface-subtle transition-colors"
              >
                Close
              </button>
              <button
                type="button"
                onClick={() => {
                  setIsDetailModalOpen(false);
                  navigate('/app/preview');
                }}
                className="inline-flex items-center gap-1.5 px-4 py-2 text-xs font-semibold text-white bg-teal hover:bg-teal-hover rounded-lg shadow-teal-sm transition-all"
              >
                <Edit2 className="w-3.5 h-3.5" />
                <span>Edit in Data Preview</span>
              </button>
            </div>
          </div>
        </Modal>
      )}

      {/* Migration-Ready Export Configuration Modal */}
      <Modal
        isOpen={isExportModalOpen}
        onClose={() => setIsExportModalOpen(false)}
        title="Export Migration-Ready CSV"
        subtitle={`Generate RFC 4180 CSV mapped to ${currentSchema?.name || 'CRM Target'}`}
      >
        <div className="space-y-4 text-xs">
          <p className="text-content-secondary leading-relaxed">
            Choose which records to include in the exported CSV. The generated file will use confirmed destination field names as headers and protect against spreadsheet formula injection.
          </p>

          <div className="space-y-2.5">
            {/* Option 1: Ready + Warnings (Recommended) */}
            <label
              className={`p-3.5 rounded-xl border flex items-start gap-3 cursor-pointer transition-all ${
                exportOption === EXPORT_OPTIONS.READY_AND_WARNING
                  ? 'border-teal bg-teal-50/30'
                  : 'border-border hover:border-teal/40 bg-white'
              }`}
            >
              <input
                type="radio"
                name="exportOption"
                checked={exportOption === EXPORT_OPTIONS.READY_AND_WARNING}
                onChange={() => setExportOption(EXPORT_OPTIONS.READY_AND_WARNING)}
                className="mt-1 text-teal focus:ring-teal"
              />
              <div className="space-y-0.5">
                <div className="flex items-center gap-2">
                  <span className="font-semibold text-sm text-content-primary">
                    Export Ready Records (Recommended)
                  </span>
                  <span className="text-[10px] font-bold px-2 py-0.2 rounded bg-emerald-100 text-emerald-800">
                    {summary.readyCount + summary.warningCount} Records
                  </span>
                </div>
                <p className="text-xs text-content-secondary leading-relaxed">
                  Includes all READY and WARNING records. Strictly excludes {summary.blockedCount} BLOCKED records to protect CRM data integrity.
                </p>
              </div>
            </label>

            {/* Option 2: Ready Only */}
            <label
              className={`p-3.5 rounded-xl border flex items-start gap-3 cursor-pointer transition-all ${
                exportOption === EXPORT_OPTIONS.READY_ONLY
                  ? 'border-teal bg-teal-50/30'
                  : 'border-border hover:border-teal/40 bg-white'
              }`}
            >
              <input
                type="radio"
                name="exportOption"
                checked={exportOption === EXPORT_OPTIONS.READY_ONLY}
                onChange={() => setExportOption(EXPORT_OPTIONS.READY_ONLY)}
                className="mt-1 text-teal focus:ring-teal"
              />
              <div className="space-y-0.5">
                <div className="flex items-center gap-2">
                  <span className="font-semibold text-sm text-content-primary">
                    Export Ready Only (Strict Mode)
                  </span>
                  <span className="text-[10px] font-bold px-2 py-0.2 rounded bg-blue-100 text-blue-800">
                    {summary.readyCount} Records
                  </span>
                </div>
                <p className="text-xs text-content-secondary leading-relaxed">
                  Includes only 100% compliant records with zero errors and zero warnings.
                </p>
              </div>
            </label>

            {/* Option 3: All Records (Audit Only) */}
            <label
              className={`p-3.5 rounded-xl border flex items-start gap-3 cursor-pointer transition-all ${
                exportOption === EXPORT_OPTIONS.ALL_RECORDS
                  ? 'border-amber-400 bg-amber-50/30'
                  : 'border-border hover:border-amber-300 bg-white'
              }`}
            >
              <input
                type="radio"
                name="exportOption"
                checked={exportOption === EXPORT_OPTIONS.ALL_RECORDS}
                onChange={() => setExportOption(EXPORT_OPTIONS.ALL_RECORDS)}
                className="mt-1 text-amber-600 focus:ring-amber-500"
              />
              <div className="space-y-0.5">
                <div className="flex items-center gap-2">
                  <span className="font-semibold text-sm text-content-primary">
                    Export All Records (Audit Review Only)
                  </span>
                  <span className="text-[10px] font-bold px-2 py-0.2 rounded bg-amber-100 text-amber-800">
                    {summary.totalRecords} Records
                  </span>
                </div>
                <p className="text-xs text-content-secondary leading-relaxed">
                  Includes all records with an extra <code className="bg-surface-subtle px-1 py-0.5 rounded">_MigrationStatus</code> column. Not recommended for direct CRM ingest.
                </p>
              </div>
            </label>
          </div>

          <div className="p-3 bg-surface-subtle rounded-xl border border-border text-[11px] text-content-secondary space-y-1">
            <div className="flex items-center gap-1.5 font-semibold text-content-primary">
              <ShieldCheck className="w-3.5 h-3.5 text-teal" />
              <span>Security & Export Safeguards</span>
            </div>
            <p>
              Values starting with <code className="font-mono text-content-primary">=</code>, <code className="font-mono text-content-primary">+</code>, <code className="font-mono text-content-primary">-</code>, or <code className="font-mono text-content-primary">@</code> are sanitized against spreadsheet formula execution. The original source file remains untouched.
            </p>
          </div>

          <div className="pt-3 flex items-center justify-end gap-3 border-t border-border">
            <button
              type="button"
              onClick={() => setIsExportModalOpen(false)}
              className="px-4 py-2 text-xs font-medium text-content-secondary hover:text-content-primary bg-white border border-border rounded-lg hover:bg-surface-subtle transition-colors"
            >
              Cancel
            </button>
            <button
              type="button"
              onClick={handleExecuteExport}
              disabled={isExporting}
              className="inline-flex items-center gap-1.5 px-4 py-2 text-xs font-semibold text-white bg-teal hover:bg-teal-hover rounded-lg shadow-teal-sm transition-all"
            >
              <Download className="w-3.5 h-3.5" />
              <span>{isExporting ? 'Generating CSV...' : 'Download CSV Now'}</span>
            </button>
          </div>
        </div>
      </Modal>
    </div>
  );
}
