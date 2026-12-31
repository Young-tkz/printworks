import { redirect } from "next/navigation";
import { connection } from "next/server";
import { createClient } from "@/lib/supabase/server";
import NewProductForm from "./NewProductForm";

export const instant = false;

export default async function NewProductPage() {
    // 1. Wait for an incoming request.
    await connection();

    // 2. Connect to Supabase.
    const supabase = await createClient();

    // 3. Verify authentication.
    const {
        data: { user },
        error: authError,
    } = await supabase.auth.getUser();

    if (authError || !user) {
        redirect("/admin/login");
    }

    // 4. Verify administrator permissions.
    const { data: profile, error: profileError } = await supabase
        .from("profiles")
        .select("role")
        .eq("id", user.id)
        .single();

    if (profileError || profile?.role !== "admin") {
        redirect("/admin/login?error=unauthorized");
    }

    // 5. Render the product creation form.
    return <NewProductForm />;
}