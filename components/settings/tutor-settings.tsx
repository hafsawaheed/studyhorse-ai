"use client";

import { GraduationCap, Lightbulb, FlaskConical } from "lucide-react";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { EDUCATION_LEVELS, SUBJECTS, TUTOR_MODES, type EducationLevel, type Subject, type TutorMode } from "@/lib/types";

interface TutorSettingsProps {
  subject: Subject;
  educationLevel: EducationLevel;
  tutorMode: TutorMode;
  onSubjectChange: (subject: Subject) => void;
  onEducationLevelChange: (level: EducationLevel) => void;
  onTutorModeChange: (mode: TutorMode) => void;
  compact?: boolean;
}

export function TutorSettings({
  subject,
  educationLevel,
  tutorMode,
  onSubjectChange,
  onEducationLevelChange,
  onTutorModeChange,
  compact = false,
}: TutorSettingsProps) {
  return (
    <div className={compact ? "grid gap-2" : "grid gap-3 md:grid-cols-3"}>
      <label className="grid gap-1.5 text-xs font-medium text-muted-foreground">
        <span className="flex items-center gap-1.5"><FlaskConical className="h-3.5 w-3.5" />Subject</span>
        <Select value={subject} onValueChange={(value) => onSubjectChange(value as Subject)}>
          <SelectTrigger aria-label="Select subject"><SelectValue /></SelectTrigger>
          <SelectContent>{SUBJECTS.map((item) => <SelectItem key={item} value={item}>{item}</SelectItem>)}</SelectContent>
        </Select>
      </label>

      <label className="grid gap-1.5 text-xs font-medium text-muted-foreground">
        <span className="flex items-center gap-1.5"><GraduationCap className="h-3.5 w-3.5" />Education level</span>
        <Select value={educationLevel} onValueChange={(value) => onEducationLevelChange(value as EducationLevel)}>
          <SelectTrigger aria-label="Select education level"><SelectValue /></SelectTrigger>
          <SelectContent>{EDUCATION_LEVELS.map((item) => <SelectItem key={item} value={item}>{item}</SelectItem>)}</SelectContent>
        </Select>
      </label>

      <label className="grid gap-1.5 text-xs font-medium text-muted-foreground">
        <span className="flex items-center gap-1.5"><Lightbulb className="h-3.5 w-3.5" />Tutor mode</span>
        <Select value={tutorMode} onValueChange={(value) => onTutorModeChange(value as TutorMode)}>
          <SelectTrigger aria-label="Select tutor mode"><SelectValue /></SelectTrigger>
          <SelectContent>{TUTOR_MODES.map((item) => <SelectItem key={item} value={item}>{item}</SelectItem>)}</SelectContent>
        </Select>
      </label>
    </div>
  );
}
