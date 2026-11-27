import React from 'react';
import {
  Database,
  ShieldCheck,
  Zap,
  Eye
} from 'lucide-react';

export default function ValueStrip() {
  const values = [
    {
      title: 'Bulk Data Processing',
      description: 'Streamlined for multi-megabyte CSV exports with instant in-memory chunking and parsing.',
      icon: Database,
    },
    {
      title: 'Intelligent Validation',
      description: 'Pre-flight schema validation guarantees zero malformed records reach your production database.',
      icon: ShieldCheck,
    },
    {
      title: 'Automated Workflows',
      description: 'Automatic column type inference, whitespace normalization, and auto-mapping eliminate manual work.',
      icon: Zap,
    },
    {
      title: 'Complete Visibility',
      description: 'Follow every single record through transformation, sanitization, and successful ingestion.',
      icon: Eye,
    },
  ];

  return (
    <section id="value-strip" className="py-20 bg-[#07130F] text-white border-y border-white/10 relative">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="text-center max-w-2xl mx-auto mb-12">
          <span className="text-[11px] uppercase font-mono font-semibold text-[#16D6A0] tracking-widest">
            ENGINEERED FOR PRODUCTION DATA
          </span>
          <h2 className="text-2xl sm:text-3xl font-bold text-white tracking-tight mt-1.5">
            Everything your data workflow needs.
          </h2>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6">
          {values.map((v, i) => {
            const Icon = v.icon;
            return (
              <div
                key={i}
                className="p-6 rounded-2xl border border-white/10 bg-[#0B1712]/70 hover:bg-[#0B1712] hover:border-[#16D6A0]/40 transition-all duration-300 group backdrop-blur-sm"
              >
                <div className="w-10 h-10 rounded-xl bg-[#16D6A0]/10 border border-[#16D6A0]/20 text-[#16D6A0] flex items-center justify-center mb-4 group-hover:scale-110 transition-transform">
                  <Icon className="w-5 h-5" />
                </div>
                <h3 className="text-sm font-semibold text-white mb-2">
                  {v.title}
                </h3>
                <p className="text-xs text-[#A2AEA8] leading-relaxed">
                  {v.description}
                </p>
              </div>
            );
          })}
        </div>
      </div>
    </section>
  );
}
