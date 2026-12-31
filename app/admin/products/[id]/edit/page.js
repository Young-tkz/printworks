import { notFound, redirect } from "next/navigation";
import { connection } from "next/server";
import { createClient } from "@/lib/supabase/server";
import NewProductForm from "@/app/admin/products/new/NewProductForm";

export const instant = false;

export default async function EditProductPage({ params }) {
    await connection();

    const { id } = await params;
    const supabase = await createClient();

    // Verify authentication.
    const {
        data: { user },
        error: authError,
    } = await supabase.auth.getUser();

    if (authError || !user) {
        redirect("/admin/login");
    }

    // Verify administrator privileges.
    const { data: profile, error: profileError } = await supabase
        .from("profiles")
        .select("role")
        .eq("id", user.id)
        .single();

    if (profileError || profile?.role !== "admin") {
        redirect("/admin/login?error=unauthorized");
    }

    // Fetch the product.
    const { data: product, error } = await supabase
        .from("products")
        .select("*")
        .eq("id", id)
        .maybeSingle();

    if (error) {
        throw new Error(`Could not load product: ${error.message}`);
    }

    if (!product) {
        notFound();
    }

    return <NewProductForm product={product} />;
}