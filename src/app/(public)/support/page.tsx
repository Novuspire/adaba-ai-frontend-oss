import { PublicInformationPage } from "@/components/landing/public-information-page";

export const metadata = { title: "Support" };

const sections = [
  [
    "Get help with the app",
    "Sign in, open My feedback, and choose Report an issue. Include the page, what you tried and what happened. A screenshot can help if you can safely remove private details."
  ],
  [
    "Get help with a case",
    "Open your case and use Messages to communicate with your assigned lawyer. If you are in immediate danger, contact an emergency service you can safely reach."
  ]
] as const;

export default function Page() {
  return <PublicInformationPage title="Support" sections={sections} action={{ label: "Sign in to your dashboard", href: "/login" }} />;
}
