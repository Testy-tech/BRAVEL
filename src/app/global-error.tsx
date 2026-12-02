"use client";

/** Last-resort error page: the root layout failed, so it brings its own <html> and inline styles. */
export default function GlobalError({ reset }: { error: Error & { digest?: string }; reset: () => void }) {
  return (
    <html lang="en-GB">
      <body style={{ margin: 0, background: "#f6f5f1", color: "#151515", fontFamily: "system-ui, sans-serif" }}>
        <main style={{ minHeight: "100svh", display: "grid", placeItems: "center", padding: 24, textAlign: "center" }}>
          <div>
            <p style={{ fontFamily: "ui-monospace, monospace", fontSize: 72, margin: 0, letterSpacing: "-0.04em" }}>ERROR</p>
            <h1 style={{ fontWeight: 500, letterSpacing: "-0.03em" }}>Something went wrong</h1>
            <p style={{ opacity: 0.65 }}>Please try again in a moment.</p>
            <button
              type="button"
              onClick={reset}
              style={{ marginTop: 16, height: 44, padding: "0 24px", background: "#151515", color: "#f6f5f1", border: 0, cursor: "pointer", fontSize: 15 }}
            >
              Try again
            </button>
          </div>
        </main>
      </body>
    </html>
  );
}
