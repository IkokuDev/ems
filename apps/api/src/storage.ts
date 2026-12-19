import type { ServerEnv } from "@ems/config";
import { createS3Client, isStorageConfigured } from "@ems/storage";
import type { StorageConfig } from "@ems/storage";
import { ApiError } from "./errors";

/**
 * Storage wiring for the API.
 *
 * The S3 credentials are read from the environment and used to build a single
 * client per process. Storage is optional: when the bucket or any credential is
 * missing the handle is `null`, and the document routes report storage as
 * unavailable rather than refusing to boot. No credential ever leaves the
 * server — the browser only receives short-lived presigned URLs.
 */

type S3Client = ReturnType<typeof createS3Client>;

export interface StorageHandle {
  client: S3Client;
  bucket: string;
}

export function storageConfigFromEnv(env: ServerEnv): Partial<StorageConfig> {
  return {
    region: env.AWS_REGION,
    bucket: env.AWS_S3_BUCKET,
    accessKeyId: env.AWS_ACCESS_KEY_ID,
    secretAccessKey: env.AWS_SECRET_ACCESS_KEY,
  };
}

export function createStorageHandle(env: ServerEnv): StorageHandle | null {
  const config = storageConfigFromEnv(env);

  if (!isStorageConfigured(config)) {
    return null;
  }

  return { client: createS3Client(config), bucket: config.bucket };
}

/** Narrow a storage handle for a route that cannot work without one. */
export function requireStorage(handle: StorageHandle | null): StorageHandle {
  if (!handle) {
    throw new ApiError(
      503,
      "storage_unavailable",
      "Storage is not configured for this deployment.",
    );
  }
  return handle;
}
