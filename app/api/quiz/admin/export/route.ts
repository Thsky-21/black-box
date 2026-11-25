import { requireAdmin } from "@/server/auth";
import { route } from "@/server/http";
import { quizCsv } from "@/server/quiz/quiz";

export const GET = route(async (req) => {
  requireAdmin(req);
  const stamp = new Date().toISOString().slice(0, 16).replace(/:/g, "");
  return new Response(await quizCsv(), {
    headers: {
      "Content-Type": "text/csv; charset=utf-8",
      "Content-Disposition": `attachment; filename="qualifier-results-${stamp}.csv"`,
      "Cache-Control": "no-store",
    },
  });
});
