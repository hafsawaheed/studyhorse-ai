import type {
  AppPreferences,
  EducationLevel,
  Subject,
  TutorMode,
} from "@/lib/types";

export const DEFAULT_SUBJECT: Subject = "Mathematics";
export const DEFAULT_EDUCATION_LEVEL: EducationLevel = "High School";
export const DEFAULT_TUTOR_MODE: TutorMode = "Explain";

export const DEFAULT_PREFERENCES: AppPreferences = {
  compactAnswers: false,
  autoScroll: true,
  showPracticeQuestion: true,
};

export const STORAGE_KEYS = {
  conversations: "studyhorse.conversations.v1",
  activeConversation: "studyhorse.activeConversation.v1",
  preferences: "studyhorse.preferences.v1",
} as const;

export const MAX_FILE_BYTES = 3 * 1024 * 1024;
export const MAX_TOTAL_FILE_BYTES = 4 * 1024 * 1024;
export const MAX_FILES = 3;
export const MAX_QUESTION_CHARS = 20_000;
export const MAX_REQUEST_BYTES = 6 * 1024 * 1024;

export const SUPPORTED_FILE_TYPES = [
  "image/jpeg",
  "image/png",
  "image/webp",
  "application/pdf",
  "text/plain",
  "text/markdown",
  "text/csv",
] as const;

export const SUGGESTED_QUESTIONS = [
  "Explain quadratic equations with an example.",
  "Help me understand Newton’s second law.",
  "Check my Python function for errors.",
  "Quiz me on photosynthesis.",
  "Improve the grammar of this paragraph.",
  "Summarize these class notes.",
] as const;

const FILE_EXTENSION_TYPES: Record<
  string,
  (typeof SUPPORTED_FILE_TYPES)[number]
> = {
  ".jpg": "image/jpeg",
  ".jpeg": "image/jpeg",
  ".png": "image/png",
  ".webp": "image/webp",
  ".pdf": "application/pdf",
  ".txt": "text/plain",
  ".md": "text/markdown",
  ".markdown": "text/markdown",
  ".csv": "text/csv",
};

export function resolveSupportedFileType(file: Pick<File, "name" | "type">) {
  if (
    SUPPORTED_FILE_TYPES.includes(
      file.type as (typeof SUPPORTED_FILE_TYPES)[number],
    )
  ) {
    return file.type as (typeof SUPPORTED_FILE_TYPES)[number];
  }
  const normalizedName = file.name.toLowerCase();
  const extension = Object.keys(FILE_EXTENSION_TYPES).find((candidate) =>
    normalizedName.endsWith(candidate),
  );
  return extension ? FILE_EXTENSION_TYPES[extension] : null;
}
