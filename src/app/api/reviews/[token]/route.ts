import { CACHE_TAGS, refreshPublicSite } from "@/lib/cache";
import { AppError } from "@/lib/errors";
import { handler, json, readForm } from "@/lib/http";
import { isFromSite } from "@/lib/public-form";
import { limitVisitor } from "@/lib/rate-limit";
import { withUploads } from "@/lib/storage";
import { inviteService, readReviewForm } from "@/modules/reviews";

/** What a traveller does with their personal link (app/(site)/[lang]/review/[token]). */

type Ctx = { params: Promise<{ token: string }> };

/** Enough for a group that writes from the same guesthouse. */
const LIMIT = 20;
const WINDOW_MS = 10 * 60_000;

function checkVisitor(req: Request) {
  if (!isFromSite(req)) throw new AppError(403, "FORBIDDEN", "Origine refusée");
  limitVisitor(req, "review", LIMIT, WINDOW_MS);
}

/** The review waits for the team. The answer says nothing of the photos: their addresses stay unknown until they are published. */
export const POST = handler<Ctx>(async (req, { params }) => {
  checkVisitor(req);
  const { token } = await params;
  const id = await inviteService.openOrFail(token);
  const { review, uploads } = readReviewForm(await readForm(req));
  await withUploads(uploads, () => inviteService.submit(id, { ...review, photos: uploads.map(({ url }) => url) }));
  return json({ received: true }, 201);
});

/** The author withdraws the review: it leaves the site at once. */
export const DELETE = handler<Ctx>(async (req, { params }) => {
  checkVisitor(req);
  const { token } = await params;
  await inviteService.withdraw(token);
  refreshPublicSite(CACHE_TAGS.reviews);
  return json({ withdrawn: true });
});
