"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { createClient } from "@/lib/supabase/client";

export default function LogoutButton() {
    const router = useRouter();
    const [loading, setLoading] = useState(false);
    const [error, setError] = useState("");

    async function handleLogout() {
        setLoading(true);
        setError("");

        try {
            const supabase = createClient();

            const { error: logoutError } = await supabase.auth.signOut();

            if (logoutError) {
                throw logoutError;
            }

            router.replace("/admin/login");
            router.refresh();
        } catch (err) {
            console.error("Logout error:", err);
            setError(err.message || "Could not log out.");
            setLoading(false);
        }
    }

    return (
        <div>
            <button
                type="button"
                onClick={handleLogout}
                disabled={loading}
                className="rounded-lg border border-neutral-700 px-4 py-2 text-sm font-medium text-neutral-300 transition hover:border-red-500/50 hover:bg-red-500/10 hover:text-red-400 disabled:opacity-50"
            >
                {loading ? "Logging out..." : "Log out"}
            </button>

            {error && (
                <p className="mt-2 text-xs text-red-400">
                    {error}
                </p>
            )}
        </div>
    );
}