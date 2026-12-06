import { getAuthSettings } from "@/server/auth";

function handleAuth(request: Request) {
  const settings = getAuthSettings();
  if (!settings) {
    return Response.json(
      { message: "Sign-in is unavailable." },
      { status: 503 },
    );
  }
  return settings.auth.handler(request);
}

export { handleAuth as GET, handleAuth as POST };
