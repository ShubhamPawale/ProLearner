import { NextResponse } from "next/server";
import { getSubjectCurriculumForApi } from "@/lib/subject-payload";
import { getSession } from "@/lib/session";

type Params = { params: { slug: string } };

export async function GET(_req: Request, { params }: Params) {
  const session = await getSession();
  if (!session) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const { slug } = params;
  const payload = await getSubjectCurriculumForApi(slug, session.userId);
  if (!payload) {
    return NextResponse.json({ error: "Subject not found" }, { status: 404 });
  }

  return NextResponse.json(payload);
}
