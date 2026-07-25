import "server-only";

import { GoogleGenAI } from "@google/genai";
import { TutorError, normalizeGeminiError } from "@/lib/errors";
import { buildSystemInstruction, buildTextPrompt } from "@/lib/tutor-prompt";
import type { ValidatedTutorPayload, ValidatedUpload } from "@/lib/validation";

export const GEMINI_MODEL = "gemini-3.6-flash" as const;
const MAX_TEXT_FILE_CHARS = 80_000;
const STREAM_TIMEOUT_MS = 90_000;

interface PreparedInput {
  input: Array<Record<string, unknown>>;
}

async function prepareInput(
  payload: ValidatedTutorPayload,
  uploads: ValidatedUpload[],
): Promise<PreparedInput> {
  const mediaParts: Array<Record<string, unknown>> = [];
  const extractedDocuments: Array<{ name: string; content: string }> = [];

  for (const upload of uploads) {
    const bytes = Buffer.from(upload.bytes);
    if (upload.type.startsWith("image/")) {
      mediaParts.push({
        type: "image",
        data: bytes.toString("base64"),
        mime_type: upload.type,
      });
      continue;
    }
    if (upload.type === "application/pdf") {
      mediaParts.push({
        type: "document",
        data: bytes.toString("base64"),
        mime_type: upload.type,
      });
      continue;
    }

    extractedDocuments.push({
      name: upload.name,
      content: bytes.toString("utf8").slice(0, MAX_TEXT_FILE_CHARS),
    });
  }

  return {
    input: [
      ...mediaParts,
      { type: "text", text: buildTextPrompt(payload, extractedDocuments) },
    ],
  };
}

function isRetryableGeminiError(error: unknown) {
  const normalized = normalizeGeminiError(error);
  return normalized.retryable && normalized.code !== "RATE_LIMITED";
}

async function createInteractionStream(
  ai: GoogleGenAI,
  request: Record<string, unknown>,
) {
  let lastError: unknown;
  for (let attempt = 0; attempt < 2; attempt += 1) {
    try {
      return await ai.interactions.create(request as never);
    } catch (error) {
      lastError = error;
      if (attempt === 1 || !isRetryableGeminiError(error)) throw error;
      await new Promise((resolve) => setTimeout(resolve, 450 * (attempt + 1)));
    }
  }
  throw lastError;
}

export async function createTutorStream(
  payload: ValidatedTutorPayload,
  uploads: ValidatedUpload[],
) {
  const apiKey = process.env.GEMINI_API_KEY;
  if (!apiKey) {
    throw new TutorError(
      "MISSING_KEY",
      "StudyHorse is not configured yet. Add GEMINI_API_KEY to the server environment.",
      503,
      false,
    );
  }

  const ai = new GoogleGenAI({ apiKey });
  const prepared = await prepareInput(payload, uploads);

  const stream = await createInteractionStream(ai, {
    model: GEMINI_MODEL,
    input: prepared.input,
    system_instruction: buildSystemInstruction(payload),
    generation_config: {
      temperature: 0.35,
      thinking_level: "low",
      max_output_tokens: 8_192,
    },
    store: false,
    stream: true,
  });

  return {
    stream: stream as unknown as AsyncIterable<Record<string, unknown>>,
    timeoutMs: STREAM_TIMEOUT_MS,
  };
}
