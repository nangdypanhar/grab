import { extname } from 'node:path';
import {
  BadRequestException,
  Controller,
  Get,
  HttpCode,
  Param,
  ParseUUIDPipe,
  Post,
  UploadedFile,
  UseInterceptors,
} from '@nestjs/common';
import { FileInterceptor } from '@nestjs/platform-express';
import type { ProposalFile } from './ai-engine.client.js';
import { ProposalEvaluationsService } from './proposal-evaluations.service.js';

const EXTENSIONS = ['.pdf', '.docx', '.pptx'];
const MAX_FILE_SIZE = 50 * 1024 * 1024;

@Controller('proposal-evaluations')
export class ProposalEvaluationsController {
  constructor(private readonly evaluations: ProposalEvaluationsService) {}

  @Post()
  @HttpCode(202)
  @UseInterceptors(
    FileInterceptor('file', {
      limits: { fileSize: MAX_FILE_SIZE },
      defParamCharset: 'utf8',
      fileFilter: (_request, file, accept) => {
        const allowed = EXTENSIONS.includes(
          extname(file.originalname).toLowerCase(),
        );
        if (allowed) accept(null, true);
        else
          accept(
            new BadRequestException('Upload a PDF, DOCX or PPTX file'),
            false,
          );
      },
    }),
  )
  create(@UploadedFile() file?: ProposalFile) {
    if (!file?.buffer.length) {
      throw new BadRequestException('Upload a document in the "file" field');
    }
    return this.evaluations.start(file);
  }

  @Get(':id')
  findOne(@Param('id', ParseUUIDPipe) id: string) {
    return this.evaluations.findOne(id);
  }
}
