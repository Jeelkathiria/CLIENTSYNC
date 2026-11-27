import React, { useEffect } from 'react';
import LandingNavbar from '../components/landing/LandingNavbar';
import HeroSection from '../components/landing/HeroSection';
import ValueStrip from '../components/landing/ValueStrip';
import ProblemSection from '../components/landing/ProblemSection';
import AlternatingFeatures from '../components/landing/AlternatingFeatures';
import HowItWorks from '../components/landing/HowItWorks';
import ProductShowcase from '../components/landing/ProductShowcase';
import UseCases from '../components/landing/UseCases';
import FeatureGallery3D from '../components/landing/FeatureGallery3D';
import VerticalMarqueeGallery from '../components/landing/VerticalMarqueeGallery';
import FaqSection from '../components/landing/FaqSection';
import FinalCta from '../components/landing/FinalCta';
import Footer from '../components/landing/Footer';

export default function LandingPage() {
  useEffect(() => {
    window.scrollTo(0, 0);
  }, []);

  return (
    <div className="min-h-screen bg-[#030907] text-white selection:bg-[#16D6A0]/20 selection:text-[#16D6A0] font-sans antialiased overflow-x-hidden">
      {/* Public Dark Navigation */}
      <LandingNavbar />

      {/* Main Content Stream */}
      <main>
        {/* Centered Hero Section with Emerging Dashboard Mockup */}
        <HeroSection />

        {/* Section A: Value Strip */}
        <ValueStrip />

        {/* Section B: Problem Section */}
        <ProblemSection />

        {/* Section C: Alternating Features */}
        <AlternatingFeatures />

        {/* Section D: How It Works */}
        <HowItWorks />

        {/* Section E: Product Showcase */}
        <ProductShowcase />

        {/* Section F: Use Cases */}
        <UseCases />

        {/* Section G: 3D Feature Image Gallery */}
        <FeatureGallery3D />

        {/* Section H: Three-Column Infinite Vertical Marquee */}
        <VerticalMarqueeGallery />

        {/* Section I: FAQ Accordion */}
        <FaqSection />

        {/* Section I: Final CTA */}
        <FinalCta />
      </main>

      {/* Section J: Global Footer */}
      <Footer />
    </div>
  );
}
