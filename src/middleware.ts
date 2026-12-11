import { createServerClient } from "@supabase/ssr";
import { NextResponse, type NextRequest } from "next/server";
import { SUPABASE_ANON_KEY, SUPABASE_URL } from "@/lib/supabase/config";

export async function middleware(request: NextRequest) {
  const url = SUPABASE_URL;
  const key = SUPABASE_ANON_KEY;
  const h = new Headers(request.headers);
  h.set("x-pathname", request.nextUrl.pathname);
  let response = NextResponse.next({ request: { headers: h } });
  const supabase = createServerClient(
    url,
    key,
    {
      cookies: {
        getAll: () => request.cookies.getAll(),
        setAll: (list) => {
          list.forEach(({ name, value }) => request.cookies.set(name, value));
          h.set("cookie", request.cookies.toString());
          response = NextResponse.next({ request: { headers: h } });
          list.forEach(({ name, value, options }) => response.cookies.set(name, value, options));
        },
      },
    },
  );
  // getClaims valida el token localmente (sin ir a Supabase en cada clic) y refresca la sesión si venció.
  let user: unknown = null;
  try {
    const { data } = await supabase.auth.getClaims();
    user = data?.claims?.sub ?? null;
  } catch {
    user = null;
  }
  const enLogin = request.nextUrl.pathname.startsWith("/login");
  // Sin sesión, la portada pública (marketing) es la primera cara; el resto pide iniciar sesión
  if (!user && request.nextUrl.pathname === "/") return NextResponse.rewrite(new URL("/inicio.html", request.url));
  if (!user && !enLogin) return NextResponse.redirect(new URL("/login", request.url));
  if (user && enLogin) return NextResponse.redirect(new URL("/", request.url));
  return response;
}

export const config = {
  matcher: ["/((?!api/ingesta|api/demo|inicio.html|_next/static|_next/image|manifest.webmanifest|icon.svg|logo.svg|logo_blanco.svg|.*\\.(?:svg|png|jpg|jpeg|webp|ico)$).*)"],
};
