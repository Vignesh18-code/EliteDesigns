import Hero from "@/components/sections/hero";
import ClientLogos from "@/components/sections/client-logos";
import OurWork from "@/components/sections/our-work";
import WhyChooseUs from "@/components/sections/why-choose-us";
import Approach from "@/components/sections/approach";
import Closing from "@/components/sections/closing";

export default function Home() {
  return (
    <main>
      <Hero />
      <ClientLogos />
      <OurWork />
      <WhyChooseUs />
      <Approach />
      <Closing />
    </main>
  );
}
