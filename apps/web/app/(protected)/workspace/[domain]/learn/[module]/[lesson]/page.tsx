import { LessonView } from "@/features/curriculum";
export default async function Lesson({
  params,
}: {
  params: Promise<{ domain: string; module: string; lesson: string }>;
}) {
  return <LessonView {...await params} />;
}
