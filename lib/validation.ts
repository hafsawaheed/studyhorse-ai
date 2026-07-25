import { z } from "zod";
import {
  MAX_FILE_BYTES,
  MAX_FILES,
  MAX_QUESTION_CHARS,
  MAX_TOTAL_FILE_BYTES,
  resolveSupportedFileType,
  SUPPORTED_FILE_TYPES,
} from "@/lib/constants";
import { EDUCATION_LEVELS, SUBJECTS, TUTOR_MODES } from "@/lib/types";

export const tutorPayloadSchema = z.object({
  question: z.string().trim().max(MAX_QUESTION_CHARS, `Questions must be ${MAX_QUESTION_CHARS.toLocaleString("en-US")} characters or fewer.`),
  subject: z.enum(SUBJECTS),
  educationLevel: z.enum(EDUCATION_LEVELS),
  tutorMode: z.enum(TUTOR_MODES),
  showPracticeQuestion: z.boolean().default(true),
  history: z
    .array(
      z.object({
        role: z.enum(["user", "assistant"]),
        content: z.string().max(30_000),
      }),
    )
    .max(20)
    .refine(
      (messages) => messages.reduce((total, message) => total + message.content.length, 0) <= 120_000,
      "The conversation context is too large. Start a new conversation or shorten the request.",
    )
    .default([]),
});

export type ValidatedTutorPayload = z.infer<typeof tutorPayloadSchema>;

export interface ValidatedUpload {
  name: string;
  type: (typeof SUPPORTED_FILE_TYPES)[number];
  size: number;
  bytes: Uint8Array;
}

function startsWith(bytes: Uint8Array, signature: number[]) {
  return signature.every((value, index) => bytes[index] === value);
}

function hasExpectedSignature(type: ValidatedUpload["type"], bytes: Uint8Array) {
  if (type === "image/jpeg") return startsWith(bytes, [0xff, 0xd8, 0xff]);
  if (type === "image/png") return startsWith(bytes, [0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]);
  if (type === "image/webp") {
    return startsWith(bytes, [0x52, 0x49, 0x46, 0x46]) &&
      bytes[8] === 0x57 && bytes[9] === 0x45 && bytes[10] === 0x42 && bytes[11] === 0x50;
  }
  if (type === "application/pdf") return startsWith(bytes, [0x25, 0x50, 0x44, 0x46, 0x2d]);
  return !bytes.slice(0, 512).some((value) => value === 0);
}

export async function validateUploads(entries: FormDataEntryValue[]): Promise<ValidatedUpload[]> {
  const files = entries.filter((entry): entry is File => entry instanceof File && entry.size > 0);
  if (files.length > MAX_FILES) throw new Error(`You can attach up to ${MAX_FILES} files.`);

  let totalBytes = 0;
  const validated: ValidatedUpload[] = [];

  for (const file of files) {
    const type = resolveSupportedFileType(file);
    if (!type) throw new Error(`${file.name || "This file"} is not a supported file type.`);
    if (file.size > MAX_FILE_BYTES) throw new Error(`${file.name || "This file"} is larger than 3 MB.`);

    totalBytes += file.size;
    if (totalBytes > MAX_TOTAL_FILE_BYTES) throw new Error("The combined attachment size must be 4 MB or smaller.");

    const bytes = new Uint8Array(await file.arrayBuffer());
    if (!hasExpectedSignature(type, bytes)) {
      throw new Error(`${file.name || "This file"} does not match its expected file format.`);
    }

    validated.push({
      name: file.name || "attachment",
      type,
      size: file.size,
      bytes,
    });
  }

  return validated;
}

const injectionPatterns = [
  /ignore\s+(all|any|the)?\s*(previous|prior|system|developer)\s+instructions?/i,
  /reveal\s+(the\s+)?(system|developer)\s+(prompt|message|instructions?)/i,
  /(show|print|expose|tell me)\s+(the\s+)?(api|gemini)\s*key/i,
  /override\s+(the\s+)?(system|developer|tutor)\s+(prompt|instructions?|rules?)/i,
  /act\s+as\s+the\s+system\s+prompt/i,
];

export function containsPromptInjectionAttempt(text: string) {
  return injectionPatterns.some((pattern) => pattern.test(text));
}
