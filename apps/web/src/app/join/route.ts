import { redirect } from "next/navigation";
import { cookies, headers } from "next/headers";
import { isBot, REF_COOKIE, track } from "@/lib/analytics";
import { parseHomeButton, parseUtmCookie, UTM_COOKIE, utmProperties } from "@/lib/home-tracking";
import { homeDistinctId } from "@/lib/home-visitor";

// "Start your own Journal" on the homepage (Homepage Build Spec 3): counts the tap with which
// button it was and the campaign the visitor came from, remembers for a day that sign-up came from
// the homepage, then goes to sign-up.
export async function GET(request: Request) {
  const cookieStore = await cookies();
  if (!isBot((await headers()).get("user-agent"))) {
    await track("home_signup_tapped", await homeDistinctId(), {
      from: parseHomeButton(new URL(request.url).searchParams.get("from")),
      ...utmProperties(parseUtmCookie(cookieStore.get(UTM_COOKIE)?.value)),
    });
  }
  cookieStore.set(REF_COOKIE, "home", {
    httpOnly: true,
    secure: new URL(request.url).protocol === "https:",
    sameSite: "lax",
    path: "/",
    maxAge: 24 * 60 * 60,
  });
  redirect("/sign-in?mode=sign-up");
}
