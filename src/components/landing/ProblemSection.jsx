import React from 'react';
import {
  FileWarning,
  GitFork,
  Copy,
  AlertTriangle,
  ArrowRight
} from 'lucide-react';

export default function ProblemSection() {
  const problems = [
    {
      number: '01',
      title: 'Messy customer datasets',
      description:
        'Inconsistent CSV files, missing keys, corrupted phone digits, and unreliable date formats create hours of manual cleanup before any data can be ingested.',
      icon: FileWarning,
    },
    {
      number: '02',
      title: 'Manual field mapping',
      description:
        'Technical teams waste engineering hours writing custom Python scripts or manually re-arranging spreadsheet headers to match target destination schemas.',
      icon: GitFork,
    },
    {
      number: '03',
      title: 'Duplicate and invalid records',
      description:
        'Unchecked duplicates and RFC email format violations bypass basic parsers, corrupting downstream CRM databases and breaking analytics pipelines.',
      icon: Copy,
    },
    {
      number: '04',
      title: 'Unpredictable migration workflows',
      description:
        'Black-box batch loaders fail silently midway through. When a migration breaks, nobody knows which rows were saved or how to isolate quarantined records.',
      icon: AlertTriangle,
    },
  ];

  return (
    <section className="py-24 bg-[#030907] text-white border-b border-white/10 relative">
      {/* Background soft glow */}
      <div className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 w-[600px] h-[300px] bg-[#16D6A0]/5 blur-[100px] pointer-events-none" />

      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 relative z-10">
        {/* Section Header */}
        <div className="max-w-3xl mx-auto text-center space-y-3 mb-16">
          <span className="text-[11px] uppercase font-mono font-semibold text-[#16D6A0] tracking-widest">
            THE MIGRATION CHALLENGE
          </span>
          <h2 className="text-2xl sm:text-3xl lg:text-4xl font-bold text-white tracking-tight">
            Data migration shouldn't slow your business down.
          </h2>
          <p className="text-sm text-[#A2AEA8] leading-relaxed max-w-xl mx-auto">
            Traditional customer data onboarding is fragmented across spreadsheets, custom code, and unverified batch jobs.
          </p>
        </div>

        {/* 4 Minimal Problem Cards */}
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6">
          {problems.map((p, idx) => {
            const Icon = p.icon;
            return (
              <div
                key={idx}
                className="bg-[#0B1712]/80 rounded-2xl border border-white/10 p-6 hover:border-[#16D6A0]/40 hover:bg-[#0D1B15] transition-all duration-300 flex flex-col justify-between group backdrop-blur-md"
              >
                <div>
                  <div className="flex items-center justify-between mb-4">
                    <span className="text-xs font-mono font-semibold text-[#75827B]">
                      {p.number}
                    </span>
                    <div className="w-8 h-8 rounded-lg bg-white/5 border border-white/10 flex items-center justify-center text-[#A2AEA8] group-hover:text-[#16D6A0] group-hover:border-[#16D6A0]/30 transition-colors">
                      <Icon className="w-4 h-4" />
                    </div>
                  </div>

                  <h3 className="text-base font-bold text-white mb-2 group-hover:text-[#9BE6C0] transition-colors">
                    {p.title}
                  </h3>

                  <p className="text-xs text-[#A2AEA8] leading-relaxed">
                    {p.description}
                  </p>
                </div>

                <div className="mt-6 pt-3 border-t border-white/5 flex items-center justify-between text-[11px] text-[#75827B]">
                  <span>ClientSync Solution</span>
                  <span className="text-[#16D6A0] font-semibold">Automated</span>
                </div>
              </div>
            );
          })}
        </div>
      </div>
    </section>
  );
}
