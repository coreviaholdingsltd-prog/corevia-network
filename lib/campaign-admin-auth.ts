import { getAcademyUser } from "@/lib/academy-auth";

export async function getCampaignAdmin() {
  const user = await getAcademyUser();
  if (!user) return { user: null, status: 401 as const, error: "Please sign in first." };

  const allowed = (process.env.COREVIA_CAMPAIGN_ADMIN_EMAILS ?? "")
    .split(",")
    .map((email) => email.trim().toLowerCase())
    .filter(Boolean);

  if (!allowed.includes(user.email.toLowerCase())) {
    return { user: null, status: 403 as const, error: "You are not authorised to manage business campaigns." };
  }

  return { user, status: null, error: null };
}
