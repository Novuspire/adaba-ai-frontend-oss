type PlaceholderKind = "cases" | "lawyers" | "knowledge-hub" | "settings";

const placeholderContent = {
  cases: "Cases",
  lawyers: "Lawyers",
  "knowledge-hub": "Knowledge Hub",
  settings: "Settings",
} satisfies Record<PlaceholderKind, string>;

export function OrganisationPlaceholderSection({ kind }: { kind: PlaceholderKind }) {
  return (
    <div className="mx-auto w-full max-w-[1440px] px-5 py-7 sm:px-7 sm:py-8 lg:px-7 xl:px-8">
      <h1 className="dashboard-type-page-title font-heading font-bold leading-tight tracking-[-0.03em] text-organisation-ink">
        {placeholderContent[kind]}
      </h1>
    </div>
  );
}
