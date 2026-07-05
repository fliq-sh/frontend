import { clerkMiddleware, createRouteMatcher } from "@clerk/nextjs/server";
import { NextResponse, type NextRequest } from "next/server";

const isProtected = createRouteMatcher(["/app(.*)"]);

// E2E test hook: when NEXT_PUBLIC_E2E === "1" the middleware swaps Clerk for a
// cookie-gated shim so the dashboard is reachable against a locally-composed
// stack without a real Clerk instance — /app requires the `e2e_token` cookie
// (set by the Playwright suite) and redirects to /sign-in without it. The flag is
// never set in any real deploy, so Clerk is untouched in production. The
// clerkMiddleware() below is only constructed on the non-E2E branch, so no Clerk
// keys are needed to run the suite. See e2e/README.md.
const E2E = process.env.NEXT_PUBLIC_E2E === "1";

function e2eMiddleware(req: NextRequest) {
  if (isProtected(req) && !req.cookies.get("e2e_token")) {
    return NextResponse.redirect(new URL("/sign-in", req.url));
  }
  return NextResponse.next();
}

export default E2E
  ? e2eMiddleware
  : clerkMiddleware(async (auth, req) => {
      if (isProtected(req)) {
        await auth.protect();
      }
    });

export const config = {
  matcher: [
    "/((?!_next|[^?]*\\.(?:html?|css|js(?!on)|jpe?g|webp|png|gif|svg|ttf|woff2?|ico|csv|docx?|xlsx?|zip|webmanifest)).*)",
    "/(api|trpc)(.*)",
  ],
};
