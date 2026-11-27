import React, { useState } from 'react';
import Drawer from '../common/Drawer';
import StatusBadge from '../common/StatusBadge';
import { useApp } from '../../context/AppContext';
import {
  Building2,
  Mail,
  Phone,
  Calendar,
  Globe,
  FileText,
  DollarSign,
  Briefcase,
  Copy,
  ExternalLink,
  ShieldCheck,
  Activity,
  Send
} from 'lucide-react';

export default function CustomerDrawer() {
  const {
    selectedCustomer,
    isCustomerDrawerOpen,
    setIsCustomerDrawerOpen,
    addToast
  } = useApp();

  const [activeTab, setActiveTab] = useState('overview');

  if (!selectedCustomer) return null;

  const copyToClipboard = (text, label) => {
    navigator.clipboard?.writeText(text);
    addToast(`${label} copied to clipboard`, 'info');
  };

  const initials = selectedCustomer.name
    .split(' ')
    .map(n => n[0])
    .join('');

  return (
    <Drawer
      isOpen={isCustomerDrawerOpen}
      onClose={() => setIsCustomerDrawerOpen(false)}
      title="Customer Profile"
      subtitle={`Record ID: ${selectedCustomer.id}`}
      width="max-w-xl"
      footer={
        <>
          <button
            onClick={() => setIsCustomerDrawerOpen(false)}
            className="px-3.5 py-1.5 text-xs font-medium text-content-secondary bg-white border border-border rounded-lg hover:bg-surface-subtle transition-colors"
          >
            Close
          </button>
          <button
            onClick={() => {
              addToast(`Sync webhook queued for ${selectedCustomer.name}`, 'success');
              setIsCustomerDrawerOpen(false);
            }}
            className="inline-flex items-center gap-1.5 px-3.5 py-1.5 text-xs font-semibold text-white bg-teal hover:bg-teal-hover rounded-lg shadow-teal-sm transition-colors"
          >
            <Send className="w-3.5 h-3.5" />
            <span>Trigger CRM Sync</span>
          </button>
        </>
      }
    >
      <div className="space-y-6">
        {/* Customer Header Card */}
        <div className="flex items-start gap-4 p-4 rounded-xl bg-surface-subtle border border-border">
          <div className="w-12 h-12 rounded-full bg-navy-900 text-teal font-bold text-base flex items-center justify-center flex-shrink-0 shadow-sm">
            {initials}
          </div>
          <div className="flex-1 min-w-0">
            <div className="flex items-center justify-between gap-2">
              <h3 className="text-base font-semibold text-content-primary truncate">
                {selectedCustomer.name}
              </h3>
              <StatusBadge status={selectedCustomer.status} size="xs" />
            </div>
            <p className="text-xs text-content-secondary mt-0.5 truncate">
              {selectedCustomer.role} • {selectedCustomer.company}
            </p>
            <div className="mt-2 flex items-center gap-3 text-xs text-content-muted">
              <button
                onClick={() => copyToClipboard(selectedCustomer.email, 'Email')}
                className="inline-flex items-center gap-1 hover:text-teal transition-colors"
              >
                <Mail className="w-3.5 h-3.5 text-content-secondary" />
                <span className="truncate max-w-[160px]">{selectedCustomer.email}</span>
                <Copy className="w-3 h-3 ml-0.5" />
              </button>
              {selectedCustomer.phone && (
                <span className="inline-flex items-center gap-1">
                  <Phone className="w-3.5 h-3.5 text-content-secondary" />
                  <span>{selectedCustomer.phone}</span>
                </span>
              )}
            </div>
          </div>
        </div>

        {/* Tab Selector */}
        <div className="flex items-center border-b border-border text-xs font-medium">
          <button
            onClick={() => setActiveTab('overview')}
            className={`pb-2.5 px-3 border-b-2 transition-colors ${
              activeTab === 'overview'
                ? 'border-teal text-teal font-semibold'
                : 'border-transparent text-content-secondary hover:text-content-primary'
            }`}
          >
            Attributes
          </button>
          <button
            onClick={() => setActiveTab('migration')}
            className={`pb-2.5 px-3 border-b-2 transition-colors ${
              activeTab === 'migration'
                ? 'border-teal text-teal font-semibold'
                : 'border-transparent text-content-secondary hover:text-content-primary'
            }`}
          >
            Migration Source
          </button>
          <button
            onClick={() => setActiveTab('activity')}
            className={`pb-2.5 px-3 border-b-2 transition-colors ${
              activeTab === 'activity'
                ? 'border-teal text-teal font-semibold'
                : 'border-transparent text-content-secondary hover:text-content-primary'
            }`}
          >
            Audit Log
          </button>
        </div>

        {/* Tab 1: Overview Attributes */}
        {activeTab === 'overview' && (
          <div className="space-y-4">
            <div className="grid grid-cols-2 gap-3">
              <div className="p-3 bg-white rounded-lg border border-border">
                <span className="text-[11px] font-medium text-content-secondary uppercase tracking-wider">
                  Annual Contract Value
                </span>
                <p className="text-base font-semibold text-content-primary mt-1">
                  {selectedCustomer.arr || '$0'}
                </p>
              </div>
              <div className="p-3 bg-white rounded-lg border border-border">
                <span className="text-[11px] font-medium text-content-secondary uppercase tracking-wider">
                  Customer Tier
                </span>
                <p className="text-base font-semibold text-teal mt-1">
                  {selectedCustomer.tier || 'Enterprise'}
                </p>
              </div>
            </div>

            <div className="border border-border rounded-xl divide-y divide-border overflow-hidden bg-white text-xs">
              <div className="p-3 flex items-center justify-between">
                <span className="text-content-secondary flex items-center gap-2">
                  <Building2 className="w-3.5 h-3.5 text-content-muted" /> Company
                </span>
                <span className="font-medium text-content-primary">{selectedCustomer.company}</span>
              </div>
              <div className="p-3 flex items-center justify-between">
                <span className="text-content-secondary flex items-center gap-2">
                  <Briefcase className="w-3.5 h-3.5 text-content-muted" /> Industry
                </span>
                <span className="font-medium text-content-primary">
                  {selectedCustomer.attributes?.industry || 'Technology'}
                </span>
              </div>
              <div className="p-3 flex items-center justify-between">
                <span className="text-content-secondary flex items-center gap-2">
                  <Globe className="w-3.5 h-3.5 text-content-muted" /> Country
                </span>
                <span className="font-medium text-content-primary">{selectedCustomer.country || 'Global'}</span>
              </div>
              <div className="p-3 flex items-center justify-between">
                <span className="text-content-secondary flex items-center gap-2">
                  <Calendar className="w-3.5 h-3.5 text-content-muted" /> Renewal Date
                </span>
                <span className="font-medium text-content-primary">
                  {selectedCustomer.attributes?.contractRenewal || '2025-12-31'}
                </span>
              </div>
            </div>
          </div>
        )}

        {/* Tab 2: Migration Source */}
        {activeTab === 'migration' && (
          <div className="space-y-4 text-xs">
            <div className="p-4 bg-teal-50/50 rounded-xl border border-teal/20">
              <div className="flex items-center gap-2 text-teal font-semibold text-xs mb-1">
                <ShieldCheck className="w-4 h-4" />
                <span>Validated Data Ingestion</span>
              </div>
              <p className="text-content-secondary text-[11px] leading-relaxed">
                This record successfully satisfied 12 schema validation constraints without quarantine warnings.
              </p>
            </div>

            <div className="border border-border rounded-xl divide-y divide-border bg-white overflow-hidden">
              <div className="p-3 flex items-center justify-between">
                <span className="text-content-secondary">Source Batch File</span>
                <span className="font-mono text-[11px] font-medium text-content-primary">
                  {selectedCustomer.sourceFile || 'batch_import.csv'}
                </span>
              </div>
              <div className="p-3 flex items-center justify-between">
                <span className="text-content-secondary">Imported Timestamp</span>
                <span className="font-medium text-content-primary">{selectedCustomer.importedDate}</span>
              </div>
              <div className="p-3 flex items-center justify-between">
                <span className="text-content-secondary">External CRM Identifier</span>
                <span className="font-mono text-[11px] font-medium text-content-primary">
                  {selectedCustomer.attributes?.crmId || 'SFDC-AUTO'}
                </span>
              </div>
            </div>
          </div>
        )}

        {/* Tab 3: Audit Log */}
        {activeTab === 'activity' && (
          <div className="space-y-3 text-xs">
            <div className="relative pl-6 space-y-4 before:absolute before:left-2 before:top-2 before:bottom-2 before:w-0.5 before:bg-border">
              <div className="relative">
                <span className="absolute -left-6 top-1 w-2.5 h-2.5 rounded-full bg-teal border-2 border-white" />
                <p className="font-semibold text-content-primary">Record Ingested & Sanitized</p>
                <p className="text-content-secondary text-[11px]">Normalized phone format and verified company domain.</p>
                <span className="text-[10px] text-content-muted">Today at 14:32</span>
              </div>
              <div className="relative">
                <span className="absolute -left-6 top-1 w-2.5 h-2.5 rounded-full bg-slate-300 border-2 border-white" />
                <p className="font-semibold text-content-primary">Schema Validation Passed</p>
                <p className="text-content-secondary text-[11px]">All 12 mandatory fields populated with valid types.</p>
                <span className="text-[10px] text-content-muted">Today at 14:31</span>
              </div>
              <div className="relative">
                <span className="absolute -left-6 top-1 w-2.5 h-2.5 rounded-full bg-slate-300 border-2 border-white" />
                <p className="font-semibold text-content-primary">CSV Chunk Uploaded</p>
                <p className="text-content-secondary text-[11px]">Streamed from {selectedCustomer.sourceFile}.</p>
                <span className="text-[10px] text-content-muted">Today at 14:30</span>
              </div>
            </div>
          </div>
        )}
      </div>
    </Drawer>
  );
}
