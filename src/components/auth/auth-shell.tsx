import Image from "next/image";
import Link from "next/link";
import type { ReactNode } from "react";

import { AuthEntrance } from "@/components/auth/auth-entrance";

type AuthShellProps = {
  children: ReactNode;
};

export function AuthShell({ children }: AuthShellProps) {
  return (
    <main className="relative isolate min-h-[100dvh] overflow-hidden bg-card px-4 py-8 sm:px-6 lg:px-8 lg:py-10">
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-x-0 bottom-0 -z-10 h-[42%] bg-[radial-gradient(ellipse_at_12%_100%,var(--brand-blue-surface)_0%,transparent_58%),radial-gradient(ellipse_at_92%_100%,var(--brand-warm-surface)_0%,transparent_55%)] opacity-75"
      />

      <div className="mx-auto grid min-h-[calc(100dvh-4rem)] w-full max-w-[1100px] grid-rows-[auto_1fr_auto] items-center gap-8 lg:min-h-[calc(100dvh-5rem)] lg:gap-10">
        <AuthEntrance
          className="mx-auto"
          delay={0.06}
          duration={0.36}
          initialTransform="translate3d(0, -8px, 0)"
        >
          <Link
            href="/"
            className="block rounded-sm focus-visible:outline-none"
            aria-label="Justice Intake home"
          >
            <Image
              src="/community/wordmark-dark.svg"
              alt="Justice Intake"
              width={2026}
              height={383}
              loading="eager"
              unoptimized
              className="h-auto w-[138px] sm:w-[154px]"
            />
          </Link>
        </AuthEntrance>

        {children}

        <AuthEntrance
          className="mx-auto"
          delay={0.66}
          duration={0.32}
          initialTransform="translate3d(0, 8px, 0)"
        >
          <p className="text-center text-xs font-medium text-brand-primary">
            © 2026 the deployment operator. All rights reserved.
          </p>
        </AuthEntrance>
      </div>
    </main>
  );
}
