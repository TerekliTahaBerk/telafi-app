import { mkdir, readFile, readdir, rm, writeFile } from 'node:fs/promises';
import { dirname, join } from 'node:path';
import { CreateBucketCommand, DeleteObjectsCommand, GetObjectCommand, HeadBucketCommand, ListObjectsV2Command, PutObjectCommand, S3Client } from '@aws-sdk/client-s3';
import { env } from './env.ts';

export interface Storage {
  put(key: string, body: Buffer, type: string): Promise<void>;
  get(key: string): Promise<{ body: Buffer; type: string } | null>;
  removePrefix(prefix: string): Promise<number>;
  check(): Promise<void>;
}

class S3Storage implements Storage {
  s3 = new S3Client({
    endpoint: env.S3_ENDPOINT, region: env.S3_REGION, forcePathStyle: true,
    credentials: { accessKeyId: env.S3_ACCESS_KEY ?? '', secretAccessKey: env.S3_SECRET_KEY ?? '' },
    requestChecksumCalculation: 'WHEN_REQUIRED', responseChecksumValidation: 'WHEN_REQUIRED',
  });
  Bucket = env.S3_BUCKET;
  async put(Key: string, Body: Buffer, ContentType: string) {
    await this.s3.send(new PutObjectCommand({ Bucket: this.Bucket, Key, Body, ContentType }));
  }
  async get(Key: string) {
    try {
      const r = await this.s3.send(new GetObjectCommand({ Bucket: this.Bucket, Key }));
      return { body: Buffer.from(await r.Body!.transformToByteArray()), type: r.ContentType ?? 'application/octet-stream' };
    } catch (e) {
      if ((e as { name?: string }).name === 'NoSuchKey') return null;
      throw e;
    }
  }
  async removePrefix(Prefix: string) {
    let n = 0;
    for (;;) {
      const l = await this.s3.send(new ListObjectsV2Command({ Bucket: this.Bucket, Prefix }));
      const Objects = (l.Contents ?? []).map((o) => ({ Key: o.Key! }));
      if (!Objects.length) return n;
      const r = await this.s3.send(new DeleteObjectsCommand({ Bucket: this.Bucket, Delete: { Objects, Quiet: true } }));
      if (r.Errors?.length) throw new Error(`Depodan silinemedi: ${r.Errors.length} dosya`);
      n += Objects.length;
    }
  }
  async check() {
    try {
      await this.s3.send(new HeadBucketCommand({ Bucket: this.Bucket }));
    } catch (e) {
      const status = (e as { $metadata?: { httpStatusCode?: number } }).$metadata?.httpStatusCode;
      if (status !== 404) throw e;
      await this.s3.send(new CreateBucketCommand({ Bucket: this.Bucket }));
    }
  }
}

/** Yalnızca geliştirme ve test. Üretimde env.ts S3'ü zorunlu tutar. */
class DiskStorage implements Storage {
  root = env.LOCAL_STORAGE_DIR;
  async put(key: string, body: Buffer, type: string) {
    const p = join(this.root, key);
    await mkdir(dirname(p), { recursive: true });
    await writeFile(p, body);
    await writeFile(`${p}.type`, type);
  }
  async get(key: string) {
    if (key.includes('..')) return null;
    const p = join(this.root, key);
    try {
      return { body: await readFile(p), type: await readFile(`${p}.type`, 'utf8') };
    } catch {
      return null;
    }
  }
  async removePrefix(prefix: string) {
    const p = join(this.root, prefix);
    const n = (await readdir(p, { recursive: true }).catch(() => [])).filter((f) => /\.(jpg|png|pdf)$/.test(f)).length;
    await rm(p, { recursive: true, force: true });
    return n;
  }
  async check() {
    await mkdir(this.root, { recursive: true });
  }
}

export const storage: Storage = env.S3_ENDPOINT ? new S3Storage() : new DiskStorage();
export const userPrefix = (userId: string) => `u/${userId}/`;
