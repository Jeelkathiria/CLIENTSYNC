import React from 'react';
import {
  UploadCloud,
  ArrowRightLeft,
  ShieldCheck,
  Activity,
  FileText,
  CheckCircle2,
  AlertTriangle,
  Download,
  Database
} from 'lucide-react';

export default function AlternatingFeatures() {
  return (
    <section id="features" className="py-24 bg-[#07130F] text-white border-b border-white/10 relative">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 space-y-24">
        {/* Section Header */}
        <div className="max-w-3xl mx-auto text-center space-y-3">
          <span className="text-[11px] uppercase font-mono font-semibold text-[#16D6A0] tracking-widest">
            CORE CAPABILITIES
          </span>
          <h2 className="text-2xl sm:text-3xl lg:text-4xl font-bold text-white tracking-tight">
            One platform. Every step of migration.
          </h2>
          <p className="text-sm text-[#A2AEA8] max-w-xl mx-auto leading-relaxed">
            From initial file ingestion to pre-flight schema enforcement and multi-destination synchronization.
          </p>
        </div>

        {/* FEATURE 01 – Seamless CSV Import */}
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-10 items-center">
          <div className="lg:col-span-5 space-y-4">
            <span className="text-xs font-mono font-bold text-[#16D6A0] px-2.5 py-1 rounded bg-[#16D6A0]/10 border border-[#16D6A0]/20">
              01 • INGESTION
            </span>
            <h3 className="text-2xl sm:text-3xl font-bold text-white tracking-tight">
              Seamless CSV Import
            </h3>
            <p className="text-sm font-medium text-[#9BE6C0] leading-snug">
              Bring your customer data into one organized workspace.
            </p>
            <p className="text-xs sm:text-sm text-[#A2AEA8] leading-relaxed">
              Drop any CSV file directly into your browser. ClientSync parses the file client-side using chunked streaming, detecting encoding variations, multi-line qualifiers, and delimiter quirks without transmitting your raw data to an unverified backend.
            </p>
            <ul className="space-y-2 text-xs text-[#A2AEA8] pt-2">
              <li className="flex items-center gap-2">
                <CheckCircle2 className="w-3.5 h-3.5 text-[#16D6A0] flex-shrink-0" />
                <span>Supports files up to 50 MB with zero browser freeze</span>
              </li>
              <li className="flex items-center gap-2">
                <CheckCircle2 className="w-3.5 h-3.5 text-[#16D6A0] flex-shrink-0" />
                <span>Instant column count and character encoding detection</span>
              </li>
            </ul>
          </div>

          {/* Feature 01 Visual Mockup */}
          <div className="lg:col-span-7">
            <div className="bg-[#0B1712] p-6 rounded-2xl border border-white/10 shadow-2xl space-y-4">
              <div className="border border-dashed border-[#16D6A0]/40 bg-[#030907] rounded-xl p-6 text-center">
                <div className="w-12 h-12 rounded-xl bg-[#16D6A0]/15 text-[#16D6A0] flex items-center justify-center mx-auto mb-3">
                  <UploadCloud className="w-6 h-6" />
                </div>
                <p className="text-sm font-semibold text-white">enterprise_sample_dataset.csv</p>
                <p className="text-xs text-[#75827B] mt-0.5">34.2 KB • 20 records detected • 11 columns mapped</p>
                <div className="mt-4 flex items-center justify-center gap-2">
                  <span className="text-[10px] font-semibold px-2 py-0.5 rounded bg-[#16D6A0]/15 text-[#16D6A0] border border-[#16D6A0]/30">
                    UTF-8 Validated
                  </span>
                  <span className="text-[10px] font-semibold px-2 py-0.5 rounded bg-white/10 text-white border border-white/15">
                    Auto-Delimited
                  </span>
                </div>
              </div>

              {/* Progress Simulation */}
              <div className="bg-[#030907] p-3.5 rounded-xl border border-white/10 space-y-1.5 text-xs">
                <div className="flex items-center justify-between font-medium">
                  <span className="text-[#A2AEA8] flex items-center gap-1.5">
                    <CheckCircle2 className="w-3.5 h-3.5 text-[#16D6A0]" />
                    <span>File parsed & sanitized cleanly in memory</span>
                  </span>
                  <span className="font-mono text-[#16D6A0]">100%</span>
                </div>
                <div className="w-full bg-white/10 rounded-full h-1.5 overflow-hidden">
                  <div className="bg-[#16D6A0] h-full w-full" />
                </div>
              </div>
            </div>
          </div>
        </div>

        {/* FEATURE 02 – Intelligent Schema Mapping */}
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-10 items-center">
          {/* Visual on Left */}
          <div className="lg:col-span-7 order-2 lg:order-1">
            <div className="bg-[#0B1712] p-5 rounded-2xl border border-white/10 shadow-2xl space-y-3">
              <div className="flex items-center justify-between pb-2 border-b border-white/10 text-xs">
                <span className="font-semibold text-white">Field Matching Rules</span>
                <span className="text-[10px] text-[#16D6A0] font-semibold">11 of 11 Fields Auto-Matched</span>
              </div>

              <div className="space-y-2 text-xs">
                <div className="bg-[#030907] p-3 rounded-xl border border-white/10 flex items-center justify-between">
                  <div className="flex items-center gap-2">
                    <span className="px-1.5 py-0.5 rounded text-[10px] font-mono bg-white/10 text-white">TXT</span>
                    <span className="font-mono font-medium text-white">Customer ID</span>
                  </div>
                  <ArrowRightLeft className="w-3.5 h-3.5 text-[#16D6A0]" />
                  <div className="flex items-center gap-2">
                    <span className="px-1.5 py-0.5 rounded text-[10px] font-mono bg-[#16D6A0]/15 text-[#16D6A0]">UUID</span>
                    <span className="font-semibold text-white">external_id (Key)</span>
                  </div>
                </div>

                <div className="bg-[#030907] p-3 rounded-xl border border-white/10 flex items-center justify-between">
                  <div className="flex items-center gap-2">
                    <span className="px-1.5 py-0.5 rounded text-[10px] font-mono bg-white/10 text-white">EMAIL</span>
                    <span className="font-mono font-medium text-white">Email</span>
                  </div>
                  <ArrowRightLeft className="w-3.5 h-3.5 text-[#16D6A0]" />
                  <div className="flex items-center gap-2">
                    <span className="px-1.5 py-0.5 rounded text-[10px] font-mono bg-[#16D6A0]/15 text-[#16D6A0]">EMAIL</span>
                    <span className="font-semibold text-white">contact_email</span>
                  </div>
                </div>

                <div className="bg-[#030907] p-3 rounded-xl border border-white/10 flex items-center justify-between">
                  <div className="flex items-center gap-2">
                    <span className="px-1.5 py-0.5 rounded text-[10px] font-mono bg-white/10 text-white">NUM</span>
                    <span className="font-mono font-medium text-white">ARR</span>
                  </div>
                  <ArrowRightLeft className="w-3.5 h-3.5 text-[#16D6A0]" />
                  <div className="flex items-center gap-2">
                    <span className="px-1.5 py-0.5 rounded text-[10px] font-mono bg-[#16D6A0]/15 text-[#16D6A0]">CURRENCY</span>
                    <span className="font-semibold text-white">contract_value</span>
                  </div>
                </div>
              </div>
            </div>
          </div>

          <div className="lg:col-span-5 space-y-4 order-1 lg:order-2">
            <span className="text-xs font-mono font-bold text-[#16D6A0] px-2.5 py-1 rounded bg-[#16D6A0]/10 border border-[#16D6A0]/20">
              02 • MAPPING
            </span>
            <h3 className="text-2xl sm:text-3xl font-bold text-white tracking-tight">
              Intelligent Schema Mapping
            </h3>
            <p className="text-sm font-medium text-[#9BE6C0] leading-snug">
              Match source fields to destination fields with a clear mapping workflow.
            </p>
            <p className="text-xs sm:text-sm text-[#A2AEA8] leading-relaxed">
              Auto-mapping algorithms recognize semantic synonyms like "Cust Email", "user_mail", "Organization", and "Company Name", linking them directly to destination object definitions with instant type reconciliation.
            </p>
            <ul className="space-y-2 text-xs text-[#A2AEA8] pt-2">
              <li className="flex items-center gap-2">
                <CheckCircle2 className="w-3.5 h-3.5 text-[#16D6A0] flex-shrink-0" />
                <span>Type casting for currencies, strings, timestamps, and Booleans</span>
              </li>
              <li className="flex items-center gap-2">
                <CheckCircle2 className="w-3.5 h-3.5 text-[#16D6A0] flex-shrink-0" />
                <span>Primary key deduplication rules</span>
              </li>
            </ul>
          </div>
        </div>

        {/* FEATURE 03 – Data Quality Validation */}
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-10 items-center">
          <div className="lg:col-span-5 space-y-4">
            <span className="text-xs font-mono font-bold text-[#16D6A0] px-2.5 py-1 rounded bg-[#16D6A0]/10 border border-[#16D6A0]/20">
              03 • VALIDATION
            </span>
            <h3 className="text-2xl sm:text-3xl font-bold text-white tracking-tight">
              Data Quality Validation
            </h3>
            <p className="text-sm font-medium text-[#9BE6C0] leading-snug">
              Identify missing fields, invalid records, and duplicate entries before migration.
            </p>
            <p className="text-xs sm:text-sm text-[#A2AEA8] leading-relaxed">
              Catch errors before they corrupt your downstream CRM or warehouse. ClientSync tests every cell against RFC email specifications, phone number formats, and null-constraint checks. Flagged records are gracefully quarantined with actionable notes.
            </p>
            <ul className="space-y-2 text-xs text-[#A2AEA8] pt-2">
              <li className="flex items-center gap-2">
                <CheckCircle2 className="w-3.5 h-3.5 text-[#16D6A0] flex-shrink-0" />
                <span>Spreadsheet cell highlighting for missing and malformed data</span>
              </li>
              <li className="flex items-center gap-2">
                <CheckCircle2 className="w-3.5 h-3.5 text-[#16D6A0] flex-shrink-0" />
                <span>Automated overall dataset health scoring</span>
              </li>
            </ul>
          </div>

          {/* Visual on Right */}
          <div className="lg:col-span-7">
            <div className="bg-[#0B1712] p-5 rounded-2xl border border-white/10 shadow-2xl space-y-3">
              <div className="flex items-center justify-between pb-3 border-b border-white/10">
                <div>
                  <p className="text-xs font-semibold text-white">Quality Diagnostics Report</p>
                  <p className="text-[11px] text-[#75827B]">20 rows evaluated • 0 fatal schema rejections</p>
                </div>
                <span className="text-xs font-bold text-[#16D6A0] bg-[#16D6A0]/10 px-2.5 py-1 rounded-full border border-[#16D6A0]/20">
                  98.4% Health Score
                </span>
              </div>

              <div className="grid grid-cols-3 gap-2.5 text-center text-xs">
                <div className="p-2.5 rounded-xl bg-[#16D6A0]/10 border border-[#16D6A0]/20">
                  <span className="text-[10px] uppercase font-semibold text-[#9BE6C0]">Clean Records</span>
                  <p className="text-base font-bold text-[#16D6A0] mt-0.5">18</p>
                </div>
                <div className="p-2.5 rounded-xl bg-[#E6A23C]/10 border border-[#E6A23C]/20">
                  <span className="text-[10px] uppercase font-semibold text-[#E6A23C]">Warnings</span>
                  <p className="text-base font-bold text-[#E6A23C] mt-0.5">2</p>
                </div>
                <div className="p-2.5 rounded-xl bg-[#E05D5D]/10 border border-[#E05D5D]/20">
                  <span className="text-[10px] uppercase font-semibold text-[#E05D5D]">Quarantined</span>
                  <p className="text-base font-bold text-[#E05D5D] mt-0.5">0</p>
                </div>
              </div>

              <div className="p-2.5 rounded-xl bg-[#030907] border border-white/10 text-[11px] flex items-center justify-between">
                <span className="flex items-center gap-2 text-[#A2AEA8]">
                  <AlertTriangle className="w-3.5 h-3.5 text-[#E6A23C]" />
                  Row 12: Missing optional phone field
                </span>
                <span className="text-[#16D6A0] font-semibold">Auto-Passed</span>
              </div>
            </div>
          </div>
        </div>

        {/* FEATURE 04 – Automated Migration Jobs */}
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-10 items-center">
          {/* Visual on Left */}
          <div className="lg:col-span-7 order-2 lg:order-1">
            <div className="bg-[#0B1712] p-5 rounded-2xl border border-white/10 shadow-2xl space-y-4">
              <div className="flex items-center justify-between border-b border-white/10 pb-3">
                <div className="flex items-center gap-2">
                  <div className="w-2 h-2 rounded-full bg-[#16D6A0] animate-pulse" />
                  <span className="text-xs font-semibold text-white">HubSpot Enterprise Stream</span>
                </div>
                <span className="text-[10px] font-mono text-[#9BE6C0]">Throughput: 12,500 rec/sec</span>
              </div>

              <div className="space-y-1.5">
                <div className="flex justify-between text-xs text-[#A2AEA8]">
                  <span>Batch Chunk 8 of 10</span>
                  <span className="text-[#16D6A0] font-mono font-semibold">80% Ingested</span>
                </div>
                <div className="w-full bg-[#030907] rounded-full h-2 overflow-hidden border border-white/5">
                  <div className="bg-[#16D6A0] h-full w-4/5 transition-all duration-500" />
                </div>
              </div>

              <div className="grid grid-cols-3 gap-2 pt-1 text-[11px]">
                <div className="p-2.5 rounded-xl bg-[#030907] border border-white/10 text-center">
                  <span className="text-[#75827B] block text-[10px]">Elapsed Time</span>
                  <span className="font-mono text-white font-semibold">42 seconds</span>
                </div>
                <div className="p-2.5 rounded-xl bg-[#030907] border border-white/10 text-center">
                  <span className="text-[#75827B] block text-[10px]">Estimated ETA</span>
                  <span className="font-mono text-white font-semibold">11 seconds</span>
                </div>
                <div className="p-2.5 rounded-xl bg-[#030907] border border-white/10 text-center">
                  <span className="text-[#75827B] block text-[10px]">Destination</span>
                  <span className="text-[#16D6A0] font-semibold">Live CRM Core</span>
                </div>
              </div>
            </div>
          </div>

          <div className="lg:col-span-5 space-y-4 order-1 lg:order-2">
            <span className="text-xs font-mono font-bold text-[#16D6A0] px-2.5 py-1 rounded bg-[#16D6A0]/10 border border-[#16D6A0]/20">
              04 • AUTOMATION
            </span>
            <h3 className="text-2xl sm:text-3xl font-bold text-white tracking-tight">
              Automated Migration Jobs
            </h3>
            <p className="text-sm font-medium text-[#9BE6C0] leading-snug">
              Monitor background migration jobs and follow every record through the process.
            </p>
            <p className="text-xs sm:text-sm text-[#A2AEA8] leading-relaxed">
              Execute migrations without locking up your workspace. Real-time background workers stream records in configurable batch chunks, providing continuous throughput metrics, estimated time of arrival, and zero downtime.
            </p>
            <ul className="space-y-2 text-xs text-[#A2AEA8] pt-2">
              <li className="flex items-center gap-2">
                <CheckCircle2 className="w-3.5 h-3.5 text-[#16D6A0] flex-shrink-0" />
                <span>Rate-limiting aware connectors for Salesforce, HubSpot & Stripe</span>
              </li>
              <li className="flex items-center gap-2">
                <CheckCircle2 className="w-3.5 h-3.5 text-[#16D6A0] flex-shrink-0" />
                <span>Live execution progress telemetry</span>
              </li>
            </ul>
          </div>
        </div>

        {/* FEATURE 05 – Detailed Error Reports */}
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-10 items-center">
          <div className="lg:col-span-5 space-y-4">
            <span className="text-xs font-mono font-bold text-[#16D6A0] px-2.5 py-1 rounded bg-[#16D6A0]/10 border border-[#16D6A0]/20">
              05 • REPORTING
            </span>
            <h3 className="text-2xl sm:text-3xl font-bold text-white tracking-tight">
              Detailed Error Reports
            </h3>
            <p className="text-sm font-medium text-[#9BE6C0] leading-snug">
              Understand failed records and access clear reports to resolve issues.
            </p>
            <p className="text-xs sm:text-sm text-[#A2AEA8] leading-relaxed">
              No more guessing why rows failed. ClientSync produces granular audit logs that categorize syntax errors, format warnings, and foreign key conflicts with exact CSV row numbers. Download dedicated quarantine reports to share directly with your clients.
            </p>
            <ul className="space-y-2 text-xs text-[#A2AEA8] pt-2">
              <li className="flex items-center gap-2">
                <CheckCircle2 className="w-3.5 h-3.5 text-[#16D6A0] flex-shrink-0" />
                <span>Downloadable CSV quarantine reports with inline correction guidance</span>
              </li>
              <li className="flex items-center gap-2">
                <CheckCircle2 className="w-3.5 h-3.5 text-[#16D6A0] flex-shrink-0" />
                <span>1-click re-run for reconciled rows</span>
              </li>
            </ul>
          </div>

          {/* Visual on Right */}
          <div className="lg:col-span-7">
            <div className="bg-[#0B1712] p-5 rounded-2xl border border-white/10 shadow-2xl space-y-3">
              <div className="flex items-center justify-between pb-2 border-b border-white/10">
                <div className="flex items-center gap-2">
                  <FileText className="w-4 h-4 text-[#16D6A0]" />
                  <span className="text-xs font-semibold text-white">quarantine_audit_log.csv</span>
                </div>
                <span className="inline-flex items-center gap-1 text-[11px] font-semibold text-[#16D6A0]">
                  <Download className="w-3 h-3" /> Export Audit Log
                </span>
              </div>

              <div className="border border-white/10 rounded-xl overflow-hidden text-xs bg-[#030907]">
                <div className="bg-white/5 px-3 py-2 border-b border-white/10 font-semibold text-[#75827B] flex items-center justify-between text-[11px]">
                  <span>Error Diagnostics Stream</span>
                  <span>Row #</span>
                </div>
                <div className="divide-y divide-white/10 text-[11px]">
                  <div className="p-2.5 flex items-start justify-between bg-[#E05D5D]/5">
                    <div>
                      <p className="font-semibold text-[#E05D5D]">Invalid RFC-5322 Email Syntax</p>
                      <p className="text-[#A2AEA8] font-mono text-[10px]">Value: "j.doe@company..com"</p>
                    </div>
                    <span className="font-mono text-[#75827B]">Row 42</span>
                  </div>
                  <div className="p-2.5 flex items-start justify-between bg-[#E6A23C]/5">
                    <div>
                      <p className="font-semibold text-[#E6A23C]">Truncated Telephone Digits</p>
                      <p className="text-[#A2AEA8] font-mono text-[10px]">Value: "+1 415 5"</p>
                    </div>
                    <span className="font-mono text-[#75827B]">Row 89</span>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
