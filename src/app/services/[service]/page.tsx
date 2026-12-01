import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { CONCEPTS, getConceptBySlug } from "@/lib/services-3d/config";

type Props = { params: Promise<{ service: string }> };

export const dynamicParams = false;

export function generateStaticParams() {
  return CONCEPTS.map((c) => ({ service: c.slug }));
}

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const concept = getConceptBySlug((await params).service);
  if (!concept) return {};
  return {
    title: `${concept.menuLabel} — Elite Designs`,
    description: concept.summary,
  };
}

/* The scene itself is rendered by the /services layout; this route only
   validates the slug and sets the page metadata. */
export default async function ServicePage({ params }: Props) {
  if (!getConceptBySlug((await params).service)) notFound();
  return null;
}
