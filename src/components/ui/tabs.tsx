"use client";

import { Tabs as TabsPrimitive } from "@base-ui/react/tabs";
import { cn } from "cn";

function Tabs({ className, orientation = "horizontal", ...props }: TabsPrimitive.Root.Props) {
  return <TabsPrimitive.Root data-slot="tabs" data-orientation={orientation} className={cn("group/tabs flex gap-2 data-horizontal:flex-col", className)} {...props} />;
}

function TabsList({ className, variant = "default", ...props }: TabsPrimitive.List.Props & { variant?: "default" | "filters" }) {
  return <TabsPrimitive.List data-slot="tabs-list" data-variant={variant} className={cn("group/tabs-list inline-flex w-fit items-center rounded-lg border bg-card p-1 text-muted-foreground data-[variant=filters]:border-brand-primary/20", className)} {...props} />;
}

function TabsTrigger({ className, ...props }: TabsPrimitive.Tab.Props) {
  return <TabsPrimitive.Tab data-slot="tabs-trigger" className={cn("inline-flex h-10 shrink-0 items-center justify-center rounded-md border border-transparent px-3 font-heading text-sm font-medium text-muted-foreground transition-[background-color,color,box-shadow] hover:text-foreground focus-visible:border-ring focus-visible:ring-3 focus-visible:ring-ring/30 data-active:bg-brand-primary-dark data-active:text-white data-active:hover:bg-brand-interactive data-active:hover:text-white group-data-[variant=filters]/tabs-list:data-active:border-brand-primary/35 group-data-[variant=filters]/tabs-list:data-active:bg-brand-blue-surface group-data-[variant=filters]/tabs-list:data-active:text-brand-primary group-data-[variant=filters]/tabs-list:data-active:hover:bg-brand-blue-surface group-data-[variant=filters]/tabs-list:data-active:hover:text-brand-primary", className)} {...props} />;
}

function TabsContent({ className, ...props }: TabsPrimitive.Panel.Props) {
  return <TabsPrimitive.Panel data-slot="tabs-content" className={cn("flex-1 text-sm outline-none", className)} {...props} />;
}

export { Tabs, TabsContent, TabsList, TabsTrigger };
