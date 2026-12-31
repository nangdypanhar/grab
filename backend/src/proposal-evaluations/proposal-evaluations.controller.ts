import { extname } from 'node:path';
import {
  BadRequestException,
  Controller,
  Get,
  HttpCode,
  Param,
  ParseUUIDPipe,
  Post,
  Res,
  UploadedFile,
  UseInterceptors,
} from '@nestjs/common';
import { FileInterceptor } from '@nestjs/platform-express';
import {
  ApiAcceptedResponse,
  ApiBadRequestResponse,
  ApiBody,
  ApiConsumes,
  ApiNoContentResponse,
  ApiNotFoundResponse,
  ApiOkResponse,
  ApiOperation,
  ApiPayloadTooLargeResponse,
  ApiTags,
} from '@nestjs/swagger';
import type { Response } from 'express';
import { CurrentUser, SignedIn } from '../identity/access.js';
import type { SessionUser } from '../identity/sessions.service.js';
import type { ProposalFile } from './ai-engine.client.js';
import { ProposalEvaluationDto } from './proposal-evaluation.dto.js';
import { ProposalEvaluationsService } from './proposal-evaluations.service.js';

const EXTENSIONS = ['.pdf', '.docx', '.pptx'];
const MAX_FILE_SIZE = 50 * 1024 * 1024;

@ApiTags('Proposal evaluations')
@Controller({ path: 'proposal-evaluations', version: '1' })
@SignedIn('staff')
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
  findOne(
    @CurrentUser() user: SessionUser,
    @Param('id', ParseUUIDPipe) id: string,
  ) {
    return this.evaluations.findForStaff(user, id);
  }

  @Get('by-proposal/:proposalId')
  @ApiOperation({ summary: 'Read the latest evaluation for a proposal' })
  @ApiOkResponse({ type: ProposalEvaluationDto })
  @ApiNoContentResponse({ description: 'The proposal has no evaluation yet' })
  @ApiBadRequestResponse({ description: 'The id is not a UUID' })
  @ApiNotFoundResponse({ description: 'No proposal has this id' })
  async findByProposal(
    @CurrentUser() user: SessionUser,
    @Param('proposalId', ParseUUIDPipe) proposalId: string,
    @Res({ passthrough: true }) response: Response,
  ) {
    const evaluation = await this.evaluations.findByProposal(user, proposalId);
    if (!evaluation) response.status(204);
    return evaluation;
  }

  @Post('retry/:proposalId')
  @HttpCode(202)
  @ApiOperation({
    summary: 'Evaluate a proposal that has no evaluation, or a failed one',
  })
  @ApiAcceptedResponse({ type: ProposalEvaluationDto })
  @ApiBadRequestResponse({ description: 'The id is not a UUID' })
  @ApiNotFoundResponse({ description: 'No proposal has this id' })
  retry(
    @CurrentUser() user: SessionUser,
    @Param('proposalId', ParseUUIDPipe) proposalId: string,
  ) {
    return this.evaluations.runForProposal(user, proposalId);
  }
}
