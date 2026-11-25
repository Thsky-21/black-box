import { requireAdmin } from "@/server/auth";
import { route } from "@/server/http";
import { quizOverview } from "@/server/quiz/quiz";

export const GET = route(async (req) => {
  requireAdmin(req);
  return quizOverview();
});
