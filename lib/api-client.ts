import type { PendingAttachment, TutorRequestPayload } from "@/lib/types";

export class ClientTutorError extends Error {
  constructor(
    message: string,
    public readonly retryable = false,
    public readonly status?: number,
  ) {
    super(message);
    this.name = "ClientTutorError";
  }
}

async function readError(response: Response) {
  try {
    const body = (await response.json()) as {
      error?: string;
      retryable?: boolean;
    };
    return new ClientTutorError(
      body.error ||
        "StudyHorse could not answer that request right now. Please try again.",
      Boolean(body.retryable),
      response.status,
    );
  } catch {
    return new ClientTutorError(
      "StudyHorse could not answer that request right now. Please try again.",
      response.status >= 500,
      response.status,
    );
  }
}

function makeFormData(
  payload: TutorRequestPayload,
  attachments: PendingAttachment[],
) {
  const form = new FormData();
  form.set("payload", JSON.stringify(payload));
  for (const attachment of attachments)
    form.append("files", attachment.file, attachment.file.name);
  return form;
}

async function fetchWithTemporaryRetry(
  payload: TutorRequestPayload,
  attachments: PendingAttachment[],
  signal: AbortSignal,
) {
  let lastError: unknown;
  for (let attempt = 0; attempt < 2; attempt += 1) {
    try {
      const response = await fetch("/api/tutor", {
        method: "POST",
        body: makeFormData(payload, attachments),
        signal,
        headers: { Accept: "text/plain" },
      });

      if (!response.ok) {
        const error = await readError(response);
        if (
          attempt === 0 &&
          error.retryable &&
          [502, 503, 504].includes(response.status)
        ) {
          await new Promise((resolve) => setTimeout(resolve, 550));
          continue;
        }
        throw error;
      }
      return response;
    } catch (error) {
      lastError = error;
      if (signal.aborted) throw error;
      const retryableNetworkError = error instanceof TypeError;
      if (attempt === 0 && retryableNetworkError) {
        await new Promise((resolve) => setTimeout(resolve, 500));
        continue;
      }
      throw error;
    }
  }
  throw lastError;
}

export async function streamTutorResponse({
  payload,
  attachments,
  signal,
  onChunk,
}: {
  payload: TutorRequestPayload;
  attachments: PendingAttachment[];
  signal: AbortSignal;
  onChunk: (chunk: string) => void;
}) {
  const response = await fetchWithTemporaryRetry(payload, attachments, signal);
  if (!response.body)
    throw new ClientTutorError(
      "StudyHorse returned an unreadable response. Please try again.",
      true,
      502,
    );

  const reader = response.body.getReader();
  const decoder = new TextDecoder();
  let received = false;

  try {
    while (true) {
      const { value, done } = await reader.read();
      if (done) break;
      const text = decoder.decode(value, { stream: true });
      if (text) {
        received = true;
        onChunk(text);
      }
    }

    const tail = decoder.decode();
    if (tail) {
      received = true;
      onChunk(tail);
    }
  } catch (error) {
    if (signal.aborted) throw error;
    throw new ClientTutorError(
      "StudyHorse could not finish that response. Please try again.",
      true,
      502,
    );
  }

  if (!received)
    throw new ClientTutorError(
      "StudyHorse received an empty response. Please try again.",
      true,
      502,
    );
}
