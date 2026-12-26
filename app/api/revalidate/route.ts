import { NextRequest, NextResponse } from "next/server";
import { revalidatePath, revalidateTag } from "next/cache";

export async function POST(request: NextRequest) {
  const secret = request.headers.get("x-revalidate-secret");
  if (secret !== process.env.REVALIDATE_SECRET) {
    return NextResponse.json({ error: "Invalid secret" }, { status: 401 });
  }
  revalidateTag("portfolio", { expire: 0 });
  revalidatePath("/");
  revalidatePath("/en");
  revalidatePath("/projects");
  revalidatePath("/en/projects");
  return NextResponse.json({ revalidated: true, now: Date.now() });
}
