import { z } from "zod";
export const resourceSchema = z.object({ id:z.uuid(), title:z.string(), description:z.string(), kind:z.enum(["article","document","link"]), status:z.enum(["draft","published","archived"]), content:z.string(), url:z.string(), has_cover:z.boolean(), filename:z.string().nullable(), version:z.number().int(), updated_at:z.string() });
export const resourcesSchema=z.array(resourceSchema);
export type Resource=z.infer<typeof resourceSchema>;
