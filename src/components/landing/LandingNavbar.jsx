import React, { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import { ChevronDown, ArrowRight, Menu, X, Sparkles } from 'lucide-react';
import ClientSyncLogo from '../common/ClientSyncLogo';

export default function LandingNavbar() {
  const [isScrolled, setIsScrolled] = useState(false);
  const [isMobileMenuOpen, setIsMobileMenuOpen] = useState(false);
  const [isProductMenuOpen, setIsProductMenuOpen] = useState(false);

  useEffect(() => {
    const handleScroll = () => {
      setIsScrolled(window.scrollY > 20);
    };
    window.addEventListener('scroll', handleScroll);
    return () => window.removeEventListener('scroll', handleScroll);
  }, []);

  const scrollTo = (e, id) => {
    e.preventDefault();
    setIsMobileMenuOpen(false);
    setIsProductMenuOpen(false);
    const element = document.getElementById(id);
    if (element) {
      const topOffset = element.getBoundingClientRect().top + window.pageYOffset - 80;
      window.scrollTo({ top: topOffset, behavior: 'smooth' });
    }
  };

  return (
    <header
      className={`fixed top-0 left-0 right-0 z-50 transition-all duration-300 ${
        isScrolled
          ? 'bg-[#030907]/90 backdrop-blur-md border-b border-white/10 py-3 shadow-lg'
          : 'bg-[#030907]/60 backdrop-blur-sm border-b border-white/[0.06] py-4'
      }`}
    >
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="flex items-center justify-between">
          {/* LEFT: ClientSync Logo & Wordmark */}
          <Link to="/" className="flex items-center gap-2 group">
            <ClientSyncLogo variant="dark" size="md" />
          </Link>

          {/* CENTER: Navigation Links */}
          <nav className="hidden md:flex items-center gap-8 text-xs font-medium text-[#A2AEA8]">
            <a
              href="#"
              onClick={(e) => {
                e.preventDefault();
                window.scrollTo({ top: 0, behavior: 'smooth' });
              }}
              className="text-white hover:text-[#16D6A0] transition-colors"
            >
              Home
            </a>

            {/* Product with subtle dropdown */}
            <div
              className="relative"
              onMouseEnter={() => setIsProductMenuOpen(true)}
              onMouseLeave={() => setIsProductMenuOpen(false)}
            >
              <button
                type="button"
                onClick={(e) => scrollTo(e, 'showcase')}
                className="flex items-center gap-1 hover:text-white transition-colors py-1"
              >
                <span>Product</span>
                <ChevronDown className={`w-3.5 h-3.5 transition-transform duration-200 ${isProductMenuOpen ? 'rotate-180 text-[#16D6A0]' : ''}`} />
              </button>

              {isProductMenuOpen && (
                <div className="absolute top-full -left-6 w-64 pt-2 z-50 animate-in fade-in slide-in-from-top-1">
                  <div className="bg-[#0B1712]/95 border border-white/10 rounded-xl p-2 shadow-2xl backdrop-blur-xl space-y-1">
                    <a
                      href="#showcase"
                      onClick={(e) => scrollTo(e, 'showcase')}
                      className="block p-2 rounded-lg hover:bg-white/5 transition-colors"
                    >
                      <p className="text-white font-medium text-xs">Overview Dashboard</p>
                      <p className="text-[11px] text-[#75827B]">Real-time migration progress</p>
                    </a>
                    <a
                      href="#features"
                      onClick={(e) => scrollTo(e, 'features')}
                      className="block p-2 rounded-lg hover:bg-white/5 transition-colors"
                    >
                      <p className="text-white font-medium text-xs">Schema Mapping</p>
                      <p className="text-[11px] text-[#75827B]">Automated type matching</p>
                    </a>
                    <a
                      href="#features"
                      onClick={(e) => scrollTo(e, 'features')}
                      className="block p-2 rounded-lg hover:bg-white/5 transition-colors"
                    >
                      <p className="text-white font-medium text-xs">Pre-flight Validation</p>
                      <p className="text-[11px] text-[#75827B]">Quarantine bad rows safely</p>
                    </a>
                  </div>
                </div>
              )}
            </div>

            <a
              href="#features"
              onClick={(e) => scrollTo(e, 'features')}
              className="hover:text-white transition-colors"
            >
              Features
            </a>

            <a
              href="#gallery"
              onClick={(e) => scrollTo(e, 'gallery')}
              className="hover:text-white transition-colors"
            >
              Experience
            </a>

            <a
              href="#faq"
              onClick={(e) => scrollTo(e, 'faq')}
              className="hover:text-white transition-colors"
            >
              Resources
            </a>
          </nav>

          {/* RIGHT: Sign in & White Pill Get Started CTA */}
          <div className="hidden md:flex items-center gap-4">
            <Link
              to="/app"
              className="text-xs font-medium text-[#A2AEA8] hover:text-white transition-colors px-2 py-1.5"
            >
              Sign in
            </Link>

            <Link
              to="/app"
              className="inline-flex items-center gap-1.5 px-4 py-2 rounded-full text-xs font-semibold text-[#030907] bg-white hover:bg-[#F4F6F8] shadow-emerald-button hover:shadow-emerald-glow transition-all duration-200 transform hover:-translate-y-0.5"
            >
              <span>Get Started</span>
              <ArrowRight className="w-3.5 h-3.5" />
            </Link>
          </div>

          {/* Mobile hamburger menu */}
          <div className="md:hidden flex items-center">
            <button
              onClick={() => setIsMobileMenuOpen(!isMobileMenuOpen)}
              className="p-1.5 rounded-lg text-[#A2AEA8] hover:text-white hover:bg-white/5 transition-colors"
              title="Toggle mobile menu"
            >
              {isMobileMenuOpen ? <X className="w-5 h-5 text-white" /> : <Menu className="w-5 h-5 text-white" />}
            </button>
          </div>
        </div>
      </div>

      {/* Mobile Drawer */}
      {isMobileMenuOpen && (
        <div className="md:hidden bg-[#07130F]/95 border-b border-white/10 px-4 py-5 backdrop-blur-xl animate-in slide-in-from-top-2">
          <nav className="flex flex-col space-y-3.5 text-sm font-medium text-[#A2AEA8]">
            <a
              href="#showcase"
              onClick={(e) => scrollTo(e, 'showcase')}
              className="py-1 hover:text-white transition-colors"
            >
              Product
            </a>
            <a
              href="#features"
              onClick={(e) => scrollTo(e, 'features')}
              className="py-1 hover:text-white transition-colors"
            >
              Features
            </a>
            <a
              href="#how-it-works"
              onClick={(e) => scrollTo(e, 'how-it-works')}
              className="py-1 hover:text-white transition-colors"
            >
              How it works
            </a>
            <a
              href="#gallery"
              onClick={(e) => scrollTo(e, 'gallery')}
              className="py-1 hover:text-white transition-colors"
            >
              3D Experience Gallery
            </a>
            <a
              href="#faq"
              onClick={(e) => scrollTo(e, 'faq')}
              className="py-1 hover:text-white transition-colors"
            >
              Resources & FAQs
            </a>

            <div className="pt-4 border-t border-white/10 flex flex-col gap-2.5">
              <Link
                to="/app"
                className="w-full text-center py-2 text-xs font-semibold text-white bg-white/5 hover:bg-white/10 rounded-lg transition-colors border border-white/10"
              >
                Sign in to Dashboard
              </Link>
              <Link
                to="/app"
                className="w-full text-center py-2.5 text-xs font-semibold text-[#030907] bg-white hover:bg-[#F4F6F8] rounded-full shadow-emerald-button transition-colors"
              >
                Get Started
              </Link>
            </div>
          </nav>
        </div>
      )}
    </header>
  );
}
