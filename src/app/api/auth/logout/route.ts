import { NextResponse } from "next/server";
import { destroySession } from "@/lib/auth";

export async function POST(request: Request) {
  try {
    await destroySession();
  } catch (error) {
    console.error("POST /api/auth/logout failed", error);
  }

  const contentType = request.headers.get("content-type") ?? "";
  if (contentType.toLowerCase().includes("application/json")) {
    return Response.json({ ok: true });
  }

  return NextResponse.redirect(new URL("/", request.url), 303);
}
