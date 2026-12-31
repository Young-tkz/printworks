
import { createServerClient } from "@supabase/ssr";
import { NextResponse } from "next/server";

export async function proxy(request) {
    let supabaseResponse = NextResponse.next({
        request,
    });

    const supabase = createServerClient(
        process.env.NEXT_PUBLIC_SUPABASE_URL,
        process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY,
        {
            cookies: {
                getAll() {
                    return request.cookies.getAll();
                },
                setAll(cookiesToSet) {
                    cookiesToSet.forEach(({ name, value }) => {
                        request.cookies.set(name, value);
                    });

                    supabaseResponse = NextResponse.next({
                        request,
                    });

                    cookiesToSet.forEach(({ name, value, options }) => {
                        supabaseResponse.cookies.set(name, value, options);
                    });
                },
            },
        }
    );

    const {
        data: { user },
    } = await supabase.auth.getUser();

    const pathname = request.nextUrl.pathname;

    // Protect admin routes except the login page.
    if (
        pathname.startsWith("/admin") &&
        pathname !== "/admin/login"
    ) {
        if (!user) {
            const redirectUrl = request.nextUrl.clone();
            redirectUrl.pathname = "/admin/login";
            redirectUrl.searchParams.set("next", pathname);

            const response = NextResponse.redirect(redirectUrl);

            supabaseResponse.cookies.getAll().forEach((cookie) => {
                response.cookies.set(cookie);
            });

            return response;
        }

        const { data: profile, error } = await supabase
            .from("profiles")
            .select("role")
            .eq("id", user.id)
            .single();

        if (error || profile?.role !== "admin") {
            const redirectUrl = request.nextUrl.clone();
            redirectUrl.pathname = "/admin/login";
            redirectUrl.searchParams.set("error", "unauthorized");

            const response = NextResponse.redirect(redirectUrl);

            supabaseResponse.cookies.getAll().forEach((cookie) => {
                response.cookies.set(cookie);
            });

            return response;
        }
    }

    return supabaseResponse;
}

export const config = {
    matcher: [
        "/((?!_next/static|_next/image|favicon.ico|.*\\.(?:svg|png|jpg|jpeg|gif|webp)$).*)",
    ],
};
