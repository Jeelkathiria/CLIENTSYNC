import React from 'react';
import {
  UploadCloud,
  FileSpreadsheet,
  ArrowRightLeft,
  ShieldCheck,
  Activity,
  FileText,
  Copy,
  BarChart3,
  CheckCircle2,
  AlertTriangle,
  Download,
  Users,
  Database,
  Check,
  Layers,
  ArrowRight,
  Sparkles,
  GitMerge,
  Clock,
  Zap,
  Server
} from 'lucide-react';

/* =========================================================================
   COLUMN 1 CARDS (Slow Movement - Ingestion, Files, Tables, History)
   ========================================================================= */

// 1. CSV File Upload Card (~220px)
function CardCsvUpload() {
  return (
    <div className="bg-[#0B1712] border border-white/10 rounded-2xl p-4 sm:p-5 hover:border-[#16D6A0]/40 transition-all duration-300 shadow-lg text-xs space-y-3">
      <div className="flex items-center justify-between pb-2.5 border-b border-white/10">
        <div className="flex items-center gap-2">
          <UploadCloud className="w-4 h-4 text-[#16D6A0]" />
          <span className="font-semibold text-white">Client-Side Ingestion</span>
        </div>
        <span className="text-[10px] font-mono text-[#16D6A0] bg-[#16D6A0]/10 px-2 py-0.5 rounded border border-[#16D6A0]/20">
          STREAMING
        </span>
      </div>

      <div className="border border-dashed border-[#16D6A0]/40 bg-[#030907] rounded-xl p-3.5 text-center">
        <p className="font-bold text-white text-xs truncate">enterprise_leads_batch_04.csv</p>
        <p className="text-[11px] text-[#A2AEA8] mt-0.5">24.8 MB • 62,000 records • UTF-8</p>
        <div className="mt-2.5 flex items-center justify-center gap-1.5 text-[9px] font-mono">
          <span className="px-2 py-0.5 rounded bg-[#16D6A0]/15 text-[#16D6A0]">100% PARSED</span>
          <span className="px-2 py-0.5 rounded bg-white/10 text-white">12 HEADERS</span>
        </div>
      </div>

      <div className="w-full bg-white/10 rounded-full h-1.5 overflow-hidden">
        <div className="bg-[#16D6A0] h-full w-full" />
      </div>
    </div>
  );
}

// 2. Customer Database Table Card (~260px)
function CardCustomerTable() {
  const customers = [
    { name: 'Eleanor Vance', company: 'Apex Financial', arr: '$185,000', status: 'Active' },
    { name: 'Marcus Aurelius', company: 'Stoic Tech', arr: '$240,000', status: 'Active' },
    { name: 'Sophia Al-Mansoor', company: 'Al-Mansoor Log.', arr: '$310,000', status: 'Active' },
  ];

  return (
    <div className="bg-[#0B1712] border border-white/10 rounded-2xl p-4 sm:p-5 hover:border-[#16D6A0]/40 transition-all duration-300 shadow-lg text-xs space-y-3">
      <div className="flex items-center justify-between pb-2 border-b border-white/10">
        <div className="flex items-center gap-2">
          <Users className="w-4 h-4 text-[#16D6A0]" />
          <span className="font-semibold text-white">Customer Records</span>
        </div>
        <span className="text-[10px] font-mono text-[#75827B]">24,850 INDEXED</span>
      </div>

      <div className="space-y-1.5 divide-y divide-white/5">
        {customers.map((c, i) => (
          <div key={i} className="pt-1.5 flex items-center justify-between text-[11px]">
            <div>
              <p className="font-semibold text-white truncate max-w-[130px]">{c.name}</p>
              <p className="text-[10px] text-[#75827B] truncate max-w-[130px]">{c.company}</p>
            </div>
            <div className="text-right">
              <span className="font-mono text-[#16D6A0] font-semibold block">{c.arr}</span>
              <span className="text-[9px] text-[#9BE6C0] font-mono">{c.status}</span>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}

// 3. Data Ingestion Pipeline Workflow Card (~190px)
function CardIngestionWorkflow() {
  return (
    <div className="bg-[#0B1712] border border-white/10 rounded-2xl p-4 sm:p-5 hover:border-[#16D6A0]/40 transition-all duration-300 shadow-lg text-xs space-y-3">
      <div className="flex items-center gap-2 pb-2 border-b border-white/10">
        <Layers className="w-4 h-4 text-[#16D6A0]" />
        <span className="font-semibold text-white">Three-Stage Ingestion</span>
      </div>

      <div className="space-y-2 text-[11px]">
        <div className="p-2 rounded-lg bg-[#030907] border border-white/5 flex items-center justify-between">
          <span className="text-[#A2AEA8]">1. Encoding Verification</span>
          <span className="text-[#16D6A0] font-mono font-semibold">UTF-8 PASS</span>
        </div>
        <div className="p-2 rounded-lg bg-[#030907] border border-white/5 flex items-center justify-between">
          <span className="text-[#A2AEA8]">2. Delimiter Auto-Detect</span>
          <span className="text-[#16D6A0] font-mono font-semibold">Comma (,)</span>
        </div>
        <div className="p-2 rounded-lg bg-[#030907] border border-white/5 flex items-center justify-between">
          <span className="text-[#A2AEA8]">3. Memory Buffer Stream</span>
          <span className="text-[#16D6A0] font-mono font-semibold">0 Drops</span>
        </div>
      </div>
    </div>
  );
}

// 4. Import History Dashboard Card (~240px)
function CardImportHistory() {
  const items = [
    { file: 'global_crm_customers.csv', rec: '125,000', status: 'Completed', color: 'text-[#16D6A0] bg-[#16D6A0]/10' },
    { file: 'stripe_billing_sync.csv', rec: '24,150', status: 'Completed', color: 'text-[#16D6A0] bg-[#16D6A0]/10' },
    { file: 'legacy_contacts_batch_3.csv', rec: '89,400', status: 'Processing', color: 'text-[#E6A23C] bg-[#E6A23C]/10' },
  ];

  return (
    <div className="bg-[#0B1712] border border-white/10 rounded-2xl p-4 sm:p-5 hover:border-[#16D6A0]/40 transition-all duration-300 shadow-lg text-xs space-y-3">
      <div className="flex items-center justify-between pb-2 border-b border-white/10">
        <div className="flex items-center gap-2">
          <FileSpreadsheet className="w-4 h-4 text-[#16D6A0]" />
          <span className="font-semibold text-white">Recent Ingestion Batches</span>
        </div>
        <span className="text-[10px] font-mono text-[#75827B]">HISTORY</span>
      </div>

      <div className="space-y-2 text-[11px]">
        {items.map((it, i) => (
          <div key={i} className="p-2 rounded-lg bg-[#030907] border border-white/5 flex items-center justify-between">
            <div className="min-w-0 pr-2">
              <p className="font-medium text-white truncate max-w-[140px]">{it.file}</p>
              <p className="text-[10px] text-[#75827B] font-mono">{it.rec} rows</p>
            </div>
            <span className={`px-2 py-0.5 rounded text-[10px] font-mono font-semibold ${it.color}`}>
              {it.status}
            </span>
          </div>
        ))}
      </div>
    </div>
  );
}

// 5. Customer Record Profile Card (~210px)
function CardCustomerProfile() {
  return (
    <div className="bg-[#0B1712] border border-white/10 rounded-2xl p-4 sm:p-5 hover:border-[#16D6A0]/40 transition-all duration-300 shadow-lg text-xs space-y-3">
      <div className="flex items-center justify-between pb-2 border-b border-white/10">
        <span className="text-[10px] font-mono text-[#75827B]">RECORD ID: CS-9043</span>
        <span className="text-[10px] font-mono text-[#16D6A0] bg-[#16D6A0]/10 px-2 py-0.5 rounded border border-[#16D6A0]/20">
          ENTERPRISE TIER
        </span>
      </div>

      <div className="flex items-center gap-3">
        <div className="w-10 h-10 rounded-full bg-[#16D6A0]/20 text-[#16D6A0] font-bold text-xs flex items-center justify-center">
          AT
        </div>
        <div>
          <p className="font-bold text-white text-xs">Dr. Aris Thorne</p>
          <p className="text-[11px] text-[#A2AEA8]">Head of Genomics • BioVanguard</p>
        </div>
      </div>

      <div className="p-2.5 rounded-xl bg-[#030907] border border-white/5 grid grid-cols-2 gap-2 text-[10px] font-mono">
        <div>
          <span className="text-[#75827B]">ARR</span>
          <p className="text-white font-bold text-xs">$160,000</p>
        </div>
        <div>
          <span className="text-[#75827B]">RENEWAL</span>
          <p className="text-[#16D6A0] font-bold text-xs">2025-11-20</p>
        </div>
      </div>
    </div>
  );
}

/* =========================================================================
   COLUMN 2 CARDS (Fast Movement - Mapping, Transformations, Quality, Dups)
   ========================================================================= */

// 1. Schema Mapping Interface Card (~280px)
function CardSchemaMapping() {
  return (
    <div className="bg-[#0B1712] border border-white/10 rounded-2xl p-4 sm:p-5 hover:border-[#16D6A0]/40 transition-all duration-300 shadow-lg text-xs space-y-3">
      <div className="flex items-center justify-between pb-2 border-b border-white/10">
        <div className="flex items-center gap-2">
          <ArrowRightLeft className="w-4 h-4 text-[#16D6A0]" />
          <span className="font-semibold text-white">Schema Field Mapping</span>
        </div>
        <span className="text-[10px] font-mono text-[#16D6A0] bg-[#16D6A0]/10 px-2 py-0.5 rounded">
          AUTO-MATCHED
        </span>
      </div>

      <div className="space-y-1.5 text-[11px]">
        <div className="p-2 rounded-lg bg-[#030907] border border-white/5 flex items-center justify-between">
          <span className="font-mono text-white">Customer ID (TXT)</span>
          <ArrowRight className="w-3 h-3 text-[#16D6A0]" />
          <span className="font-mono text-[#9BE6C0]">external_id (UUID)</span>
        </div>
        <div className="p-2 rounded-lg bg-[#030907] border border-white/5 flex items-center justify-between">
          <span className="font-mono text-white">Contact Email</span>
          <ArrowRight className="w-3 h-3 text-[#16D6A0]" />
          <span className="font-mono text-[#9BE6C0]">primary_email</span>
        </div>
        <div className="p-2 rounded-lg bg-[#030907] border border-white/5 flex items-center justify-between">
          <span className="font-mono text-white">Contract ARR</span>
          <ArrowRight className="w-3 h-3 text-[#16D6A0]" />
          <span className="font-mono text-[#9BE6C0]">annual_rev (CURR)</span>
        </div>
        <div className="p-2 rounded-lg bg-[#030907] border border-white/5 flex items-center justify-between">
          <span className="font-mono text-white">Company Name</span>
          <ArrowRight className="w-3 h-3 text-[#16D6A0]" />
          <span className="font-mono text-[#9BE6C0]">org_name (VARCHAR)</span>
        </div>
      </div>
    </div>
  );
}

// 2. Data Transformation Workflow Card (~190px)
function CardDataTransformation() {
  return (
    <div className="bg-[#0B1712] border border-white/10 rounded-2xl p-4 sm:p-5 hover:border-[#16D6A0]/40 transition-all duration-300 shadow-lg text-xs space-y-3">
      <div className="flex items-center gap-2 pb-2 border-b border-white/10">
        <Sparkles className="w-4 h-4 text-[#16D6A0]" />
        <span className="font-semibold text-white">Transformation Pipeline</span>
      </div>

      <div className="space-y-2 text-[11px]">
        <div className="flex items-center justify-between text-[#A2AEA8]">
          <span>Auto-Trim Cell Whitespace</span>
          <span className="text-[#16D6A0] font-mono">ACTIVE</span>
        </div>
        <div className="flex items-center justify-between text-[#A2AEA8]">
          <span>Strict RFC-5322 Syntax</span>
          <span className="text-[#16D6A0] font-mono">ACTIVE</span>
        </div>
        <div className="flex items-center justify-between text-[#A2AEA8]">
          <span>ISO-8601 Date Parsing</span>
          <span className="text-[#16D6A0] font-mono">ACTIVE</span>
        </div>
      </div>
    </div>
  );
}

// 3. Data Quality Analytics Radial Card (~230px)
function CardQualityAnalytics() {
  return (
    <div className="bg-[#0B1712] border border-white/10 rounded-2xl p-4 sm:p-5 hover:border-[#16D6A0]/40 transition-all duration-300 shadow-lg text-xs space-y-3 text-center">
      <div className="flex items-center justify-between pb-2 border-b border-white/10 text-left">
        <span className="font-semibold text-white">Data Quality Score</span>
        <span className="text-[10px] font-mono text-[#16D6A0]">DIAGNOSTICS</span>
      </div>

      <div className="py-2">
        <span className="text-3xl font-extrabold font-mono text-[#16D6A0] block">98.4%</span>
        <span className="text-[10px] text-[#75827B] uppercase tracking-wider font-mono">PRE-FLIGHT HEALTH</span>
      </div>

      <div className="grid grid-cols-3 gap-1.5 text-[10px] font-mono">
        <div className="p-1.5 rounded bg-[#16D6A0]/10 text-[#9BE6C0]">47.9k Clean</div>
        <div className="p-1.5 rounded bg-[#E6A23C]/10 text-[#E6A23C]">580 Warn</div>
        <div className="p-1.5 rounded bg-[#E05D5D]/10 text-[#E05D5D]">0 Drop</div>
      </div>
    </div>
  );
}

// 4. Duplicate Detection Match Card (~250px)
function CardDuplicateDetection() {
  return (
    <div className="bg-[#0B1712] border border-white/10 rounded-2xl p-4 sm:p-5 hover:border-[#16D6A0]/40 transition-all duration-300 shadow-lg text-xs space-y-3">
      <div className="flex items-center justify-between pb-2 border-b border-white/10">
        <div className="flex items-center gap-2">
          <Copy className="w-4 h-4 text-[#16D6A0]" />
          <span className="font-semibold text-white">Duplicate Resolution</span>
        </div>
        <span className="text-[10px] font-mono text-[#E6A23C] bg-[#E6A23C]/10 px-2 py-0.5 rounded font-bold">
          99.2% MATCH
        </span>
      </div>

      <div className="p-2.5 rounded-xl bg-[#030907] border border-white/5 text-[11px] space-y-1">
        <p className="font-semibold text-white truncate">Eleanor Vance (Apex Financial)</p>
        <p className="text-[#75827B] font-mono text-[10px]">Key: e.vance@apexfin.com</p>
        <div className="pt-1 flex items-center justify-between text-[10px] text-[#16D6A0]">
          <span>Strategy: Overwrite Blank Fields</span>
          <span>Merged</span>
        </div>
      </div>
    </div>
  );
}

// 5. Pre-Flight Validation Diagnostics Card (~200px)
function CardValidationDiagnostics() {
  return (
    <div className="bg-[#0B1712] border border-white/10 rounded-2xl p-4 sm:p-5 hover:border-[#16D6A0]/40 transition-all duration-300 shadow-lg text-xs space-y-3">
      <div className="flex items-center gap-2 pb-2 border-b border-white/10">
        <ShieldCheck className="w-4 h-4 text-[#16D6A0]" />
        <span className="font-semibold text-white">Validation Constraints</span>
      </div>

      <div className="space-y-1.5 text-[11px]">
        <div className="flex items-center justify-between text-[#A2AEA8]">
          <span className="flex items-center gap-1.5"><Check className="w-3 h-3 text-[#16D6A0]" /> Null Constraints</span>
          <span className="text-[#16D6A0] font-mono">100% Valid</span>
        </div>
        <div className="flex items-center justify-between text-[#A2AEA8]">
          <span className="flex items-center gap-1.5"><Check className="w-3 h-3 text-[#16D6A0]" /> Email RFC TLD</span>
          <span className="text-[#16D6A0] font-mono">100% Valid</span>
        </div>
      </div>
    </div>
  );
}

// 6. Visual Field Connector Card (~190px)
function CardFieldConnector() {
  return (
    <div className="bg-[#0B1712] border border-white/10 rounded-2xl p-4 sm:p-5 hover:border-[#16D6A0]/40 transition-all duration-300 shadow-lg text-xs space-y-2.5">
      <div className="flex items-center justify-between pb-2 border-b border-white/10">
        <span className="font-semibold text-white">Auto-Synonym Resolver</span>
        <span className="text-[10px] font-mono text-[#16D6A0]">SEMANTIC AI</span>
      </div>
      <p className="text-[11px] text-[#A2AEA8] leading-relaxed">
        Mapped "user_mail" to "contact_email" with 98% semantic confidence.
      </p>
    </div>
  );
}

/* =========================================================================
   COLUMN 3 CARDS (Medium Movement - Progress, Telemetry, Reports, Analytics)
   ========================================================================= */

// 1. Migration Progress Streaming Card (~260px)
function CardMigrationProgress() {
  return (
    <div className="bg-[#0B1712] border border-white/10 rounded-2xl p-4 sm:p-5 hover:border-[#16D6A0]/40 transition-all duration-300 shadow-lg text-xs space-y-3">
      <div className="flex items-center justify-between pb-2 border-b border-white/10">
        <div className="flex items-center gap-2">
          <Activity className="w-4 h-4 text-[#16D6A0] animate-pulse" />
          <span className="font-semibold text-white">HubSpot CRM Stream</span>
        </div>
        <span className="text-[10px] font-mono text-[#16D6A0] bg-[#16D6A0]/10 px-2 py-0.5 rounded">
          CHUNK 8/10
        </span>
      </div>

      <div className="space-y-1.5">
        <div className="flex justify-between text-[11px]">
          <span className="text-[#A2AEA8]">Batch Ingestion</span>
          <span className="text-[#16D6A0] font-mono font-bold">80%</span>
        </div>
        <div className="w-full bg-white/10 rounded-full h-1.5 overflow-hidden">
          <div className="bg-[#16D6A0] h-full w-4/5" />
        </div>
      </div>

      <div className="grid grid-cols-3 gap-1.5 text-center text-[10px] font-mono">
        <div className="p-2 rounded bg-[#030907] border border-white/5">
          <span className="text-[#75827B] block">Throughput</span>
          <span className="text-white font-bold">12.5k/s</span>
        </div>
        <div className="p-2 rounded bg-[#030907] border border-white/5">
          <span className="text-[#75827B] block">ETA</span>
          <span className="text-[#16D6A0] font-bold">11s</span>
        </div>
        <div className="p-2 rounded bg-[#030907] border border-white/5">
          <span className="text-[#75827B] block">Drops</span>
          <span className="text-white font-bold">0</span>
        </div>
      </div>
    </div>
  );
}

// 2. Background Job Queue Card (~210px)
function CardJobQueue() {
  return (
    <div className="bg-[#0B1712] border border-white/10 rounded-2xl p-4 sm:p-5 hover:border-[#16D6A0]/40 transition-all duration-300 shadow-lg text-xs space-y-3">
      <div className="flex items-center gap-2 pb-2 border-b border-white/10">
        <Server className="w-4 h-4 text-[#16D6A0]" />
        <span className="font-semibold text-white">Worker Process Queue</span>
      </div>

      <div className="space-y-2 text-[11px]">
        <div className="flex items-center justify-between text-[#A2AEA8]">
          <span>Worker 01: Ingesting CS-9041</span>
          <span className="text-[#16D6A0] font-mono font-semibold">ACTIVE</span>
        </div>
        <div className="flex items-center justify-between text-[#A2AEA8]">
          <span>Worker 02: Validating CS-9042</span>
          <span className="text-[#9BE6C0] font-mono font-semibold">QUEUED</span>
        </div>
      </div>
    </div>
  );
}

// 3. Error Reporting Quarantine Stream Card (~250px)
function CardErrorReporting() {
  return (
    <div className="bg-[#0B1712] border border-white/10 rounded-2xl p-4 sm:p-5 hover:border-[#16D6A0]/40 transition-all duration-300 shadow-lg text-xs space-y-3">
      <div className="flex items-center justify-between pb-2 border-b border-white/10">
        <div className="flex items-center gap-2">
          <FileText className="w-4 h-4 text-[#16D6A0]" />
          <span className="font-semibold text-white">Quarantine Log</span>
        </div>
        <span className="text-[10px] font-mono text-[#E05D5D] bg-[#E05D5D]/10 px-2 py-0.5 rounded">
          ISOLATED
        </span>
      </div>

      <div className="space-y-1.5 text-[11px]">
        <div className="p-2 rounded bg-[#030907] border border-white/5 flex items-center justify-between">
          <span className="text-[#E05D5D] truncate max-w-[140px]">RFC Email Syntax Error</span>
          <span className="text-[#75827B] font-mono">Row 42</span>
        </div>
        <div className="p-2 rounded bg-[#030907] border border-white/5 flex items-center justify-between">
          <span className="text-[#E6A23C] truncate max-w-[140px]">Truncated Phone Digits</span>
          <span className="text-[#75827B] font-mono">Row 89</span>
        </div>
      </div>

      <div className="pt-1 flex items-center justify-between text-[11px] text-[#16D6A0] font-semibold">
        <span>0.05% Quarantine Rate</span>
        <span className="flex items-center gap-1"><Download className="w-3 h-3" /> Export Report</span>
      </div>
    </div>
  );
}

// 4. Migration Analytics Volume Card (~220px)
function CardMigrationAnalytics() {
  return (
    <div className="bg-[#0B1712] border border-white/10 rounded-2xl p-4 sm:p-5 hover:border-[#16D6A0]/40 transition-all duration-300 shadow-lg text-xs space-y-3">
      <div className="flex items-center justify-between pb-2 border-b border-white/10">
        <div className="flex items-center gap-2">
          <BarChart3 className="w-4 h-4 text-[#16D6A0]" />
          <span className="font-semibold text-white">Volume Throughput</span>
        </div>
        <span className="text-[10px] font-mono text-[#16D6A0]">PEAK: 94K/DAY</span>
      </div>

      <div className="grid grid-cols-2 gap-2 text-center text-xs font-mono">
        <div className="p-2.5 rounded-xl bg-[#030907] border border-white/5">
          <span className="text-[9px] text-[#75827B]">Ingested Today</span>
          <p className="text-sm font-bold text-white mt-0.5">81,000</p>
        </div>
        <div className="p-2.5 rounded-xl bg-[#030907] border border-white/5">
          <span className="text-[9px] text-[#75827B]">Success Rate</span>
          <p className="text-sm font-bold text-[#16D6A0] mt-0.5">97.55%</p>
        </div>
      </div>
    </div>
  );
}

// 5. Successful Migration Summary Card (~190px)
function CardSuccessSummary() {
  return (
    <div className="bg-[#0B1712] border border-white/10 rounded-2xl p-4 sm:p-5 hover:border-[#16D6A0]/40 transition-all duration-300 shadow-lg text-xs space-y-2.5">
      <div className="flex items-center gap-2 pb-2 border-b border-white/10">
        <CheckCircle2 className="w-4 h-4 text-[#16D6A0]" />
        <span className="font-semibold text-white">Migration Complete</span>
      </div>
      <p className="text-[11px] text-[#A2AEA8] leading-relaxed">
        Batch CS-8820: <strong className="text-white">48,500 records</strong> committed to Salesforce Core with zero drops.
      </p>
    </div>
  );
}

/* =========================================================================
   VERTICAL MARQUEE GALLERY SECTION
   ========================================================================= */
export default function VerticalMarqueeGallery() {
  // Column 1 cards (Slow movement ~32s)
  const col1Cards = [
    <CardCsvUpload key="c1-1" />,
    <CardCustomerTable key="c1-2" />,
    <CardIngestionWorkflow key="c1-3" />,
    <CardImportHistory key="c1-4" />,
    <CardCustomerProfile key="c1-5" />,
  ];

  // Column 2 cards (Fast movement ~19s)
  const col2Cards = [
    <CardSchemaMapping key="c2-1" />,
    <CardDataTransformation key="c2-2" />,
    <CardQualityAnalytics key="c2-3" />,
    <CardDuplicateDetection key="c2-4" />,
    <CardValidationDiagnostics key="c2-5" />,
    <CardFieldConnector key="c2-6" />,
  ];

  // Column 3 cards (Medium movement ~25s)
  const col3Cards = [
    <CardMigrationProgress key="c3-1" />,
    <CardJobQueue key="c3-2" />,
    <CardErrorReporting key="c3-3" />,
    <CardMigrationAnalytics key="c3-4" />,
    <CardSuccessSummary key="c3-5" />,
  ];

  return (
    <section className="py-24 sm:py-28 bg-[#030907] text-white border-b border-white/10 relative overflow-hidden">
      {/* Background technical grid */}
      <div className="absolute inset-0 dark-technical-grid opacity-25 pointer-events-none" />

      {/* Emerald ambient lighting */}
      <div className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 w-[900px] h-[500px] bg-gradient-to-r from-[#16D6A0]/8 via-[#20B8A5]/10 to-[#16D6A0]/8 rounded-full blur-[140px] pointer-events-none" />

      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 relative z-10 space-y-14">
        {/* Section Heading */}
        <div className="max-w-3xl mx-auto text-center space-y-3.5">
          <div className="inline-flex items-center gap-2 px-3.5 py-1.5 rounded-full bg-[#0B1712]/90 border border-white/10 shadow-xs backdrop-blur-md">
            <span className="w-1.5 h-1.5 rounded-full bg-[#16D6A0] animate-pulse" />
            <span className="text-[11px] font-mono tracking-widest uppercase font-semibold text-[#A2AEA8]">
              THE CLIENTSYNC ECOSYSTEM
            </span>
          </div>

          <h2 className="text-3xl sm:text-4xl lg:text-5xl font-extrabold tracking-tight text-white leading-tight">
            Every data workflow.{' '}
            <br className="hidden sm:inline" />
            <span className="bg-gradient-to-r from-white via-[#9BE6C0] to-[#16D6A0] bg-clip-text text-transparent">
              One connected experience.
            </span>
          </h2>

          <p className="text-sm sm:text-base text-[#A2AEA8] max-w-xl mx-auto leading-relaxed">
            From raw customer records to reliable migrations, explore the workflows that make data management simpler.
          </p>
        </div>

        {/* THREE-COLUMN INFINITE MARQUEE VIEWPORT */}
        <div className="relative h-[650px] sm:h-[720px] overflow-hidden rounded-3xl border border-white/10 bg-[#07130F]/40 backdrop-blur-sm p-4 sm:p-6">
          {/* Top Fade Gradient Mask */}
          <div className="pointer-events-none absolute inset-x-0 top-0 h-32 bg-gradient-to-b from-[#030907] via-[#030907]/90 to-transparent z-20" />

          {/* Bottom Fade Gradient Mask */}
          <div className="pointer-events-none absolute inset-x-0 bottom-0 h-32 bg-gradient-to-t from-[#030907] via-[#030907]/90 to-transparent z-20" />

          {/* The Columns Grid: 2 cols on mobile, 3 cols on desktop */}
          <div className="grid grid-cols-2 md:grid-cols-3 gap-4 sm:gap-6 h-full relative z-10">
            {/* COLUMN 1 – Slow Movement (32s) */}
            <div className="overflow-hidden h-full group">
              <div className="flex flex-col gap-4 sm:gap-6 animate-marquee-slow group-hover:[animation-play-state:paused]">
                {/* First set */}
                {col1Cards}
                {/* Duplicated set for seamless loop */}
                {col1Cards}
              </div>
            </div>

            {/* COLUMN 2 – Fast Movement (19s) */}
            <div className="overflow-hidden h-full group">
              <div className="flex flex-col gap-4 sm:gap-6 animate-marquee-fast group-hover:[animation-play-state:paused]">
                {/* First set */}
                {col2Cards}
                {/* Duplicated set for seamless loop */}
                {col2Cards}
              </div>
            </div>

            {/* COLUMN 3 – Medium Movement (25s) (hidden on smallest screens, visible on md+) */}
            <div className="hidden md:block overflow-hidden h-full group">
              <div className="flex flex-col gap-4 sm:gap-6 animate-marquee-medium group-hover:[animation-play-state:paused]">
                {/* First set */}
                {col3Cards}
                {/* Duplicated set for seamless loop */}
                {col3Cards}
              </div>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
