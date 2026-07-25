export type TutorErrorCode =
  | "MISSING_KEY"
  | "INVALID_KEY"
  | "RATE_LIMITED"
  | "SAFETY_BLOCK"
  | "INVALID_REQUEST"
  | "TIMEOUT"
  | "TEMPORARY_FAILURE"
  | "EMPTY_RESPONSE"
  | "SERVER_ERROR";

export class TutorError extends Error {
  constructor(
    public readonly code: TutorErrorCode,
    message: string,
    public readonly status: number,
    public readonly retryable = false,
  ) {
    super(message);
    this.name = "TutorError";
  }
}

function readStatus(error: unknown) {
  if (!error || typeof error !== "object") return undefined;
  const candidate = error as {
    status?: unknown;
    code?: unknown;
    response?: { status?: unknown };
  };
  const values = [candidate.status, candidate.code, candidate.response?.status];
  return values.find((value): value is number => typeof value === "number");
}

function readMessage(error: unknown) {
  return error instanceof Error
    ? error.message
    : typeof error === "string"
      ? error
      : "";
}

export function normalizeGeminiError(error: unknown): TutorError {
  if (error instanceof TutorError) return error;
  const status = readStatus(error);
  const message = readMessage(error).toLowerCase();

  if (
    status === 401 ||
    status === 403 ||
    /api key|permission denied|unauthenticated/.test(message)
  ) {
    return new TutorError(
      "INVALID_KEY",
      "The Gemini API key is missing or invalid. Check the server environment and try again.",
      503,
      false,
    );
  }
  if (status === 429 || /rate limit|resource exhausted|quota/.test(message)) {
    return new TutorError(
      "RATE_LIMITED",
      "StudyHorse is receiving too many requests right now. Please wait a moment and try again.",
      429,
      true,
    );
  }
  if (/safety|blocked|prohibited|finish reason.*safety/.test(message)) {
    return new TutorError(
      "SAFETY_BLOCK",
      "StudyHorse could not answer that request because it was blocked by the AI safety system.",
      400,
      false,
    );
  }
  if (/timeout|timed out|deadline exceeded/.test(message)) {
    return new TutorError(
      "TIMEOUT",
      "The tutoring request took too long. Please shorten it or try again.",
      504,
      true,
    );
  }
  if (status && status >= 500) {
    return new TutorError(
      "TEMPORARY_FAILURE",
      "The AI service is temporarily unavailable. Please try again.",
      503,
      true,
    );
  }
  if (/fetch failed|network|connection|socket|econnreset/.test(message)) {
    return new TutorError(
      "TEMPORARY_FAILURE",
      "StudyHorse could not reach the AI service. Please try again.",
      503,
      true,
    );
  }
  return new TutorError(
    "SERVER_ERROR",
    "StudyHorse could not answer that request right now. Please try again.",
    500,
    false,
  );
}

export function publicErrorResponse(error: unknown) {
  const normalized =
    error instanceof TutorError ? error : normalizeGeminiError(error);
  return Response.json(
    {
      error: normalized.message,
      code: normalized.code,
      retryable: normalized.retryable,
    },
    { status: normalized.status, headers: { "Cache-Control": "no-store" } },
  );
}
