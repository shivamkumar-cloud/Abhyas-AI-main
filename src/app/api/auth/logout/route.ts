import { clearAuthCookie, getAuthSessionToken } from "@/server/http/candidate";
import { json, route } from "@/server/http/handler";
import { logout } from "@/server/services/authService";

export const POST = route(async () => {
  const token = await getAuthSessionToken();
  logout(token);
  await clearAuthCookie();
  return json({ ok: true });
});
