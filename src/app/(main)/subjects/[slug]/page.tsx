import { notFound, redirect } from "next/navigation";
import { SubjectDetailClient } from "@/components/SubjectDetailClient";
import { getSubjectCurriculumForPage } from "@/lib/subject-payload";
import { getSession } from "@/lib/session";

type PageProps = { params: { slug: string } };

export default async function SubjectDetailPage({ params }: PageProps) {
  const session = await getSession();
  if (!session) redirect("/login");

  const payload = await getSubjectCurriculumForPage(params.slug, session.userId);
  if (!payload) notFound();

  return <SubjectDetailClient payload={payload} />;
}
