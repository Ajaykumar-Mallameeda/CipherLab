"use client";
export default function ErrorBoundary({
  reset,
}: {
  error: Error;
  reset: () => void;
}) {
  return (
    <main>
      <h1>Something went wrong</h1>
      <p role="alert">The workspace could not load.</p>
      <button onClick={reset}>Try again</button>
    </main>
  );
}
