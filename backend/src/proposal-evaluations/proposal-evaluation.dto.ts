import { ApiProperty } from '@nestjs/swagger';

export class ProposalEvaluationDto {
  @ApiProperty({ format: 'uuid' })
  id: string;

  @ApiProperty({ example: 'proposal.pdf' })
  fileName: string;

  @ApiProperty({ enum: ['processing', 'completed', 'failed'] })
  status: string;

  @ApiProperty({
    type: 'object',
    additionalProperties: true,
    nullable: true,
    description: 'What the AI read from the document: organizer, budget...',
  })
  information: object | null;

  @ApiProperty({
    type: 'object',
    additionalProperties: true,
    nullable: true,
    description: 'Score, recommendation and the evidence for each check',
  })
  evaluation: object | null;

  @ApiProperty({
    type: String,
    nullable: true,
    description: 'Why it failed, safe to show to the user',
  })
  error: string | null;

  @ApiProperty()
  createdAt: Date;

  @ApiProperty({ type: Date, nullable: true })
  finishedAt: Date | null;
}
