import type { Metadata } from "next";

import { GetStartedSection } from "@/components/landing/sections/get-started-section";
import { HowItWorksSection } from "@/components/landing/sections/how-it-works-section";
import { HeroSection } from "@/components/landing/sections/hero-section";
import { PromiseSection } from "@/components/landing/sections/promise-section";
import { PreFooterCtaSection } from "@/components/landing/sections/pre-footer-cta-section";
import { WhoItServesSection } from "@/components/landing/sections/who-it-serves-section";

export const metadata: Metadata = {
  title: "Justice Intake | Justice starts with being heard",
  description:
    "Share what happened in your own words, preserve evidence, and prepare for legal support at your own pace.",
};

export default function HomePage() {
  return (
    <main id="main-content">
      <HeroSection />
      <GetStartedSection />
      <PromiseSection />
      <WhoItServesSection />
      <HowItWorksSection />
      <PreFooterCtaSection />
    </main>
  );
}
