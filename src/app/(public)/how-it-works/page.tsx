import { PublicInformationPage } from "@/components/landing/public-information-page";

export const metadata = { title: "How It Works" };

const sections = [
  [
    "1. Tell us what happened",
    "Sign in, review the reporting information and describe what happened in your own words."
  ],
  [
    "2. Add evidence when you are ready",
    "You can submit a report without evidence and attach files later from the Evidence tab in My Cases."
  ],
  [
    "3. Follow your case",
    "The organization reviews the report and can assign it to a lawyer. Check My Cases for updates and use Messages to reply to your assigned lawyer."
  ]
] as const;

export default function Page() {
  return <PublicInformationPage title="How It Works" sections={sections} action={{ label: "Start a report", href: "/report" }} />;
}
