import { Navigation } from "@/components/navigation";
import { Hero } from "@/components/hero";
import { TrustIndicators } from "@/components/trust-indicators";
import { FaqSection } from "@/components/faq-section";
import { Footer } from "@/components/footer";

export default function Landing() {
  return (
    <div className="min-h-screen bg-background">
      <Navigation />
      <Hero />
      <TrustIndicators />
      <FaqSection />
      <Footer />
    </div>
  );
}