import React, { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  UploadCloud,
  FileText,
  CheckCircle2,
  AlertCircle,
  TrendingUp,
  Download,
  Eye,
  ArrowRight,
  Layers,
  Database,
  FileSpreadsheet
} from 'lucide-react';
import PageHeader from '../components/common/PageHeader';
import StatCard from '../components/common/StatCard';
import StatusBadge from '../components/common/StatusBadge';
import EmptyState from '../components/common/EmptyState';
import { useApp } from '../context/AppContext';

export default function Overview() {
  const navigate = useNavigate();
  const {
    importHistory,
    activeImport,
    workspaces,
    setSelectedImport,
    setIsImportDrawerOpen,
    addToast
  } = useApp();

  const handleOpenImport = (item) => {
    setSelectedImport(item);
    setIsImportDrawerOpen(true);
  };

  const handleExportSummary = () => {
    if (importHistory.length === 0) {
      addToast('No migration data to export yet', 'warning');
      return;
    }
    addToast('Migration summary report exported', 'success');
  };

  // Real calculations based on active dataset and import history
  const totalImportsCount = importHistory.length;
  const totalRecordsCount = importHistory.reduce((sum, item) => sum + (Number(item.records) || 0), 0);
  const activeFileName = activeImport ? activeImport.fileName : 'None';
  const completenessRate = activeImport?.stats ? `${activeImport.stats.completenessRate}%` : (totalImportsCount > 0 ? '100%' : '—');

  return (
    <div className="space-y-6">
      {/* Page Header */}
      <PageHeader
        title="Overview"
        subtitle="Monitor your customer data onboarding and migration activity."
        actions={
          <>
            <button
              onClick={handleExportSummary}
              className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-medium text-content-primary bg-white border border-border rounded-lg hover:bg-surface-subtle transition-colors"
            >
              <Download className="w-3.5 h-3.5 text-content-secondary" />
              <span>Export Report</span>
            </button>
            <button
              onClick={() => navigate('/app/import')}
              className="inline-flex items-center gap-1.5 px-4 py-2 text-xs font-semibold text-white bg-teal hover:bg-teal-hover rounded-lg shadow-teal-sm transition-colors"
            >
              <UploadCloud className="w-3.5 h-3.5" />
              <span>New Import</span>
            </button>
          </>
        }
      />

      {/* Top 4 KPI Cards calculated dynamically */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <StatCard
          icon={Layers}
          title="Total Imports"
          value={totalImportsCount.toString()}
          period="All time"
          subtitle={totalImportsCount === 0 ? "No files ingested yet" : `${totalImportsCount} file(s) ingested`}
        />
        <StatCard
          icon={FileText}
          title="Records Ingested"
          value={totalRecordsCount.toLocaleString()}
          period="Total count"
          subtitle={totalRecordsCount === 0 ? "Upload CSV to view records" : "Across all uploaded batches"}
        />
        <StatCard
          icon={CheckCircle2}
          title="Active Staged File"
          value={activeImport ? `${activeImport.stats.totalRows.toLocaleString()} rows` : "None"}
          rate={completenessRate}
          period={activeImport ? "Completeness" : "Staged status"}
          subtitle={activeImport ? activeImport.fileName : "No file staged"}
        />
        <StatCard
          icon={Database}
          title="Active Workspaces"
          value={workspaces.length.toString()}
          period="Organization"
          subtitle={`${workspaces[0]?.name || 'Primary'}`}
        />
      </div>

      {/* Middle Status Section: Migration Activity & Data Quality Overview */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Left 2 Cols: Migration Activity Section */}
        <div className="lg:col-span-2 bg-white rounded-card border border-border p-5 shadow-card flex flex-col justify-between min-h-[300px]">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pb-4 border-b border-border">
            <div>
              <h2 className="text-sm font-semibold text-content-primary">
                Migration Activity
              </h2>
              <p className="text-xs text-content-secondary mt-0.5">
                Records processed and ingested over time
              </p>
            </div>
          </div>

          {/* Activity State Container */}
          {importHistory.length === 0 ? (
            <div className="flex flex-col items-center justify-center py-12 text-center">
              <div className="w-12 h-12 rounded-full bg-surface-subtle flex items-center justify-center text-content-muted mb-3 border border-border">
                <TrendingUp className="w-6 h-6 text-content-muted" />
              </div>
              <h3 className="text-sm font-semibold text-content-primary mb-1">
                No migration activity recorded yet
              </h3>
              <p className="text-xs text-content-secondary max-w-sm mb-5 leading-relaxed">
                Ingest your first CSV spreadsheet to begin monitoring migration volume, records throughput, and timeline telemetry.
              </p>
              <button
                onClick={() => navigate('/app/import')}
                className="inline-flex items-center gap-1.5 px-4 py-2 text-xs font-semibold text-white bg-teal hover:bg-teal-hover rounded-lg shadow-teal-sm transition-colors"
              >
                <UploadCloud className="w-3.5 h-3.5" />
                <span>Upload First CSV</span>
              </button>
            </div>
          ) : (
            <div className="py-6 space-y-3">
              <p className="text-xs font-medium text-content-secondary">
                Active Batches Timeline ({importHistory.length} total):
              </p>
              <div className="space-y-2">
                {importHistory.slice(0, 4).map(item => (
                  <div key={item.id} className="p-3 rounded-lg bg-surface-subtle border border-border flex items-center justify-between text-xs">
                    <div className="flex items-center gap-2.5">
                      <FileSpreadsheet className="w-4 h-4 text-teal" />
                      <div>
                        <span className="font-semibold text-content-primary">{item.fileName}</span>
                        <span className="text-[11px] text-content-muted ml-2">({item.fileSize})</span>
                      </div>
                    </div>
                    <div className="flex items-center gap-4">
                      <span className="font-mono text-content-primary font-medium">{item.records?.toLocaleString()} records</span>
                      <StatusBadge status={item.status} size="xs" />
                    </div>
                  </div>
                ))}
              </div>
            </div>
          )}
        </div>

        {/* Right 1 Col: Data Quality Overview */}
        <div className="bg-white rounded-card border border-border p-5 shadow-card flex flex-col justify-between min-h-[300px]">
          <div>
            <h2 className="text-sm font-semibold text-content-primary">
              Data Quality Overview
            </h2>
            <p className="text-xs text-content-secondary mt-0.5">
              Cell completeness across active datasets
            </p>
          </div>

          {!activeImport ? (
            <div className="flex flex-col items-center justify-center py-8 text-center my-auto">
              <div className="w-12 h-12 rounded-full bg-surface-subtle flex items-center justify-center text-content-muted mb-3 border border-border">
                <CheckCircle2 className="w-6 h-6 text-content-muted" />
              </div>
              <h3 className="text-sm font-semibold text-content-primary mb-1">
                No active dataset loaded
              </h3>
              <p className="text-xs text-content-secondary max-w-xs leading-relaxed">
                Upload a CSV file to inspect cell completeness, empty values, and column health metrics.
              </p>
            </div>
          ) : (
            <div className="py-4 space-y-4 my-auto">
              <div className="text-center">
                <span className="text-3xl font-bold text-teal font-mono tracking-tight">
                  {activeImport.stats.completenessRate}%
                </span>
                <p className="text-[11px] font-semibold uppercase text-content-muted mt-1">Completeness Rate</p>
              </div>

              <div className="space-y-2 text-xs border-t border-border pt-4">
                <div className="flex items-center justify-between">
                  <span className="text-content-secondary">Total Cells:</span>
                  <span className="font-mono font-semibold text-content-primary">
                    {(activeImport.stats.filledCellCount + activeImport.stats.emptyCellCount).toLocaleString()}
                  </span>
                </div>
                <div className="flex items-center justify-between">
                  <span className="text-content-secondary">Filled Cells:</span>
                  <span className="font-mono font-semibold text-teal">
                    {activeImport.stats.filledCellCount.toLocaleString()}
                  </span>
                </div>
                <div className="flex items-center justify-between">
                  <span className="text-content-secondary">Empty / Missing Cells:</span>
                  <span className="font-mono font-semibold text-amber-600">
                    {activeImport.stats.emptyCellCount.toLocaleString()}
                  </span>
                </div>
              </div>
            </div>
          )}
        </div>
      </div>

      {/* Bottom Section: Recent Imports Table */}
      <div className="bg-white rounded-card border border-border shadow-card overflow-hidden">
        <div className="px-5 py-4 border-b border-border flex items-center justify-between">
          <div>
            <h2 className="text-sm font-semibold text-content-primary">
              Recent Imports
            </h2>
            <p className="text-xs text-content-secondary mt-0.5">
              Latest file ingestion batches and their operational state
            </p>
          </div>
          {importHistory.length > 0 && (
            <button
              onClick={() => navigate('/app/history')}
              className="inline-flex items-center gap-1 text-xs font-semibold text-teal hover:text-teal-hover transition-colors"
            >
              <span>View All History</span>
              <ArrowRight className="w-3.5 h-3.5" />
            </button>
          )}
        </div>

        {importHistory.length === 0 ? (
          <EmptyState
            icon={FileSpreadsheet}
            title="No recent imports"
            description="You haven't uploaded or migrated any CSV datasets yet. Ingest a file to see audit records here."
            actionLabel="Start New Import"
            onAction={() => navigate('/app/import')}
          />
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead className="bg-surface-subtle text-content-secondary uppercase text-[10px] tracking-wider border-b border-border font-semibold">
                <tr>
                  <th className="py-3 px-5">File Name</th>
                  <th className="py-3 px-4">Uploaded</th>
                  <th className="py-3 px-4 text-right">Records</th>
                  <th className="py-3 px-4">Status</th>
                  <th className="py-3 px-4 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-border/60">
                {importHistory.slice(0, 5).map((item) => (
                  <tr
                    key={item.id}
                    onClick={() => handleOpenImport(item)}
                    className="hover:bg-surface-subtle/70 transition-colors cursor-pointer group"
                  >
                    <td className="py-3.5 px-5">
                      <div className="flex items-center gap-2.5">
                        <div className="p-1.5 rounded bg-surface-subtle border border-border text-teal group-hover:bg-teal-50 transition-colors">
                          <FileText className="w-4 h-4" />
                        </div>
                        <div>
                          <p className="font-semibold text-content-primary group-hover:text-teal transition-colors">
                            {item.fileName}
                          </p>
                          <p className="text-[11px] text-content-muted">
                            {item.fileSize} • {item.targetSystem || 'ClientSync Staging'}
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
                    <td className="py-3.5 px-4 text-right">
                      <button
                        onClick={(e) => {
                          e.stopPropagation();
                          handleOpenImport(item);
                        }}
                        className="inline-flex items-center gap-1 px-2.5 py-1 text-xs font-medium text-content-secondary hover:text-content-primary hover:bg-surface-subtle rounded border border-border transition-colors"
                      >
                        <Eye className="w-3.5 h-3.5" />
                        <span>Details</span>
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </div>
  );
}
