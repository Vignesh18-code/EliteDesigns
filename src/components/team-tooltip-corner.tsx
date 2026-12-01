import { AnimatedTooltip } from "@/components/ui/animated-tooltip";

type Person = {
  id: number;
  name: string;
  designation: string;
  image: string;
};

const people: Person[] = [
  {
    id: 1,
    name: "Ava Whitfield",
    designation: "Founder & Creative Director",
    image:
      "https://images.unsplash.com/photo-1494790108377-be9c29b29330?w=200&h=200&fit=crop&crop=faces",
  },
  {
    id: 2,
    name: "Marcus Chen",
    designation: "Lead Product Designer",
    image:
      "https://images.unsplash.com/photo-1500648767791-00dcc994a43e?w=200&h=200&fit=crop&crop=faces",
  },
  {
    id: 3,
    name: "Priya Nair",
    designation: "Senior Frontend Engineer",
    image:
      "https://images.unsplash.com/photo-1544005313-94ddf0286df2?w=200&h=200&fit=crop&crop=faces",
  },
  {
    id: 4,
    name: "Diego Alvarez",
    designation: "3D & Motion Designer",
    image:
      "https://images.unsplash.com/photo-1519085360753-af0119f7cbe7?w=200&h=200&fit=crop&crop=faces",
  },
  {
    id: 5,
    name: "Sofia Marek",
    designation: "Brand Strategist",
    image:
      "https://images.unsplash.com/photo-1531123897727-8f129e1688ce?w=200&h=200&fit=crop&crop=faces",
  },
];

export default function TeamTooltipCorner() {
  return (
    <div className="absolute right-4 bottom-4 z-20 flex items-center sm:right-8 sm:bottom-6">
      <AnimatedTooltip items={people} />
    </div>
  );
}
