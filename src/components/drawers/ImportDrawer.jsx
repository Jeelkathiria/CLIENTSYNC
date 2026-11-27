import React from 'react';
import { useNavigate } from 'react-router-dom';
import Drawer from '../common/Drawer';
import StatusBadge from '../common/StatusBadge';
import { useApp } from '../../context/AppContext';
import {
  FileText,
  Clock,
  User,
  Database,
  Download,
  Table,
  Trash2
} from 'lucide-react';

export default function ImportDrawer() {
  const navigate = useNavigate();
  const {
    selectedImport,
    isImportDrawerOpen,
    setIsImportDrawerOpen,
    deleteImport,
    addToast
  } = useApp();

  if (!selectedImport) return null;

  const handleInspectPreview = () => {
    setIsImportDrawerOpen(false);
    navigate('/app/preview');
  };

  const handleDownloadLog = () => {
    addToast(`Audit log downloaded for ${selectedImport.fileName}`, 'success');
  };

  const handleDelete = () => {
    deleteImport(selectedImport.id);
    setIsImportDrawerOpen(false);
  };

  return (
    <Drawer
      isOpen={isImportDrawerOpen}
      onClose={() => setIsImportDrawerOpen(false)}
      title="Import Details"
      subtitle={`Batch: ${selectedImport.id}`}
      width="max-w-xl"
      footer={
        <>
          <button
            onClick={handleDelete}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium text-rose-600 bg-white border border-rose-200 rounded-lg hover:bg-rose-50 transition-colors"
            title="Delete this import from database and workspace"
          >
            <Trash2 className="w-3.5 h-3.5" />
            <span>Delete from DB</span>
          </button>
          <button
            onClick={handleDownloadLog}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium text-content-secondary bg-white border border-border rounded-lg hover:bg-surface-subtle transition-colors"
          >
            <Download className="w-3.5 h-3.5" />
            <span>Download Audit Log</span>
          </button>
          <button
            onClick={handleInspectPreview}
            className="inline-flex items-center gap-1.5 px-3.5 py-1.5 text-xs font-semibold text-white bg-teal hover:bg-teal-hover rounded-lg shadow-teal-sm transition-colors"
          >
            <Table className="w-3.5 h-3.5" />
            <span>Open in Preview</span>
          </button>
        </>
      }
    >
      <div className="space-y-6">
        {/* Main Header summary */}
        <div className="p-4 rounded-xl bg-surface-subtle border border-border">
          <div className="flex items-start justify-between gap-3">
            <div className="flex items-center gap-3">
              <div className="w-10 h-10 rounded-lg bg-navy-900 text-teal flex items-center justify-center flex-shrink-0">
                <FileText className="w-5 h-5" />
              </div>
              <div className="min-w-0">
                <h3 className="text-sm font-semibold text-content-primary truncate">
                  {selectedImport.fileName}
                </h3>
                <p className="text-xs text-content-secondary">
                  {selectedImport.fileSize} • Uploaded {selectedImport.uploadedDate}
                </p>
              </div>
            </div>
            <StatusBadge status={selectedImport.status} size="sm" />
          </div>

          <div className="mt-4 pt-3 border-t border-border/80 grid grid-cols-2 gap-2 text-center">
            <div>
              <span className="text-[10px] uppercase font-semibold text-content-muted">Total Rows</span>
              <p className="text-base font-bold text-content-primary mt-0.5 font-mono">
                {selectedImport.records?.toLocaleString() || 0}
              </p>
            </div>
            <div>
              <span className="text-[10px] uppercase font-semibold text-content-muted">Target Destination</span>
              <p className="text-base font-bold text-teal mt-0.5 truncate">
                {selectedImport.targetSystem || 'ClientSync Staging'}
              </p>
            </div>
          </div>
        </div>

        {/* Detailed Metrics Table */}
        <div className="border border-border rounded-xl divide-y divide-border bg-white text-xs overflow-hidden">
          <div className="p-3 flex items-center justify-between">
            <span className="text-content-secondary flex items-center gap-2">
              <Clock className="w-3.5 h-3.5 text-content-muted" /> Ingested Date
            </span>
            <span className="font-semibold text-content-primary">{selectedImport.uploadedDate}</span>
          </div>
          <div className="p-3 flex items-center justify-between">
            <span className="text-content-secondary flex items-center gap-2">
              <User className="w-3.5 h-3.5 text-content-muted" /> Initiated By
            </span>
            <span className="font-semibold text-content-primary">{selectedImport.initiatedBy || 'Admin'}</span>
          </div>
          <div className="p-3 flex items-center justify-between">
            <span className="text-content-secondary flex items-center gap-2">
              <Database className="w-3.5 h-3.5 text-content-muted" /> Staging Destination
            </span>
            <span className="font-semibold text-content-primary">{selectedImport.targetSystem || 'ClientSync Staging'}</span>
          </div>
        </div>

        {/* Ingestion Audit Log */}
        <div>
          <h4 className="text-xs font-semibold uppercase tracking-wider text-content-secondary mb-3">
            Ingestion Log
          </h4>
          <div className="space-y-2 font-mono text-[11px] bg-navy-950 text-slate-300 p-3.5 rounded-xl border border-navy-800 max-h-48 overflow-y-auto">
            <p className="text-slate-400">File uploaded: {selectedImport.fileName}</p>
            <p className="text-teal">Parsed in browser memory: {selectedImport.records?.toLocaleString() || 0} rows</p>
            <p className="text-emerald-400">Status: {selectedImport.status}</p>
          </div>
        </div>
      </div>
    </Drawer>
  );
}
