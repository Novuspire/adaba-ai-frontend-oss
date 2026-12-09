import { PublicDocumentPage } from "@/components/landing/public-document-page";

import content from "./content";

export const metadata = { title: "Privacy Policy", robots: { index: false, follow: true } };

export default function Page() {
  return (
    <PublicDocumentPage
      title="Privacy Policy"
      sections={content.sections}
      metadata={content.metadata}
      related={{ label: "Read the Terms of Use", href: "/terms" }}
    />
  );
}
