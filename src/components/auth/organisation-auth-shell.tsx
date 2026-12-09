import Image from "next/image";
import Link from "next/link";
import type { ReactNode } from "react";

type OrganisationAuthShellProps = {
  children: ReactNode;
};

export function OrganisationAuthShell({ children }: OrganisationAuthShellProps) {
  return (
    <main className="grid min-h-[100dvh] bg-card lg:grid-cols-[48%_52%]">
      <section className="flex min-h-[100dvh] flex-col items-center px-6 pb-10 sm:px-10 lg:px-12">
        <div className="mt-[9vh] w-full max-w-[550px] sm:mt-[13vh]">
          <Link
            href="/"
            className="mx-auto block w-fit rounded-sm focus-visible:outline-none"
            aria-label="Justice Intake home"
          >
            <Image
              src="/community/wordmark-dark.svg"
              alt="Justice Intake"
              width={2026}
              height={383}
              loading="eager"
              unoptimized
              className="h-auto w-[176px] sm:w-[196px]"
            />
          </Link>

          <div className="mt-10 sm:mt-12">{children}</div>
        </div>
        <p className="mt-auto pt-8 text-center text-sm text-muted-foreground">
          Justice. People. A More Equal Tomorrow.
        </p>
      </section>

      <div className="relative hidden min-h-[100dvh] overflow-hidden border-l-2 border-brand-interactive lg:block">
        <Image
          src="/community/landscape.svg"
          alt=""
          fill
          preload
          sizes="52vw"
          className="object-cover object-center"
        />
      </div>
    </main>
  );
}
