import type { Metadata } from "next";
import { loadResources } from "@/features/resources/server";
import { ResourceManager } from "@/components/resources/resource-manager";
export const metadata:Metadata={title:"Survivor resources | Justice Intake",robots:{index:false,follow:false}};
export default async function OrganisationResourcesPage(){return <ResourceManager {...await loadResources(true)}/>;}
