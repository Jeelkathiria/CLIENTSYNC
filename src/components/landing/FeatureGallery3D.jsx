import React, { useState, useEffect, useRef, useCallback } from 'react';
import { Link } from 'react-router-dom';
import {
  UploadCloud,
  ArrowRightLeft,
  ShieldCheck,
  BarChart3,
  Copy,
  Activity,
  FileText,
  ChevronLeft,
  ChevronRight,
  CheckCircle2,
  AlertTriangle,
  Download,
  Database,
  ArrowRight,
  Sparkles,
  GitMerge,
  Layers,
  Clock,
  Check
} from 'lucide-react';
import { ClientSyncIcon } from '../common/ClientSyncLogo';

/* =========================================================================
   PANEL 1 – CSV Import Mockup
   ========================================================================= */
function PanelCSVImport() {
  return (
    <div className="h-full flex flex-col justify-between p-5 bg-[#0B1712] text-white select-none">
      <div className="flex items-center justify-between pb-3 border-b border-white/10 text-xs">
        <div className="flex items-center gap-2">
          <UploadCloud className="w-4 h-4 text-[#16D6A0]" />
          <span className="font-semibold text-white">ClientSync Ingestion Engine</span>
        </div>
        <span className="text-[10px] font-mono text-[#16D6A0] bg-[#16D6A0]/10 px-2 py-0.5 rounded border border-[#16D6A0]/20">
          CLIENT-SIDE STREAM
        </span>
      </div>

      <div className="space-y-3 my-auto">
        <div className="border border-dashed border-[#16D6A0]/50 bg-[#030907] rounded-xl p-5 text-center">
          <div className="w-10 h-10 rounded-xl bg-[#16D6A0]/15 text-[#16D6A0] flex items-center justify-center mx-auto mb-2">
            <UploadCloud className="w-5 h-5" />
          </div>
          <p className="text-xs font-bold text-white">enterprise_q4_customer_export.csv</p>
          <p className="text-[11px] text-[#A2AEA8] mt-0.5">18.4 MB • 48,500 records • 11 headers detected</p>

          <div className="mt-3 flex items-center justify-center gap-2">
            <span className="text-[9px] font-semibold px-2 py-0.5 rounded bg-[#16D6A0]/15 text-[#16D6A0] border border-[#16D6A0]/30 font-mono">
              UTF-8 VALIDATED
            </span>
            <span className="text-[9px] font-semibold px-2 py-0.5 rounded bg-white/10 text-white border border-white/15 font-mono">
              COMMA DELIMITED
            </span>
          </div>
        </div>

        <div className="bg-[#030907] p-3 rounded-xl border border-white/10 space-y-1.5 text-[11px]">
          <div className="flex items-center justify-between">
            <span className="text-[#A2AEA8] flex items-center gap-1.5">
              <CheckCircle2 className="w-3.5 h-3.5 text-[#16D6A0]" />
              <span>In-memory byte parsing completed</span>
            </span>
            <span className="font-mono text-[#16D6A0] font-bold">100%</span>
          </div>
          <div className="w-full bg-white/10 rounded-full h-1.5 overflow-hidden">
            <div className="bg-[#16D6A0] h-full w-full" />
          </div>
        </div>
      </div>

      <div className="pt-3 border-t border-white/10 flex items-center justify-between text-[11px]">
        <span className="text-[#75827B]">Zero server storage • 100% private</span>
        <span className="text-[#16D6A0] font-semibold flex items-center gap-1">
          Ready for Schema Mapping <ArrowRight className="w-3 h-3" />
        </span>
      </div>
    </div>
  );
}

/* =========================================================================
   PANEL 2 – Schema Mapping Mockup
   ========================================================================= */
function PanelSchemaMapping() {
  const fields = [
    { src: 'Customer ID', srcType: 'TXT', dest: 'external_id (Key)', destType: 'UUID', match: '100%' },
    { src: 'Contact Email', srcType: 'EMAIL', dest: 'primary_email', destType: 'EMAIL', match: '100%' },
    { src: 'Contract ARR', srcType: 'NUM', dest: 'annual_revenue', destType: 'CURRENCY', match: '98%' },
    { src: 'Company Name', srcType: 'TXT', dest: 'organization_name', destType: 'VARCHAR', match: '100%' },
  ];

  return (
    <div className="h-full flex flex-col justify-between p-5 bg-[#0B1712] text-white select-none">
      <div className="flex items-center justify-between pb-3 border-b border-white/10 text-xs">
        <div className="flex items-center gap-2">
          <ArrowRightLeft className="w-4 h-4 text-[#16D6A0]" />
          <span className="font-semibold text-white">Intelligent Schema Mapper</span>
        </div>
        <span className="text-[10px] font-mono text-[#16D6A0] bg-[#16D6A0]/10 px-2 py-0.5 rounded border border-[#16D6A0]/20">
          11/11 AUTO-MATCHED
        </span>
      </div>

      <div className="space-y-2 my-auto">
        {fields.map((f, i) => (
          <div key={i} className="bg-[#030907] p-2.5 rounded-xl border border-white/10 flex items-center justify-between text-xs">
            <div className="flex items-center gap-2 min-w-0">
              <span className="px-1.5 py-0.5 rounded text-[9px] font-mono bg-white/10 text-white">{f.srcType}</span>
              <span className="font-mono text-white text-[11px] truncate max-w-[100px]">{f.src}</span>
            </div>
            <div className="flex items-center gap-1 text-[#16D6A0] text-[10px] font-mono">
              <ArrowRight className="w-3 h-3 text-[#16D6A0]" />
            </div>
            <div className="flex items-center gap-2 min-w-0">
              <span className="px-1.5 py-0.5 rounded text-[9px] font-mono bg-[#16D6A0]/15 text-[#16D6A0]">{f.destType}</span>
              <span className="font-medium text-white text-[11px] truncate max-w-[120px]">{f.dest}</span>
            </div>
          </div>
        ))}
      </div>

      <div className="pt-3 border-t border-white/10 flex items-center justify-between text-[11px]">
        <span className="text-[#A2AEA8]">Target: <strong className="text-white">HubSpot CRM Schema</strong></span>
        <span className="text-[#16D6A0] font-semibold">Transformations Active</span>
      </div>
    </div>
  );
}

/* =========================================================================
   PANEL 3 – Data Validation Mockup
   ========================================================================= */
function PanelDataValidation() {
  return (
    <div className="h-full flex flex-col justify-between p-5 bg-[#0B1712] text-white select-none">
      <div className="flex items-center justify-between pb-3 border-b border-white/10 text-xs">
        <div className="flex items-center gap-2">
          <ShieldCheck className="w-4 h-4 text-[#16D6A0]" />
          <span className="font-semibold text-white">Pre-Flight Data Health Check</span>
        </div>
        <span className="text-[10px] font-mono text-[#16D6A0] bg-[#16D6A0]/10 px-2.5 py-0.5 rounded-full border border-[#16D6A0]/20 font-bold">
          98.4% PASS
        </span>
      </div>

      <div className="space-y-3 my-auto">
        {/* Metric Triplet */}
        <div className="grid grid-cols-3 gap-2 text-center text-xs">
          <div className="p-2.5 rounded-xl bg-[#16D6A0]/10 border border-[#16D6A0]/20">
            <span className="text-[9px] uppercase font-mono font-semibold text-[#9BE6C0]">Valid</span>
            <p className="text-base font-bold text-[#16D6A0] font-mono mt-0.5">47,920</p>
          </div>
          <div className="p-2.5 rounded-xl bg-[#E6A23C]/10 border border-[#E6A23C]/20">
            <span className="text-[9px] uppercase font-mono font-semibold text-[#E6A23C]">Warnings</span>
            <p className="text-base font-bold text-[#E6A23C] font-mono mt-0.5">580</p>
          </div>
          <div className="p-2.5 rounded-xl bg-[#E05D5D]/10 border border-[#E05D5D]/20">
            <span className="text-[9px] uppercase font-mono font-semibold text-[#E05D5D]">Quarantine</span>
            <p className="text-base font-bold text-[#E05D5D] font-mono mt-0.5">0</p>
          </div>
        </div>

        {/* Validation Checks */}
        <div className="bg-[#030907] p-3 rounded-xl border border-white/10 space-y-1.5 text-[11px]">
          <div className="flex items-center justify-between text-[#A2AEA8]">
            <span className="flex items-center gap-1.5"><Check className="w-3 h-3 text-[#16D6A0]" /> RFC-5322 Email Syntax</span>
            <span className="text-[#16D6A0] font-mono font-semibold">100% Passed</span>
          </div>
          <div className="flex items-center justify-between text-[#A2AEA8]">
            <span className="flex items-center gap-1.5"><Check className="w-3 h-3 text-[#16D6A0]" /> Mandatory Keys Populated</span>
            <span className="text-[#16D6A0] font-mono font-semibold">100% Passed</span>
          </div>
          <div className="flex items-center justify-between text-[#A2AEA8]">
            <span className="flex items-center gap-1.5"><AlertTriangle className="w-3 h-3 text-[#E6A23C]" /> Truncated Phone Formats</span>
            <span className="text-[#E6A23C] font-mono font-semibold">580 Sanitized</span>
          </div>
        </div>
      </div>

      <div className="pt-3 border-t border-white/10 flex items-center justify-between text-[11px]">
        <span className="text-[#75827B]">0 Fatal schema violations</span>
        <span className="text-[#16D6A0] font-semibold">Verified Safe for Commit</span>
      </div>
    </div>
  );
}

/* =========================================================================
   PANEL 4 – ClientSync Dashboard Mockup
   ========================================================================= */
function PanelDashboard() {
  return (
    <div className="h-full flex flex-col justify-between p-5 bg-[#0B1712] text-white select-none">
      <div className="flex items-center justify-between pb-3 border-b border-white/10 text-xs">
        <div className="flex items-center gap-2">
          <BarChart3 className="w-4 h-4 text-[#16D6A0]" />
          <span className="font-semibold text-white">ClientSync Migration Analytics</span>
        </div>
        <span className="text-[10px] font-mono text-white bg-white/10 px-2 py-0.5 rounded border border-white/10">
          Q4 METRICS
        </span>
      </div>

      <div className="space-y-3 my-auto">
        <div className="grid grid-cols-3 gap-2 text-xs">
          <div className="p-2.5 rounded-xl bg-[#030907] border border-white/10">
            <span className="text-[9px] uppercase text-[#75827B] font-mono">Total Imports</span>
            <p className="text-base font-bold text-white font-mono mt-0.5">142</p>
            <span className="text-[9px] text-[#16D6A0]">+18.2%</span>
          </div>
          <div className="p-2.5 rounded-xl bg-[#030907] border border-white/10">
            <span className="text-[9px] uppercase text-[#75827B] font-mono">Processed</span>
            <p className="text-base font-bold text-white font-mono mt-0.5">1.48M</p>
            <span className="text-[9px] text-[#16D6A0]">+24.5%</span>
          </div>
          <div className="p-2.5 rounded-xl bg-[#030907] border border-white/10">
            <span className="text-[9px] uppercase text-[#75827B] font-mono">Accuracy</span>
            <p className="text-base font-bold text-[#16D6A0] font-mono mt-0.5">97.55%</p>
            <span className="text-[9px] text-[#9BE6C0]">Zero Drops</span>
          </div>
        </div>

        {/* Vector SVG chart */}
        <div className="bg-[#030907] p-3 rounded-xl border border-white/10">
          <div className="flex justify-between items-center text-[10px] text-[#75827B] mb-2 font-mono">
            <span>Volume (Last 7 Days)</span>
            <span className="text-[#16D6A0]">Peak: 94k rec/day</span>
          </div>
          <div className="h-16 w-full">
            <svg className="w-full h-full overflow-visible" viewBox="0 0 400 80" preserveAspectRatio="none">
              <defs>
                <linearGradient id="gGalleryTeal" x1="0" y1="0" x2="0" y2="1">
                  <stop offset="0%" stopColor="#16D6A0" stopOpacity="0.4" />
                  <stop offset="100%" stopColor="#16D6A0" stopOpacity="0.0" />
                </linearGradient>
              </defs>
              <path d="M 0 65 Q 60 50, 120 40 T 240 15 T 320 30 T 400 10 L 400 80 L 0 80 Z" fill="url(#gGalleryTeal)" />
              <path d="M 0 65 Q 60 50, 120 40 T 240 15 T 320 30 T 400 10" fill="none" stroke="#16D6A0" strokeWidth="2.5" />
              <circle cx="240" cy="15" r="3.5" fill="#FFFFFF" stroke="#16D6A0" strokeWidth="2" />
            </svg>
          </div>
        </div>
      </div>

      <div className="pt-3 border-t border-white/10 flex items-center justify-between text-[11px]">
        <span className="text-[#A2AEA8]">Active Destinations: <strong>Salesforce, HubSpot</strong></span>
        <span className="text-[#16D6A0] font-semibold">Healthy</span>
      </div>
    </div>
  );
}

/* =========================================================================
   PANEL 5 – Duplicate Detection Mockup
   ========================================================================= */
function PanelDuplicateDetection() {
  return (
    <div className="h-full flex flex-col justify-between p-5 bg-[#0B1712] text-white select-none">
      <div className="flex items-center justify-between pb-3 border-b border-white/10 text-xs">
        <div className="flex items-center gap-2">
          <Copy className="w-4 h-4 text-[#16D6A0]" />
          <span className="font-semibold text-white">Smart Deduplication Engine</span>
        </div>
        <span className="text-[10px] font-mono text-[#E6A23C] bg-[#E6A23C]/10 px-2 py-0.5 rounded border border-[#E6A23C]/20 font-bold">
          99.2% MATCH FOUND
        </span>
      </div>

      <div className="space-y-3 my-auto">
        {/* Comparison Cards */}
        <div className="grid grid-cols-2 gap-2 text-[11px]">
          <div className="p-3 rounded-xl bg-[#030907] border border-white/10 space-y-1">
            <span className="text-[9px] uppercase font-mono text-[#75827B]">Source A (Existing CRM)</span>
            <p className="font-semibold text-white truncate">Eleanor Vance</p>
            <p className="text-[#A2AEA8] font-mono text-[10px] truncate">e.vance@apexfin.com</p>
            <p className="text-[#75827B]">ARR: $160,000</p>
          </div>
          <div className="p-3 rounded-xl bg-[#030907] border border-[#16D6A0]/30 space-y-1">
            <span className="text-[9px] uppercase font-mono text-[#16D6A0]">Source B (Incoming CSV)</span>
            <p className="font-semibold text-white truncate">Eleanor Vance</p>
            <p className="text-[#A2AEA8] font-mono text-[10px] truncate">e.vance@apexfin.com</p>
            <p className="text-[#16D6A0] font-semibold">ARR: $185,000 (Updated)</p>
          </div>
        </div>

        <div className="bg-[#030907] p-2.5 rounded-xl border border-white/10 flex items-center justify-between text-[11px]">
          <span className="text-[#A2AEA8]">Resolution Strategy:</span>
          <span className="text-white font-medium text-[10px] px-2 py-0.5 rounded bg-white/10">
            Merge & Overwrite Outdated Fields
          </span>
        </div>
      </div>

      <div className="pt-3 border-t border-white/10 flex items-center justify-between text-[11px]">
        <span className="text-[#75827B]">Rule: Primary Email Match</span>
        <span className="text-[#16D6A0] font-semibold">Conflict Resolved</span>
      </div>
    </div>
  );
}

/* =========================================================================
   PANEL 6 – Migration Progress Mockup
   ========================================================================= */
function PanelMigrationProgress() {
  return (
    <div className="h-full flex flex-col justify-between p-5 bg-[#0B1712] text-white select-none">
      <div className="flex items-center justify-between pb-3 border-b border-white/10 text-xs">
        <div className="flex items-center gap-2">
          <Activity className="w-4 h-4 text-[#16D6A0] animate-spin" style={{ animationDuration: '4s' }} />
          <span className="font-semibold text-white">Live Ingestion Stream</span>
        </div>
        <span className="text-[10px] font-mono text-[#16D6A0] bg-[#16D6A0]/10 px-2 py-0.5 rounded border border-[#16D6A0]/20">
          BATCH CHUNK 8/10
        </span>
      </div>

      <div className="space-y-3.5 my-auto">
        <div className="bg-[#030907] p-4 rounded-xl border border-white/10 space-y-2">
          <div className="flex justify-between text-xs">
            <span className="font-semibold text-white">Synchronizing to HubSpot CRM</span>
            <span className="font-mono text-[#16D6A0] font-bold">80% Ingested</span>
          </div>
          <div className="w-full bg-white/10 rounded-full h-2 overflow-hidden">
            <div className="bg-[#16D6A0] h-full w-4/5 transition-all duration-500" />
          </div>
          <div className="flex justify-between text-[10px] text-[#75827B] font-mono pt-1">
            <span>38,800 of 48,500 records</span>
            <span className="text-[#16D6A0]">12,500 rec/sec</span>
          </div>
        </div>

        <div className="grid grid-cols-3 gap-2 text-center text-[10px] font-mono">
          <div className="p-2 rounded-lg bg-[#030907] border border-white/10">
            <span className="text-[#75827B] block">Elapsed</span>
            <span className="font-bold text-white text-[11px]">42s</span>
          </div>
          <div className="p-2 rounded-lg bg-[#030907] border border-white/10">
            <span className="text-[#75827B] block">ETA</span>
            <span className="font-bold text-[#16D6A0] text-[11px]">11s</span>
          </div>
          <div className="p-2 rounded-lg bg-[#030907] border border-white/10">
            <span className="text-[#75827B] block">Errors</span>
            <span className="font-bold text-white text-[11px]">0</span>
          </div>
        </div>
      </div>

      <div className="pt-3 border-t border-white/10 flex items-center justify-between text-[11px]">
        <span className="text-[#75827B]">Worker: Background SSL Socket</span>
        <span className="text-[#16D6A0] font-semibold">Zero Downtime</span>
      </div>
    </div>
  );
}

/* =========================================================================
   PANEL 7 – Error Reports Mockup
   ========================================================================= */
function PanelErrorReports() {
  const errors = [
    { row: 'Row 42', issue: 'Invalid RFC-5322 Syntax', val: 'j.doe@company..com', color: 'text-[#E05D5D]' },
    { row: 'Row 89', issue: 'Truncated Phone Digits', val: '+1 415 5', color: 'text-[#E6A23C]' },
    { row: 'Row 114', issue: 'Missing Key Fallback', val: 'empty -> auto_uuid', color: 'text-[#16D6A0]' },
  ];

  return (
    <div className="h-full flex flex-col justify-between p-5 bg-[#0B1712] text-white select-none">
      <div className="flex items-center justify-between pb-3 border-b border-white/10 text-xs">
        <div className="flex items-center gap-2">
          <FileText className="w-4 h-4 text-[#16D6A0]" />
          <span className="font-semibold text-white">Quarantine Audit Stream</span>
        </div>
        <span className="inline-flex items-center gap-1 text-[10px] font-semibold text-[#16D6A0]">
          <Download className="w-3 h-3" /> EXPORT CSV
        </span>
      </div>

      <div className="space-y-2 my-auto">
        <div className="border border-white/10 rounded-xl overflow-hidden bg-[#030907] text-[11px]">
          <div className="bg-white/5 px-3 py-1.5 border-b border-white/10 font-semibold text-[#75827B] flex justify-between text-[10px] font-mono">
            <span>Diagnostics Log</span>
            <span>Target Row</span>
          </div>
          <div className="divide-y divide-white/10">
            {errors.map((e, idx) => (
              <div key={idx} className="p-2.5 flex items-center justify-between">
                <div>
                  <p className={`font-semibold ${e.color}`}>{e.issue}</p>
                  <p className="text-[#75827B] font-mono text-[10px]">{e.val}</p>
                </div>
                <span className="font-mono text-white text-[10px] px-1.5 py-0.5 rounded bg-white/5">
                  {e.row}
                </span>
              </div>
            ))}
          </div>
        </div>
      </div>

      <div className="pt-3 border-t border-white/10 flex items-center justify-between text-[11px]">
        <span className="text-[#A2AEA8]">Quarantine Rate: <strong className="text-white">0.05%</strong></span>
        <span className="text-[#16D6A0] font-semibold">1-Click Re-run Ready</span>
      </div>
    </div>
  );
}

/* =========================================================================
   MAIN 3D FEATURE IMAGE GALLERY COMPONENT
   ========================================================================= */
export default function FeatureGallery3D() {
  const [activeIndex, setActiveIndex] = useState(3); // Start with central Dashboard (index 3)
  const [isHovered, setIsHovered] = useState(false);
  const galleryRef = useRef(null);

  // Drag & Swipe states
  const [dragStartX, setDragStartX] = useState(null);
  const [dragCurrentX, setDragCurrentX] = useState(null);

  const panels = [
    {
      id: 'csv-import',
      badge: '01 / 07',
      title: 'Seamless CSV Ingestion',
      subtitle: 'Panel 1 – CSV Import',
      description: 'Import high-volume customer CSV datasets with automatic character encoding detection, delimiter inference, and client-side chunked parsing.',
      component: <PanelCSVImport />,
    },
    {
      id: 'schema-mapping',
      badge: '02 / 07',
      title: 'Intelligent Schema Mapping',
      subtitle: 'Panel 2 – Schema Mapping',
      description: 'Connect source and destination fields with precision, making complex data transformations, synonym recognition, and type conversions effortless.',
      component: <PanelSchemaMapping />,
    },
    {
      id: 'data-validation',
      badge: '03 / 07',
      title: 'Pre-Flight Data Validation',
      subtitle: 'Panel 3 – Data Validation',
      description: 'Catch RFC-5322 email violations, truncated phone numbers, and null-constraint failures before committing any records to your CRM.',
      component: <PanelDataValidation />,
    },
    {
      id: 'dashboard',
      badge: '04 / 07',
      title: 'ClientSync Master Dashboard',
      subtitle: 'Panel 4 – ClientSync Dashboard',
      description: 'Gain real-time operational visibility across all active data migrations, throughput volume, and automated health scores in one unified view.',
      component: <PanelDashboard />,
    },
    {
      id: 'duplicate-detection',
      badge: '05 / 07',
      title: 'Smart Duplicate Reconciliation',
      subtitle: 'Panel 5 – Duplicate Detection',
      description: 'Identify matching customer profiles using identity algorithms and merge redundant entries with configurable overwrite rules.',
      component: <PanelDuplicateDetection />,
    },
    {
      id: 'migration-progress',
      badge: '06 / 07',
      title: 'Real-Time Migration Progress',
      subtitle: 'Panel 6 – Migration Progress',
      description: 'Monitor background migration streams with live batch chunks, continuous throughput speed metrics, and estimated time of arrival.',
      component: <PanelMigrationProgress />,
    },
    {
      id: 'error-reports',
      badge: '07 / 07',
      title: 'Granular Quarantine & Error Audits',
      subtitle: 'Panel 7 – Error Reports',
      description: 'Isolate failed records with exact CSV row coordinates and download ready-to-share quarantine audit logs with actionable resolution guidance.',
      component: <PanelErrorReports />,
    },
  ];

  const total = panels.length;

  const handleNext = useCallback(() => {
    setActiveIndex((prev) => (prev + 1) % total);
  }, [total]);

  const handlePrev = useCallback(() => {
    setActiveIndex((prev) => (prev - 1 + total) % total);
  }, [total]);

  // Keyboard navigation
  useEffect(() => {
    const handleKeyDown = (e) => {
      if (e.key === 'ArrowLeft') handlePrev();
      if (e.key === 'ArrowRight') handleNext();
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [handleNext, handlePrev]);

  // Subtle auto-rotation (pauses on hover)
  useEffect(() => {
    if (isHovered) return;
    const timer = setInterval(() => {
      handleNext();
    }, 5500);
    return () => clearInterval(timer);
  }, [isHovered, handleNext]);

  // Mouse & Touch Drag Handlers
  const handleMouseDown = (e) => {
    setDragStartX(e.clientX);
    setDragCurrentX(e.clientX);
  };

  const handleMouseMove = (e) => {
    if (dragStartX !== null) {
      setDragCurrentX(e.clientX);
    }
  };

  const handleMouseUp = () => {
    if (dragStartX !== null && dragCurrentX !== null) {
      const diff = dragCurrentX - dragStartX;
      if (diff > 50) handlePrev();
      else if (diff < -50) handleNext();
    }
    setDragStartX(null);
    setDragCurrentX(null);
  };

  const handleTouchStart = (e) => {
    setDragStartX(e.touches[0].clientX);
    setDragCurrentX(e.touches[0].clientX);
  };

  const handleTouchMove = (e) => {
    if (dragStartX !== null) {
      setDragCurrentX(e.touches[0].clientX);
    }
  };

  const handleTouchEnd = () => {
    if (dragStartX !== null && dragCurrentX !== null) {
      const diff = dragCurrentX - dragStartX;
      if (diff > 50) handlePrev();
      else if (diff < -50) handleNext();
    }
    setDragStartX(null);
    setDragCurrentX(null);
  };

  const activePanel = panels[activeIndex];

  return (
    <section
      id="gallery"
      className="py-24 sm:py-28 bg-[#030907] text-white border-b border-white/10 relative overflow-hidden"
    >
      {/* Background technical grid */}
      <div className="absolute inset-0 dark-technical-grid opacity-25 pointer-events-none" />

      {/* Emerald ambient glow behind the central gallery */}
      <div className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 w-[800px] h-[400px] bg-gradient-to-r from-[#16D6A0]/10 via-[#20B8A5]/12 to-[#16D6A0]/10 rounded-full blur-[130px] pointer-events-none" />

      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 relative z-10 space-y-12">
        {/* Section Header */}
        <div className="max-w-3xl mx-auto text-center space-y-3.5">
          {/* Small Badge */}
          <div className="inline-flex items-center gap-2 px-3.5 py-1.5 rounded-full bg-[#0B1712]/90 border border-white/10 shadow-xs backdrop-blur-md">
            <span className="w-1.5 h-1.5 rounded-full bg-[#16D6A0] animate-pulse" />
            <span className="text-[11px] font-mono tracking-widest uppercase font-semibold text-[#A2AEA8]">
              BUILT FOR BETTER DATA WORKFLOWS
            </span>
          </div>

          <h2 className="text-3xl sm:text-4xl lg:text-5xl font-extrabold tracking-tight text-white leading-tight">
            Explore the ClientSync Experience
          </h2>

          <p className="text-sm sm:text-base text-[#A2AEA8] max-w-xl mx-auto leading-relaxed">
            Every step of your data migration, brought together in one intelligent workspace.
          </p>
        </div>

        {/* 3D PERSPECTIVE CAROUSEL CONTAINER */}
        <div
          ref={galleryRef}
          onMouseEnter={() => setIsHovered(true)}
          onMouseLeave={() => {
            setIsHovered(false);
            setDragStartX(null);
          }}
          onMouseDown={handleMouseDown}
          onMouseMove={handleMouseMove}
          onMouseUp={handleMouseUp}
          onTouchStart={handleTouchStart}
          onTouchMove={handleTouchMove}
          onTouchEnd={handleTouchEnd}
          className="relative w-full h-[400px] sm:h-[430px] flex items-center justify-center select-none cursor-grab active:cursor-grabbing"
          style={{ perspective: '1200px' }}
        >
          {panels.map((panel, idx) => {
            // Circular offset relative to activeIndex (-3 to +3)
            let offset = idx - activeIndex;
            if (offset > 3) offset -= total;
            if (offset < -3) offset += total;

            const isCenter = offset === 0;

            // Responsive calculations
            // Desktop horizontal offset spacing: ~260px for level 1, ~470px for level 2, ~620px for level 3
            let translateX = 0;
            let translateZ = 0;
            let rotateY = 0;
            let scale = 1;
            let opacity = 1;
            let blur = 0;
            let zIndex = 40;

            if (isCenter) {
              translateX = 0;
              translateZ = 0;
              rotateY = 0;
              scale = 1.02;
              opacity = 1;
              blur = 0;
              zIndex = 40;
            } else {
              const sign = offset > 0 ? 1 : -1;
              const abs = Math.abs(offset);

              if (abs === 1) {
                translateX = sign * 270;
                translateZ = -90;
                rotateY = -sign * 24;
                scale = 0.88;
                opacity = 0.8;
                blur = 1.2;
                zIndex = 30;
              } else if (abs === 2) {
                translateX = sign * 470;
                translateZ = -180;
                rotateY = -sign * 38;
                scale = 0.76;
                opacity = 0.52;
                blur = 2.8;
                zIndex = 20;
              } else {
                translateX = sign * 630;
                translateZ = -260;
                rotateY = -sign * 48;
                scale = 0.64;
                opacity = 0.2;
                blur = 4;
                zIndex = 10;
              }
            }

            return (
              <div
                key={panel.id}
                onClick={() => setActiveIndex(idx)}
                className="absolute w-[90vw] sm:w-[480px] md:w-[520px] h-[320px] sm:h-[350px] transition-all duration-500 ease-[cubic-bezier(0.25,1,0.5,1)]"
                style={{
                  transform: `translateX(${translateX}px) translateZ(${translateZ}px) rotateY(${rotateY}deg) scale(${scale})`,
                  opacity,
                  filter: `blur(${blur}px)`,
                  zIndex,
                  transformStyle: 'preserve-3d',
                }}
              >
                {/* Panel Card Frame */}
                <div
                  className={`w-full h-full rounded-2xl overflow-hidden border backdrop-blur-xl transition-all duration-300 ${
                    isCenter
                      ? 'border-[#16D6A0]/50 shadow-emerald-glow bg-[#0B1712]'
                      : 'border-white/10 hover:border-white/30 bg-[#0B1712]/90'
                  }`}
                >
                  {panel.component}
                </div>
              </div>
            );
          })}

          {/* Left Arrow Button */}
          <button
            type="button"
            onClick={(e) => {
              e.stopPropagation();
              handlePrev();
            }}
            aria-label="Previous Feature Panel"
            className="absolute left-2 sm:left-4 z-50 w-10 h-10 rounded-full bg-[#0B1712]/90 border border-white/15 text-white hover:text-[#16D6A0] hover:border-[#16D6A0]/50 hover:bg-[#0D1B15] flex items-center justify-center shadow-lg transition-all"
          >
            <ChevronLeft className="w-5 h-5" />
          </button>

          {/* Right Arrow Button */}
          <button
            type="button"
            onClick={(e) => {
              e.stopPropagation();
              handleNext();
            }}
            aria-label="Next Feature Panel"
            className="absolute right-2 sm:right-4 z-50 w-10 h-10 rounded-full bg-[#0B1712]/90 border border-white/15 text-white hover:text-[#16D6A0] hover:border-[#16D6A0]/50 hover:bg-[#0D1B15] flex items-center justify-center shadow-lg transition-all"
          >
            <ChevronRight className="w-5 h-5" />
          </button>
        </div>

        {/* ACTIVE PANEL DESCRIPTION (Below Gallery) */}
        <div className="max-w-2xl mx-auto text-center space-y-4 pt-4 border-t border-white/10">
          {/* Numbered Indicator */}
          <div className="flex items-center justify-center gap-3">
            <span className="font-mono text-xs font-bold text-[#16D6A0] px-2.5 py-0.5 rounded bg-[#16D6A0]/10 border border-[#16D6A0]/25">
              {activePanel.badge}
            </span>
            <span className="text-xs text-[#75827B] uppercase tracking-wider font-mono">
              {activePanel.subtitle}
            </span>
          </div>

          {/* Title */}
          <h3 className="text-2xl sm:text-3xl font-bold text-white tracking-tight transition-all duration-300">
            {activePanel.title}
          </h3>

          {/* Description */}
          <p className="text-xs sm:text-sm text-[#A2AEA8] leading-relaxed max-w-lg mx-auto transition-all duration-300">
            {activePanel.description}
          </p>

          {/* Pagination Indicators / Dots */}
          <div className="pt-2 flex items-center justify-center gap-2">
            {panels.map((p, idx) => (
              <button
                key={p.id}
                onClick={() => setActiveIndex(idx)}
                aria-label={`Go to panel ${idx + 1}`}
                className={`h-1.5 rounded-full transition-all duration-300 ${
                  activeIndex === idx
                    ? 'w-7 bg-[#16D6A0] shadow-emerald-button'
                    : 'w-2 bg-white/20 hover:bg-white/40'
                }`}
              />
            ))}
          </div>
        </div>
      </div>
    </section>
  );
}
