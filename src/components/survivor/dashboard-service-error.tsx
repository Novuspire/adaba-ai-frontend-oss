"use client";

import { useRouter } from "next/navigation";

import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";

export function DashboardServiceError() {
  const router = useRouter();

  return (
    <div className="mx-auto w-full max-w-[1390px] px-5 py-8 sm:px-8 lg:px-10 lg:py-12">
      <Card className="max-w-xl shadow-none ring-border">
        <CardContent className="space-y-4 px-7 py-7">
          <h1 className="font-heading text-2xl font-semibold text-brand-primary">Your dashboard is temporarily unavailable</h1>
          <p className="text-sm leading-6 text-muted-foreground">We couldn’t load your cases. Please check your connection and try again.</p>
          <Button onClick={() => router.refresh()}>Try again</Button>
        </CardContent>
      </Card>
    </div>
  );
}
