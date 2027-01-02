import { Global, Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { APP_CONFIG } from '../config/config.js';
import { StoredDocument } from './document.entity.js';
import { DocumentsController } from './documents.controller.js';
import { DocumentsService } from './documents.service.js';
import { fileStoreFor, StorageDisk } from './file-store.js';

@Global()
@Module({
  imports: [TypeOrmModule.forFeature([StoredDocument])],
  controllers: [DocumentsController],
  providers: [
    DocumentsService,
    { provide: StorageDisk, inject: [APP_CONFIG], useFactory: fileStoreFor },
  ],
  exports: [DocumentsService, StorageDisk],
})
export class DocumentsModule {}
