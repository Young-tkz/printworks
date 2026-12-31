
"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { createClient } from "@/lib/supabase/client";

export default function AdminLoginPage() {
    const router = useRouter();
    const [email, setEmail] = useState("");
    const [password, setPassword] = useState("");
    const [error, setError] = useState("");
    const [loading, setLoading] = useState(false);

    async function handleLogin(e) {
        e.preventDefault();
        setError("");
        setLoading(true);

        const supabase = createClient();

        const { data, error: loginError } =
            await supabase.auth.signInWithPassword({
                email,
                password,
            });

        if (loginError) {
            setError(loginError.message);
            setLoading(false);
            return;
        }

        const { data: profile, error: profileError } = await supabase
            .from("profiles")
            .select("role")
            .eq("id", data.user.id)
            .single();

        if (profileError || profile?.role !== "admin") {
            await supabase.auth.signOut();
            setError("You do not have administrator access.");
            setLoading(false);
            return;
        }

        router.replace("/admin/dashboard");
        router.refresh();
    }

    return (
        <main className="min-h-screen flex items-center justify-center bg-neutral-950 px-4">
            <form
                onSubmit={handleLogin}
                className="w-full max-w-md rounded-2xl border border-neutral-800 bg-neutral-900 p-8 space-y-6"
            >
                <div>
                    <h1 className="text-3xl font-bold text-white">PRINTWORKS</h1>
                    <p className="mt-2 text-neutral-400">
                        Administrator sign in
                    </p>
                </div>

                <div className="space-y-2">
                    <label className="text-sm text-neutral-300">
                        Email
                    </label>
                    <input
                        type="email"
                        required
                        value={email}
                        onChange={(e) => setEmail(e.target.value)}
                        className="w-full rounded-lg border border-neutral-700 bg-neutral-950 px-4 py-3 text-white outline-none focus:border-white"
                        placeholder="admin@example.com"
                    />
                </div>

                <div className="space-y-2">
                    <label className="text-sm text-neutral-300">
                        Password
                    </label>
                    <input
                        type="password"
                        required
                        value={password}
                        onChange={(e) => setPassword(e.target.value)}
                        className="w-full rounded-lg border border-neutral-700 bg-neutral-950 px-4 py-3 text-white outline-none focus:border-white"
                        placeholder="Enter your password"
                    />
                </div>

                {error && (
                    <p className="text-sm text-red-400">{error}</p>
                )}

                <button
                    type="submit"
                    disabled={loading}
                    className="w-full rounded-lg bg-white py-3 font-semibold text-black hover:bg-neutral-200 disabled:opacity-50"
                >
                    {loading ? "Signing in..." : "Sign in"}
                </button>
            </form>
        </main>
    );
}
