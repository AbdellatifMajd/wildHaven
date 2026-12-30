const HOUR = 3_600_000;

/** Runs once, when the server starts (never during a build). */
export async function register() {
  // Next.js also compiles this file for its "edge" runtime, which has no database.
  if (process.env.NEXT_RUNTIME !== "nodejs") return;
  const { analyticsService } = await import("@/modules/analytics");

  // Promise made on /privacy: the codes of a day do not stay, even when no visitor comes the next day.
  const clean = () => analyticsService.deleteOld().catch((error) => console.error("Statistics not cleaned:", error));
  void clean();
  setInterval(clean, HOUR).unref();
}
