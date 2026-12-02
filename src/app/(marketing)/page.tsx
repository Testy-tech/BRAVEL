import type { Metadata } from "next";

import { Coverage } from "@/components/marketing/coverage";
import { CtaBand } from "@/components/marketing/cta-band";
import { FeaturesPinned } from "@/components/marketing/features-pinned";
import { HalftoneScales } from "@/components/marketing/halftone-scales";
import { Hero } from "@/components/marketing/hero";
import { HowItWorks } from "@/components/marketing/how-it-works";
import { LawyerTools } from "@/components/marketing/lawyer-tools";
import { Plans } from "@/components/marketing/plans";
import { Statement } from "@/components/marketing/statement";
import { StructuredData } from "@/components/marketing/structured-data";
import { Toolkit } from "@/components/marketing/toolkit";

export const metadata: Metadata = {
  alternates: { canonical: "/" },
};

export default function LandingPage() {
  return (
    <>
      <StructuredData />
      <Hero />
      <HalftoneScales />
      <Statement />
      <FeaturesPinned />
      <HowItWorks />
      <LawyerTools />
      <Plans />
      <CtaBand />
      <Toolkit />
      <Coverage />
    </>
  );
}
