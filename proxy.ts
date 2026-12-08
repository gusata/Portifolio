import { NextResponse, type NextRequest } from "next/server";

/** Sends visitors without a language in the URL to /en or /pt. */
export function proxy(req: NextRequest) {
  const { pathname } = req.nextUrl;
  if (/^\/(en|pt)(\/|$)/.test(pathname)) return NextResponse.next();

  const saved = req.cookies.get("lang")?.value;
  const first = (req.headers.get("accept-language") ?? "").split(",")[0].trim().toLowerCase();
  const lang = saved === "en" || saved === "pt" ? saved : first.startsWith("pt") ? "pt" : "en";

  const url = req.nextUrl.clone();
  url.pathname = `/${lang}${pathname === "/" ? "" : pathname}`;
  return NextResponse.redirect(url);
}

export const config = {
  // Everything except the editor, its API, Next internals and files with an extension.
  matcher: ["/((?!api|keystatic|_next|.*\\..*).*)"],
};
