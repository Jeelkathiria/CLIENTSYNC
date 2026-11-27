import React from 'react';
import { Link } from 'react-router-dom';
import {
  ArrowRight,
  Sparkles,
  LayoutDashboard,
  UploadCloud,
  History,
  Users,
  Settings,
  Table,
  CheckCircle2,
  AlertCircle,
  Activity,
  FileSpreadsheet,
  ChevronRight,
  TrendingUp,
  Layers,
  ShieldCheck
} from 'lucide-react';
import ClientSyncLogo, { ClientSyncIcon } from '../common/ClientSyncLogo';

export default function HeroSection() {
  const scrollToExplore = (e) => {
    e.preventDefault();
    const element = document.getElementById('value-strip');
    if (element) {
      const topOffset = element.getBoundingClientRect().top + window.pageYOffset - 80;
      window.scrollTo({ top: topOffset, behavior: 'smooth' });
    }
  };

  return (
    <section className="relative pt-32 pb-20 md:pt-40 md:pb-28 bg-[#030907] text-white overflow-hidden">
      {/* Technical fine grid background */}
      <div className="absolute inset-0 dark-technical-grid opacity-30 pointer-events-none" />

      {/* Ambient radial emerald lighting in top-center */}
      <div className="absolute top-1/4 left-1/2 -translate-x-1/2 -translate-y-1/2 w-[700px] h-[450px] bg-gradient-to-b from-[#16D6A0]/15 via-[#20B8A5]/8 to-transparent rounded-full blur-[120px] pointer-events-none" />

      {/* Floating ambient particles */}
      <div className="absolute top-36 left-1/4 w-1.5 h-1.5 rounded-full bg-[#16D6A0] opacity-60 animate-particle pointer-events-none" />
      <div className="absolute top-48 right-1/4 w-1 h-1 rounded-full bg-white opacity-40 animate-particle pointer-events-none" style={{ animationDelay: '2s' }} />
      <div className="absolute top-72 left-1/6 w-1 h-1 rounded-full bg-[#20B8A5] opacity-50 animate-particle pointer-events-none" style={{ animationDelay: '3.5s' }} />
      <div className="absolute top-80 right-1/5 w-1.5 h-1.5 rounded-full bg-[#9BE6C0] opacity-40 animate-particle pointer-events-none" style={{ animationDelay: '1.2s' }} />

      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 relative z-10">
        {/* CENTERED HERO COPY */}
        <div className="max-w-4xl mx-auto text-center space-y-7">
          {/* Small pill badge */}
          <div className="inline-flex items-center gap-2 px-3.5 py-1.5 rounded-full bg-[#0B1712]/90 border border-white/10 shadow-xs backdrop-blur-md">
            <span className="w-1.5 h-1.5 rounded-full bg-[#16D6A0] animate-pulse" />
            <span className="text-[11px] font-mono tracking-widest uppercase font-semibold text-[#A2AEA8]">
              DATA MIGRATION, REIMAGINED
            </span>
          </div>

          {/* Main Headline */}
          <h1 className="text-4xl sm:text-6xl lg:text-[4.5rem] font-extrabold tracking-tight leading-[1.08] text-white">
            Move Your Data.{' '}
            <br className="hidden sm:inline" />
            <span className="bg-gradient-to-r from-white via-[#9BE6C0] to-[#16D6A0] bg-clip-text text-transparent">
              Transform Your Workflow.
            </span>
          </h1>

          {/* Supporting Description */}
          <p className="text-sm sm:text-base lg:text-lg text-[#A2AEA8] max-w-2xl mx-auto leading-relaxed font-normal">
            Import, clean, validate, and migrate customer data through one intelligent workspace. Less manual work. More confidence in every record.
          </p>

          {/* Centered CTA Buttons */}
          <div className="pt-2 flex flex-col sm:flex-row items-center justify-center gap-3.5">
            <Link
              to="/app"
              className="w-full sm:w-auto inline-flex items-center justify-center gap-2 px-6 py-3.5 rounded-full text-xs font-semibold text-[#030907] bg-white hover:bg-[#F4F6F8] shadow-emerald-button hover:shadow-emerald-glow transition-all duration-200 transform hover:-translate-y-0.5"
            >
              <span>Get Started</span>
              <ArrowRight className="w-3.5 h-3.5" />
            </Link>

            <a
              href="#value-strip"
              onClick={scrollToExplore}
              className="w-full sm:w-auto inline-flex items-center justify-center gap-2 px-6 py-3.5 rounded-full text-xs font-medium text-white bg-white/[0.04] hover:bg-white/[0.08] border border-white/15 hover:border-white/25 transition-all duration-200"
            >
              <span>Explore Platform</span>
              <ChevronRight className="w-3.5 h-3.5 text-[#75827B]" />
            </a>
          </div>

          {/* Subtle micro-trust indicators */}
          <div className="pt-3 flex items-center justify-center gap-6 text-[11px] text-[#75827B]">
            <span className="flex items-center gap-1.5">
              <ShieldCheck className="w-3.5 h-3.5 text-[#16D6A0]" />
              Pre-flight Schema Safety
            </span>
            <span>•</span>
            <span className="flex items-center gap-1.5">
              <CheckCircle2 className="w-3.5 h-3.5 text-[#16D6A0]" />
              Zero Server Storage
            </span>
            <span>•</span>
            <span className="hidden sm:inline">Instant CSV Streaming</span>
          </div>
        </div>

        {/* HERO PRODUCT MOCKUP – VISUAL CENTERPIECE */}
        <div id="mockup" className="mt-16 sm:mt-20 relative">
          {/* Atmospheric emerald lighting bloom behind the dashboard */}
          <div className="absolute -top-12 left-1/2 -translate-x-1/2 w-full max-w-4xl h-72 bg-gradient-to-b from-[#16D6A0]/20 via-[#20B8A5]/10 to-transparent blur-[90px] rounded-full pointer-events-none -z-10" />

          {/* Main Dashboard Window Container */}
          <div className="bg-[#0B1712]/90 border border-white/15 rounded-2xl shadow-mockup-glow overflow-hidden backdrop-blur-xl transform transition-transform duration-500 hover:border-white/25">
            {/* Top Browser/Window Chrome */}
            <div className="px-4 py-3 bg-[#07130F] border-b border-white/10 flex items-center justify-between">
              {/* Window Controls */}
              <div className="flex items-center gap-2">
                <div className="w-2.5 h-2.5 rounded-full bg-[#E05D5D]/80" />
                <div className="w-2.5 h-2.5 rounded-full bg-[#E6A23C]/80" />
                <div className="w-2.5 h-2.5 rounded-full bg-[#16A37A]/80" />
                <span className="ml-3 font-mono text-[11px] text-[#75827B] hidden sm:inline">ClientSync Workspace Enterprise</span>
              </div>

              {/* URL Bar Pill */}
              <div className="flex items-center gap-1.5 px-3 py-1 rounded-md bg-[#030907] border border-white/10 text-[10px] text-[#A2AEA8] font-mono">
                <span className="w-1.5 h-1.5 rounded-full bg-[#16D6A0] animate-pulse" />
                <span>app.clientsync.io/overview</span>
              </div>

              {/* Right status badge */}
              <div className="flex items-center gap-1.5 text-[10px] font-semibold text-[#16D6A0] bg-[#16D6A0]/10 px-2 py-0.5 rounded border border-[#16D6A0]/25">
                <Activity className="w-3 h-3 text-[#16D6A0]" />
                <span>LIVE PIPELINE</span>
              </div>
            </div>

            {/* Mockup Interior Grid: Sidebar on Left + Main Canvas on Right */}
            <div className="grid grid-cols-1 md:grid-cols-12 min-h-[460px]">
              {/* Mini Left Sidebar (3 Cols on Desktop) */}
              <div className="hidden md:flex md:col-span-3 lg:col-span-2 bg-[#07130F]/90 border-r border-white/10 p-4 flex-col justify-between">
                <div className="space-y-5">
                  {/* Brand Logo in Mockup */}
                  <div className="flex items-center gap-2 px-1">
                    <ClientSyncIcon size={26} variant="dark" />
                    <span className="font-bold text-xs tracking-tight text-white">ClientSync</span>
                  </div>

                  {/* Nav links */}
                  <div className="space-y-1 text-xs">
                    <div className="flex items-center gap-2.5 px-2.5 py-1.5 rounded-lg bg-[#20B8A5]/15 text-[#16D6A0] border-l-2 border-[#16D6A0] font-semibold">
                      <LayoutDashboard className="w-3.5 h-3.5" />
                      <span>Overview</span>
                    </div>
                    <div className="flex items-center gap-2.5 px-2.5 py-1.5 rounded-lg text-[#A2AEA8] hover:text-white transition-colors">
                      <UploadCloud className="w-3.5 h-3.5" />
                      <span>New Import</span>
                    </div>
                    <div className="flex items-center gap-2.5 px-2.5 py-1.5 rounded-lg text-[#A2AEA8] hover:text-white transition-colors">
                      <Table className="w-3.5 h-3.5" />
                      <span>Data Preview</span>
                    </div>
                    <div className="flex items-center gap-2.5 px-2.5 py-1.5 rounded-lg text-[#A2AEA8] hover:text-white transition-colors">
                      <History className="w-3.5 h-3.5" />
                      <span>Import History</span>
                    </div>
                    <div className="flex items-center gap-2.5 px-2.5 py-1.5 rounded-lg text-[#A2AEA8] hover:text-white transition-colors">
                      <Users className="w-3.5 h-3.5" />
                      <span>Customers</span>
                    </div>
                    <div className="flex items-center gap-2.5 px-2.5 py-1.5 rounded-lg text-[#A2AEA8] hover:text-white transition-colors">
                      <Settings className="w-3.5 h-3.5" />
                      <span>Settings</span>
                    </div>
                  </div>
                </div>

                {/* Bottom User in Mockup */}
                <div className="p-2 rounded-lg bg-[#030907]/60 border border-white/5 flex items-center gap-2">
                  <div className="w-6 h-6 rounded-full bg-[#16D6A0]/20 text-[#16D6A0] font-bold text-[10px] flex items-center justify-center">
                    AM
                  </div>
                  <div className="truncate">
                    <p className="text-[11px] font-medium text-white truncate leading-tight">Alex Mercer</p>
                    <p className="text-[9px] text-[#75827B] truncate">Admin Seat</p>
                  </div>
                </div>
              </div>

              {/* Main Workspace Canvas (9/10 Cols) */}
              <div className="md:col-span-9 lg:col-span-10 p-4 sm:p-6 space-y-4 bg-[#030907]/40">
                {/* Active Migration Alert Banner */}
                <div className="p-3.5 rounded-xl bg-gradient-to-r from-[#0B1712] to-[#07130F] border border-white/10 flex items-center justify-between shadow-sm">
                  <div className="flex items-center gap-3 min-w-0">
                    <div className="w-8 h-8 rounded-lg bg-[#16D6A0]/15 text-[#16D6A0] flex items-center justify-center flex-shrink-0">
                      <Activity className="w-4 h-4 animate-spin text-[#16D6A0]" style={{ animationDuration: '4s' }} />
                    </div>
                    <div className="truncate">
                      <p className="text-xs font-semibold text-white truncate flex items-center gap-2">
                        <span>enterprise_accounts_q4.csv</span>
                        <span className="text-[10px] font-mono px-1.5 py-0.2 rounded bg-white/10 text-[#9BE6C0]">Batch #CS-9041</span>
                      </p>
                      <p className="text-[11px] text-[#A2AEA8] truncate mt-0.5">
                        Synchronizing 48,500 customer records into HubSpot CRM • 98.8% health
                      </p>
                    </div>
                  </div>
                  <div className="text-right flex-shrink-0 pl-3">
                    <span className="text-xs font-mono font-bold text-[#16D6A0]">94% Ingested</span>
                    <p className="text-[10px] text-[#75827B]">ETA: 12 seconds</p>
                  </div>
                </div>

                {/* 4 Top KPI Cards */}
                <div className="grid grid-cols-2 lg:grid-cols-4 gap-3">
                  <div className="p-3 rounded-xl bg-[#0B1712] border border-white/10 hover:border-white/20 transition-colors">
                    <span className="text-[10px] uppercase font-semibold text-[#75827B] tracking-wider">Total Imports</span>
                    <p className="text-xl sm:text-2xl font-bold text-white font-mono mt-1">142</p>
                    <span className="text-[10px] font-medium text-[#16D6A0]">+18.2% vs last month</span>
                  </div>
                  <div className="p-3 rounded-xl bg-[#0B1712] border border-white/10 hover:border-white/20 transition-colors">
                    <span className="text-[10px] uppercase font-semibold text-[#75827B] tracking-wider">Records Processed</span>
                    <p className="text-xl sm:text-2xl font-bold text-white font-mono mt-1">1,489,200</p>
                    <span className="text-[10px] font-medium text-[#16D6A0]">+24.5% volume</span>
                  </div>
                  <div className="p-3 rounded-xl bg-[#0B1712] border border-white/10 hover:border-[#16D6A0]/40 transition-colors">
                    <span className="text-[10px] uppercase font-semibold text-[#75827B] tracking-wider">Successful Records</span>
                    <p className="text-xl sm:text-2xl font-bold text-[#16D6A0] font-mono mt-1">1,452,820</p>
                    <span className="text-[10px] font-medium text-[#9BE6C0]">97.55% accuracy</span>
                  </div>
                  <div className="p-3 rounded-xl bg-[#0B1712] border border-white/10 hover:border-white/20 transition-colors">
                    <span className="text-[10px] uppercase font-semibold text-[#75827B] tracking-wider">Failed / Quarantined</span>
                    <p className="text-xl sm:text-2xl font-bold text-[#E05D5D] font-mono mt-1">36,380</p>
                    <span className="text-[10px] font-medium text-[#75827B]">Quarantined safely</span>
                  </div>
                </div>

                {/* Middle Split: Migration Activity Chart + Data Quality Donut */}
                <div className="grid grid-cols-1 lg:grid-cols-12 gap-3.5">
                  {/* Left 8 Cols: Migration Activity Chart Curve */}
                  <div className="lg:col-span-8 p-4 rounded-xl bg-[#0B1712] border border-white/10 flex flex-col justify-between">
                    <div className="flex items-center justify-between pb-3 border-b border-white/10">
                      <div>
                        <p className="text-xs font-semibold text-white">Migration Activity</p>
                        <p className="text-[10px] text-[#75827B]">Records processed over time (Last 7 Days)</p>
                      </div>
                      <div className="flex items-center gap-1.5 text-[10px] font-medium text-[#A2AEA8] bg-white/5 px-2 py-0.5 rounded border border-white/10">
                        <span className="w-1.5 h-1.5 rounded-full bg-[#16D6A0]" />
                        <span>Peak: 94,000 / day</span>
                      </div>
                    </div>

                    {/* SVG Vector Line & Area Curve */}
                    <div className="h-28 w-full pt-3">
                      <svg className="w-full h-full overflow-visible" viewBox="0 0 500 100" preserveAspectRatio="none">
                        <defs>
                          <linearGradient id="heroTealArea" x1="0" y1="0" x2="0" y2="1">
                            <stop offset="0%" stopColor="#16D6A0" stopOpacity="0.35" />
                            <stop offset="90%" stopColor="#16D6A0" stopOpacity="0.0" />
                          </linearGradient>
                          <filter id="heroLineGlow">
                            <feDropShadow dx="0" dy="0" stdDeviation="2" floodColor="#16D6A0" floodOpacity="0.7" />
                          </filter>
                        </defs>
                        {/* Grid lines */}
                        <line x1="0" y1="20" x2="500" y2="20" stroke="rgba(255,255,255,0.06)" strokeDasharray="3 3" />
                        <line x1="0" y1="50" x2="500" y2="50" stroke="rgba(255,255,255,0.06)" strokeDasharray="3 3" />
                        <line x1="0" y1="80" x2="500" y2="80" stroke="rgba(255,255,255,0.06)" strokeDasharray="3 3" />

                        {/* Area Fill */}
                        <path
                          d="M 0 85 Q 70 70, 140 50 T 280 20 T 380 35 T 500 15 L 500 100 L 0 100 Z"
                          fill="url(#heroTealArea)"
                        />
                        {/* Glow Line */}
                        <path
                          d="M 0 85 Q 70 70, 140 50 T 280 20 T 380 35 T 500 15"
                          fill="none"
                          stroke="#16D6A0"
                          strokeWidth="2.5"
                          strokeLinecap="round"
                          filter="url(#heroLineGlow)"
                        />
                        {/* Peak node */}
                        <circle cx="280" cy="20" r="4" fill="#FFFFFF" stroke="#16D6A0" strokeWidth="2" />
                      </svg>
                    </div>

                    <div className="flex items-center justify-between text-[10px] text-[#75827B] pt-2 border-t border-white/5 font-mono">
                      <span>Mon</span>
                      <span>Tue</span>
                      <span>Wed</span>
                      <span className="text-[#16D6A0] font-semibold">Thu (Peak)</span>
                      <span>Fri</span>
                      <span>Sat</span>
                      <span>Sun</span>
                    </div>
                  </div>

                  {/* Right 4 Cols: Data Quality Overview Donut */}
                  <div className="lg:col-span-4 p-4 rounded-xl bg-[#0B1712] border border-white/10 flex flex-col justify-between">
                    <div>
                      <p className="text-xs font-semibold text-white">Data Quality</p>
                      <p className="text-[10px] text-[#75827B]">Pre-flight accuracy rate</p>
                    </div>

                    {/* Donut representation */}
                    <div className="relative h-24 flex items-center justify-center my-1">
                      <svg className="w-24 h-24 transform -rotate-90">
                        <circle
                          cx="48"
                          cy="48"
                          r="38"
                          stroke="rgba(255, 255, 255, 0.08)"
                          strokeWidth="7"
                          fill="transparent"
                        />
                        <circle
                          cx="48"
                          cy="48"
                          r="38"
                          stroke="#16D6A0"
                          strokeWidth="7"
                          strokeDasharray="238"
                          strokeDashoffset="6"
                          strokeLinecap="round"
                          fill="transparent"
                        />
                      </svg>
                      <div className="absolute inset-0 flex flex-col items-center justify-center text-center">
                        <span className="text-base font-bold font-mono text-white leading-none">97.6%</span>
                        <span className="text-[8px] uppercase tracking-wider text-[#75827B] mt-0.5">HEALTH</span>
                      </div>
                    </div>

                    <div className="space-y-1.5 text-[10px] pt-2 border-t border-white/5">
                      <div className="flex items-center justify-between">
                        <span className="text-[#A2AEA8] flex items-center gap-1.5">
                          <span className="w-1.5 h-1.5 rounded-full bg-[#16D6A0]" /> Valid Records
                        </span>
                        <span className="font-mono text-white">97.55%</span>
                      </div>
                      <div className="flex items-center justify-between">
                        <span className="text-[#A2AEA8] flex items-center gap-1.5">
                          <span className="w-1.5 h-1.5 rounded-full bg-[#E05D5D]" /> Quarantined
                        </span>
                        <span className="font-mono text-white">2.45%</span>
                      </div>
                    </div>
                  </div>
                </div>

                {/* Bottom Recent Imports Row */}
                <div className="p-3 rounded-xl bg-[#0B1712] border border-white/10 flex items-center justify-between text-xs">
                  <div className="flex items-center gap-2.5 min-w-0">
                    <FileSpreadsheet className="w-4 h-4 text-[#16D6A0] flex-shrink-0" />
                    <span className="font-medium text-white truncate text-[11px]">
                      global_crm_customers_migration.csv (125,000 records)
                    </span>
                  </div>
                  <div className="flex items-center gap-3">
                    <span className="text-[10px] text-[#75827B] font-mono hidden sm:inline">HubSpot Enterprise</span>
                    <span className="px-2 py-0.5 rounded-full text-[10px] font-semibold bg-[#16D6A0]/15 text-[#16D6A0] border border-[#16D6A0]/30">
                      Completed
                    </span>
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
