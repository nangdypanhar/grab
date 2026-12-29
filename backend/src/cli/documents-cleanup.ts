import { appConfig } from '../config/config.js';
import { cleanUpDocuments } from '../documents/cleanup.js';
import { fileStoreFor } from '../documents/file-store.js';
import { asOwner } from './owner.js';

const removed = await asOwner((em) =>
  cleanUpDocuments(em, fileStoreFor(appConfig())),
);
console.log(`Removed ${removed} unfinished or deleted upload(s).`);
