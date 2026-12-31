
import { createClient } from "@/lib/supabase/server";

export async function GET() {
    try {
        const supabase = await createClient();

        const { data, error } = await supabase
            .from("products")
            .select("id")
            .limit(1);

        if (error && error.code !== "42P01") {
            throw error;
        }

        return Response.json({
            success: true,
            connected: true,
            message:
                error?.code === "42P01"
                    ? "Supabase connected. Products table has not been created yet."
                    : "Supabase connection successful.",
            data,
        });
    } catch (error) {
        return Response.json(
            {
                success: false,
                message: error.message,
            },
            { status: 500 }
        );
    }
}
