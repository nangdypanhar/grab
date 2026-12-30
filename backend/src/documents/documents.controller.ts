import {
  BadRequestException,
  Controller,
  Delete,
  Get,
  HttpCode,
  Param,
  ParseUUIDPipe,
  Post,
  StreamableFile,
  UploadedFile,
  UseGuards,
  UseInterceptors,
} from '@nestjs/common';
import { FileInterceptor } from '@nestjs/platform-express';
import {
  ApiBody,
  ApiConsumes,
  ApiCreatedResponse,
  ApiOkResponse,
  ApiProduces,
} from '@nestjs/swagger';
import { ThrottlerGuard } from '@nestjs/throttler';
import { CurrentUser, SignedIn } from '../identity/access.js';
import type { SessionUser } from '../identity/sessions.service.js';
import { MAX_BYTES } from './document.entity.js';
import { DocumentsService } from './documents.service.js';

const contentDisposition = (name: string) =>
  `attachment; filename="${name.replace(/[^\x20-\x7e]|["\\]/g, '_')}"; filename*=UTF-8''${encodeURIComponent(name).replace(/['()*]/g, (c) => `%${c.charCodeAt(0).toString(16)}`)}`;

@Controller({ path: 'documents', version: '1' })
export class DocumentsController {
  constructor(private readonly documents: DocumentsService) {}

  @Post()
  @SignedIn('organizer')
  // Every upload is parsed, which costs memory and time
  @UseGuards(ThrottlerGuard)
  @UseInterceptors(
    FileInterceptor('file', {
      // A field named "audience" is accepted and ignored: access follows from the session
      limits: { fileSize: MAX_BYTES, files: 1, fields: 2, parts: 3 },
      defParamCharset: 'utf8',
    }),
  )
  @ApiConsumes('multipart/form-data')
  @ApiBody({
    schema: {
      type: 'object',
      required: ['file'],
      properties: {
        file: { type: 'string', format: 'binary' },
        audience: { type: 'string', deprecated: true },
      },
    },
  })
  @ApiCreatedResponse({
    schema: { example: { id: '7d0e…', name: 'Food_Night.pdf', size: 48213 } },
  })
  upload(
    @UploadedFile() file: Express.Multer.File | undefined,
    @CurrentUser() user: SessionUser,
  ) {
    if (!file) throw new BadRequestException('Attach one PDF as "file"');
    return this.documents.upload(user, file);
  }

  @Get(':id/content')
  @SignedIn()
  @ApiProduces('application/pdf')
  @ApiOkResponse({ schema: { type: 'string', format: 'binary' } })
  async content(
    @Param('id', ParseUUIDPipe) id: string,
    @CurrentUser() user: SessionUser,
  ) {
    const { row, body } = await this.documents.open(user, id);
    return new StreamableFile(body, {
      type: 'application/pdf',
      length: row.byteSize,
      disposition: contentDisposition(row.originalName),
    });
  }

  @Delete(':id')
  @HttpCode(204)
  @SignedIn('organizer')
  remove(
    @Param('id', ParseUUIDPipe) id: string,
    @CurrentUser() user: SessionUser,
  ) {
    return this.documents.remove(user, id);
  }
}
