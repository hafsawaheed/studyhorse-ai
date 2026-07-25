import Link from "next/link";
import {
  ArrowLeft,
  BookOpenCheck,
  BrainCircuit,
  Database,
  ShieldCheck,
  TriangleAlert,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";

export default function AboutPage() {
  return (
    <main className="min-h-screen px-4 py-6 sm:px-6 lg:px-8">
      <div className="mx-auto max-w-4xl">
        <div className="mb-6 flex items-center gap-3">
          <Button asChild variant="ghost" size="icon">
            <Link href="/" aria-label="Back to StudyHorse">
              <ArrowLeft className="h-5 w-5" />
            </Link>
          </Button>
          <div>
            <h1 className="text-2xl font-semibold tracking-tight">
              About & privacy
            </h1>
            <p className="text-sm text-muted-foreground">
              How StudyHorse supports learning and handles data.
            </p>
          </div>
        </div>

        <section className="glass-panel overflow-hidden rounded-3xl p-6 sm:p-8">
          <div className="flex flex-col gap-5 sm:flex-row sm:items-center">
            <div className="flex h-16 w-16 shrink-0 items-center justify-center rounded-2xl bg-primary text-primary-foreground shadow-sm">
              <BookOpenCheck className="h-8 w-8" />
            </div>
            <div>
              <h2 className="text-3xl font-semibold tracking-tight">
                StudyHorse
              </h2>
              <p className="mt-2 max-w-2xl leading-7 text-muted-foreground">
                StudyHorse is an AI homework helper designed to explain
                concepts, guide problem solving, review attempts, and create
                practice material. It supports learning rather than
                impersonating the student.
              </p>
            </div>
          </div>
        </section>

        <div className="mt-6 grid gap-5 md:grid-cols-2">
          <Card className="glass-panel">
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <BrainCircuit className="h-5 w-5 text-primary" />
                AI limitations
              </CardTitle>
            </CardHeader>
            <CardContent className="text-sm leading-6 text-muted-foreground">
              AI responses can contain mistakes, incomplete reasoning, or
              misunderstood context. Verify important calculations, scientific
              claims, quotations, dates, and assignment requirements with a
              teacher or reliable source.
            </CardContent>
          </Card>

          <Card className="glass-panel">
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <ShieldCheck className="h-5 w-5 text-primary" />
                Sensitive information
              </CardTitle>
            </CardHeader>
            <CardContent className="text-sm leading-6 text-muted-foreground">
              Do not enter passwords, authentication codes, financial details,
              government identifiers, private medical records, or highly
              sensitive personal information.
            </CardContent>
          </Card>

          <Card className="glass-panel">
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <Database className="h-5 w-5 text-primary" />
                Data handling
              </CardTitle>
            </CardHeader>
            <CardContent className="text-sm leading-6 text-muted-foreground">
              Conversation history is stored locally in your browser. Questions
              and uploaded material are sent through the StudyHorse server to
              Google&apos;s Gemini API for processing. The API key stays on the
              server and is never included in browser code.
            </CardContent>
          </Card>

          <Card className="glass-panel">
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <TriangleAlert className="h-5 w-5 text-primary" />
                Academic integrity
              </CardTitle>
            </CardHeader>
            <CardContent className="text-sm leading-6 text-muted-foreground">
              Use StudyHorse to understand, practice, and improve your own work.
              Follow your school&apos;s rules about AI assistance and do not
              present generated personal experiences or unverified work as your
              own.
            </CardContent>
          </Card>
        </div>

        <Card className="glass-panel mt-6">
          <CardHeader>
            <CardTitle>No ads or tracking extras</CardTitle>
            <CardDescription>
              This starter application includes no advertising, payment
              processing, analytics SDKs, or unnecessary tracking.
            </CardDescription>
          </CardHeader>
        </Card>
      </div>
    </main>
  );
}
