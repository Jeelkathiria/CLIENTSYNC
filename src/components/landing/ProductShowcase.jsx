import React, { useState } from 'react';
import { Link } from 'react-router-dom';
import {
  CheckCircle2,
  BarChart3,
  Table,
  FileText,
  ArrowRight,
  ShieldCheck,
  Activity,
  Layers,
  Sparkles
} from 'lucide-react';

export default function ProductShowcase() {
  const [activeTab, setActiveTab] = useState('overview');

  const features = [
    {
      title: 'Centralized import management.',
      desc: 'Track every CSV batch, initiated team member, and target system in a unified audit log.',
    },
    {
      title: 'Real-time processing visibility.',
      desc: 'Watch records stream into destination tables with live batch indicators and zero silent failures.',
    },
    {
      title: 'Data quality insights.',
      desc: 'Instant health scores, missing field flags, and automated email/phone syntax verification.',
    },
    {
      title: 'Clear error reporting.',
      desc: 'Isolate quarantined records with exact row-level explanations and 1-click CSV export.',
    },
  ];

  return (
    <section id="showcase" className="py-24 bg-[#07130F] text-white border-b border-white/10 relative">
      {/* Emerald ambient lighting halo */}
      <div className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 w-[700px] h-[350px] bg-[#16D6A0]/8 blur-[120px] pointer-events-none" />

      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 space-y-16 relative z-10">
        {/* Section Header */}
        <div className="max-w-3xl mx-auto text-center space-y-3">
          <span className="text-[11px] uppercase font-mono font-semibold text-[#16D6A0] tracking-widest">
            COMPLETE VISIBILITY
          </span>
          <h2 className="text-2xl sm:text-3xl lg:text-4xl font-bold text-white tracking-tight">
            See every record. Control every migration.
          </h2>
          <p className="text-sm text-[#A2AEA8] max-w-xl mx-auto leading-relaxed">
            Explore the ClientSync interface engineered for technical onboarding teams, data operations, and customer success engineers.
          </p>
        </div>

        {/* Tab Selector */}
        <div className="flex items-center justify-center">
          <div className="inline-flex items-center bg-[#0B1712] p-1.5 rounded-full border border-white/10 shadow-lg text-xs font-medium">
            <button
              onClick={() => setActiveTab('overview')}
              className={`flex items-center gap-2 px-4 py-2 rounded-full transition-all ${
                activeTab === 'overview'
                  ? 'bg-white text-[#030907] font-semibold shadow-emerald-button'
                  : 'text-[#A2AEA8] hover:text-white'
              }`}
            >
              <BarChart3 className="w-3.5 h-3.5" />
              <span>Migration Analytics</span>
            </button>
            <button
              onClick={() => setActiveTab('preview')}
              className={`flex items-center gap-2 px-4 py-2 rounded-full transition-all ${
                activeTab === 'preview'
                  ? 'bg-white text-[#030907] font-semibold shadow-emerald-button'
                  : 'text-[#A2AEA8] hover:text-white'
              }`}
            >
              <Table className="w-3.5 h-3.5" />
              <span>Spreadsheet Preview</span>
            </button>
            <button
              onClick={() => setActiveTab('audit')}
              className={`flex items-center gap-2 px-4 py-2 rounded-full transition-all ${
                activeTab === 'audit'
                  ? 'bg-white text-[#030907] font-semibold shadow-emerald-button'
                  : 'text-[#A2AEA8] hover:text-white'
              }`}
            >
              <FileText className="w-3.5 h-3.5" />
              <span>Execution Audit Logs</span>
            </button>
          </div>
        </div>

        {/* Showcase Grid: Bullets on Left + Large Dark Container on Right */}
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-center">
          {/* Feature List (Left 4 Cols) */}
          <div className="lg:col-span-4 space-y-4">
            <h3 className="text-xl font-bold text-white tracking-tight mb-2">
              Built for production workloads
            </h3>

            {features.map((f, i) => (
              <div
                key={i}
                className="p-4 rounded-xl border border-white/10 bg-[#0B1712]/80 hover:border-[#16D6A0]/40 transition-all backdrop-blur-md"
              >
                <h4 className="text-xs font-semibold text-white flex items-center gap-2 mb-1">
                  <CheckCircle2 className="w-3.5 h-3.5 text-[#16D6A0] flex-shrink-0" />
                  <span>{f.title}</span>
                </h4>
                <p className="text-[11px] text-[#A2AEA8] leading-relaxed pl-5.5">
                  {f.desc}
                </p>
              </div>
            ))}

            <div className="pt-2">
              <Link
                to="/app"
                className="inline-flex items-center gap-2 px-5 py-2.5 rounded-full text-xs font-semibold text-[#030907] bg-white hover:bg-[#F4F6F8] shadow-emerald-button transition-all"
              >
                <span>Launch Interactive Demo</span>
                <ArrowRight className="w-3.5 h-3.5" />
              </Link>
            </div>
          </div>

          {/* Focal Point Large Product Mockup (Right 8 Cols) */}
          <div className="lg:col-span-8">
            <div className="bg-[#0B1712] rounded-2xl border border-white/15 shadow-2xl overflow-hidden text-xs">
              {/* Window Header */}
              <div className="px-5 py-3 bg-[#07130F] border-b border-white/10 flex items-center justify-between">
                <div className="flex items-center gap-2">
                  <div className="w-2.5 h-2.5 rounded-full bg-[#E05D5D]/80" />
                  <div className="w-2.5 h-2.5 rounded-full bg-[#E6A23C]/80" />
                  <div className="w-2.5 h-2.5 rounded-full bg-[#16A37A]/80" />
                  <span className="ml-2 font-mono text-[11px] text-[#75827B]">ClientSync Enterprise Workspace</span>
                </div>
                <span className="text-[10px] font-semibold text-[#16D6A0] px-2 py-0.5 rounded bg-[#16D6A0]/10 border border-[#16D6A0]/25">
                  {activeTab === 'overview' ? 'OVERVIEW DASHBOARD' : activeTab === 'preview' ? 'SPREADSHEET GRID' : 'AUDIT CONSOLE'}
                </span>
              </div>

              {/* Dynamic View based on Active Tab */}
              <div className="p-6 bg-[#030907]/60 space-y-4">
                {activeTab === 'overview' && (
                  <div className="space-y-4">
                    {/* Top KPI Cards in Mockup */}
                    <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
                      <div className="bg-[#0B1712] p-3 rounded-xl border border-white/10">
                        <span className="text-[10px] font-semibold text-[#75827B] uppercase">Total Imports</span>
                        <p className="text-xl font-bold text-white mt-1 font-mono">142</p>
                        <span className="text-[10px] text-[#16D6A0] font-medium">+18.2% vs last mo</span>
                      </div>
                      <div className="bg-[#0B1712] p-3 rounded-xl border border-white/10">
                        <span className="text-[10px] font-semibold text-[#75827B] uppercase">Records Processed</span>
                        <p className="text-xl font-bold text-white mt-1 font-mono">1,489,200</p>
                        <span className="text-[10px] text-[#16D6A0] font-medium">+24.5% volume</span>
                      </div>
                      <div className="bg-[#0B1712] p-3 rounded-xl border border-white/10">
                        <span className="text-[10px] font-semibold text-[#75827B] uppercase">Clean Ingestion</span>
                        <p className="text-xl font-bold text-[#16D6A0] mt-1 font-mono">1,452,820</p>
                        <span className="text-[10px] text-[#16D6A0] font-medium">97.55% accuracy</span>
                      </div>
                      <div className="bg-[#0B1712] p-3 rounded-xl border border-white/10">
                        <span className="text-[10px] font-semibold text-[#75827B] uppercase">Quarantined</span>
                        <p className="text-xl font-bold text-[#E05D5D] mt-1 font-mono">36,380</p>
                        <span className="text-[10px] text-[#75827B] font-medium">Flagged for review</span>
                      </div>
                    </div>

                    {/* Analytics Activity Box */}
                    <div className="bg-[#0B1712] p-4 rounded-xl border border-white/10 space-y-3">
                      <div className="flex items-center justify-between pb-2 border-b border-white/10">
                        <div>
                          <p className="font-semibold text-white text-xs">Migration Throughput (Last 7 Days)</p>
                          <p className="text-[11px] text-[#75827B]">Daily record volume successfully committed to downstream targets</p>
                        </div>
                        <span className="text-[10px] font-mono px-2 py-0.5 rounded bg-white/5 text-[#9BE6C0] border border-white/10">
                          Peak: 94,000 / day
                        </span>
                      </div>

                      {/* Chart Bars */}
                      <div className="grid grid-cols-7 gap-2 items-end h-32 pt-4 px-2">
                        {[
                          { day: 'Mon', h: '45%', val: '42k' },
                          { day: 'Tue', h: '60%', val: '58k' },
                          { day: 'Wed', h: '75%', val: '72k' },
                          { day: 'Thu', h: '100%', val: '94k' },
                          { day: 'Fri', h: '85%', val: '81k' },
                          { day: 'Sat', h: '30%', val: '28k' },
                          { day: 'Sun', h: '20%', val: '19k' },
                        ].map((bar, idx) => (
                          <div key={idx} className="flex flex-col items-center gap-1.5 h-full justify-end">
                            <span className="text-[9px] font-mono text-[#75827B]">{bar.val}</span>
                            <div
                              className="w-full rounded-t bg-gradient-to-t from-[#20B8A5] to-[#16D6A0] hover:opacity-90 transition-opacity"
                              style={{ height: bar.h }}
                            />
                            <span className="text-[10px] font-medium text-[#A2AEA8]">{bar.day}</span>
                          </div>
                        ))}
                      </div>
                    </div>
                  </div>
                )}

                {activeTab === 'preview' && (
                  <div className="bg-[#0B1712] rounded-xl border border-white/10 overflow-hidden">
                    <div className="px-4 py-2.5 bg-[#07130F] border-b border-white/10 flex items-center justify-between text-xs">
                      <span className="font-semibold text-white">enterprise_sample_dataset.csv (Filtered: 20 rows)</span>
                      <span className="text-[#16D6A0] font-semibold">98.4% Health Score</span>
                    </div>
                    <div className="overflow-x-auto">
                      <table className="w-full text-left text-xs">
                        <thead className="bg-[#030907] border-b border-white/10 text-[10px] uppercase font-semibold text-[#75827B]">
                          <tr>
                            <th className="p-2.5">#</th>
                            <th className="p-2.5">Customer</th>
                            <th className="p-2.5">Email</th>
                            <th className="p-2.5">Company</th>
                            <th className="p-2.5">ARR</th>
                            <th className="p-2.5">Health</th>
                          </tr>
                        </thead>
                        <tbody className="divide-y divide-white/10 text-[11px]">
                          <tr className="hover:bg-white/5">
                            <td className="p-2.5 font-mono text-[#75827B]">1</td>
                            <td className="p-2.5 font-semibold text-white">Eleanor Vance</td>
                            <td className="p-2.5 font-mono text-[#A2AEA8]">eleanor.vance@apexfin.com</td>
                            <td className="p-2.5 text-white">Apex Financial</td>
                            <td className="p-2.5 font-mono text-white">$185,000</td>
                            <td className="p-2.5"><span className="px-1.5 py-0.5 rounded bg-[#16D6A0]/15 text-[#16D6A0] font-semibold text-[10px]">Valid</span></td>
                          </tr>
                          <tr className="hover:bg-white/5">
                            <td className="p-2.5 font-mono text-[#75827B]">2</td>
                            <td className="p-2.5 font-semibold text-white">Marcus Aurelius</td>
                            <td className="p-2.5 font-mono text-[#A2AEA8]">m.aurelius@stoictech.io</td>
                            <td className="p-2.5 text-white">Stoic Technologies</td>
                            <td className="p-2.5 font-mono text-white">$240,000</td>
                            <td className="p-2.5"><span className="px-1.5 py-0.5 rounded bg-[#16D6A0]/15 text-[#16D6A0] font-semibold text-[10px]">Valid</span></td>
                          </tr>
                          <tr className="hover:bg-white/5 bg-[#E6A23C]/5">
                            <td className="p-2.5 font-mono text-[#75827B]">3</td>
                            <td className="p-2.5 font-semibold text-white">Jackson Reed</td>
                            <td className="p-2.5 font-mono text-[#E6A23C] italic">empty (missing)</td>
                            <td className="p-2.5 text-white">Vanguard Media</td>
                            <td className="p-2.5 font-mono text-white">$72,000</td>
                            <td className="p-2.5"><span className="px-1.5 py-0.5 rounded bg-[#E6A23C]/15 text-[#E6A23C] font-semibold text-[10px]">Warning</span></td>
                          </tr>
                        </tbody>
                      </table>
                    </div>
                  </div>
                )}

                {activeTab === 'audit' && (
                  <div className="bg-[#030907] text-[#A2AEA8] p-4 rounded-xl border border-white/10 font-mono text-[11px] space-y-2">
                    <p className="text-[#75827B]">[14:32:00] Ingest job initialized for batch CS-9041 (125,000 records)</p>
                    <p className="text-[#16D6A0]">[14:32:02] Schema analysis: 11 headers detected. Inferred 1 UUID, 2 Email, 1 Currency</p>
                    <p className="text-white">[14:32:15] Pre-flight validation passed 124,983 records cleanly</p>
                    <p className="text-[#E6A23C]">[14:32:20] 17 records quarantined: RFC email syntax invalid</p>
                    <p className="text-[#16D6A0] font-semibold">[14:32:45] Destination sync completed with HubSpot Enterprise (Throughput: 12.5k/s)</p>
                  </div>
                )}
              </div>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
