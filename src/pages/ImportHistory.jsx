import React, { useState, useMemo } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  History,
  Search,
  Filter,
  Download,
  UploadCloud,
  FileText,
  Clock,
  Eye,
  RotateCw,
  FileSpreadsheet,
  Trash2
} from 'lucide-react';
import PageHeader from '../components/common/PageHeader';
import StatusBadge from '../components/common/StatusBadge';
import SearchInput from '../components/common/SearchInput';
import FilterDropdown from '../components/common/FilterDropdown';
import Pagination from '../components/common/Pagination';
import EmptyState from '../components/common/EmptyState';
import { useApp } from '../context/AppContext';

export default function ImportHistory() {
  const navigate = useNavigate();
  const {
    importHistory,
    setSelectedImport,
    setIsImportDrawerOpen,
    deleteImport,
    addToast
  } = useApp();

  const [searchTerm, setSearchTerm] = useState('');
  const [statusFilter, setStatusFilter] = useState('all');
  const [currentPage, setCurrentPage] = useState(1);
  const [pageSize, setPageSize] = useState(10);

  // Dynamic calculations from actual import history
  const totalCount = importHistory.length;
  const readyCount = importHistory.filter(i => /ready|staged|completed/i.test(i.status)).length;
  const inProgressCount = importHistory.filter(i => /progress|review/i.test(i.status)).length;
  const failedCount = importHistory.filter(i => /failed|error|quarantined/i.test(i.status)).length;

  // Filtered imports
  const filteredImports = useMemo(() => {
    let result = [...importHistory];

    if (statusFilter !== 'all') {
      result = result.filter(item => item.status.toLowerCase().includes(statusFilter.toLowerCase()));
    }

    if (searchTerm.trim()) {
      const q = searchTerm.toLowerCase();
      result = result.filter(item =>
        item.fileName.toLowerCase().includes(q) ||
        (item.initiatedBy && item.initiatedBy.toLowerCase().includes(q)) ||
        (item.targetSystem && item.targetSystem.toLowerCase().includes(q))
      );
    }

    return result;
  }, [importHistory, statusFilter, searchTerm]);

  const paginatedImports = useMemo(() => {
    const start = (currentPage - 1) * pageSize;
    return filteredImports.slice(start, start + pageSize);
  }, [filteredImports, currentPage, pageSize]);

  const totalPages = Math.ceil(filteredImports.length / pageSize);

  const handleOpenDetails = (item) => {
    setSelectedImport(item);
    setIsImportDrawerOpen(true);
  };

  const handleDelete = (e, id) => {
    e.stopPropagation();
    deleteImport(id);
  };

  return (
    <div className="space-y-6">
      {/* Header */}
      <PageHeader
        title="Import History"
        subtitle="Audit logs and performance breakdown of all migrations."
        actions={
          <button
            onClick={() => navigate('/app/import')}
            className="inline-flex items-center gap-1.5 px-4 py-2 text-xs font-semibold text-white bg-teal hover:bg-teal-hover rounded-lg shadow-teal-sm transition-colors"
          >
            <UploadCloud className="w-3.5 h-3.5" />
            <span>New Import</span>
          </button>
        }
      />

      {/* 4 Summary Stat Cards */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        <button
          onClick={() => { setStatusFilter('all'); setCurrentPage(1); }}
          className={`p-4 rounded-card border text-left transition-all ${
            statusFilter === 'all'
              ? 'bg-navy-900 border-navy-900 text-white shadow-md'
              : 'bg-white border-border text-content-primary hover:border-teal/50'
          }`}
        >
          <span className={`text-[11px] uppercase font-semibold tracking-wider ${statusFilter === 'all' ? 'text-teal' : 'text-content-secondary'}`}>
            Total Imports
          </span>
          <p className="text-2xl font-bold mt-1">{totalCount}</p>
          <p className={`text-[11px] mt-1 ${statusFilter === 'all' ? 'text-slate-400' : 'text-content-muted'}`}>
            All time batches
          </p>
        </button>

        <button
          onClick={() => { setStatusFilter('ready'); setCurrentPage(1); }}
          className={`p-4 rounded-card border text-left transition-all ${
            statusFilter === 'ready'
              ? 'bg-emerald-900 border-emerald-900 text-white shadow-md'
              : 'bg-white border-border text-content-primary hover:border-emerald-300'
          }`}
        >
          <span className={`text-[11px] uppercase font-semibold tracking-wider ${statusFilter === 'ready' ? 'text-emerald-300' : 'text-emerald-600'}`}>
            Ready / Staged
          </span>
          <p className="text-2xl font-bold mt-1 text-brand-success">{readyCount}</p>
          <p className={`text-[11px] mt-1 ${statusFilter === 'ready' ? 'text-emerald-200' : 'text-content-muted'}`}>
            Parsed & verified
          </p>
        </button>

        <button
          onClick={() => { setStatusFilter('review'); setCurrentPage(1); }}
          className={`p-4 rounded-card border text-left transition-all ${
            statusFilter === 'review'
              ? 'bg-amber-900 border-amber-900 text-white shadow-md'
              : 'bg-white border-border text-content-primary hover:border-amber-300'
          }`}
        >
          <span className={`text-[11px] uppercase font-semibold tracking-wider ${statusFilter === 'review' ? 'text-amber-300' : 'text-amber-600'}`}>
            Under Review
          </span>
          <p className="text-2xl font-bold mt-1 text-brand-warning">{inProgressCount}</p>
          <p className={`text-[11px] mt-1 ${statusFilter === 'review' ? 'text-amber-200' : 'text-content-muted'}`}>
            Awaiting migration
          </p>
        </button>

        <button
          onClick={() => { setStatusFilter('failed'); setCurrentPage(1); }}
          className={`p-4 rounded-card border text-left transition-all ${
            statusFilter === 'failed'
              ? 'bg-rose-900 border-rose-900 text-white shadow-md'
              : 'bg-white border-border text-content-primary hover:border-rose-300'
          }`}
        >
          <span className={`text-[11px] uppercase font-semibold tracking-wider ${statusFilter === 'failed' ? 'text-rose-300' : 'text-rose-600'}`}>
            Failed / Quarantined
          </span>
          <p className="text-2xl font-bold mt-1 text-brand-error">{failedCount}</p>
          <p className={`text-[11px] mt-1 ${statusFilter === 'failed' ? 'text-rose-200' : 'text-content-muted'}`}>
            Format error batches
          </p>
        </button>
      </div>

      {/* Controls Bar */}
      <div className="bg-white rounded-card border border-border p-3.5 shadow-card flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div className="flex items-center gap-2.5 flex-1 flex-wrap">
          <SearchInput
            value={searchTerm}
            onChange={(val) => {
              setSearchTerm(val);
              setCurrentPage(1);
            }}
            placeholder="Search by file name or target system..."
            className="w-full sm:w-72"
          />

          <FilterDropdown
            label="Status"
            value={statusFilter}
            onChange={(val) => {
              setStatusFilter(val);
              setCurrentPage(1);
            }}
            options={[
              { label: 'All Statuses', value: 'all' },
              { label: 'Ready for Review', value: 'review' },
              { label: 'Staged & Ready', value: 'ready' },
              { label: 'Failed', value: 'failed' },
            ]}
          />
        </div>
      </div>

      {/* Main Table */}
      <div className="bg-white rounded-card border border-border shadow-card overflow-hidden">
        {filteredImports.length === 0 ? (
          <EmptyState
            icon={History}
            title="No import history found"
            description="No CSV migration logs recorded yet. Upload a CSV spreadsheet to start onboarding data."
            actionLabel="Start New Import"
            onAction={() => navigate('/app/import')}
          />
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead className="bg-surface-subtle text-content-secondary uppercase text-[10px] tracking-wider border-b border-border font-semibold">
                <tr>
                  <th className="py-3 px-5">File Name</th>
                  <th className="py-3 px-4">Uploaded Date</th>
                  <th className="py-3 px-4 text-right">Records</th>
                  <th className="py-3 px-4">Status</th>
                  <th className="py-3 px-4">Target System</th>
                  <th className="py-3 px-4">Initiated By</th>
                  <th className="py-3 px-5 text-right">Actions</th>
                </tr>
              </thead>

              <tbody className="divide-y divide-border/60">
                {paginatedImports.map((item) => (
                  <tr
                    key={item.id}
                    onClick={() => handleOpenDetails(item)}
                    className="hover:bg-surface-subtle/70 transition-colors cursor-pointer group"
                  >
                    <td className="py-3.5 px-5">
                      <div className="flex items-center gap-3">
                        <div className="p-2 rounded-lg bg-surface-subtle border border-border text-teal group-hover:bg-teal-50 transition-colors">
                          <FileText className="w-4 h-4" />
                        </div>
                        <div>
                          <p className="font-semibold text-content-primary group-hover:text-teal transition-colors">
                            {item.fileName}
                          </p>
                          <p className="text-[11px] text-content-muted">
                            {item.fileSize}
                          </p>
                        </div>
                      </div>
                    </td>

                    <td className="py-3.5 px-4 text-content-secondary">
                      {item.uploadedDate}
                    </td>

                    <td className="py-3.5 px-4 text-right font-mono font-medium text-content-primary">
                      {item.records?.toLocaleString() || 0}
                    </td>

                    <td className="py-3.5 px-4">
                      <StatusBadge status={item.status} size="xs" />
                    </td>

                    <td className="py-3.5 px-4 text-content-secondary">
                      {item.targetSystem || 'ClientSync Staging'}
                    </td>

                    <td className="py-3.5 px-4 text-content-secondary">
                      {item.initiatedBy || 'Admin'}
                    </td>

                    <td className="py-3.5 px-5 text-right">
                      <div className="flex items-center justify-end gap-1.5" onClick={(e) => e.stopPropagation()}>
                        <button
                          onClick={() => handleOpenDetails(item)}
                          className="p-1.5 rounded text-content-secondary hover:text-content-primary hover:bg-surface-subtle transition-colors"
                          title="View Details"
                        >
                          <Eye className="w-4 h-4" />
                        </button>
                        <button
                          onClick={(e) => handleDelete(e, item.id)}
                          className="p-1.5 rounded text-content-secondary hover:text-rose-600 hover:bg-rose-50 transition-colors"
                          title="Delete Import Log"
                        >
                          <Trash2 className="w-4 h-4" />
                        </button>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}

        {filteredImports.length > 0 && (
          <Pagination
            currentPage={currentPage}
            totalPages={totalPages}
            totalItems={filteredImports.length}
            pageSize={pageSize}
            onPageChange={setCurrentPage}
            onPageSizeChange={(newSize) => {
              setPageSize(newSize);
              setCurrentPage(1);
            }}
          />
        )}
      </div>
    </div>
  );
}
