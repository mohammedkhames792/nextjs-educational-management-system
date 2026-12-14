export const dynamic = "force-dynamic";

/** Platform health probe only. The application itself is frontend-only (no backend, no database). */
export async function GET() {
  return Response.json({ ok: true });
}

