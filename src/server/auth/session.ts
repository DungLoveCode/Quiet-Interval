import "server-only";

import { headers } from "next/headers";
import { getAuthSettings } from ".";

export async function readAuthSession() {
  const settings = getAuthSettings();
  return settings?.auth.api.getSession({ headers: await headers() }) ?? null;
}
