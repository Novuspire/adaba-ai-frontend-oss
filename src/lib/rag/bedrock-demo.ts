import { randomUUID } from "node:crypto";

import { BedrockAgentClient, GetIngestionJobCommand, StartIngestionJobCommand } from "@aws-sdk/client-bedrock-agent";
import { BedrockAgentRuntimeClient, RetrieveCommand } from "@aws-sdk/client-bedrock-agent-runtime";
import { DeleteObjectCommand, HeadObjectCommand, ListObjectsV2Command, PutObjectCommand, S3Client } from "@aws-sdk/client-s3";

import { ApiError } from "@/lib/api/client";

const PREFIXES = ["test-fixtures/", "demo-uploads/"] as const;
const DOCUMENT_KEY = /^(?:demo-uploads|test-fixtures)\/[^\r\n]+\.(?:txt|md|pdf)$/i;

type Config = { region: string; knowledgeBaseId: string; dataSourceId: string; bucket: string };

function config(): Config {
  const knowledgeBaseId = process.env.ADABA_RAG_DEMO_KNOWLEDGE_BASE_ID?.trim();
  const dataSourceId = process.env.ADABA_RAG_DEMO_DATA_SOURCE_ID?.trim();
  const bucket = process.env.ADABA_RAG_DEMO_BUCKET?.trim();
  if (!knowledgeBaseId || !dataSourceId || !bucket) throw new ApiError("The Adaba library is not configured on this server.", 503);
  return { region: process.env.ADABA_RAG_DEMO_AWS_REGION?.trim() || "eu-north-1", knowledgeBaseId, dataSourceId, bucket };
}

function clientConfig(region: string) {
  return { region, maxAttempts: 2 };
}

function isNotFound(error: unknown): boolean {
  if (!error || typeof error !== "object") return false;
  const value = error as { name?: string; $metadata?: { httpStatusCode?: number } };
  return value.name === "NotFound" || value.name === "NoSuchKey" || value.$metadata?.httpStatusCode === 404;
}

function unavailable(): never {
  throw new ApiError("The Adaba library could not respond. Check its AWS access and try again.", 503);
}

async function startSync(settings: Config) {
  const client = new BedrockAgentClient(clientConfig(settings.region));
  try {
    const response = await client.send(new StartIngestionJobCommand({
      knowledgeBaseId: settings.knowledgeBaseId, dataSourceId: settings.dataSourceId, clientToken: randomUUID(),
    }), { abortSignal: AbortSignal.timeout(60_000) });
    return { status: response.ingestionJob?.status ?? "STARTING", jobId: response.ingestionJob?.ingestionJobId };
  } catch { return unavailable(); }
  finally { client.destroy(); }
}

export async function retrieveDemoPassages(query: string) {
  const settings = config();
  const client = new BedrockAgentRuntimeClient(clientConfig(settings.region));
  let retrieved;
  try {
    retrieved = await client.send(new RetrieveCommand({
      knowledgeBaseId: settings.knowledgeBaseId,
      retrievalQuery: { text: query },
      retrievalConfiguration: { vectorSearchConfiguration: { numberOfResults: 3, overrideSearchType: "SEMANTIC" } },
    }), { abortSignal: AbortSignal.timeout(40_000) });
  } catch { return unavailable(); }
  finally { client.destroy(); }
  if (retrieved.guardrailAction === "INTERVENED") return unavailable();

  const prefix = `s3://${settings.bucket}/`;
  const candidates = (retrieved.retrievalResults ?? []).slice(0, 3).flatMap((item) => {
    const uri = item.location?.s3Location?.uri;
    const text = item.content?.text;
    if (item.content?.type !== "TEXT" || item.location?.type !== "S3" || !uri?.startsWith(prefix) || !text?.trim()) return [];
    const key = uri.slice(prefix.length);
    if (!PREFIXES.some((allowed) => key.startsWith(allowed))) return [];
    return [{ text: text.slice(0, 6000), source_uri: uri, source_name: key.split("/").at(-1), is_test_fixture: key.startsWith("test-fixtures/"), key }];
  });
  const s3 = new S3Client(clientConfig(settings.region));
  try {
    const checked = await Promise.all(candidates.map(async (item) => {
      try {
        await s3.send(new HeadObjectCommand({ Bucket: settings.bucket, Key: item.key }), { abortSignal: AbortSignal.timeout(15_000) });
        return { text: item.text, source_uri: item.source_uri, source_name: item.source_name, is_test_fixture: item.is_test_fixture };
      } catch (error) { if (isNotFound(error)) return null; return unavailable(); }
    }));
    return { passages: checked.filter((item) => item !== null) };
  } finally { s3.destroy(); }
}

export async function listDemoDocuments() {
  const settings = config();
  const s3 = new S3Client(clientConfig(settings.region));
  const documents: { key: string; name: string }[] = [];
  try {
    for (const prefix of PREFIXES) {
      let continuationToken: string | undefined;
      do {
        const page = await s3.send(new ListObjectsV2Command({ Bucket: settings.bucket, Prefix: prefix, MaxKeys: 100, ContinuationToken: continuationToken }), { abortSignal: AbortSignal.timeout(20_000) });
        for (const item of page.Contents ?? []) {
          if (item.Key && DOCUMENT_KEY.test(item.Key)) documents.push({ key: item.Key, name: item.Key.split("/").at(-1) ?? item.Key });
        }
        continuationToken = page.IsTruncated ? page.NextContinuationToken : undefined;
      } while (continuationToken && documents.length < 200);
    }
    return { documents };
  } catch { return unavailable(); }
  finally { s3.destroy(); }
}

export async function uploadDemoDocument(filename: string, content: string) {
  const settings = config();
  if (!/\.(txt|md|pdf)$/i.test(filename) || !/^(?:[A-Za-z0-9+/]{4})*(?:[A-Za-z0-9+/]{2}==|[A-Za-z0-9+/]{3}=)?$/.test(content)) {
    throw new ApiError("Choose a valid TXT, Markdown or PDF document.", 400);
  }
  const data = Buffer.from(content, "base64");
  if (data.length === 0 || data.length > 5 * 1024 * 1024) throw new ApiError("Choose a non-empty document smaller than 5 MB.", 413);
  const isPdf = filename.toLowerCase().endsWith(".pdf");
  if (isPdf && !data.subarray(0, 5).equals(Buffer.from("%PDF-"))) throw new ApiError("This is not a valid PDF file.", 400);
  if (!isPdf) {
    try { new TextDecoder("utf-8", { fatal: true }).decode(data); }
    catch { throw new ApiError("The text document must use UTF-8 encoding.", 400); }
  }
  const safeName = filename.replace(/[^a-zA-Z0-9._-]/g, "_");
  const key = `demo-uploads/${randomUUID().replaceAll("-", "").slice(0, 12)}/${safeName}`;
  const s3 = new S3Client(clientConfig(settings.region));
  try {
    await s3.send(new PutObjectCommand({ Bucket: settings.bucket, Key: key, Body: data, ContentType: isPdf ? "application/pdf" : "text/plain", ServerSideEncryption: "AES256" }), { abortSignal: AbortSignal.timeout(40_000) });
  } catch { return unavailable(); }
  finally { s3.destroy(); }
  try { return { ...await startSync(settings), filename: safeName }; }
  catch { return { status: "SYNC_REQUIRED", filename: safeName }; }
}

export async function deleteDemoDocument(key: string) {
  const settings = config();
  if (!DOCUMENT_KEY.test(key)) throw new ApiError("This document cannot be deleted from the demo.", 400);
  const s3 = new S3Client(clientConfig(settings.region));
  try { await s3.send(new DeleteObjectCommand({ Bucket: settings.bucket, Key: key }), { abortSignal: AbortSignal.timeout(30_000) }); }
  catch { return unavailable(); }
  finally { s3.destroy(); }
  try { return { ...await startSync(settings), deleted: true }; }
  catch { return { status: "SYNC_REQUIRED", deleted: true }; }
}

export async function getDemoSyncStatus(jobId: string) {
  const settings = config();
  const client = new BedrockAgentClient(clientConfig(settings.region));
  try {
    const response = await client.send(new GetIngestionJobCommand({ knowledgeBaseId: settings.knowledgeBaseId, dataSourceId: settings.dataSourceId, ingestionJobId: jobId }), { abortSignal: AbortSignal.timeout(20_000) });
    return { status: response.ingestionJob?.status ?? "CHECK_REQUIRED", failed: response.ingestionJob?.statistics?.numberOfDocumentsFailed ?? 0, indexed: response.ingestionJob?.statistics?.numberOfNewDocumentsIndexed ?? 0 };
  } catch { return unavailable(); }
  finally { client.destroy(); }
}

export async function syncDemoDocuments() {
  return startSync(config());
}
