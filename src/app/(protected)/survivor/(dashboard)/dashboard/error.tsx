"use client";

import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";

export default function DashboardError({ retry }: { error: Error & { digest?: string }; retry: () => void }) {
  return (
    <div className="mx-auto w-full max-w-[1390px] px-5 py-8 sm:px-8 lg:px-10 lg:py-12">
      <Card className="max-w-xl shadow-none ring-border">
        <CardContent className="space-y-4 px-7 py-7">
          <h1 className="font-heading text-2xl font-semibold text-brand-primary">We couldn’t load your dashboard</h1>
          <p className="text-sm leading-6 text-muted-foreground">Please try again. If this continues, contact support.</p>
          <Button onClick={retry}>Try again</Button>
        </CardContent>
      </Card>
    </div>
  );
}
