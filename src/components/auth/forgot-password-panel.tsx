import Image from "next/image";

import { AuthCard } from "@/components/auth/auth-card";
import { AuthEntrance } from "@/components/auth/auth-entrance";
import { ForgotPasswordForm } from "@/components/auth/forgot-password-form";

export function ForgotPasswordPanel() {
  return (
    <AuthCard height={null}>
      <div className="flex items-center px-6 py-8 sm:px-10 sm:py-10 lg:px-9">
        <ForgotPasswordForm />
      </div>

      <div className="relative hidden min-h-[520px] overflow-hidden bg-brand-blue-surface lg:block">
        <AuthEntrance
          className="absolute inset-0"
          delay={0.04}
          duration={0.56}
          initialTransform="scale(1.025)"
        >
          <Image
            src="/community/landscape.svg"
            alt="A survivor in a calm, supportive setting"
            fill
            preload
            sizes="434px"
            className="object-cover object-center"
          />
        </AuthEntrance>
        <AuthEntrance
          className="absolute inset-x-0 bottom-0 bg-gradient-to-t from-[rgb(234_241_245_/_0.96)] via-[rgb(234_241_245_/_0.72)] to-transparent px-8 pt-24 pb-8"
          delay={0.48}
          duration={0.7}
          initialTransform="translate3d(0, 18px, 0)"
        >
          <p className="font-heading text-[1.35rem] font-semibold tracking-[-0.025em] text-brand-primary">
            A secure way back.
          </p>
          <p className="mt-1 max-w-[34ch] text-xs leading-[1.35] text-brand-primary-dark/80">
            We&apos;ll verify that it&apos;s you before any password is changed.
          </p>
        </AuthEntrance>
      </div>
    </AuthCard>
  );
}
