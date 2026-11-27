import React, { useState, useMemo, useRef, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  Table,
  Search,
  Filter,
  Download,
  UploadCloud,
  CheckCircle2,
  AlertTriangle,
  AlertCircle,
  ArrowUpDown,
  Columns,
  Play,
  FileSpreadsheet,
  Edit2,
  Check,
  X,
  HelpCircle,
  ShieldAlert,
  ShieldCheck,
  Info,
  Layers,
  Sliders,
  Wand2,
  Calendar
} from 'lucide-react';
import PageHeader from '../components/common/PageHeader';
import StatusBadge from '../components/common/StatusBadge';
import SearchInput from '../components/common/SearchInput';
import FilterDropdown from '../components/common/FilterDropdown';
import Pagination from '../components/common/Pagination';
import EmptyState from '../components/common/EmptyState';
import Modal from '../components/common/Modal';
import { useApp } from '../context/AppContext';

export default function DataPreview() {
  const navigate = useNavigate();
  const {
    activeImport,
    updateCell,
    autoFixAllDates,
    harmonizeDatesToPassedFormat,
    addToast,
    setImportHistory,
    activeMappingConfig
  } = useApp();

  const [searchTerm, setSearchTerm] = useState('');
  const [issueFilter, setIssueFilter] = useState('all'); // 'all', 'error', 'warning', 'valid'
  const [sortColumn, setSortColumn] = useState(null);
  const [sortDirection, setSortDirection] = useState('asc');
  const [currentPage, setCurrentPage] = useState(1);
  const [pageSize, setPageSize] = useState(10);
  const [isStagingModalOpen, setIsStagingModalOpen] = useState(false);
  const [selectedDestination, setSelectedDestination] = useState('HubSpot CRM');
  const [isStaging, setIsStaging] = useState(false);

  // FEATURE 1: Inline Cell Editing State
  const [editingCell, setEditingCell] = useState(null); // { rowId, column }
  const [editValue, setEditValue] = useState('');
  const editInputRef = useRef(null);

  // Focus input automatically upon entering edit mode
  useEffect(() => {
    if (editingCell && editInputRef.current) {
      editInputRef.current.focus();
      editInputRef.current.select();
    }
  }, [editingCell]);

  const startEditing = (rowId, column, currentValue) => {
    setEditingCell({ rowId, column });
    setEditValue(currentValue !== undefined && currentValue !== null ? String(currentValue) : '');
  };

  const saveEditing = () => {
    if (editingCell) {
      updateCell(editingCell.rowId, editingCell.column, editValue);
      setEditingCell(null);
      setEditValue('');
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

  // Column visibility
  const allHeaders = activeImport?.headers || [];
  const [visibleColumns, setVisibleColumns] = useState(allHeaders);
  const [isColumnPickerOpen, setIsColumnPickerOpen] = useState(false);

  useEffect(() => {
    if (activeImport?.headers) {
      setVisibleColumns(activeImport.headers);
    }
  }, [activeImport?.headers]);

  const toggleColumnVisibility = (col) => {
    setVisibleColumns(prev =>
      prev.includes(col)
        ? prev.length > 1 ? prev.filter(c => c !== col) : prev
        : [...prev, col]
    );
  };

  const handleSort = (col) => {
    if (sortColumn === col) {
      setSortDirection(prev => (prev === 'asc' ? 'desc' : 'asc'));
    } else {
      setSortColumn(col);
      setSortDirection('asc');
    }
  };

  // Filtered & Sorted rows from real CSV records
  const filteredRows = useMemo(() => {
    if (!activeImport?.rows) return [];

    let result = [...activeImport.rows];

    // Filter by issue type
    if (issueFilter === 'error') {
      result = result.filter(r => r._errorCount > 0);
    } else if (issueFilter === 'warning') {
      result = result.filter(r => r._errorCount === 0 && r._warningCount > 0);
    } else if (issueFilter === 'valid') {
      result = result.filter(r => r._errorCount === 0 && r._warningCount === 0);
    }

    // Search query across all cell values
    if (searchTerm.trim()) {
      const q = searchTerm.toLowerCase();
      result = result.filter(r => {
        return allHeaders.some(h => {
          const val = String(r[h] || '').toLowerCase();
          return val.includes(q);
        });
      });
    }

    // Sort column
    if (sortColumn) {
      result.sort((a, b) => {
        const valA = a[sortColumn] !== undefined ? String(a[sortColumn]) : '';
        const valB = b[sortColumn] !== undefined ? String(b[sortColumn]) : '';
        const comp = valA.localeCompare(valB, undefined, { numeric: true });
        return sortDirection === 'asc' ? comp : -comp;
      });
    }

    return result;
  }, [activeImport?.rows, issueFilter, searchTerm, sortColumn, sortDirection, allHeaders]);

  // Paginated slice
  const paginatedRows = useMemo(() => {
    const start = (currentPage - 1) * pageSize;
    return filteredRows.slice(start, start + pageSize);
  }, [filteredRows, currentPage, pageSize]);

  const totalPages = Math.ceil(filteredRows.length / pageSize);

  const handleExportCSV = () => {
    if (filteredRows.length === 0) {
      addToast('No records to export', 'warning');
      return;
    }

    const headersLine = visibleColumns.map(h => `"${h.replace(/"/g, '""')}"`).join(',');
    const rowsLines = filteredRows.map(row => {
      return visibleColumns.map(h => {
        const val = row[h] !== undefined ? String(row[h]) : '';
        return `"${val.replace(/"/g, '""')}"`;
      }).join(',');
    });

    const csvContent = [headersLine, ...rowsLines].join('\n');
    const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = `export_${activeImport?.fileName || 'dataset'}.csv`;
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    URL.revokeObjectURL(url);

    addToast(`Exported ${filteredRows.length.toLocaleString()} records to CSV`, 'success');
  };

  const handleConfirmStaging = () => {
    setIsStaging(true);

    setTimeout(() => {
      setIsStaging(false);
      setIsStagingModalOpen(false);

      if (activeImport) {
        const nextStatus = activeImport.stats?.errorCount > 0 ? 'Staged with Issues' : 'Staged & Ready';
        setImportHistory(prev =>
          prev.map(item =>
            item.id === activeImport.id
              ? { ...item, status: nextStatus, targetSystem: selectedDestination }
              : item
          )
        );
      }

      addToast(`Dataset staged successfully for ${selectedDestination}`, 'success');
      navigate('/app/history');
    }, 600);
  };

  const typeBadges = {
    text: 'TXT',
    number: 'NUM',
    email: 'EMAIL',
    date: 'DATE',
  };

  // If no CSV file has been uploaded yet, render clear Empty State
  if (!activeImport || !activeImport.rows || activeImport.rows.length === 0) {
    return (
      <div className="space-y-6">
        <PageHeader
          title="Data Preview & Validation"
          subtitle="Spreadsheet inspection, inline cell editing, and real-time schema validation."
        />

        <div className="bg-white rounded-card border border-border p-8 shadow-card">
          <EmptyState
            icon={FileSpreadsheet}
            title="No CSV dataset loaded"
            description="You have not uploaded any CSV file yet. Upload a dataset to inspect column headers, edit invalid cells, and revalidate spreadsheet records."
            actionLabel="Upload CSV File"
            onAction={() => navigate('/app/import')}
          />
        </div>
      </div>
    );
  }

  const errorCount = activeImport.stats?.errorCount || 0;
  const warningCount = activeImport.stats?.warningCount || 0;
  const isReady = activeImport.stats?.isReady || false;

  // Check if active import contains any date-related columns
  const hasDateColumns = useMemo(() => {
    if (!activeImport?.headers) return false;
    return activeImport.headers.some(h =>
      /(date|birthday|dob|created|joined|expiry)/i.test(h) ||
      activeImport.columnMeta?.some(m => m.name === h && m.type === 'date')
    );
  }, [activeImport?.headers, activeImport?.columnMeta]);

  return (
    <div className="space-y-6">
      {/* Header */}
      <PageHeader
        title="Data Preview & Validation"
        subtitle="Click any cell to edit inline. Errors and warnings update and revalidate immediately."
        actions={
          <>
            <button
              onClick={() => navigate('/app/mapping')}
              className="inline-flex items-center gap-1.5 px-3 py-2 text-xs font-medium text-content-primary bg-white border border-border rounded-lg hover:bg-surface-subtle transition-colors"
            >
              <Layers className="w-3.5 h-3.5 text-teal" />
              <span>CRM Schema Mapping</span>
            </button>
            <button
              onClick={() => navigate('/app/transformations')}
              className="inline-flex items-center gap-1.5 px-3 py-2 text-xs font-medium text-content-primary bg-white border border-border rounded-lg hover:bg-surface-subtle transition-colors"
            >
              <Sliders className="w-3.5 h-3.5 text-teal" />
              <span>Transformations</span>
            </button>
            <button
              onClick={() => navigate('/app/import')}
              className="inline-flex items-center gap-1.5 px-3 py-2 text-xs font-medium text-content-primary bg-white border border-border rounded-lg hover:bg-surface-subtle transition-colors"
            >
              <UploadCloud className="w-3.5 h-3.5 text-content-secondary" />
              <span>Upload New File</span>
            </button>
            {hasDateColumns && (
              <button
                type="button"
                onClick={autoFixAllDates}
                className="inline-flex items-center gap-1.5 px-3 py-2 text-xs font-semibold text-emerald-800 bg-emerald-50 border border-emerald-200 rounded-lg hover:bg-emerald-100 transition-colors shadow-xs"
                title="Automatically standardizes all date formats (DD-MM-YYYY, DD/MM/YYYY, MM/DD/YYYY) to standard ISO YYYY-MM-DD"
              >
                <Calendar className="w-3.5 h-3.5 text-emerald-600" />
                <span>Auto-Fix All Dates</span>
              </button>
            )}
            <button
              onClick={handleExportCSV}
              className="inline-flex items-center gap-1.5 px-3 py-2 text-xs font-medium text-content-primary bg-white border border-border rounded-lg hover:bg-surface-subtle transition-colors"
            >
              <Download className="w-3.5 h-3.5 text-content-secondary" />
              <span>Export CSV</span>
            </button>
            <button
              onClick={() => navigate('/app/validation')}
              className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-semibold text-white bg-teal hover:bg-teal-hover rounded-lg shadow-teal-sm transition-all"
            >
              <ShieldCheck className="w-3.5 h-3.5" />
              <span>Final Validation & Export</span>
            </button>
          </>
        }
      />

      {/* Dataset Summary Stat Bar */}
      <div className="bg-white rounded-card border border-border p-4 shadow-card flex flex-wrap items-center justify-between gap-4">
        <div className="flex items-center gap-4 flex-wrap">
          <div>
            <span className="text-[11px] font-medium text-content-muted uppercase">Active File</span>
            <p className="text-sm font-semibold text-content-primary flex items-center gap-2">
              <span className="font-mono text-teal">{activeImport.fileName}</span>
              <span className="text-xs text-content-muted font-normal">({activeImport.fileSize})</span>
            </p>
          </div>
          <div className="h-7 w-px bg-border hidden sm:block" />
          <div>
            <span className="text-[11px] font-medium text-content-muted uppercase">Total Rows</span>
            <p className="text-sm font-semibold text-content-primary font-mono">
              {activeImport.stats.totalRows.toLocaleString()}
            </p>
          </div>
          <div className="h-7 w-px bg-border hidden sm:block" />
          <div>
            <span className="text-[11px] font-medium text-content-muted uppercase">Blocking Errors</span>
            <p className={`text-sm font-semibold font-mono ${errorCount > 0 ? 'text-brand-error' : 'text-brand-success'}`}>
              {errorCount} {errorCount === 0 ? '✓' : ''}
            </p>
          </div>
          <div className="h-7 w-px bg-border hidden sm:block" />
          <div>
            <span className="text-[11px] font-medium text-content-muted uppercase">Warnings</span>
            <p className="text-sm font-semibold text-amber-600 font-mono">
              {warningCount}
            </p>
          </div>
          <div className="h-7 w-px bg-border hidden sm:block" />
          <div>
            <span className="text-[11px] font-medium text-content-muted uppercase">Import Status</span>
            <p className="text-sm font-semibold flex items-center gap-1.5">
              <span className={`w-2 h-2 rounded-full ${isReady ? 'bg-teal' : 'bg-rose-500 animate-pulse'}`} />
              <span className={isReady ? 'text-teal' : 'text-rose-700 font-semibold'}>
                {isReady ? 'Ready for Migration' : 'Attention Needed'}
              </span>
            </p>
          </div>
          {activeMappingConfig && (
            <>
              <div className="h-7 w-px bg-border hidden sm:block" />
              <div>
                <span className="text-[11px] font-medium text-content-muted uppercase">Mapped Target CRM</span>
                <p className="text-sm font-semibold text-content-primary flex items-center gap-1.5 font-mono">
                  <span className="text-teal">{activeMappingConfig.destinationSchemaName || 'Target CRM'}</span>
                  <span className="text-[10px] px-1.5 py-0.2 rounded bg-teal/10 text-teal border border-teal/20 font-sans">
                    {activeMappingConfig.fieldMappings?.filter(m => m.destinationField)?.length || 0} mapped
                  </span>
                </p>
              </div>
            </>
          )}
        </div>

        <div className="flex items-center gap-2 text-xs text-content-secondary">
          <Info className="w-3.5 h-3.5 text-teal" />
          <span>Click any cell to edit inline</span>
        </div>
      </div>

      {/* Filter and Search Bar */}
      <div className="bg-white rounded-card border border-border p-3.5 shadow-card flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div className="flex items-center gap-2.5 flex-1 flex-wrap">
          <SearchInput
            value={searchTerm}
            onChange={(val) => {
              setSearchTerm(val);
              setCurrentPage(1);
            }}
            placeholder="Search across all cells..."
            className="w-full sm:w-64"
          />

          <FilterDropdown
            label="Record Status"
            value={issueFilter}
            onChange={(val) => {
              setIssueFilter(val);
              setCurrentPage(1);
            }}
            options={[
              { label: 'All Records', value: 'all' },
              { label: `Blocking Errors Only (${errorCount})`, value: 'error' },
              { label: `Warnings Only (${warningCount})`, value: 'warning' },
              { label: 'Valid Records Only', value: 'valid' },
            ]}
          />
        </div>

        {/* Column Visibility Picker */}
        <div className="relative">
          <button
            type="button"
            onClick={() => setIsColumnPickerOpen(!isColumnPickerOpen)}
            className="inline-flex items-center gap-1.5 px-3 py-2 text-xs font-medium text-content-primary bg-surface-subtle border border-border rounded-lg hover:bg-surface-hover transition-colors"
          >
            <Columns className="w-3.5 h-3.5 text-content-secondary" />
            <span>Visible Columns ({visibleColumns.length}/{allHeaders.length})</span>
          </button>

          {isColumnPickerOpen && (
            <div className="absolute right-0 mt-1.5 w-60 bg-white border border-border rounded-xl shadow-dropdown z-30 p-2 text-xs max-h-64 overflow-y-auto">
              <div className="px-2 py-1 font-semibold text-content-muted text-[10px] uppercase">
                Toggle Columns
              </div>
              {allHeaders.map((col) => (
                <label
                  key={col}
                  className="flex items-center justify-between px-2 py-1.5 hover:bg-surface-subtle rounded cursor-pointer"
                >
                  <span className="truncate">{col}</span>
                  <input
                    type="checkbox"
                    checked={visibleColumns.includes(col)}
                    onChange={() => toggleColumnVisibility(col)}
                    className="rounded text-teal focus:ring-teal"
                  />
                </label>
              ))}
            </div>
          )}
        </div>
      </div>

      {/* Passed Date Format Harmonization Banner */}
      {hasDateColumns && (
        <div className="p-3 bg-emerald-50/80 border border-emerald-200/80 rounded-xl flex items-center justify-between gap-3 text-xs text-emerald-950 shadow-xs">
          <div className="flex items-center gap-2">
            <Calendar className="w-4 h-4 text-emerald-600 flex-shrink-0" />
            <span>
              <strong>Date Engine:</strong> Inspects which format passed dates use (e.g. <code>DD-MM-YYYY</code>). Error dates (month names <code>03-Aug-2026</code>, Excel serial numbers, alternate delimiters) are automatically changed to match the passed format.
            </span>
          </div>
          <button
            type="button"
            onClick={() => harmonizeDatesToPassedFormat ? harmonizeDatesToPassedFormat() : autoFixAllDates()}
            className="text-[11px] font-semibold text-emerald-800 bg-white hover:bg-emerald-100 border border-emerald-300 px-3 py-1.5 rounded-md transition-colors whitespace-nowrap flex items-center gap-1.5 shadow-xs"
            title="Automatically aligns all error and inconsistent date cells to the column's passed format"
          >
            <Wand2 className="w-3.5 h-3.5 text-emerald-600" />
            <span>Harmonize Dates to Passed Format</span>
          </button>
        </div>
      )}

      {/* Auto-Correction Status Banner */}
      {activeImport?.isTransformed && (
        <div className="p-3 bg-teal/10 border border-teal/30 rounded-xl flex items-center justify-between gap-3 text-xs text-navy-900">
          <div className="flex items-center gap-2">
            <Wand2 className="w-4 h-4 text-teal flex-shrink-0" />
            <span>
              <strong>Auto-corrections active:</strong> Cleaned & standardized values applied. Click any cell to inspect or edit values inline.
            </span>
          </div>
          <button
            onClick={() => navigate('/app/transformations')}
            className="text-[11px] font-semibold text-teal hover:underline flex items-center gap-1 whitespace-nowrap"
          >
            <span>View Transformations</span>
            <ArrowRight className="w-3 h-3" />
          </button>
        </div>
      )}

      {/* Spreadsheet Data Table with FEATURE 1: Inline Cell Editing */}
      <div className="bg-white rounded-card border border-border shadow-card overflow-hidden">
        {filteredRows.length === 0 ? (
          <EmptyState
            title="No records match current filter"
            description="Try clearing your search query or switching the record status filter to 'All Records'."
            actionLabel="Clear Filters"
            onAction={() => {
              setSearchTerm('');
              setIssueFilter('all');
            }}
          />
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs border-collapse">
              <thead className="bg-surface-subtle border-b border-border text-[11px] font-semibold text-content-secondary select-none">
                <tr>
                  {/* Row Number */}
                  <th className="py-3 px-3.5 w-12 text-center border-r border-border/80 text-content-muted">
                    #
                  </th>

                  {/* Validation State Column */}
                  <th className="py-3 px-3 w-32 border-r border-border/80">
                    Validation State
                  </th>

                  {/* Dynamic Column Headers */}
                  {visibleColumns.map((header) => {
                    const meta = activeImport?.columnMeta?.find(m => m.name === header);
                    const typeLabel = typeBadges[meta?.type] || 'TXT';

                    return (
                      <th
                        key={header}
                        onClick={() => handleSort(header)}
                        className="py-3 px-4 border-r border-border/80 hover:bg-surface-hover cursor-pointer transition-colors whitespace-nowrap group"
                      >
                        <div className="flex items-center justify-between gap-2">
                          <div className="flex items-center gap-1.5">
                            <span className="text-[9px] font-mono px-1 py-0.2 rounded bg-slate-200 text-slate-700">
                              {typeLabel}
                            </span>
                            <span className="font-semibold text-content-primary">
                              {header}
                            </span>
                          </div>
                          <ArrowUpDown className="w-3 h-3 text-content-muted group-hover:text-teal transition-colors" />
                        </div>
                      </th>
                    );
                  })}
                </tr>
              </thead>

              <tbody className="divide-y divide-border/60">
                {paginatedRows.map((row) => {
                  const hasErrors = row._errorCount > 0;
                  const hasWarnings = row._warningCount > 0;

                  return (
                    <tr
                      key={row._rowId}
                      className={`transition-colors ${
                        hasErrors
                          ? 'bg-rose-50/25 hover:bg-rose-50/40'
                          : hasWarnings
                          ? 'bg-amber-50/15 hover:bg-amber-50/30'
                          : 'hover:bg-teal-50/20'
                      }`}
                    >
                      {/* Row Index */}
                      <td className="py-2.5 px-3.5 text-center font-mono text-[11px] text-content-muted border-r border-border/60">
                        {row._rowId}
                      </td>

                      {/* Row Status Badge with issue count tooltip */}
                      <td className="py-2.5 px-3 border-r border-border/60 whitespace-nowrap">
                        {hasErrors ? (
                          <div className="inline-flex items-center gap-1.5 px-2 py-0.5 rounded text-[10px] font-semibold bg-rose-50 text-rose-700 border border-rose-200" title={row._issues?.filter(i => i.severity === 'error').map(i => i.message).join('\n')}>
                            <AlertCircle className="w-3 h-3 text-rose-600 flex-shrink-0" />
                            <span>Error ({row._errorCount})</span>
                          </div>
                        ) : hasWarnings ? (
                          <div className="inline-flex items-center gap-1.5 px-2 py-0.5 rounded text-[10px] font-semibold bg-amber-50 text-amber-700 border border-amber-200" title={row._issues?.filter(i => i.severity === 'warning').map(i => i.message).join('\n')}>
                            <AlertTriangle className="w-3 h-3 text-amber-600 flex-shrink-0" />
                            <span>Warning ({row._warningCount})</span>
                          </div>
                        ) : (
                          <div className="inline-flex items-center gap-1.5 px-2 py-0.5 rounded text-[10px] font-semibold bg-emerald-50 text-emerald-700 border border-emerald-200">
                            <CheckCircle2 className="w-3 h-3 text-emerald-600 flex-shrink-0" />
                            <span>Valid</span>
                          </div>
                        )}
                      </td>

                      {/* Interactive Editable Cells */}
                      {visibleColumns.map((header) => {
                        const val = row[header];
                        const isEditingThisCell = editingCell && editingCell.rowId === row._rowId && editingCell.column === header;

                        // Find specific issue for this column in this row
                        const cellIssue = row._issues?.find(i => i.column === header);
                        const isError = cellIssue?.severity === 'error';
                        const isWarning = cellIssue?.severity === 'warning';
                        const isEmpty = val === undefined || val === null || val === '';

                        if (isEditingThisCell) {
                          return (
                            <td
                              key={header}
                              className="p-1 border-r border-teal bg-teal-50/50"
                              onClick={(e) => e.stopPropagation()}
                            >
                              <div className="flex items-center gap-1" onClick={(e) => e.stopPropagation()}>
                                <input
                                  ref={editInputRef}
                                  type="text"
                                  value={editValue}
                                  onChange={(e) => setEditValue(e.target.value)}
                                  onKeyDown={handleEditKeyDown}
                                  onClick={(e) => e.stopPropagation()}
                                  className="w-full px-2 py-1 bg-white border border-teal rounded text-xs text-content-primary focus:outline-none shadow-xs font-medium"
                                  placeholder="Enter value..."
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
                          );
                        }

                        const isAutoCorrected = Boolean(row._autoCorrected && row._autoCorrected[header] !== undefined);
                        const isUserEdited = Boolean(row._userEdited && (row._userEdited[header] !== undefined));

                        return (
                          <td
                            key={header}
                            onClick={() => startEditing(row._rowId, header, val)}
                            title={
                              cellIssue
                                ? `${cellIssue.message} (Click to edit)`
                                : isUserEdited
                                ? 'Manually edited (Click to edit again)'
                                : isAutoCorrected
                                ? 'Auto-corrected value (Click to edit or override)'
                                : 'Click to edit cell'
                            }
                            className={`py-2.5 px-4 border-r border-border/60 whitespace-nowrap max-w-[240px] truncate cursor-pointer group hover:ring-1 hover:ring-teal/60 transition-all ${
                              isError
                                ? 'bg-rose-100/40 text-rose-900 border-b-2 border-b-rose-400'
                                : isWarning && isEmpty
                                ? 'bg-amber-100/30 text-amber-900'
                                : isWarning
                                ? 'bg-amber-50/40'
                                : isUserEdited
                                ? 'bg-indigo-50/40 border-b border-b-indigo-300'
                                : isAutoCorrected
                                ? 'bg-teal/5'
                                : ''
                            }`}
                          >
                            <div className="flex items-center justify-between gap-1.5">
                              <span className="truncate">
                                {isEmpty ? (
                                  <span className="inline-flex items-center gap-1 text-[10px] text-amber-700 italic">
                                    {isError ? (
                                      <span className="text-rose-600 font-semibold flex items-center gap-0.5">
                                        <AlertCircle className="w-2.5 h-2.5" /> missing
                                      </span>
                                    ) : (
                                      <span>empty</span>
                                    )}
                                  </span>
                                ) : isError ? (
                                  <span className="inline-flex items-center gap-1 text-rose-700 font-medium">
                                    <AlertCircle className="w-3 h-3 text-rose-500 flex-shrink-0" />
                                    <span>{val}</span>
                                  </span>
                                ) : (
                                  <span className="text-content-primary inline-flex items-center gap-1.5">
                                    <span>{val}</span>
                                    {isAutoCorrected && !isUserEdited && (
                                      <span
                                        className="text-[9px] px-1 py-0.2 rounded bg-teal/15 text-teal font-sans font-semibold inline-flex items-center gap-0.5"
                                        title="Auto-corrected value (Click to edit)"
                                      >
                                        <Wand2 className="w-2.5 h-2.5" /> Auto
                                      </span>
                                    )}
                                    {isUserEdited && (
                                      <span
                                        className="text-[9px] px-1 py-0.2 rounded bg-indigo-100 text-indigo-700 font-sans font-semibold inline-flex items-center gap-0.5"
                                        title="Manually edited (Click to edit)"
                                      >
                                        Edited
                                      </span>
                                    )}
                                  </span>
                                )}
                              </span>
                              <Edit2 className="w-2.5 h-2.5 text-content-muted opacity-0 group-hover:opacity-100 group-hover:text-teal transition-opacity flex-shrink-0" />
                            </div>
                          </td>
                        );
                      })}
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}

        {/* Pagination Bar */}
        {filteredRows.length > 0 && (
          <Pagination
            currentPage={currentPage}
            totalPages={totalPages}
            totalItems={filteredRows.length}
            pageSize={pageSize}
            onPageChange={setCurrentPage}
            onPageSizeChange={(newSize) => {
              setPageSize(newSize);
              setCurrentPage(1);
            }}
          />
        )}
      </div>

      {/* Staging / Migration Target Modal */}
      <Modal
        isOpen={isStagingModalOpen}
        onClose={() => setIsStagingModalOpen(false)}
        title="Stage Dataset for Migration"
        subtitle={`Register parsed CSV records for ingestion`}
      >
        <div className="space-y-4 text-xs">
          <div className="p-3.5 bg-surface-subtle rounded-xl border border-border">
            <span className="text-[11px] font-semibold text-content-muted uppercase">Dataset Metrics</span>
            <div className="mt-2 grid grid-cols-2 gap-2 text-xs">
              <div>
                <span className="text-content-secondary">File Name:</span>
                <p className="font-semibold text-content-primary truncate">{activeImport.fileName}</p>
              </div>
              <div>
                <span className="text-content-secondary">Total Records:</span>
                <p className="font-semibold text-content-primary font-mono">{activeImport.stats.totalRows.toLocaleString()}</p>
              </div>
              <div>
                <span className="text-content-secondary">Blocking Errors:</span>
                <p className={`font-semibold font-mono ${errorCount > 0 ? 'text-amber-600' : 'text-brand-success'}`}>
                  {errorCount > 0 ? `${errorCount} Unresolved` : '0 (All Resolved)'}
                </p>
              </div>
              <div>
                <span className="text-content-secondary">Readiness:</span>
                <p className={`font-semibold font-mono ${isReady ? 'text-teal' : 'text-amber-600'}`}>
                  {isReady ? '100% Ready' : 'Staging with Issues'}
                </p>
              </div>
            </div>
          </div>

          <div>
            <label className="block font-medium text-content-primary mb-1.5">
              Select Target Migration System
            </label>
            <select
              value={selectedDestination}
              onChange={(e) => setSelectedDestination(e.target.value)}
              className="w-full p-2.5 bg-white border border-border rounded-lg text-xs text-content-primary focus:outline-none focus:border-teal"
            >
              <option value="HubSpot CRM">HubSpot CRM</option>
              <option value="Salesforce CRM">Salesforce CRM</option>
              <option value="Stripe Billing">Stripe Billing</option>
              <option value="PostgreSQL Warehouse">PostgreSQL Warehouse</option>
              <option value="Snowflake Warehouse">Snowflake Warehouse</option>
            </select>
          </div>

          <div className="p-3 bg-surface-subtle rounded-xl border border-border text-content-secondary leading-relaxed text-[11px]">
            <p className="font-medium text-content-primary mb-0.5">
              {isReady ? 'Clean Data Verification Complete' : 'Dataset Contains Unresolved Issues'}
            </p>
            {isReady
              ? 'All records in this dataset have satisfied primary identity constraints and data formatting rules.'
              : `This dataset will be staged with ${errorCount} unresolved blocking error(s). Records can be reviewed or quarantined during migration.`}
          </div>

          <div className="pt-3 flex items-center justify-end gap-3 border-t border-border">
            <button
              onClick={() => setIsStagingModalOpen(false)}
              className="px-3 py-2 text-xs font-medium text-content-secondary hover:text-content-primary"
            >
              Cancel
            </button>
            <button
              onClick={handleConfirmStaging}
              disabled={isStaging}
              className="inline-flex items-center gap-1.5 px-4 py-2 text-xs font-semibold text-white bg-teal hover:bg-teal-hover rounded-lg shadow-teal-sm disabled:opacity-50"
            >
              {isStaging ? (
                <>
                  <span className="w-3.5 h-3.5 border-2 border-white/30 border-t-white rounded-full animate-spin" />
                  <span>Staging Records...</span>
                </>
              ) : (
                <>
                  <Play className="w-3.5 h-3.5" />
                  <span>Stage Dataset</span>
                </>
              )}
            </button>
          </div>
        </div>
      </Modal>
    </div>
  );
}
