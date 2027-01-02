import { LocalDisk, S3Disk, StorageDisk } from '@nestjs/storage';
import type { AppConfig } from '../config/config.js';

/** Where the bytes are kept: a private directory, or a private S3 bucket. */
export const fileStoreFor = ({ storage }: AppConfig): StorageDisk =>
  storage.driver === 's3'
    ? new S3Disk({
        bucket: storage.bucket,
        region: storage.region,
        endpoint: storage.endpoint,
        forcePathStyle: true,
        credentials: storage.credentials,
        timeout: '30s',
      })
    : new LocalDisk({ root: storage.root });

export { StorageDisk };
