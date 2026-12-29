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
import {
  ApiAcceptedResponse,
  ApiBadRequestResponse,
  ApiBody,
  ApiConsumes,
  ApiNotFoundResponse,
  ApiOkResponse,
  ApiOperation,
  ApiPayloadTooLargeResponse,
  ApiTags,
} from '@nestjs/swagger';
import type { ProposalFile } from './ai-engine.client.js';
import { ProposalEvaluationDto } from './proposal-evaluation.dto.js';
import { ProposalEvaluationsService } from './proposal-evaluations.service.js';

const EXTENSIONS = ['.pdf', '.docx', '.pptx'];
const MAX_FILE_SIZE = 50 * 1024 * 1024;

@ApiTags('Proposal evaluations')
@Controller({ path: 'proposal-evaluations', version: '1' })
export class ProposalEvaluationsController {
  constructor(private readonly evaluations: ProposalEvaluationsService) {}

  @Post()
  @HttpCode(202)
  @ApiOperation({
    summary: 'Upload a proposal for the AI to evaluate',
    description:
      'Answers at once. Read the result with the id until status is completed or failed.',
  })
  @ApiConsumes('multipart/form-data')
  @ApiBody({
    schema: {
      type: 'object',
      required: ['file'],
      properties: {
        file: {
          type: 'string',
          format: 'binary',
          description: 'PDF, DOCX or PPTX, up to 50 MB',
        },
      },
    },
  })
  @ApiAcceptedResponse({ type: ProposalEvaluationDto })
  @ApiBadRequestResponse({ description: 'No file, or not a PDF, DOCX or PPTX' })
  @ApiPayloadTooLargeResponse({ description: 'The file is larger than 50 MB' })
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
  @ApiOperation({ summary: 'Read an evaluation' })
  @ApiOkResponse({ type: ProposalEvaluationDto })
  @ApiBadRequestResponse({ description: 'The id is not a UUID' })
  @ApiNotFoundResponse({ description: 'No evaluation has this id' })
  findOne(@Param('id', ParseUUIDPipe) id: string) {
    return this.evaluations.findOne(id);
  }
}
