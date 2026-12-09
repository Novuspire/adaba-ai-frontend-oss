import { PublicInformationPage } from "@/components/landing/public-information-page";

export const metadata = { title: "Resources" };

const sections = [
  [
    "Prepare your report",
    "Write down what happened, roughly when and where, and anything you are unsure about. You can add approximate dates and explain what you remember."
  ],
  [
    "Keep evidence safely",
    "If it is safe to do so, keep original files and note where each item came from. Add relevant files from your case when you are ready."
  ],
  [
    "Browse the resource centre",
    "Sign in to your survivor dashboard to browse published resources."
  ]
] as const;

export default function Page() {
  return <PublicInformationPage title="Resources" sections={sections} action={{ label: "Open the resource centre", href: "/survivor/resources" }} />;
}
