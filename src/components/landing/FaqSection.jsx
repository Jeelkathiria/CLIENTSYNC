import React, { useState } from 'react';
import { Plus, Minus } from 'lucide-react';

export default function FaqSection() {
  const [openIdx, setOpenIdx] = useState(0); // open first item by default

  const faqs = [
    {
      q: 'What is ClientSync?',
      a: 'ClientSync is a purpose-built SaaS data migration and onboarding platform. It allows engineering, operations, and customer success teams to ingest messy customer spreadsheets, automatically map schemas, validate cell formatting, quarantine errors, and synchronize clean records into destinations like HubSpot, Salesforce, Stripe, and PostgreSQL.',
    },
    {
      q: 'Which file formats are supported?',
      a: 'ClientSync natively supports all standard Comma-Separated Values (.csv) formats, including UTF-8, ASCII, and ISO charsets. It automatically handles double-quoted text qualifiers, multi-line values, and non-standard delimiters like semicolons (;) or tabs (\\t).',
    },
    {
      q: 'Can I map custom fields?',
      a: 'Yes. In addition to automatic semantic synonym matching, you can map any arbitrary custom source column to custom destination attributes. You can also specify type-casting rules, default fallback values, and primary key deduplication constraints.',
    },
    {
      q: 'How does data validation work?',
      a: 'ClientSync performs multi-layered pre-flight validation. Every cell is tested for null constraints, RFC-5322 email syntax, international telephone length, ISO-8601 date consistency, and numerical boundaries. Valid rows pass immediately, while problematic rows are quarantined with descriptive issue tags.',
    },
    {
      q: 'Can I track migration progress?',
      a: 'Yes. Migration jobs run as background worker streams with real-time throughput metrics (records per second), elapsed time counters, ETA predictions, and batch chunk completion indicators. You will never experience a silent batch freeze.',
    },
    {
      q: 'Can I download error reports?',
      a: 'Absolutely. Whenever quarantined rows occur during validation or migration, ClientSync produces a downloadable quarantine CSV audit log containing the original data rows alongside an annotated column specifying the exact rejection reason and row number.',
    },
  ];

  const toggleFaq = (idx) => {
    setOpenIdx(prev => (prev === idx ? null : idx));
  };

  return (
    <section id="faq" className="py-24 bg-[#030907] text-white border-b border-white/10 relative">
      <div className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8 space-y-12">
        {/* Section Header */}
        <div className="text-center space-y-3">
          <span className="text-[11px] uppercase font-mono font-semibold text-[#16D6A0] tracking-widest">
            KNOWLEDGE BASE
          </span>
          <h2 className="text-2xl sm:text-3xl lg:text-4xl font-bold text-white tracking-tight">
            Frequently Asked Questions
          </h2>
          <p className="text-sm text-[#A2AEA8] max-w-lg mx-auto leading-relaxed">
            Everything you need to know about file ingestion, schema safety, and platform capabilities.
          </p>
        </div>

        {/* Dark Accordion List */}
        <div className="space-y-3">
          {faqs.map((item, idx) => {
            const isOpen = openIdx === idx;
            return (
              <div
                key={idx}
                className="bg-[#0B1712] rounded-xl border border-white/10 overflow-hidden transition-all duration-200 hover:border-white/20"
              >
                <button
                  type="button"
                  onClick={() => toggleFaq(idx)}
                  className="w-full p-5 text-left flex items-center justify-between gap-4 hover:bg-white/[0.02] transition-colors"
                >
                  <span className="font-semibold text-sm text-white">
                    {item.q}
                  </span>
                  <div className="w-6 h-6 rounded-full bg-white/5 flex items-center justify-center text-[#A2AEA8] flex-shrink-0">
                    {isOpen ? (
                      <Minus className="w-3.5 h-3.5 text-[#16D6A0]" />
                    ) : (
                      <Plus className="w-3.5 h-3.5" />
                    )}
                  </div>
                </button>

                {isOpen && (
                  <div className="px-5 pb-5 pt-1 text-xs sm:text-sm text-[#A2AEA8] leading-relaxed border-t border-white/5 animate-in fade-in duration-200">
                    {item.a}
                  </div>
                )}
              </div>
            );
          })}
        </div>
      </div>
    </section>
  );
}
