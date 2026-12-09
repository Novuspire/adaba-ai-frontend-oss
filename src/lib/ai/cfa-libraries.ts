export type CfaLibrary = "shared" | "private";

// One provider team per deployment. Clients select a label, never a store ID.
export function cfaStoreId(library: CfaLibrary) {
  return library === "private"
    ? process.env.CFA_PRIVATE_KNOWLEDGE_BASE_ID?.trim() || ""
    : process.env.CFA_SHARED_KNOWLEDGE_BASE_ID?.trim() || "";
}
