import React from 'react';
import {
  UploadCloud,
  ArrowRightLeft,
  ShieldCheck,
  Zap
} from 'lucide-react';

export default function HowItWorks() {
  const steps = [
    {
      number: '01',
      title: 'Upload',
      subtitle: 'Import your CSV files.',
      description: 'Drag and drop any spreadsheet export. ClientSync immediately estimates rows, infers delimiters, and sanitizes characters in memory.',
      icon: UploadCloud,
    },
    {
      number: '02',
      title: 'Map',
      subtitle: 'Match fields & transformations.',
      description: 'Auto-detect target attributes or map custom properties with intelligent type-casting for currencies, Booleans, and ISO dates.',
      icon: ArrowRightLeft,
    },
    {
      number: '03',
      title: 'Validate',
      subtitle: 'Identify issues & review quality.',
      description: 'Pre-flight validation identifies missing fields and RFC email errors before migration. Quarantined records are isolated cleanly.',
      icon: ShieldCheck,
    },
    {
      number: '04',
      title: 'Migrate',
      subtitle: 'Execute & monitor migration.',
      description: 'Stream verified records directly into your CRM, database, or analytics warehouse with real-time throughput metrics.',
      icon: Zap,
    },
  ];

  return (
    <section id="how-it-works" className="py-24 bg-[#030907] text-white border-b border-white/10 relative">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        {/* Section Header */}
        <div className="max-w-3xl mx-auto text-center space-y-3 mb-16">
          <span className="text-[11px] uppercase font-mono font-semibold text-[#16D6A0] tracking-widest">
            THE PIPELINE
          </span>
          <h2 className="text-2xl sm:text-3xl lg:text-4xl font-bold text-white tracking-tight">
            From raw data to reliable records.
          </h2>
          <p className="text-sm text-[#A2AEA8] max-w-xl mx-auto leading-relaxed">
            A standardized four-stage ingestion pipeline designed for speed, schema safety, and complete operational transparency.
          </p>
        </div>

        {/* 4 Steps Grid with Horizontal Connecting Lines */}
        <div className="relative">
          {/* Horizontal connecting line on desktop with emerald glow */}
          <div className="hidden lg:block absolute top-12 left-12 right-12 h-0.5 bg-gradient-to-r from-[#16D6A0]/20 via-[#16D6A0] to-[#16D6A0]/20 z-0" />

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-8 relative z-10">
            {steps.map((step, idx) => {
              const Icon = step.icon;
              return (
                <div
                  key={idx}
                  className="bg-[#0B1712]/90 rounded-2xl border border-white/10 p-6 hover:border-[#16D6A0]/40 transition-all duration-300 group flex flex-col justify-between backdrop-blur-md"
                >
                  <div>
                    {/* Step Number + Icon */}
                    <div className="flex items-center justify-between mb-5">
                      <div className="w-12 h-12 rounded-xl bg-[#030907] border border-white/10 text-[#16D6A0] flex items-center justify-center group-hover:scale-105 group-hover:border-[#16D6A0]/40 transition-all">
                        <Icon className="w-5 h-5 text-[#16D6A0]" />
                      </div>
                      <span className="text-xs font-mono font-bold text-[#16D6A0] bg-[#16D6A0]/10 px-2.5 py-1 rounded-md border border-[#16D6A0]/30">
                        {step.number}
                      </span>
                    </div>

                    <h3 className="text-lg font-bold text-white mb-1 group-hover:text-[#9BE6C0] transition-colors">
                      {step.title}
                    </h3>
                    <p className="text-xs font-semibold text-[#16D6A0] mb-3">
                      {step.subtitle}
                    </p>
                    <p className="text-xs text-[#A2AEA8] leading-relaxed">
                      {step.description}
                    </p>
                  </div>

                  <div className="mt-6 pt-3 border-t border-white/5 flex items-center gap-1.5 text-[11px] text-[#75827B] font-mono">
                    <span>Stage {step.number} of 04</span>
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      </div>
    </section>
  );
}
