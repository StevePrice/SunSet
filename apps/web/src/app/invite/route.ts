import { redirect } from "next/navigation";
import { cookies } from "next/headers";
import { REF_COOKIE } from "@/lib/analytics";

// The link in an invite (PRD 6.12d): remembers for a day that sign-up came from an invite, so the
// signed_up event can say so (from_invite), then opens Sign in in sign-up mode.
export async function GET(request: Request) {
  const cookieStore = await cookies();
  cookieStore.set(REF_COOKIE, "invite", {
    httpOnly: true,
    secure: new URL(request.url).protocol === "https:",
    sameSite: "lax",
    path: "/",
    maxAge: 24 * 60 * 60,
  });
  redirect("/sign-in?mode=sign-up");
}
