import type { Metadata } from "next";
import { loadResources } from "@/features/resources/server";
import { ResourceLibrary } from "@/components/resources/resource-library";
export const metadata:Metadata={title:"Resources | Justice Intake"};
export default async function SurvivorResourcesPage(){return <ResourceLibrary {...await loadResources()}/>;}
