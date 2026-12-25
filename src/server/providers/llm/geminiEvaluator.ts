import type { z } from "zod";
import { HttpStatusError, fetchWithTimeout, isTransientHttpError, withRetry } from "../../lib/retry";
import { ANSWER_SYSTEM_PROMPT, SUMMARY_SYSTEM_PROMPT, buildAnswerPrompt, buildSummaryPrompt } from "./prompt";
import {
  EvaluatorError,
  answerJudgementSchema,
  sessionSummarySchema,
  type AnswerEvaluator,
  type AnswerJudgement,
  type EvaluateAnswerInput,
  type SessionSummary,
  type SummaryInput,
} from "./types";

const GEMINI_BASE_URL = "https://generativelanguage.googleapis.com/v1beta";

const ANSWER_JSON_SHAPE = `Reply with one JSON object and nothing else, with exactly these keys:
{"evaluable": boolean, "unreliableReason": string, "confidence": "high" | "medium" | "low",
 "scores": {"accuracy": number, "depth": number, "relevance": number, "clarity": number, "communication": number},
 "feedback": string, "strengths": string[], "improvements": string[], "missedPoints": string[]}`;

const SUMMARY_JSON_SHAPE = `Reply with one JSON object and nothing else, with exactly these keys:
{"summary": string, "strengths": string[], "improvements": string[]}`;

/**
 * Evaluates interview answers and session summaries using the Google Gemini
 * API with JSON output mode and Zod schema validation.
 */
export class GeminiEvaluator implements AnswerEvaluator {
  readonly provider = "gemini";
  readonly isHeuristic = false;

  constructor(
    private readonly config: { apiKey: string; timeoutMs: number },
    readonly model: string,
  ) {}

  evaluateAnswer(input: EvaluateAnswerInput): Promise<AnswerJudgement> {
    return this.structured(
      answerJudgementSchema,
      `${ANSWER_SYSTEM_PROMPT}\n\n${ANSWER_JSON_SHAPE}`,
      buildAnswerPrompt(input),
    );
  }

  summarize(input: SummaryInput): Promise<SessionSummary> {
    return this.structured(
      sessionSummarySchema,
      `${SUMMARY_SYSTEM_PROMPT}\n\n${SUMMARY_JSON_SHAPE}`,
      buildSummaryPrompt(input),
    );
  }

  private async structured<Schema extends z.ZodType>(
    schema: Schema,
    system: string,
    userContent: string,
  ): Promise<z.infer<Schema>> {
    for (let attempt = 1; attempt <= 2; attempt++) {
      const text = await this.complete(system, userContent);
      try {
        const parsed = schema.safeParse(JSON.parse(text));
        if (parsed.success) return parsed.data;
      } catch {
        // Not valid JSON: retry once before failing.
      }
    }
    throw new EvaluatorError("invalid_output", "The evaluation model did not return a usable result.");
  }

  private async complete(system: string, userContent: string): Promise<string> {
    const endpoint = `${GEMINI_BASE_URL}/models/${encodeURIComponent(this.model)}:generateContent?key=${encodeURIComponent(this.config.apiKey)}`;
    try {
      const response = await withRetry(
        () =>
          fetchWithTimeout(
            endpoint,
            {
              method: "POST",
              headers: { "Content-Type": "application/json" },
              body: JSON.stringify({
                systemInstruction: { parts: [{ text: system }] },
                contents: [{ role: "user", parts: [{ text: userContent }] }],
                generationConfig: {
                  responseMimeType: "application/json",
                  temperature: 0.2,
                },
              }),
            },
            this.config.timeoutMs,
          ),
        { retries: 2, isRetriable: isTransientHttpError },
      );

      const body = (await response.json()) as {
        candidates?: { content?: { parts?: { text?: string }[] } }[];
      };
      return body.candidates?.[0]?.content?.parts?.[0]?.text ?? "";
    } catch (error) {
      throw mapGeminiError(error);
    }
  }
}

function mapGeminiError(error: unknown): EvaluatorError {
  if (error instanceof HttpStatusError) {
    if (error.status === 400 || error.status === 401 || error.status === 403) {
      return new EvaluatorError("auth", "The Gemini API rejected the server's credentials.", { cause: error });
    }
    if (error.status === 429) {
      return new EvaluatorError("rate_limited", "The Gemini API is rate limiting requests.", { cause: error });
    }
    return new EvaluatorError("unavailable", "The Gemini API returned an error.", { cause: error });
  }
  if (error instanceof Error && (error.name === "TimeoutError" || error.name === "AbortError")) {
    return new EvaluatorError("timeout", "The Gemini API took too long to respond.", { cause: error });
  }
  return new EvaluatorError("unavailable", "The Gemini API could not be reached.", { cause: error });
}
