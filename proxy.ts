import createMiddleware from "next-intl/middleware";
import { routing } from "./i18n/routing";

export default createMiddleware(routing);

export const config = {
  matcher: [
    // Enable a redirect to a matching locale at the root
    "/",
    // Set a cookie to remember the previous locale for all requests that have a locale prefix
    "/(es|fr)/:path*",
    // Exclude real files (by extension), api routes, _next. Only known file
    // extensions are skipped, so a page slug containing a "." (e.g. one ending
    // in a full stop) still goes through locale routing instead of 404ing.
    "/((?!_next|api|studio|.*\\.(?:svg|png|jpe?g|gif|webp|avif|ico|txt|xml|json|js|css|map|woff2?|pdf|webmanifest)$).*)",
  ],
};
