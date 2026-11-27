import React from 'react';
import { Link } from 'react-router-dom';
import ClientSyncLogo from '../common/ClientSyncLogo';

export default function Footer() {
  const scrollTo = (e, id) => {
    e.preventDefault();
    const el = document.getElementById(id);
    if (el) {
      const topOffset = el.getBoundingClientRect().top + window.pageYOffset - 80;
      window.scrollTo({ top: topOffset, behavior: 'smooth' });
    }
  };

  return (
    <footer className="bg-[#030907] border-t border-white/10 pt-16 pb-12 text-xs text-[#A2AEA8]">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="grid grid-cols-1 md:grid-cols-5 gap-10 pb-12 border-b border-white/10">
          {/* Brand Col (2 cols) */}
          <div className="md:col-span-2 space-y-4">
            <Link to="/" className="flex items-center gap-2 group">
              <ClientSyncLogo variant="dark" size="md" />
            </Link>

            <p className="text-[#A2AEA8] max-w-sm leading-relaxed">
              Making business data migration simpler, cleaner, and more reliable through automated validation and schema mapping.
            </p>

            <p className="text-[11px] text-[#75827B]">
              Tagline: <em className="text-white">Move data. Not complexity.</em>
            </p>
          </div>

          {/* Product Col */}
          <div className="space-y-3">
            <h4 className="font-semibold text-white uppercase text-[10px] font-mono tracking-wider">
              Product
            </h4>
            <ul className="space-y-2 text-[#A2AEA8]">
              <li>
                <Link to="/app" className="hover:text-[#16D6A0] transition-colors">
                  Overview
                </Link>
              </li>
              <li>
                <a href="#features" onClick={(e) => scrollTo(e, 'features')} className="hover:text-[#16D6A0] transition-colors">
                  Features
                </a>
              </li>
              <li>
                <a href="#how-it-works" onClick={(e) => scrollTo(e, 'how-it-works')} className="hover:text-[#16D6A0] transition-colors">
                  How it works
                </a>
              </li>
              <li>
                <a href="#gallery" onClick={(e) => scrollTo(e, 'gallery')} className="hover:text-[#16D6A0] transition-colors">
                  3D Gallery
                </a>
              </li>
            </ul>
          </div>

          {/* Resources Col */}
          <div className="space-y-3">
            <h4 className="font-semibold text-white uppercase text-[10px] font-mono tracking-wider">
              Resources
            </h4>
            <ul className="space-y-2 text-[#A2AEA8]">
              <li>
                <Link to="/app/import" className="hover:text-[#16D6A0] transition-colors">
                  Documentation
                </Link>
              </li>
              <li>
                <Link to="/app/settings" className="hover:text-[#16D6A0] transition-colors">
                  Help Center
                </Link>
              </li>
              <li>
                <a href="#faq" onClick={(e) => scrollTo(e, 'faq')} className="hover:text-[#16D6A0] transition-colors">
                  FAQs
                </a>
              </li>
            </ul>
          </div>

          {/* Company Col */}
          <div className="space-y-3">
            <h4 className="font-semibold text-white uppercase text-[10px] font-mono tracking-wider">
              Company
            </h4>
            <ul className="space-y-2 text-[#A2AEA8]">
              <li>
                <Link to="/" className="hover:text-[#16D6A0] transition-colors">
                  About
                </Link>
              </li>
              <li>
                <Link to="/app" className="hover:text-[#16D6A0] transition-colors">
                  Contact
                </Link>
              </li>
            </ul>
          </div>
        </div>

        {/* Bottom Bar */}
        <div className="pt-8 flex flex-col sm:flex-row items-center justify-between gap-4 text-[11px] text-[#75827B]">
          <p>© {new Date().getFullYear()} ClientSync. All rights reserved.</p>
          <div className="flex items-center gap-6">
            <span className="hover:text-white cursor-pointer transition-colors">Privacy Policy</span>
            <span className="hover:text-white cursor-pointer transition-colors">Terms of Service</span>
            <span className="hover:text-white cursor-pointer transition-colors">Security Standards</span>
          </div>
        </div>
      </div>
    </footer>
  );
}
