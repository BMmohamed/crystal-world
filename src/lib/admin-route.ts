import { NextResponse } from "next/server";
import { requireAdminApi, type AdminSession } from "./admin-auth";
import { AdminError } from "./admin-data";

type Handler<C> = (request: Request, ctx: C, session: AdminSession) => Promise<Response>;

/** Wraps an admin route handler with the admin check and uniform error responses. */
export function adminRoute<C>(handler: Handler<C>) {
  return async (request: Request, ctx: C): Promise<Response> => {
    const session = await requireAdminApi();
    if (session instanceof NextResponse) return session;
    try {
      return await handler(request, ctx, session);
    } catch (err) {
      if (err instanceof AdminError) return NextResponse.json({ error: err.message }, { status: err.status });
      if (err instanceof Error && err.message === "translation_disabled") {
        return NextResponse.json({ error: "translation_disabled" }, { status: 503 });
      }
      console.error("[admin]", err);
      return NextResponse.json({ error: "server_error" }, { status: 500 });
    }
  };
}

export async function readBody(request: Request): Promise<unknown> {
  return request.json().catch(() => null);
}

export function bad(issues: { path: PropertyKey[]; message: string }[]) {
  return NextResponse.json(
    { error: "invalid_request", issues: issues.map((i) => `${i.path.map(String).join(".")}: ${i.message}`) },
    { status: 400 },
  );
}
