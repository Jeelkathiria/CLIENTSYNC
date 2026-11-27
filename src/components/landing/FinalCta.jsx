import React from 'react';
import { Link } from 'react-router-dom';
import { ArrowRight, Sparkles, ShieldCheck } from 'lucide-react';

export default function FinalCta() {
  return (
    <section className="py-24 bg-[#07130F] text-white relative overflow-hidden border-b border-white/10">
      {/* Ambient emerald radial lighting */}
      <div className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 w-[700px] h-[350px] bg-gradient-to-r from-[#16D6A0]/15 via-[#20B8A5]/10 to-[#16D6A0]/15 rounded-full blur-[100px] pointer-events-none" />

      <div className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8 relative z-10 text-center space-y-7">
        <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-[#0B1712] border border-white/10 text-[#16D6A0] text-xs font-mono">
          <Sparkles className="w-3.5 h-3.5" />
          <span>INSTANT WORKSPACE ACCESS</span>
        </div>

        <h2 className="text-3xl sm:text-4xl lg:text-5xl font-extrabold tracking-tight text-white leading-tight">
          Ready to move your data forward?
        </h2>

        <p className="text-sm sm:text-base text-[#A2AEA8] max-w-lg mx-auto leading-relaxed">
          Make every migration cleaner, smarter, and more reliable.
        </p>

        <div className="flex flex-col sm:flex-row items-center justify-center gap-3.5 pt-2">
          <Link
            to="/app"
            className="w-full sm:w-auto inline-flex items-center justify-center gap-2 px-7 py-3.5 rounded-full text-xs font-semibold text-[#030907] bg-white hover:bg-[#F4F6F8] shadow-emerald-button hover:shadow-emerald-glow transition-all duration-200 transform hover:-translate-y-0.5"
          >
            <span>Get Started</span>
            <ArrowRight className="w-4 h-4" />
          </Link>

          <Link
            to="/app/import"
            className="w-full sm:w-auto inline-flex items-center justify-center gap-2 px-6 py-3.5 rounded-full text-xs font-medium text-white bg-white/[0.04] hover:bg-white/[0.08] border border-white/15 transition-all duration-200"
          >
            <span>Explore Platform</span>
          </Link>
        </div>

        <div className="pt-4 flex items-center justify-center gap-6 text-xs text-[#75827B]">
          <span className="flex items-center gap-1.5">
            <ShieldCheck className="w-4 h-4 text-[#16D6A0]" /> Instant browser sandbox
          </span>
          <span>•</span>
          <span>No credit card required</span>
        </div>
      </div>
    </section>
  );
}
