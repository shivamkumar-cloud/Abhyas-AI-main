import { signupSchema } from "@/shared/schemas";
import { getAnonymousCandidateId, setAuthCookie } from "@/server/http/candidate";
import { json, readJson, route } from "@/server/http/handler";
import { enforceRateLimit } from "@/server/http/rateLimit";
import { signup } from "@/server/services/authService";

export const POST = route(async (request) => {
  const input = signupSchema.parse(await readJson(request));
  const anonId = await getAnonymousCandidateId();
  enforceRateLimit("auth-signup", anonId ?? input.email.toLowerCase(), 10, 10 * 60_000);

  const { user, sessionToken } = signup(input, anonId);
  await setAuthCookie(sessionToken);
  return json({ user }, { status: 201 });
});
