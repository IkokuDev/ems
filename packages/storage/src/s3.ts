/**
 * Server-only S3 storage helpers.
 *
 * SECURITY: This module must never be imported into browser code. It holds the
 * credential-bearing S3 client. The browser only ever receives short-lived
 * presigned URLs with a bounded method, key, and expiry.
 */
import { GetObjectCommand, PutObjectCommand, S3Client } from "@aws-sdk/client-s3";
import type { S3ClientConfig } from "@aws-sdk/client-s3";
import { getSignedUrl } from "@aws-sdk/s3-request-presigner";

export interface StorageConfig {
  region: string;
  bucket: string;
  accessKeyId: string;
  secretAccessKey: string;
  /** Optional custom endpoint for S3-compatible development services (e.g. MinIO). */
  endpoint?: string;
  /** Required when endpoint is set and the service uses path-style addressing. */
  forcePathStyle?: boolean;
}

export const MAX_UPLOAD_BYTES = 25 * 1024 * 1024; // 25 MB

export const ALLOWED_UPLOAD_MIME_TYPES: readonly string[] = [
  "application/pdf",
  "image/jpeg",
  "image/png",
  "image/webp",
  "image/heic",
  "application/vnd.openxmlformats-officedocument.wordprocessingml.document",
  "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet",
  "application/msword",
  "application/vnd.ms-excel",
  "text/csv",
  "application/zip",
];

export class StorageValidationError extends Error {
  constructor(message: string) {
    super(message);
    this.name = "StorageValidationError";
  }
}

/**
 * Storage is optional until provisioned. Callers should branch on this rather
 * than assuming credentials exist.
 */
export function isStorageConfigured(config: Partial<StorageConfig>): config is StorageConfig {
  return Boolean(config.region && config.bucket && config.accessKeyId && config.secretAccessKey);
}

export function createS3Client(config: StorageConfig): S3Client {
  const clientConfig: S3ClientConfig = {
    region: config.region,
    credentials: {
      accessKeyId: config.accessKeyId,
      secretAccessKey: config.secretAccessKey,
    },
  };

  if (config.endpoint) {
    clientConfig.endpoint = config.endpoint;
    clientConfig.forcePathStyle = config.forcePathStyle ?? true;
  }

  return new S3Client(clientConfig);
}

export interface BuildObjectKeyParams {
  organisationId: string;
  scope: string;
  filename: string;
  id: string;
}

/**
 * Build a tenant-prefixed object key. Every key starts with the organisation
 * id so bucket policies and audits can reason about ownership cheaply.
 */
export function buildObjectKey(params: BuildObjectKeyParams): string {
  const safeName = params.filename
    .toLowerCase()
    .replace(/[^a-z0-9._-]+/g, "-")
    .replace(/^-+|-+$/g, "")
    .slice(0, 120);

  return `org/${params.organisationId}/${params.scope}/${params.id}-${safeName || "file"}`;
}

export function assertUploadAllowed(contentType: string, sizeBytes: number): void {
  if (!ALLOWED_UPLOAD_MIME_TYPES.includes(contentType)) {
    throw new StorageValidationError(`Unsupported content type: ${contentType}`);
  }
  if (!Number.isFinite(sizeBytes) || sizeBytes <= 0) {
    throw new StorageValidationError("Upload size must be a positive number.");
  }
  if (sizeBytes > MAX_UPLOAD_BYTES) {
    throw new StorageValidationError(
      `Upload exceeds the maximum size of ${MAX_UPLOAD_BYTES} bytes.`,
    );
  }
}

export interface PresignedUpload {
  url: string;
  key: string;
  expiresIn: number;
}

export async function createPresignedUpload(
  client: S3Client,
  bucket: string,
  params: { key: string; contentType: string; contentLength: number; expiresIn?: number },
): Promise<PresignedUpload> {
  assertUploadAllowed(params.contentType, params.contentLength);

  const expiresIn = params.expiresIn ?? 300;
  const command = new PutObjectCommand({
    Bucket: bucket,
    Key: params.key,
    ContentType: params.contentType,
    ContentLength: params.contentLength,
  });

  const url = await getSignedUrl(client, command, { expiresIn });
  return { url, key: params.key, expiresIn };
}

export async function createPresignedDownload(
  client: S3Client,
  bucket: string,
  key: string,
  expiresIn = 300,
): Promise<string> {
  const command = new GetObjectCommand({ Bucket: bucket, Key: key });
  return getSignedUrl(client, command, { expiresIn });
}
