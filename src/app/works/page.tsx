import type { Metadata } from "next";
import GalleryRoot from "@/components/gallery/gallery-root";
import {
  ContactSection,
  CtaSection,
  PitchSection,
  ServicesSection,
  WorkSection,
} from "@/components/gallery/sections";

export const metadata: Metadata = {
  title: "Works — Elite Designs",
  description:
    "Work that speaks louder than words: campaigns, launches and collaborations, the people behind them, and how to start a project.",
};

export default function WorksPage() {
  return (
    <main>
      <GalleryRoot smooth>
        <WorkSection />
        <ServicesSection />
        <PitchSection />
        <CtaSection />
        <ContactSection />
      </GalleryRoot>
    </main>
  );
}
