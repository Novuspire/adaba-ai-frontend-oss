import { PublicDocumentPage } from "@/components/landing/public-document-page";

import content from "./content";

export const metadata = { title: "Terms of Use", robots: { index: false, follow: true } };

export default function Page() {
  return (
    <PublicDocumentPage
      title="Terms of Use"
      sections={content.sections}
      metadata={content.metadata}
      related={{ label: "Read the Privacy Policy", href: "/privacy" }}
    />
  );
}
