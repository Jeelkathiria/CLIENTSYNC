import React, { useState, useMemo } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  Download,
  ShieldCheck,
  AlertTriangle,
  AlertCircle,
  CheckCircle2,
  FileSpreadsheet,
  FileText,
  ArrowRight,
  ArrowLeft,
  RotateCcw,
  Sparkles,
  Cloud,
  Layers,
  Lock,
  Unlock,
  ExternalLink,
  Table as TableIcon,
  Check,
  Copy,
  Info
} from 'lucide-react';
import PageHeader from '../../src/components/common/PageHeader';
import EmptyState from '../../src/components/common/EmptyState';
import MigrationStepIndicator from '../../src/components/common/MigrationStepIndicator';
import { useApp } from '../../src/context/AppContext';
import { PIPELINE_STAGES, STAGE_STATUS } from '../../src/utils/pipelineLifecycle';
import { EXPORT_OPTIONS, generateMigrationCSV } from '../../src/utils/exportEngine';

export default function ExportReview() {
  const navigate = useNavigate();
  const {
    activeImport,
    schemas,
    activeMappingConfig,
    activeValidationResult,
    downloadMigrationExport,
    downloadValidationReport,
    checkCanExport,
    addToast,
  } = useApp();

  const [exportOption, setExportOption] = useState(EXPORT_OPTIONS.READY_AND_WARNING);
  const [isExporting, setIsExporting] = useState(false);
  const [copiedPreview, setCopiedPreview] = useState(false);

  // Retrieve active destination schema
  const activeSchema = useMemo(() => {
    if (!schemas || schemas.length === 0) return null;
    const found = schemas.find(s => s.id === activeMappingConfig?.destinationSchemaId);
    return found || activeImport?.selectedDestinationSchema || schemas[0];
  }, [schemas, activeMappingConfig, activeImport]);

  // Authorization check
  const authStatus = useMemo(() => {
    return checkCanExport ? checkCanExport() : { canExport: true };
  }, [activeImport, activeValidationResult, checkCanExport]);

  // Records to export
  const records = useMemo(() => {
    return activeValidationResult?.validatedRecords || activeImport?.transformedRows || activeImport?.rows || [];
  }, [activeValidationResult, activeImport]);

  // Summary counts
  const summary = useMemo(() => {
    if (activeValidationResult?.summary) {
      return activeValidationResult.summary;
    }
    const total = records.length;
    const ready = records.filter(r => r._validationStatus === 'READY' || (!r._errorCount && !r._warningCount)).length;
    const warning = records.filter(r => r._validationStatus === 'WARNING' || (!r._errorCount && r._warningCount > 0)).length;
    const blocked = records.filter(r => r._validationStatus === 'BLOCKED' || (r._errorCount > 0)).length;
    const duplicate = records.filter(r => r._isDuplicate).length;
    return {
      totalRecords: total,
      readyCount: ready,
      warningCount: warning,
      blockedCount: blocked,
      duplicateCount: duplicate,
      overallStatus: blocked > 0 ? 'BLOCKED' : warning > 0 ? 'WARNING' : 'READY',
    };
  }, [activeValidationResult, records]);

  // Calculate count for selected export option
  const selectedExportCount = useMemo(() => {
    if (exportOption === EXPORT_OPTIONS.READY_ONLY) {
      return summary.readyCount;
    }
    if (exportOption === EXPORT_OPTIONS.READY_AND_WARNING) {
      return summary.readyCount + summary.warningCount;
    }
    return summary.totalRecords;
  }, [exportOption, summary]);

  // Live preview rows (top 5 formatted for destination CRM)
  const previewRows = useMemo(() => {
    if (!activeSchema || !records || records.length === 0) return [];
    const fields = activeSchema.fields || [];
    const filteredRecords = records.filter(r => {
      const status = r._validationStatus || (r._errorCount > 0 ? 'BLOCKED' : r._warningCount > 0 ? 'WARNING' : 'READY');
      if (exportOption === EXPORT_OPTIONS.READY_ONLY) return status === 'READY';
      if (exportOption === EXPORT_OPTIONS.READY_AND_WARNING) return status === 'READY' || status === 'WARNING';
      return true;
    }).slice(0, 5);

    return filteredRecords.map(r => {
      const rowObj = {};
      fields.forEach(f => {
        const headerKey = f.apiName || f.name;
        const val = r._transformed?.[f.name] ?? r[f.name] ?? r._transformed?.[f.apiName] ?? r[f.apiName] ?? f.defaultValue ?? '';
        rowObj[headerKey] = val;
      });
      return {
        rowNumber: r._rowNumber || r.id,
        status: r._validationStatus || 'READY',
        data: rowObj,
      };
    });
  }, [records, activeSchema, exportOption]);

  const handleExportCSV = async () => {
    setIsExporting(true);
    try {
      const res = downloadMigrationExport(exportOption);
      if (res) {
        addToast(`Successfully exported ${res.exportedCount} records!`, 'success');
      }
    } catch (e) {
      addToast(`Export failed: ${e.message}`, 'error');
    } finally {
      setIsExporting(false);
    }
  };

  const handleCopyPreview = () => {
    if (previewRows.length === 0 || !activeSchema) return;
    const headers = activeSchema.fields.map(f => f.apiName || f.name).join('\t');
    const body = previewRows.map(r => activeSchema.fields.map(f => r.data[f.apiName || f.name] || '').join('\t')).join('\n');
    navigator.clipboard.writeText(`${headers}\n${body}`);
    setCopiedPreview(true);
    setTimeout(() => setCopiedPreview(false), 2000);
    addToast('Preview data copied to clipboard', 'info');
  };

  if (!activeImport || !activeImport.rows || activeImport.rows.length === 0) {
    return (
      <div className="space-y-6">
        <PageHeader
          title="Migration Review & Export"
          subtitle="Generate clean, schema-aligned CSV exports ready for direct CRM import."
        />
        <div className="bg-white rounded-card border border-border p-8 shadow-card">
          <EmptyState
            icon={FileSpreadsheet}
            title="No Active Dataset to Export"
            description="Upload a CSV file and run schema mapping, transformations, and destination validation to generate a migration-ready export."
            actionText="Start New Import"
            onAction={() => navigate('/app/import')}
          />
        </div>
      </div>
    );
  }

  const isValidationOutdated = activeImport.stageStatuses?.[PIPELINE_STAGES.VALIDATION] === STAGE_STATUS.OUTDATED;
  const isValidationNeeded = !activeValidationResult || isValidationOutdated;

  return (
    <div className="space-y-6">
      {/* 7-Step Migration Indicator */}
      <MigrationStepIndicator currentStage={PIPELINE_STAGES.EXPORT} />

      {/* Page Header */}
      <PageHeader
        title="Migration Review & Destination-Compatible Export"
        subtitle={`Generate verified, schema-aligned CSV exports for "${activeSchema?.name || 'CRM Destination'}" with RFC 4180 escaping.`}
        actions={
          <div className="flex items-center gap-2 flex-wrap">
            <button
              onClick={() => navigate('/app/validation')}
              className="inline-flex items-center gap-1.5 px-3 py-2 text-xs font-medium text-content-primary bg-white border border-border rounded-lg hover:bg-surface-subtle transition-colors"
            >
              <ArrowLeft className="w-3.5 h-3.5" />
              <span>Back to Validation</span>
            </button>

            <button
              onClick={downloadValidationReport}
              className="inline-flex items-center gap-1.5 px-3 py-2 text-xs font-medium text-content-primary bg-white border border-border rounded-lg hover:bg-surface-subtle transition-colors shadow-xs"
              title="Download detailed CSV audit log of all validated records, errors, and warnings"
            >
              <FileText className="w-3.5 h-3.5 text-content-secondary" />
              <span>Validation Audit Report</span>
            </button>

            <button
              onClick={handleExportCSV}
              disabled={isExporting || isValidationOutdated}
              className="inline-flex items-center gap-1.5 px-4 py-2 text-xs font-semibold text-white bg-teal hover:bg-teal-hover rounded-lg shadow-teal-sm transition-all disabled:opacity-50 cursor-pointer"
            >
              <Download className="w-3.5 h-3.5" />
              <span>{isExporting ? 'Generating...' : `Export ${selectedExportCount} Migration Records`}</span>
            </button>
          </div>
        }
      />

      {/* Stale Validation Warning Banner */}
      {isValidationOutdated && (
        <div className="p-4 bg-amber-50 border border-amber-300 rounded-xl flex items-center justify-between gap-4 shadow-xs">
          <div className="flex items-center gap-3">
            <div className="w-9 h-9 rounded-lg bg-amber-100 text-amber-700 flex items-center justify-center flex-shrink-0">
              <AlertTriangle className="w-5 h-5" />
            </div>
            <div>
              <h4 className="text-xs font-bold text-amber-900">Validation is Outdated</h4>
              <p className="text-xs text-amber-800">
                {activeImport.outdatedReasons?.[PIPELINE_STAGES.VALIDATION] || 'Upstream mappings or transformations were modified.'} Please re-run validation before exporting.
              </p>
            </div>
          </div>
          <button
            onClick={() => navigate('/app/validation')}
            className="px-3.5 py-1.5 text-xs font-semibold text-white bg-amber-600 hover:bg-amber-700 rounded-lg shadow-xs flex-shrink-0"
          >
            Re-run Validation Now
          </button>
        </div>
      )}

      {/* Summary KPI Cards */}
      <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-3">
        <div className="p-3.5 bg-white rounded-card border border-border shadow-xs">
          <span className="text-[10px] uppercase font-semibold text-content-muted">Total Records</span>
          <p className="text-xl font-bold text-content-primary mt-1 font-mono">
            {summary.totalRecords.toLocaleString()}
          </p>
          <span className="text-[10px] text-content-secondary">Source dataset rows</span>
        </div>

        <div className="p-3.5 bg-white rounded-card border border-emerald-200 bg-emerald-50/20 shadow-xs">
          <span className="text-[10px] uppercase font-semibold text-emerald-700">Ready for Import</span>
          <p className="text-xl font-bold text-emerald-700 mt-1 font-mono">
            {summary.readyCount.toLocaleString()}
          </p>
          <span className="text-[10px] text-emerald-600">Zero errors or warnings</span>
        </div>

        <div className="p-3.5 bg-white rounded-card border border-amber-200 bg-amber-50/20 shadow-xs">
          <span className="text-[10px] uppercase font-semibold text-amber-700">Warnings (Safe)</span>
          <p className="text-xl font-bold text-amber-700 mt-1 font-mono">
            {summary.warningCount.toLocaleString()}
          </p>
          <span className="text-[10px] text-amber-600">Non-blocking formatting notes</span>
        </div>

        <div className="p-3.5 bg-white rounded-card border border-rose-200 bg-rose-50/20 shadow-xs">
          <span className="text-[10px] uppercase font-semibold text-rose-700">Blocked (Errors)</span>
          <p className="text-xl font-bold text-rose-700 mt-1 font-mono">
            {summary.blockedCount.toLocaleString()}
          </p>
          <span className="text-[10px] text-rose-600">Excluded from safe export</span>
        </div>

        <div className="p-3.5 bg-white rounded-card border border-border shadow-xs">
          <span className="text-[10px] uppercase font-semibold text-content-muted">Duplicates</span>
          <p className="text-xl font-bold text-content-primary mt-1 font-mono">
            {summary.duplicateCount.toLocaleString()}
          </p>
          <span className="text-[10px] text-content-secondary">Duplicate emails/phones</span>
        </div>

        <div className="p-3.5 bg-white rounded-card border border-border shadow-xs">
          <span className="text-[10px] uppercase font-semibold text-content-muted">Destination Fields</span>
          <p className="text-xl font-bold text-teal mt-1 font-mono">
            {activeSchema?.fields?.length || 0}
          </p>
          <span className="text-[10px] text-content-secondary">{activeSchema?.name?.split(':')[1] || 'Target Object'}</span>
        </div>
      </div>

      {/* Main Export Grid: Left Export Configuration + Right Target CRM Details */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* LEFT 2 COLUMNS: Export Configuration & Rule Options */}
        <div className="lg:col-span-2 space-y-4">
          <div className="bg-white rounded-card border border-border p-5 shadow-card space-y-4">
            <div>
              <h3 className="font-bold text-content-primary text-sm">Select Migration Export Mode</h3>
              <p className="text-xs text-content-secondary mt-0.5">
                Choose which validated records to include in the migration-ready CSV file.
              </p>
            </div>

            <div className="space-y-2.5">
              {/* Option 1: READY_AND_WARNING (Default / Recommended) */}
              <label
                onClick={() => setExportOption(EXPORT_OPTIONS.READY_AND_WARNING)}
                className={`flex items-start gap-3 p-3.5 rounded-xl border cursor-pointer transition-all ${
                  exportOption === EXPORT_OPTIONS.READY_AND_WARNING
                    ? 'border-teal bg-teal/5 ring-1 ring-teal/30'
                    : 'border-border hover:bg-surface-subtle'
                }`}
              >
                <input
                  type="radio"
                  name="exportOption"
                  checked={exportOption === EXPORT_OPTIONS.READY_AND_WARNING}
                  onChange={() => setExportOption(EXPORT_OPTIONS.READY_AND_WARNING)}
                  className="mt-0.5 text-teal focus:ring-teal"
                />
                <div className="min-w-0 flex-1">
                  <div className="flex items-center gap-2">
                    <span className="font-semibold text-xs text-content-primary">
                      Ready & Warning Records (Recommended)
                    </span>
                    <span className="text-[10px] font-semibold px-2 py-0.2 rounded-full bg-teal/10 text-teal border border-teal/20">
                      Standard
                    </span>
                  </div>
                  <p className="text-xs text-content-secondary mt-1">
                    Exports {summary.readyCount + summary.warningCount} valid records ({summary.readyCount} ready + {summary.warningCount} with non-blocking warnings). Blocked records ({summary.blockedCount}) are excluded to protect CRM integrity.
                  </p>
                </div>
                <div className="text-right flex-shrink-0">
                  <span className="font-mono font-bold text-sm text-teal">
                    {(summary.readyCount + summary.warningCount).toLocaleString()}
                  </span>
                  <span className="text-[10px] text-content-muted block">records</span>
                </div>
              </label>

              {/* Option 2: READY_ONLY */}
              <label
                onClick={() => setExportOption(EXPORT_OPTIONS.READY_ONLY)}
                className={`flex items-start gap-3 p-3.5 rounded-xl border cursor-pointer transition-all ${
                  exportOption === EXPORT_OPTIONS.READY_ONLY
                    ? 'border-teal bg-teal/5 ring-1 ring-teal/30'
                    : 'border-border hover:bg-surface-subtle'
                }`}
              >
                <input
                  type="radio"
                  name="exportOption"
                  checked={exportOption === EXPORT_OPTIONS.READY_ONLY}
                  onChange={() => setExportOption(EXPORT_OPTIONS.READY_ONLY)}
                  className="mt-0.5 text-teal focus:ring-teal"
                />
                <div className="min-w-0 flex-1">
                  <div className="flex items-center gap-2">
                    <span className="font-semibold text-xs text-content-primary">
                      Ready Only (Strict Zero-Warning Policy)
                    </span>
                  </div>
                  <p className="text-xs text-content-secondary mt-1">
                    Exports only the {summary.readyCount} records that passed every constraint without any warnings or soft format alerts.
                  </p>
                </div>
                <div className="text-right flex-shrink-0">
                  <span className="font-mono font-bold text-sm text-content-primary">
                    {summary.readyCount.toLocaleString()}
                  </span>
                  <span className="text-[10px] text-content-muted block">records</span>
                </div>
              </label>

              {/* Option 3: ALL_RECORDS */}
              <label
                onClick={() => setExportOption(EXPORT_OPTIONS.ALL_RECORDS)}
                className={`flex items-start gap-3 p-3.5 rounded-xl border cursor-pointer transition-all ${
                  exportOption === EXPORT_OPTIONS.ALL_RECORDS
                    ? 'border-teal bg-teal/5 ring-1 ring-teal/30'
                    : 'border-border hover:bg-surface-subtle'
                }`}
              >
                <input
                  type="radio"
                  name="exportOption"
                  checked={exportOption === EXPORT_OPTIONS.ALL_RECORDS}
                  onChange={() => setExportOption(EXPORT_OPTIONS.ALL_RECORDS)}
                  className="mt-0.5 text-teal focus:ring-teal"
                />
                <div className="min-w-0 flex-1">
                  <div className="flex items-center gap-2">
                    <span className="font-semibold text-xs text-content-primary">
                      All Records (Diagnostic / Full Dataset)
                    </span>
                    <span className="text-[10px] font-semibold px-2 py-0.2 rounded-full bg-rose-50 text-rose-700 border border-rose-200">
                      Diagnostic
                    </span>
                  </div>
                  <p className="text-xs text-content-secondary mt-1">
                    Exports all {summary.totalRecords} records including blocked errors. Useful for debugging rejected records outside ClientSync.
                  </p>
                </div>
                <div className="text-right flex-shrink-0">
                  <span className="font-mono font-bold text-sm text-content-primary">
                    {summary.totalRecords.toLocaleString()}
                  </span>
                  <span className="text-[10px] text-content-muted block">records</span>
                </div>
              </label>
            </div>

            {/* Technical Safeguards Callout */}
            <div className="p-3 bg-surface-subtle border border-border rounded-xl text-xs space-y-1.5 text-content-secondary">
              <span className="font-semibold text-content-primary block flex items-center gap-1.5">
                <ShieldCheck className="w-4 h-4 text-teal" />
                <span>Enterprise Migration Standards Applied</span>
              </span>
              <ul className="list-disc list-inside space-y-1 text-[11px] text-content-secondary">
                <li>Column headers use official destination CRM API names (e.g. <code className="font-mono text-teal">LastName</code>, <code className="font-mono text-teal">Customer_Tier__c</code>).</li>
                <li>RFC 4180 quotation escaping for embedded commas, line breaks, and quotes.</li>
                <li>Formula injection protection: Prepends safe quotes to values starting with <code className="font-mono text-content-primary">=, +, -, @</code>.</li>
                <li>Original uploaded file preserved unmodified for auditable rollbacks.</li>
              </ul>
            </div>
          </div>
        </div>

        {/* RIGHT 1 COLUMN: Destination Schema & Target Details */}
        <div className="space-y-4">
          <div className="bg-white rounded-card border border-border p-5 shadow-card space-y-4">
            <span className="text-[10px] uppercase font-semibold text-content-muted block">
              Destination Target
            </span>

            <div className="flex items-start gap-3">
              <div className="w-10 h-10 rounded-xl bg-blue-50 border border-blue-200 text-blue-600 flex items-center justify-center flex-shrink-0">
                <Cloud className="w-5 h-5" />
              </div>
              <div className="min-w-0">
                <h4 className="font-bold text-sm text-content-primary truncate">
                  {activeSchema?.name || 'Salesforce Contact'}
                </h4>
                <p className="text-xs text-content-secondary">
                  {activeSchema?.provider ? activeSchema.provider.toUpperCase() : 'SALESFORCE'}
                </p>
                {activeSchema?.objectApiName && (
                  <span className="text-[10px] font-mono text-blue-700 bg-blue-50 px-1.5 py-0.5 rounded border border-blue-200 mt-1 inline-block">
                    Object: {activeSchema.objectApiName}
                  </span>
                )}
              </div>
            </div>

            <div className="h-px bg-border" />

            <div className="space-y-2 text-xs">
              <div className="flex justify-between py-1 border-b border-border-subtle">
                <span className="text-content-secondary">Source File:</span>
                <span className="font-mono text-content-primary font-medium truncate max-w-[150px]">
                  {activeImport.fileName}
                </span>
              </div>
              <div className="flex justify-between py-1 border-b border-border-subtle">
                <span className="text-content-secondary">Total CRM Fields:</span>
                <span className="font-mono font-medium text-content-primary">
                  {activeSchema?.fields?.length || 0} fields
                </span>
              </div>
              <div className="flex justify-between py-1 border-b border-border-subtle">
                <span className="text-content-secondary">Required Fields:</span>
                <span className="font-mono font-medium text-rose-600">
                  {activeSchema?.fields?.filter(f => f.isRequired)?.length || 0} required
                </span>
              </div>
              <div className="flex justify-between py-1">
                <span className="text-content-secondary">Export File Format:</span>
                <span className="font-mono font-medium text-teal">
                  CSV (RFC 4180 / UTF-8)
                </span>
              </div>
            </div>

            <button
              onClick={handleExportCSV}
              disabled={isExporting || isValidationOutdated}
              className="w-full py-2.5 px-4 bg-teal hover:bg-teal-hover text-white text-xs font-semibold rounded-lg shadow-teal transition-all flex items-center justify-center gap-2 cursor-pointer disabled:opacity-50"
            >
              <Download className="w-4 h-4" />
              <span>Download Migration CSV</span>
            </button>
          </div>
        </div>
      </div>

      {/* Destination-Formatted Export Preview Table */}
      <div className="bg-white rounded-card border border-border shadow-card overflow-hidden">
        <div className="p-4 border-b border-border flex items-center justify-between gap-4 flex-wrap bg-surface-subtle/50">
          <div>
            <h3 className="font-bold text-xs text-content-primary flex items-center gap-2">
              <TableIcon className="w-4 h-4 text-teal" />
              <span>Destination CRM Export Preview (Top 5 Rows)</span>
            </h3>
            <p className="text-[11px] text-content-secondary mt-0.5">
              Headers reflect actual CRM API field names. Cell values reflect applied transformations.
            </p>
          </div>

          <button
            onClick={handleCopyPreview}
            className="inline-flex items-center gap-1.5 px-2.5 py-1.5 text-xs font-medium text-content-secondary hover:text-content-primary bg-white border border-border rounded-lg hover:bg-surface-subtle transition-colors"
          >
            {copiedPreview ? <Check className="w-3.5 h-3.5 text-teal" /> : <Copy className="w-3.5 h-3.5" />}
            <span>{copiedPreview ? 'Copied!' : 'Copy TSV Preview'}</span>
          </button>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse text-xs">
            <thead>
              <tr className="bg-surface-subtle text-[11px] font-semibold text-content-secondary uppercase border-b border-border">
                <th className="py-2.5 px-3 w-12 text-center">Row</th>
                <th className="py-2.5 px-3 w-20 text-center">Status</th>
                {activeSchema?.fields?.map(f => (
                  <th key={f.name} className="py-2.5 px-3 font-mono">
                    <div className="flex items-center gap-1">
                      <span>{f.apiName || f.name}</span>
                      {f.isRequired && <span className="text-rose-600 font-bold">*</span>}
                    </div>
                  </th>
                ))}
              </tr>
            </thead>
            <tbody className="divide-y divide-border font-mono text-[11px]">
              {previewRows.map((row) => (
                <tr key={row.rowNumber} className="hover:bg-surface-subtle/40 transition-colors">
                  <td className="py-2.5 px-3 text-center text-content-muted">
                    #{row.rowNumber}
                  </td>
                  <td className="py-2.5 px-3 text-center">
                    <span className={`px-1.5 py-0.5 rounded text-[9px] font-semibold uppercase ${
                      row.status === 'READY'
                        ? 'bg-emerald-50 text-emerald-700 border border-emerald-200'
                        : row.status === 'WARNING'
                        ? 'bg-amber-50 text-amber-700 border border-amber-200'
                        : 'bg-rose-50 text-rose-700 border border-rose-200'
                    }`}>
                      {row.status}
                    </span>
                  </td>
                  {activeSchema?.fields?.map(f => {
                    const val = row.data[f.apiName || f.name];
                    return (
                      <td key={f.name} className="py-2.5 px-3 text-content-primary truncate max-w-[180px]">
                        {val !== undefined && val !== null && val !== '' ? (
                          String(val)
                        ) : (
                          <span className="text-content-muted font-sans italic text-[10px]">null</span>
                        )}
                      </td>
                    );
                  })}
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}
