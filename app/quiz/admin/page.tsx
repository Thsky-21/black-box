import type { Metadata } from "next";
import QuizAdmin from "@/components/quiz/QuizAdmin";

export const metadata: Metadata = { title: "The Qualifier · Results desk", robots: { index: false } };

export default function QuizAdminPage() {
  return <QuizAdmin />;
}
