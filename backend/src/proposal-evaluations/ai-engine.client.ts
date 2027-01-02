import { Injectable, Logger } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { Agent, FormData, fetch } from 'undici';

export interface ProposalFile {
  originalname: string;
  buffer: Buffer;
}

export interface NumberField {
  value: number | null;
  evidence: { page: number | null; text: string }[];
}

export interface ExtractedField {
  value: string | string[] | null;
  status: 'found' | 'missing' | 'partial' | 'unclear';
  confidence: number;
  evidence: { page: number | null; text: string }[];
}

/** The response of POST /evaluate in ai-engine/api.py. */
export interface EngineResult {
  information: {
    document_information: Record<string, ExtractedField>;
    proposal_information: Record<string, ExtractedField>;
    /** Null when it could not be read, missing in older evaluations. Amounts are in US dollars. */
    partnership_information?: {
      event_type: string;
      expected_attendance: NumberField;
      cash_requested: NumberField;
      event_budget: NumberField;
      requested_support: string[];
      benefits_for_grab: string[];
    } | null;
    validation: {
      overall_status: 'complete' | 'incomplete';
      missing_fields: string[];
      partial_fields: string[];
      unclear_fields: string[];
      warnings: string[];
      ready_for_evaluation: boolean;
    };
    alerts: {
      type: 'error' | 'warning';
      field: string | null;
      message: string;
    }[];
  };
  evaluation: {
    overall_score: number;
    score_range: [number, number];
    recommendation: 'recommended' | 'needs_revision' | 'not_recommended';
    criteria: {
      id: string;
      name: string;
      weight: number;
      checks_met: number;
      checks_total: number;
      checks: {
        check: string;
        met: boolean;
        yes_votes: number;
        total_votes: number;
        reason: string;
        evidence: { page: number | null; text: string; verified: boolean }[];
        improvement: string;
      }[];
    }[];
    warnings: string[];
  };
}

/** Its message is safe to show to the user. */
export class AiEngineError extends Error {}

const TIMEOUT_MS = 15 * 60 * 1000;

// Node's built-in fetch gives up after 5 minutes without a response, and a long scanned document can take longer.
const dispatcher = new Agent({
  headersTimeout: TIMEOUT_MS,
  bodyTimeout: TIMEOUT_MS,
});

@Injectable()
export class AiEngineClient {
  private readonly logger = new Logger(AiEngineClient.name);
  private readonly url: string;

  constructor(config: ConfigService) {
    this.url = config.get<string>('AI_ENGINE_URL', 'http://127.0.0.1:8000');
  }

  async evaluate(file: ProposalFile): Promise<EngineResult> {
    const body = new FormData();
    body.append(
      'file',
      new Blob([new Uint8Array(file.buffer)]),
      file.originalname,
    );

    let status: number;
    let text: string;
    try {
      const response = await fetch(new URL('/evaluate', this.url), {
        method: 'POST',
        body,
        dispatcher,
        signal: AbortSignal.timeout(TIMEOUT_MS),
      });
      status = response.status;
      text = await response.text();
    } catch (error) {
      this.logger.error('AI engine request failed', error);
      throw new AiEngineError(
        'The AI engine is not available. Try again later.',
      );
    }

    if (status !== 200) {
      this.logger.error('AI engine returned an error', {
        status,
        body: text.slice(0, 500),
      });
      throw new AiEngineError(
        errorDetail(text) ?? 'The AI engine could not evaluate the document.',
      );
    }
    return JSON.parse(text) as EngineResult;
  }
}

function errorDetail(text: string): string | undefined {
  try {
    const { detail } = JSON.parse(text) as { detail?: unknown };
    return typeof detail === 'string' ? detail : undefined;
  } catch {
    return undefined;
  }
}
