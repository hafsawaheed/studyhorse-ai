export const SUBJECTS = [
  "Mathematics",
  "Physics",
  "Chemistry",
  "Biology",
  "Computer Science",
  "English",
  "History",
  "Geography",
  "General Science",
  "Other",
] as const;

export const EDUCATION_LEVELS = [
  "Primary School",
  "Middle School",
  "High School",
  "College",
  "University",
] as const;

export const TUTOR_MODES = [
  "Explain",
  "Give a Hint",
  "Solve Step by Step",
  "Check My Answer",
  "Quiz Me",
  "Summarize",
  "Create Flashcards",
] as const;

export type Subject = (typeof SUBJECTS)[number];
export type EducationLevel = (typeof EDUCATION_LEVELS)[number];
export type TutorMode = (typeof TUTOR_MODES)[number];
export type MessageRole = "user" | "assistant";
export type Feedback = "helpful" | "unhelpful" | null;

export interface StoredAttachment {
  id: string;
  name: string;
  type: string;
  size: number;
}

export interface ChatMessage {
  id: string;
  role: MessageRole;
  content: string;
  createdAt: string;
  attachments?: StoredAttachment[];
  feedback?: Feedback;
  error?: boolean;
}

export interface Conversation {
  id: string;
  title: string;
  subject: Subject;
  educationLevel: EducationLevel;
  tutorMode: TutorMode;
  messages: ChatMessage[];
  createdAt: string;
  updatedAt: string;
}

export interface TutorRequestPayload {
  question: string;
  subject: Subject;
  educationLevel: EducationLevel;
  tutorMode: TutorMode;
  history: Array<Pick<ChatMessage, "role" | "content">>;
  showPracticeQuestion: boolean;
}

export interface AppPreferences {
  compactAnswers: boolean;
  autoScroll: boolean;
  showPracticeQuestion: boolean;
}

export interface PendingAttachment {
  id: string;
  file: File;
  previewUrl?: string;
}
