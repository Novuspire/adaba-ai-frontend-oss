import { TipCarousel, type DashboardTip } from "@/components/ui/tip-carousel";

const guidanceImage = "/community/landscape.svg";

export const survivorDashboardTips: readonly DashboardTip[] = [
  { id: "pace", title: "Your story, at your pace.", description: "Save a draft, take a break, and add more whenever you’re ready.", action: "Find your saved reports", href: "/survivor/cases", image: guidanceImage },
  { id: "resources", title: "Your Resource Centre.", description: "Visit the Resource Centre for helpful reading and practical support from the organization.", action: "Explore resources", href: "/survivor/resources", image: guidanceImage },
  { id: "support", title: "Support, one step at a time.", description: "The organization reviews submitted reports before assigning a lawyer. Follow your progress in My Cases.", action: "View your cases", href: "/survivor/cases", image: guidanceImage },
  { id: "privacy", title: "A private space to be heard.", description: "Your information is encrypted. The organization reviews submitted reports; case messages are between you and your assigned lawyer.", action: "View your saved reports", href: "/survivor/cases", image: guidanceImage },
];

export function DashboardGuidanceCarousel() { return <TipCarousel tips={survivorDashboardTips} />; }
