import ServicesExperience from "@/components/services-3d/services-experience";

/* The 3D hero sits in the layout, not the page, so moving between
   /services/* routes keeps the scene mounted and animates between services. */
export default function ServicesLayout({ children }: { children: React.ReactNode }) {
  return (
    <>
      <ServicesExperience />
      {children}
    </>
  );
}
