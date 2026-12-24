import { loginSchema } from "@/shared/schemas";
import { getAnonymousCandidateId, setAuthCookie } from "@/server/http/candidate";
import { json, readJson, route } from "@/server/http/handler";
import { enforceRateLimit } from "@/server/http/rateLimit";
import { login } from "@/server/services/authService";

export const POST = route(async (request) => {
  const input = loginSchema.parse(await readJson(request));
  const anonId = await getAnonymousCandidateId();
  enforceRateLimit("auth-login", input.email.toLowerCase(), 15, 10 * 60_000);

  const { user, sessionToken } = login(input, anonId);
  await setAuthCookie(sessionToken);
  return json({ user });
});
