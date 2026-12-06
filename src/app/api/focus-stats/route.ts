import { parseTimeZone } from "@/app/focus-statistics";
import { readAuthSession } from "@/server/auth/session";
import { readFocusStats, setFocusTimeZone } from "@/server/focus-stats";

const privateResponse = {
  headers: { "Cache-Control": "private, no-store" },
};

export async function GET(request: Request) {
  try {
    const session = await readAuthSession();
    if (!session)
      return Response.json(null, { ...privateResponse, status: 401 });
    const query = new URL(request.url).searchParams;
    if (query.get("owner") !== session.user.id)
      return Response.json(null, { ...privateResponse, status: 403 });
    const timeZone = parseTimeZone(query.get("timeZone")) ?? "UTC";
    return Response.json(
      await readFocusStats(session.user.id, timeZone),
      privateResponse,
    );
  } catch {
    return Response.json(null, { ...privateResponse, status: 503 });
  }
}

export async function PUT(request: Request) {
  if (request.headers.get("origin") !== process.env.BETTER_AUTH_URL)
    return Response.json(null, { ...privateResponse, status: 403 });
  try {
    const session = await readAuthSession();
    if (!session)
      return Response.json(null, { ...privateResponse, status: 401 });
    const query = new URL(request.url).searchParams;
    if (query.get("owner") !== session.user.id)
      return Response.json(null, { ...privateResponse, status: 403 });
    const choice = query.get("timeZone");
    const timeZone = parseTimeZone(choice);
    if (choice !== "auto" && !timeZone)
      return Response.json(null, { ...privateResponse, status: 422 });

    await setFocusTimeZone(session.user.id, timeZone);
    return Response.json({ timeZone }, privateResponse);
  } catch {
    return Response.json(null, { ...privateResponse, status: 503 });
  }
}
