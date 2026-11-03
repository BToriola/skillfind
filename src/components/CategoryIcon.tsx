import type { IconType } from "react-icons";
import {
  PiBriefcase,
  PiCamera,
  PiChefHat,
  PiConfetti,
  PiCode,
  PiFilmSlate,
  PiFlowerLotus,
  PiGraduationCap,
  PiHouseLine,
  PiMegaphoneSimple,
  PiPenNib,
  PiPencilSimpleLine,
  PiScissors,
  PiSquaresFour,
  PiTruck,
  PiWrench,
} from "react-icons/pi";

// Keyed by the exact strings in CATEGORIES. A category added there without an
// entry here falls back to the "Other" glyph rather than rendering nothing.
const ICONS: Record<string, IconType> = {
  Technology: PiCode,
  Design: PiPenNib,
  Writing: PiPencilSimpleLine,
  Marketing: PiMegaphoneSimple,
  "Video & Animation": PiFilmSlate,
  Photography: PiCamera,
  Fashion: PiScissors,
  Trades: PiWrench,
  "Home Services": PiHouseLine,
  "Food & Catering": PiChefHat,
  "Beauty & Wellness": PiFlowerLotus,
  "Events & Entertainment": PiConfetti,
  "Logistics & Delivery": PiTruck,
  "Business & Consulting": PiBriefcase,
  Education: PiGraduationCap,
  Other: PiSquaresFour,
};

export default function CategoryIcon({
  category,
  size = 16,
  className,
}: {
  category: string;
  size?: number;
  className?: string;
}) {
  const Icon = ICONS[category] ?? PiSquaresFour;
  return <Icon size={size} className={className} aria-hidden="true" />;
}
