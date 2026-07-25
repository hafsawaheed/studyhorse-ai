import Link from "next/link";
import { ArrowLeft, SearchX } from "lucide-react";
import { Button } from "@/components/ui/button";

export default function NotFound() {
  return (
    <main className="flex min-h-screen items-center justify-center px-4">
      <section className="glass-panel w-full max-w-md rounded-3xl p-7 text-center">
        <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-2xl bg-primary/10 text-primary">
          <SearchX className="h-6 w-6" />
        </div>
        <h1 className="mt-5 text-xl font-semibold">Page not found</h1>
        <p className="mt-2 text-sm leading-6 text-muted-foreground">
          The page you requested is not part of this StudyHorse project.
        </p>
        <Button asChild className="mt-5 gap-2">
          <Link href="/">
            <ArrowLeft className="h-4 w-4" />
            Back to StudyHorse
          </Link>
        </Button>
      </section>
    </main>
  );
}
