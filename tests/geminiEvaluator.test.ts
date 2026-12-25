import { afterEach, describe, expect, it, vi } from "vitest";
import { GeminiEvaluator } from "@/server/providers/llm/geminiEvaluator";
import { EvaluatorError } from "@/server/providers/llm/types";

const sampleInput = {
  question: "What is the difference between state and props in React?",
  category: "Frontend",
  topic: "React",
  difficulty: "medium" as const,
  kind: "technical" as const,
  expectedPoints: ["Props are passed by parent and read-only", "State is owned and updated by the component"],
  transcript: "Props come from the parent component and cannot be mutated, whereas state is managed inside the component itself.",
};

describe("GeminiEvaluator", () => {
  afterEach(() => {
    vi.unstubAllGlobals();
  });

  it("parses structured answer evaluation from Gemini response", async () => {
    const payload = {
      evaluable: true,
      unreliableReason: "",
      confidence: "high",
      scores: { accuracy: 8, depth: 7, relevance: 9, clarity: 8, communication: 8 },
      feedback: "You explained the core ownership difference clearly. Mentioning re-renders would make it stronger.",
      strengths: ["Clear distinction between props and state"],
      improvements: ["Mention how updates trigger re-renders"],
      missedPoints: ["Re-render behavior"],
    };

    vi.stubGlobal(
      "fetch",
      vi.fn().mockResolvedValue(
        new Response(JSON.stringify({ candidates: [{ content: { parts: [{ text: JSON.stringify(payload) }] } }] }), {
          status: 200,
          headers: { "Content-Type": "application/json" },
        }),
      ),
    );

    const evaluator = new GeminiEvaluator({ apiKey: "test-key", timeoutMs: 10_000 }, "gemini-2.5-flash");
    const result = await evaluator.evaluateAnswer(sampleInput);

    expect(result.evaluable).toBe(true);
    expect(result.scores.accuracy).toBe(8);
    expect(result.feedback).toContain("core ownership difference");
  });

  it("maps 401/403 responses to EvaluatorError auth", async () => {
    vi.stubGlobal(
      "fetch",
      vi.fn().mockResolvedValue(new Response(JSON.stringify({ error: { message: "API key invalid" } }), { status: 403 })),
    );

    const evaluator = new GeminiEvaluator({ apiKey: "bad-key", timeoutMs: 10_000 }, "gemini-2.5-flash");
    await expect(evaluator.evaluateAnswer(sampleInput)).rejects.toMatchObject({
      name: "EvaluatorError",
      code: "auth",
    } satisfies Partial<EvaluatorError>);
  });
});
