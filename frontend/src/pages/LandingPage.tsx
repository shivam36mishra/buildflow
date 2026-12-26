import Navbar from "../components/layout/Navbar";
import Hero from "../components/layout/Hero";
import FeaturesSection from "../components/layout/FeaturesSection";
import StatsSection from "@/components/layout/StatsSection";
import PricingSection from "@/components/layout/PricingSection";
import TestimonialsSection from "@/components/layout/TestimonialsSection";
import FAQSection from "@/components/layout/FAQSection";
import CTASection from "@/components/layout/CTASection";
import FooterSection from "@/components/layout/Footer";

function LandingPage() {
  return (
    <>
      <Navbar />
      <Hero />
      <FeaturesSection />
      <StatsSection />
      <TestimonialsSection />
      <PricingSection />
      <FAQSection />
      <CTASection />
      <FooterSection />
    </>
  );
}
export default LandingPage;