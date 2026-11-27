import React, { useState, useRef, useMemo } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  UploadCloud,
  FileSpreadsheet,
  CheckCircle2,
  AlertTriangle,
  X,
  ArrowRight,
  Info,
  ShieldCheck,
  Check,
  RotateCcw,
  AlertCircle,
  Clock,
  Layers,
  FileText,
  Eye,
  Copy,
  Trash2
} from 'lucide-react';
import PageHeader from '../components/common/PageHeader';
import Modal from '../components/common/Modal';
import MigrationStepIndicator from '../components/common/MigrationStepIndicator';
import { useApp } from '../context/AppContext';
import { parseCSV } from '../utils/csvParser';
import { calculateSHA256 } from '../utils/hashHelper';
import { detectSourceSchema } from '../utils/schemaDetection';
import { PIPELINE_STAGES } from '../utils/pipelineLifecycle';

export default function NewImport() {
  const navigate = useNavigate();
  const {
    loadCustomCSV,
    checkDuplicateUpload,
    deleteImport,
    importHistory,
    setActiveImport,
    addToast
  } = useApp();

  const fileInputRef = useRef(null);

  // Local upload state
  const [dragOver, setDragOver] = useState(false);
  const [selectedFile, setSelectedFile] = useState(null);
  const [isUploading, setIsUploading] = useState(false);
  const [uploadProgress, setUploadProgress] = useState(0);
  const [uploadStage, setUploadStage] = useState('');
  const [previewData, setPreviewData] = useState(null);
  const [uploadError, setUploadError] = useState(null);

  // Duplicate Upload Warning State
  const [duplicateWarning, setDuplicateWarning] = useState(null);
  const [isDuplicateModalOpen, setIsDuplicateModalOpen] = useState(false);

  // Source Schema Detection for Uploaded File
  const detectedSourceSchema = useMemo(() => {
    if (!previewData || !previewData.headers) return null;
    return detectSourceSchema(previewData.headers, previewData.rows);
  }, [previewData]);

  const handleDragOver = (e) => {
    e.preventDefault();
    setDragOver(true);
  };

  const handleDragLeave = (e) => {
    e.preventDefault();
    setDragOver(false);
  };

  const handleDrop = (e) => {
    e.preventDefault();
    setDragOver(false);
    if (e.dataTransfer.files && e.dataTransfer.files.length > 0) {
      processFile(e.dataTransfer.files[0]);
    }
  };

  const handleFileSelect = (e) => {
    if (e.target.files && e.target.files.length > 0) {
      processFile(e.target.files[0]);
    }
  };

  const formatFileSize = (bytes) => {
    if (!bytes || bytes === 0) return '0 B';
    const k = 1024;
    const sizes = ['B', 'KB', 'MB', 'GB'];
    const i = Math.floor(Math.log(bytes) / Math.log(k));
    return parseFloat((bytes / Math.pow(k, i)).toFixed(1)) + ' ' + sizes[i];
  };

  const processFile = async (file) => {
    setUploadError(null);

    // Validate file extension
    if (!file.name.toLowerCase().endsWith('.csv') && file.type !== 'text/csv') {
      const err = 'Selected file is not a CSV. Please upload a file with a .csv extension.';
      setUploadError(err);
      addToast(err, 'error');
      return;
    }

    if (file.size === 0) {
      const err = 'The selected CSV file is empty (0 bytes).';
      setUploadError(err);
      addToast(err, 'error');
      return;
    }

    setSelectedFile(file);
    setIsUploading(true);
    setUploadProgress(20);
    setUploadStage('Reading file bytes in browser...');

    const reader = new FileReader();

    reader.onload = async (e) => {
      const content = e.target.result;

      // 1. Calculate SHA-256 Hash of content
      setUploadProgress(40);
      setUploadStage('Calculating SHA-256 content hash...');
      const fileHash = await calculateSHA256(content);

      // 2. FEATURE 2: Strict Duplicate Upload Prevention
      setUploadStage('Checking workspace for duplicate uploads...');
      const dupResult = await checkDuplicateUpload(file.name, fileHash);

      if (dupResult && dupResult.isDuplicate) {
        setIsUploading(false);
        setUploadProgress(0);
        setUploadStage('');
        setSelectedFile(null);
        setPreviewData(null);
        if (fileInputRef.current) fileInputRef.current.value = '';

        const duplicateErrMsg = dupResult.conflictType === 'exact_duplicate'
          ? `Upload blocked: An identical CSV file (${dupResult.existingImport?.fileName || file.name}) already exists in this workspace.`
          : `Upload blocked: A CSV file named "${file.name}" already exists in this workspace.`;

        setUploadError(duplicateErrMsg);
        addToast(duplicateErrMsg, 'error', 5000);
        setDuplicateWarning(dupResult);
        setIsDuplicateModalOpen(true);
        return;
      }

      // 3. Parse CSV content and validate
      setUploadProgress(70);
      setUploadStage('Parsing rows and applying validation rules...');

      setTimeout(() => {
        const parsed = parseCSV(content);

        if (parsed.error || parsed.rows.length === 0) {
          setIsUploading(false);
          setUploadProgress(0);
          const err = parsed.error || 'No readable data rows found in this CSV.';
          setUploadError(err);
          addToast(err, 'error');
          return;
        }

        setUploadProgress(100);
        setUploadStage('CSV parsed & validated successfully');
        setIsUploading(false);

        setPreviewData({
          name: file.name,
          size: formatFileSize(file.size),
          fileHash,
          content,
          ...parsed,
        });

        const statusNote = parsed.stats.isReady ? 'All records valid' : `${parsed.stats.errorCount} blocking errors detected`;
        addToast(`Parsed "${file.name}" (${parsed.rows.length} rows • ${statusNote})`, parsed.stats.isReady ? 'success' : 'warning');
      }, 150);
    };

    reader.onerror = () => {
      setIsUploading(false);
      setUploadProgress(0);
      const err = 'Unable to read file from local disk.';
      setUploadError(err);
      addToast(err, 'error');
    };

    reader.readAsText(file);
  };

  const handleProceedToPreview = () => {
    if (previewData) {
      loadCustomCSV(previewData.name, previewData.size, previewData.content, previewData.fileHash);
      navigate('/app/preview');
    }
  };

  const handleProceedToSourceSchema = () => {
    if (previewData) {
      loadCustomCSV(previewData.name, previewData.size, previewData.content, previewData.fileHash);
      navigate('/app/source-schema');
    }
  };

  const handleProceedToMapping = () => {
    if (previewData) {
      loadCustomCSV(previewData.name, previewData.size, previewData.content, previewData.fileHash);
      navigate('/app/mapping');
    }
  };

  const handleClearSelected = () => {
    setSelectedFile(null);
    setPreviewData(null);
    setUploadProgress(0);
    setUploadStage('');
    setUploadError(null);
    setDuplicateWarning(null);
    if (fileInputRef.current) fileInputRef.current.value = '';
  };

  // Open existing import when duplicate is detected
  const handleOpenExistingImport = () => {
    setIsDuplicateModalOpen(false);
    if (duplicateWarning?.existingImport) {
      // Find matching import in history or set it as active
      const existing = importHistory.find(i => i.id === duplicateWarning.existingImport.id);
      if (existing) {
        setActiveImport(existing);
      }
      addToast(`Opened existing import "${duplicateWarning.existingImport.fileName}"`, 'info');
      navigate('/app/preview');
    }
  };

  // Delete previous conflicting import from DB and re-upload current file
  const handleDeleteExistingAndReplace = async () => {
    if (duplicateWarning?.existingImport) {
      const prevFile = selectedFile;
      const targetId = duplicateWarning.existingImport.id || duplicateWarning.existingImport.fileName;
      await deleteImport(targetId);
      setIsDuplicateModalOpen(false);
      setDuplicateWarning(null);
      setUploadError(null);
      addToast(`Removed previous version from database. Re-uploading...`, 'success');
      if (prevFile) {
        processFile(prevFile);
      }
    }
  };

  return (
    <div className="space-y-6">
      {/* 7-Step Migration Indicator */}
      <MigrationStepIndicator currentStage={PIPELINE_STAGES.UPLOAD} />

      {/* Header */}
      <PageHeader
        title="CSV Upload & Ingestion"
        subtitle="Upload customer datasets in CSV format with automatic SHA-256 duplicate detection and schema validation."
      />

      {/* Main Upload Card */}
      <div className="bg-white rounded-card border border-border p-6 shadow-card">
        {/* Hidden HTML5 File Input */}
        <input
          ref={fileInputRef}
          type="file"
          accept=".csv,text/csv"
          onChange={handleFileSelect}
          className="hidden"
        />

        {!selectedFile ? (
          /* Drop Area */
          <div
            onDragOver={handleDragOver}
            onDragLeave={handleDragLeave}
            onDrop={handleDrop}
            onClick={() => fileInputRef.current?.click()}
            className={`border-2 border-dashed rounded-xl p-10 sm:p-14 text-center cursor-pointer transition-all duration-200 ${
              dragOver
                ? 'border-teal bg-teal-50/40 scale-[0.99]'
                : 'border-border hover:border-teal/50 hover:bg-surface-subtle/60'
            }`}
          >
            <div className="w-16 h-16 rounded-2xl bg-teal-50 text-teal flex items-center justify-center mx-auto mb-4 border border-teal/20 shadow-xs">
              <UploadCloud className="w-8 h-8" />
            </div>

            <h3 className="text-base font-semibold text-content-primary mb-1">
              Select or drop your CSV file here
            </h3>
            <p className="text-xs text-content-secondary max-w-sm mx-auto mb-5">
              Drag and drop any CSV spreadsheet, or browse your files. Content SHA-256 hash will be verified to prevent duplicate staging.
            </p>

            <button
              type="button"
              onClick={(e) => {
                e.stopPropagation();
                fileInputRef.current?.click();
              }}
              className="inline-flex items-center gap-2 px-5 py-2.5 text-xs font-semibold text-white bg-teal hover:bg-teal-hover rounded-lg shadow-teal-sm transition-all"
            >
              <FileSpreadsheet className="w-4 h-4" />
              <span>Browse CSV Files</span>
            </button>

            <div className="mt-6 flex items-center justify-center gap-4 text-[11px] text-content-muted">
              <span>Supported: <strong>.CSV</strong></span>
              <span>•</span>
              <span>SHA-256 Deduplication: <strong>Active</strong></span>
              <span>•</span>
              <span>Encoding: <strong>UTF-8</strong></span>
            </div>

            {uploadError && (
              <div className="mt-4 p-3 bg-rose-50 border border-rose-200 text-rose-700 text-xs rounded-lg max-w-md mx-auto flex items-center gap-2 text-left">
                <AlertTriangle className="w-4 h-4 text-rose-500 flex-shrink-0" />
                <span>{uploadError}</span>
              </div>
            )}
          </div>
        ) : (
          /* File Uploaded & Processing Preview */
          <div className="space-y-6">
            <div className="p-4 rounded-xl bg-surface-subtle border border-border flex flex-col sm:flex-row sm:items-center justify-between gap-4">
              <div className="flex items-center gap-3">
                <div className="w-12 h-12 rounded-xl bg-navy-900 text-teal flex items-center justify-center flex-shrink-0 shadow-sm">
                  <FileSpreadsheet className="w-6 h-6" />
                </div>
                <div>
                  <h4 className="text-sm font-semibold text-content-primary">
                    {selectedFile.name}
                  </h4>
                  <p className="text-xs text-content-secondary mt-0.5 font-mono">
                    {previewData?.size || formatFileSize(selectedFile.size)} • SHA-256: {previewData?.fileHash ? previewData.fileHash.slice(0, 16) + '...' : 'calculating...'}
                  </p>
                </div>
              </div>

              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => fileInputRef.current?.click()}
                  className="px-3 py-1.5 text-xs font-medium text-content-secondary hover:text-content-primary bg-white border border-border rounded-lg hover:bg-surface-subtle transition-colors"
                >
                  Choose Different File
                </button>
                <button
                  type="button"
                  onClick={handleClearSelected}
                  className="p-1.5 text-content-secondary hover:text-rose-600 rounded-lg hover:bg-rose-50 transition-colors"
                  title="Remove file"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>
            </div>

            {/* Upload & Parse Progress Bar */}
            <div className="space-y-2">
              <div className="flex items-center justify-between text-xs">
                <span className="font-medium text-content-secondary flex items-center gap-1.5">
                  {uploadProgress === 100 ? (
                    <CheckCircle2 className="w-4 h-4 text-brand-success" />
                  ) : (
                    <span className="w-2 h-2 rounded-full bg-teal animate-pulse" />
                  )}
                  {uploadStage}
                </span>
                <span className="font-mono font-semibold text-content-primary">
                  {uploadProgress}%
                </span>
              </div>
              <div className="w-full bg-slate-100 rounded-full h-2 overflow-hidden">
                <div
                  className="bg-teal h-full transition-all duration-300"
                  style={{ width: `${uploadProgress}%` }}
                />
              </div>
            </div>

            {/* Real Metrics from Parsed File */}
            {previewData && (
              <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 pt-2">
                <div className="p-3 bg-surface-subtle/70 rounded-lg border border-border">
                  <span className="text-[10px] font-semibold text-content-muted uppercase">Detected Rows</span>
                  <p className="text-lg font-bold text-content-primary mt-0.5 font-mono">
                    {previewData.stats.totalRows.toLocaleString()}
                  </p>
                </div>
                <div className="p-3 bg-surface-subtle/70 rounded-lg border border-border">
                  <span className="text-[10px] font-semibold text-content-muted uppercase">Columns</span>
                  <p className="text-lg font-bold text-content-primary mt-0.5 font-mono">
                    {previewData.stats.totalColumns}
                  </p>
                </div>
                <div className="p-3 bg-surface-subtle/70 rounded-lg border border-border">
                  <span className="text-[10px] font-semibold text-content-muted uppercase">Blocking Errors</span>
                  <p className={`text-lg font-bold mt-0.5 font-mono ${previewData.stats.errorCount > 0 ? 'text-brand-error' : 'text-brand-success'}`}>
                    {previewData.stats.errorCount}
                  </p>
                </div>
                <div className="p-3 bg-surface-subtle/70 rounded-lg border border-border">
                  <span className="text-[10px] font-semibold text-content-muted uppercase">Dataset Readiness</span>
                  <p className={`text-lg font-bold mt-0.5 font-mono ${previewData.stats.isReady ? 'text-teal' : 'text-amber-600'}`}>
                    {previewData.stats.isReady ? 'Ready' : 'Needs Review'}
                  </p>
                </div>
              </div>
            )}

            {/* Source Schema Detection Preview */}
            {detectedSourceSchema && (
              <div className="p-3.5 bg-surface-subtle border border-border rounded-xl space-y-2.5">
                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-1.5 text-xs font-semibold text-content-primary">
                    <Layers className="w-4 h-4 text-teal" />
                    <span>Detected Source Schema</span>
                    <span className="text-[10px] px-1.5 py-0.2 rounded bg-teal/10 text-teal font-normal font-mono border border-teal/20">
                      {detectedSourceSchema.columns.length} columns identified
                    </span>
                  </div>
                  <span className="text-[11px] text-content-muted">
                    Auto-classified data types & sample values
                  </span>
                </div>

                {/* Columns Chips Grid */}
                <div className="flex flex-wrap gap-1.5 max-h-[140px] overflow-y-auto pr-1">
                  {detectedSourceSchema.columns.map((col) => (
                    <div
                      key={col.name}
                      className="px-2.5 py-1 rounded-lg bg-white border border-border text-[11px] flex items-center gap-1.5 shadow-sm"
                      title={`Sample: ${col.sampleDisplay || 'None'}`}
                    >
                      <span className="font-mono font-medium text-content-primary">{col.name}</span>
                      <span className="text-[9px] px-1.5 py-0.2 rounded font-semibold bg-surface-subtle text-content-secondary border border-border">
                        {col.detectedType}
                      </span>
                    </div>
                  ))}
                </div>

                {/* Empty columns warning */}
                {detectedSourceSchema.emptyColumns.length > 0 && (
                  <p className="text-[11px] text-amber-700 flex items-center gap-1">
                    <AlertTriangle className="w-3.5 h-3.5 flex-shrink-0" />
                    <span>Empty columns detected: <strong>{detectedSourceSchema.emptyColumns.join(', ')}</strong></span>
                  </p>
                )}

                {/* Duplicate columns warning */}
                {detectedSourceSchema.duplicateColumns.length > 0 && (
                  <p className="text-[11px] text-rose-700 flex items-center gap-1">
                    <AlertCircle className="w-3.5 h-3.5 flex-shrink-0" />
                    <span>Duplicate column headers: <strong>{detectedSourceSchema.duplicateColumns.map(d => d.name).join(', ')}</strong></span>
                  </p>
                )}
              </div>
            )}

            {/* Real Sample Table Snippet from Uploaded File */}
            {previewData && previewData.rows.length > 0 && (
              <div className="border border-border rounded-xl overflow-hidden text-xs">
                <div className="px-4 py-2.5 bg-surface-subtle border-b border-border font-semibold text-content-secondary flex items-center justify-between">
                  <span>First {Math.min(3, previewData.rows.length)} Sample Rows Preview</span>
                  <span className="text-[11px] text-content-muted font-normal">
                    {previewData.headers.length} columns detected
                  </span>
                </div>
                <div className="overflow-x-auto">
                  <table className="w-full text-left">
                    <thead className="bg-slate-50 border-b border-border text-[11px] font-semibold text-content-secondary">
                      <tr>
                        <th className="py-2 px-3 w-10">#</th>
                        {previewData.headers.slice(0, 6).map((h) => (
                          <th key={h} className="py-2 px-3">{h}</th>
                        ))}
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-border/60">
                      {previewData.rows.slice(0, 3).map((row, idx) => (
                        <tr key={idx} className="hover:bg-surface-subtle">
                          <td className="py-2 px-3 text-content-muted font-mono">{idx + 1}</td>
                          {previewData.headers.slice(0, 6).map((h) => (
                            <td key={h} className="py-2 px-3 truncate max-w-[150px]">
                              {row[h] !== undefined && row[h] !== '' ? (
                                row[h]
                              ) : (
                                <span className="text-content-muted italic">empty</span>
                              )}
                            </td>
                          ))}
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </div>
            )}

            {/* Call to Action */}
            <div className="pt-2 flex items-center justify-end gap-3 flex-wrap">
              <button
                type="button"
                onClick={handleClearSelected}
                className="px-4 py-2 text-xs font-medium text-content-secondary hover:text-content-primary transition-colors"
              >
                Clear
              </button>
              <button
                type="button"
                onClick={handleProceedToPreview}
                disabled={isUploading || !previewData}
                className="inline-flex items-center gap-1.5 px-4 py-2 text-xs font-medium text-content-primary bg-white border border-border rounded-lg hover:bg-surface-subtle transition-colors disabled:opacity-50"
              >
                <span>Raw Data Preview</span>
              </button>
              <button
                type="button"
                onClick={handleProceedToSourceSchema}
                disabled={isUploading || !previewData}
                className="inline-flex items-center gap-2 px-5 py-2.5 text-xs font-semibold text-white bg-teal hover:bg-teal-hover rounded-lg shadow-teal-sm transition-all disabled:opacity-50 cursor-pointer"
              >
                <span>Review Source Schema (Step 2)</span>
                <ArrowRight className="w-4 h-4" />
              </button>
            </div>
          </div>
        )}
      </div>

      {/* Guidelines and Specifications Section */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
        <div className="bg-white rounded-card border border-border p-5 shadow-card">
          <div className="flex items-center gap-2 font-semibold text-sm text-content-primary mb-3">
            <ShieldCheck className="w-4 h-4 text-teal" />
            <span>Duplicate Upload Prevention</span>
          </div>
          <ul className="space-y-2.5 text-xs text-content-secondary leading-relaxed">
            <li className="flex items-start gap-2">
              <Check className="w-3.5 h-3.5 text-teal mt-0.5 flex-shrink-0" />
              <span><strong>SHA-256 Hash Matching:</strong> Computes a cryptographic checksum of file content to detect duplicate datasets regardless of file naming.</span>
            </li>
            <li className="flex items-start gap-2">
              <Check className="w-3.5 h-3.5 text-teal mt-0.5 flex-shrink-0" />
              <span><strong>Filename Conflict Detection:</strong> Alerts you when uploading a different file that shares the name of a previous upload in the same workspace.</span>
            </li>
            <li className="flex items-start gap-2">
              <Check className="w-3.5 h-3.5 text-teal mt-0.5 flex-shrink-0" />
              <span><strong>Strict Duplicate Blocking:</strong> Duplicate files (by SHA-256 hash or filename) are strictly blocked from being uploaded to protect workspace data integrity.</span>
            </li>
          </ul>
        </div>

        <div className="bg-white rounded-card border border-border p-5 shadow-card">
          <div className="flex items-center gap-2 font-semibold text-sm text-content-primary mb-3">
            <Info className="w-4 h-4 text-teal" />
            <span>Interactive Validation & Editing</span>
          </div>
          <ul className="space-y-2.5 text-xs text-content-secondary leading-relaxed">
            <li className="flex items-start gap-2">
              <Check className="w-3.5 h-3.5 text-teal mt-0.5 flex-shrink-0" />
              <span><strong>Inline Cell Editing:</strong> Correct invalid emails, missing IDs, and formatting issues directly in the preview table.</span>
            </li>
            <li className="flex items-start gap-2">
              <Check className="w-3.5 h-3.5 text-teal mt-0.5 flex-shrink-0" />
              <span><strong>Errors vs. Warnings:</strong> Blocking errors (e.g. malformed email) must be resolved before migration, while non-blocking warnings remain informational.</span>
            </li>
            <li className="flex items-start gap-2">
              <Check className="w-3.5 h-3.5 text-teal mt-0.5 flex-shrink-0" />
              <span><strong>Automatic Readiness:</strong> The import transitions to "Ready" automatically once all blocking errors are corrected.</span>
            </li>
          </ul>
        </div>
      </div>

      {/* FEATURE 2: Strict Duplicate Upload Blocked Modal */}
      {duplicateWarning && (
        <Modal
          isOpen={isDuplicateModalOpen}
          onClose={() => {
            setIsDuplicateModalOpen(false);
            handleClearSelected();
          }}
          title={
            duplicateWarning.conflictType === 'exact_duplicate'
              ? 'Duplicate File Upload Blocked'
              : 'Filename Conflict – Upload Blocked'
          }
          subtitle="This dataset already exists in your workspace and cannot be uploaded again."
        >
          <div className="space-y-4 text-xs">
            <div className="p-3.5 rounded-xl border flex items-start gap-3 bg-rose-50/80 border-rose-200 text-rose-900">
              <AlertCircle className="w-5 h-5 flex-shrink-0 mt-0.5 text-rose-600" />
              <div className="space-y-1">
                <p className="font-semibold text-sm">
                  {duplicateWarning.conflictType === 'exact_duplicate'
                    ? 'Upload Prohibited: Identical CSV Detected'
                    : 'Upload Prohibited: Filename Conflict Detected'}
                </p>
                <p className="text-xs leading-relaxed opacity-90">
                  {duplicateWarning.conflictType === 'exact_duplicate'
                    ? 'The SHA-256 cryptographic checksum of this file matches an existing dataset in your workspace. Duplicate uploads are strictly blocked to prevent redundant records.'
                    : `A file named "${duplicateWarning.existingImport?.fileName}" already exists in your workspace. To prevent collisions and duplicate data, this file cannot be uploaded again.`}
                </p>
              </div>
            </div>

            {/* Existing Import Details Card */}
            {duplicateWarning.existingImport && (
              <div className="p-3.5 bg-surface-subtle rounded-xl border border-border space-y-2.5">
                <span className="text-[10px] font-semibold text-content-muted uppercase tracking-wider">
                  Existing Upload Details
                </span>
                <div className="grid grid-cols-2 gap-3 text-xs">
                  <div>
                    <span className="text-content-secondary">Filename:</span>
                    <p className="font-semibold text-content-primary font-mono truncate">
                      {duplicateWarning.existingImport.fileName}
                    </p>
                  </div>
                  <div>
                    <span className="text-content-secondary">Upload Date:</span>
                    <p className="font-semibold text-content-primary">
                      {duplicateWarning.existingImport.uploadedDate || 'Previously staged'}
                    </p>
                  </div>
                  <div>
                    <span className="text-content-secondary">Status:</span>
                    <p className="font-semibold text-teal">
                      {duplicateWarning.existingImport.status || 'Staged'}
                    </p>
                  </div>
                  <div>
                    <span className="text-content-secondary">Records:</span>
                    <p className="font-semibold text-content-primary font-mono">
                      {duplicateWarning.existingImport.records?.toLocaleString() || 'Available in preview'}
                    </p>
                  </div>
                </div>
              </div>
            )}

            {/* Action Buttons */}
            <div className="pt-3 flex flex-wrap items-center justify-end gap-3 border-t border-border">
              <button
                type="button"
                onClick={() => {
                  setIsDuplicateModalOpen(false);
                  handleClearSelected();
                }}
                className="px-4 py-2 text-xs font-medium text-content-secondary hover:text-content-primary bg-white border border-border rounded-lg hover:bg-surface-subtle transition-colors"
              >
                Choose Different File
              </button>
              <button
                type="button"
                onClick={handleDeleteExistingAndReplace}
                className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-semibold text-rose-600 bg-rose-50 hover:bg-rose-100 border border-rose-200 rounded-lg transition-colors"
                title="Delete the existing upload from database and workspace so you can upload this file"
              >
                <Trash2 className="w-3.5 h-3.5" />
                <span>Delete Old File from DB & Replace</span>
              </button>
              <button
                type="button"
                onClick={handleOpenExistingImport}
                className="inline-flex items-center gap-1.5 px-4 py-2 text-xs font-semibold text-white bg-teal hover:bg-teal-hover rounded-lg shadow-teal-sm transition-all"
              >
                <Eye className="w-3.5 h-3.5" />
                <span>Open / View Existing Import</span>
              </button>
            </div>
          </div>
        </Modal>
      )}
    </div>
  );
}
