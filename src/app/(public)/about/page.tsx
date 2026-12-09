import { PublicDocumentPage } from "@/components/landing/public-document-page";

import content from "./content";

export const metadata = { title: "About Justice Intake" };

export default function Page() {
  return (
    <PublicDocumentPage
      title="About Justice Intake"
      sections={content.sections}
      subtitle={content.subtitle} intro={content.intro}
      heroImage="/community/landscape.svg"
      related={{ label: "How it works", href: "/how-it-works" }}
    />
  );
}
