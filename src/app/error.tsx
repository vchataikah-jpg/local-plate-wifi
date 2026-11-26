"use client";

export default function ErrorPage({ reset }: { error: Error; reset: () => void }) {
  return (
    <div className="mx-auto max-w-md px-4 py-20">
      <h1 className="font-heading text-4xl">The desk hit a snag.</h1>
      <p className="mt-3 text-muted-foreground">Try that again. If it keeps happening, refresh the page.</p>
      <button type="button" onClick={reset} className="mt-6 text-primary underline-offset-4 hover:underline">
        Try again
      </button>
    </div>
  );
}
