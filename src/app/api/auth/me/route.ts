import { updateProfileSchema } from "@/shared/schemas";
import { getAuthenticatedUser } from "@/server/http/candidate";
import { unauthorized } from "@/server/http/errors";
import { json, readJson, route } from "@/server/http/handler";
import { updateProfile } from "@/server/services/authService";

export const GET = route(async () => {
  const user = await getAuthenticatedUser();
  return json({ user });
});

export const PATCH = route(async (request) => {
  const current = await getAuthenticatedUser();
  if (!current) throw unauthorized("Sign in to update your profile.");
  const input = updateProfileSchema.parse(await readJson(request));
  const user = updateProfile(current.id, input);
  return json({ user });
});
