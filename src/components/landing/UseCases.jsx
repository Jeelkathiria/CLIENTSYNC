import React from 'react';
import {
  Users,
  Database,
  Sparkles,
  Layers,
  ArrowRight
} from 'lucide-react';
import { Link } from 'react-router-dom';

export default function UseCases() {
  const cases = [
    {
      title: 'SaaS Customer Onboarding',
      category: 'Customer Success',
      description: 'Accelerate time-to-value for new enterprise accounts by migrating hundreds of user seats, permissions, and organizational tags in minutes.',
      icon: Users,
    },
    {
      title: 'CRM Data Migration',
      category: 'Sales Operations',
      description: 'Switch between HubSpot, Salesforce, Pipedrive, and custom databases with guaranteed schema mapping and zero missing contacts.',
      icon: Database,
    },
    {
      title: 'Customer Database Cleanup',
      category: 'Data Governance',
      description: 'Audit legacy contact stores. Standardize telephone formatting, sanitize RFC-5322 emails, and purge corrupt rows before import.',
      icon: Sparkles,
    },
    {
      title: 'Bulk Business Data Imports',
      category: 'Engineering & RevOps',
      description: 'Handle recurring or one-off batch ingestion for billing changes, product inventory catalogues, and partner lists without building custom parsers.',
      icon: Layers,
    },
  ];

  return (
    <section id="use-cases" className="py-24 bg-[#030907] text-white border-b border-white/10 relative">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        {/* Section Header */}
        <div className="max-w-3xl mx-auto text-center space-y-3 mb-16">
          <span className="text-[11px] uppercase font-mono font-semibold text-[#16D6A0] tracking-widest">
            SOLUTIONS FOR EVERY TEAM
          </span>
          <h2 className="text-2xl sm:text-3xl lg:text-4xl font-bold text-white tracking-tight">
            Built for teams moving business data.
          </h2>
          <p className="text-sm text-[#A2AEA8] max-w-xl mx-auto leading-relaxed">
            Whether you are onboarding enterprise clients, replacing legacy tools, or reconciling disparate tables, ClientSync makes data migration seamless.
          </p>
        </div>

        {/* 4 Use Case Cards */}
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6">
          {cases.map((c, i) => {
            const Icon = c.icon;
            return (
              <div
                key={i}
                className="bg-[#0B1712]/80 rounded-2xl border border-white/10 p-6 hover:border-[#16D6A0]/40 hover:bg-[#0D1B15] transition-all duration-300 flex flex-col justify-between group backdrop-blur-md"
              >
                <div>
                  <div className="flex items-center justify-between mb-4">
                    <span className="text-[10px] font-mono font-semibold uppercase tracking-wider text-[#16D6A0] bg-[#16D6A0]/10 px-2 py-0.5 rounded border border-[#16D6A0]/20">
                      {c.category}
                    </span>
                    <div className="w-8 h-8 rounded-lg bg-white/5 border border-white/10 text-[#A2AEA8] group-hover:text-[#16D6A0] group-hover:border-[#16D6A0]/30 transition-colors flex items-center justify-center">
                      <Icon className="w-4 h-4" />
                    </div>
                  </div>

                  <h3 className="text-base font-bold text-white mb-2 group-hover:text-[#9BE6C0] transition-colors">
                    {c.title}
                  </h3>

                  <p className="text-xs text-[#A2AEA8] leading-relaxed">
                    {c.description}
                  </p>
                </div>

                <div className="mt-6 pt-3 border-t border-white/5 flex items-center justify-between">
                  <Link
                    to="/app"
                    className="inline-flex items-center gap-1 text-xs font-semibold text-[#16D6A0] hover:text-[#9BE6C0] transition-colors"
                  >
                    <span>Explore solution</span>
                    <ArrowRight className="w-3 h-3" />
                  </Link>
                </div>
              </div>
            );
          })}
        </div>
      </div>
    </section>
  );
}
