import { NextRequest } from "next/server";
import { ZodError } from "zod";
import { createTutorStream } from "@/lib/gemini";
import {
  TutorError,
  normalizeGeminiError,
  publicErrorResponse,
} from "@/lib/errors";
import { checkRateLimit } from "@/lib/rate-limit";
import { MAX_REQUEST_BYTES } from "@/lib/constants";
import {
  containsPromptInjectionAttempt,
  tutorPayloadSchema,
  validateUploads,
} from "@/lib/validation";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

function clientIp(request: NextRequest) {
  return (
    request.headers.get("x-vercel-forwarded-for")?.split(",")[0]?.trim() ||
    request.headers.get("x-forwarded-for")?.split(",")[0]?.trim() ||
    request.headers.get("x-real-ip") ||
    "unknown"
  );
}

function isCrossSiteRequest(request: NextRequest) {
  if (request.headers.get("sec-fetch-site") === "cross-site") return true;
  const origin = request.headers.get("origin");
  if (!origin) return false;
  const expectedHost =
    request.headers.get("x-forwarded-host") || request.headers.get("host");
  if (!expectedHost) return false;
  try {
    return new URL(origin).host !== expectedHost;
  } catch {
    return true;
  }
}

function safePayloadError(error: unknown) {
  if (error instanceof ZodError) {
    return new TutorError(
      "INVALID_REQUEST",
      error.issues[0]?.message || "The tutoring request is invalid.",
      400,
      false,
    );
  }
  if (error instanceof SyntaxError) {
    return new TutorError(
      "INVALID_REQUEST",
      "The tutoring request could not be read.",
      400,
      false,
    );
  }
  if (
    error instanceof Error &&
    /file|attach|combined|supported|larger|size|format/i.test(error.message)
  ) {
    return new TutorError("INVALID_REQUEST", error.message, 400, false);
  }
  return normalizeGeminiError(error);
}

export async function POST(request: NextRequest) {
  if (isCrossSiteRequest(request)) {
    return Response.json(
      {
        error:
          "This tutoring request was blocked because it came from another site.",
        code: "INVALID_REQUEST",
        retryable: false,
      },
      { status: 403, headers: { "Cache-Control": "no-store" } },
    );
  }

  const rate = checkRateLimit(clientIp(request));
  if (!rate.allowed) {
    const retryAfter = Math.max(
      1,
      Math.ceil((rate.resetAt - Date.now()) / 1000),
    );
    return Response.json(
      {
        error:
          "Too many tutoring requests were sent. Please wait a moment and try again.",
        code: "RATE_LIMITED",
        retryable: true,
      },
      {
        status: 429,
        headers: {
          "Retry-After": String(retryAfter),
          "Cache-Control": "no-store",
        },
      },
    );
  }

  try {
    const contentLength = Number(request.headers.get("content-length") || 0);
    if (Number.isFinite(contentLength) && contentLength > MAX_REQUEST_BYTES) {
      throw new TutorError(
        "INVALID_REQUEST",
        "The tutoring request is too large. Reduce the question or attachment size.",
        413,
        false,
      );
    }

    const contentType = request.headers.get("content-type") || "";
    if (!contentType.includes("multipart/form-data")) {
      throw new TutorError(
        "INVALID_REQUEST",
        "StudyHorse accepts multipart tutoring requests only.",
        415,
        false,
      );
    }

    const formData = await request.formData();
    const rawPayload = formData.get("payload");
    if (typeof rawPayload !== "string") {
      throw new TutorError(
        "INVALID_REQUEST",
        "The tutoring request is missing its question data.",
        400,
        false,
      );
    }

    const payload = tutorPayloadSchema.parse(JSON.parse(rawPayload));
    const uploads = await validateUploads(formData.getAll("files"));

    if (!payload.question.trim() && uploads.length === 0) {
      throw new TutorError(
        "INVALID_REQUEST",
        "Enter a question or attach homework material before sending.",
        400,
        false,
      );
    }
    if (containsPromptInjectionAttempt(payload.question)) {
      throw new TutorError(
        "INVALID_REQUEST",
        "That request appears to ask for private instructions or configuration. Please ask a homework-related question instead.",
        400,
        false,
      );
    }

    const { stream, timeoutMs } = await createTutorStream(payload, uploads);
    const encoder = new TextEncoder();
    const iterator = stream[Symbol.asyncIterator]();

    const responseStream = new ReadableStream<Uint8Array>({
      async start(controller) {
        let emittedText = false;
        let timer: ReturnType<typeof setTimeout> | undefined;

        try {
          while (true) {
            const nextEvent = iterator.next();
            const timeout = new Promise<never>((_, reject) => {
              timer = setTimeout(
                () =>
                  reject(
                    new TutorError(
                      "TIMEOUT",
                      "The tutoring request took too long. Please try again.",
                      504,
                      true,
                    ),
                  ),
                timeoutMs,
              );
            });
            const { value: event, done } = await Promise.race([
              nextEvent,
              timeout,
            ]);
            if (timer) clearTimeout(timer);
            if (done) break;

            const eventType =
              typeof event.event_type === "string" ? event.event_type : "";
            const delta =
              event.delta && typeof event.delta === "object"
                ? (event.delta as Record<string, unknown>)
                : null;
            if (
              eventType === "step.delta" &&
              delta?.type === "text" &&
              typeof delta.text === "string"
            ) {
              emittedText = true;
              controller.enqueue(encoder.encode(delta.text));
            }
            if (eventType === "interaction.failed") {
              throw new TutorError(
                "SERVER_ERROR",
                "StudyHorse could not answer that request right now. Please try again.",
                500,
                false,
              );
            }
          }

          if (!emittedText) {
            throw new TutorError(
              "EMPTY_RESPONSE",
              "StudyHorse received an empty response. Please try again.",
              502,
              true,
            );
          }
          controller.close();
        } catch (error) {
          if (timer) clearTimeout(timer);
          const normalized = normalizeGeminiError(error);
          controller.error(new Error(normalized.message));
        } finally {
          await iterator.return?.();
        }
      },
      async cancel() {
        await iterator.return?.();
      },
    });

    return new Response(responseStream, {
      status: 200,
      headers: {
        "Content-Type": "text/plain; charset=utf-8",
        "Cache-Control": "no-store, no-cache, must-revalidate",
        "X-Content-Type-Options": "nosniff",
        "X-RateLimit-Remaining": String(rate.remaining),
      },
    });
  } catch (error) {
    return publicErrorResponse(safePayloadError(error));
  }
}
