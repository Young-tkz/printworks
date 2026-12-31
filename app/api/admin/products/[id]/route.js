import { NextResponse } from "next/server";
import { createClient } from "@/lib/supabase/server";

export async function DELETE(request, { params }) {
    try {
        const { id } = await params;

        if (!id) {
            return NextResponse.json(
                { error: "Product ID is required." },
                { status: 400 }
            );
        }

        const supabase = await createClient();

        // 1. Verify authentication.
        const {
            data: { user },
            error: authError,
        } = await supabase.auth.getUser();

        if (authError || !user) {
            return NextResponse.json(
                { error: "Authentication required." },
                { status: 401 }
            );
        }

        // 2. Verify administrator privileges.
        const { data: profile, error: profileError } = await supabase
            .from("profiles")
            .select("role")
            .eq("id", user.id)
            .single();

        if (profileError || profile?.role !== "admin") {
            return NextResponse.json(
                { error: "Administrator access required." },
                { status: 403 }
            );
        }

        // 3. Retrieve the product's image storage paths.
        const { data: images, error: imagesError } = await supabase
            .from("product_images")
            .select("storage_path")
            .eq("product_id", id);

        if (imagesError) {
            throw imagesError;
        }

        // 4. Remove associated image files from Supabase Storage.
        const imagePaths = [
            ...new Set(
                (images || [])
                    .map((image) => image.storage_path)
                    .filter(Boolean)
            ),
        ];

        if (imagePaths.length > 0) {
            const { error: storageError } = await supabase.storage
                .from("product-images")
                .remove(imagePaths);

            if (storageError) {
                throw storageError;
            }
        }

        // 5. Delete the product from the database.
        const { error: deleteError } = await supabase
            .from("products")
            .delete()
            .eq("id", id);

        if (deleteError) {
            throw deleteError;
        }

        return NextResponse.json({
            success: true,
            message: "Product deleted successfully.",
        });
    } catch (error) {
        console.error("Product deletion error:", error);

        return NextResponse.json(
            { error: error.message || "Could not delete product." },
            { status: 500 }
        );
    }
}