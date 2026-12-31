
import { NextResponse } from "next/server";
import { createClient } from "@/lib/supabase/server";

const ALLOWED_STATUSES = [
    "pending",
    "confirmed",
    "processing",
    "shipped",
    "delivered",
    "cancelled",
    "refunded",
];

export async function PATCH(request, { params }) {
    try {
        const supabase = await createClient();

        // Verify authentication.
        const {
            data: { user },
            error: authError,
        } = await supabase.auth.getUser();

        if (authError || !user) {
            return NextResponse.json(
                { error: "Unauthorized." },
                { status: 401 }
            );
        }

        // Verify administrator privileges.
        const { data: profile, error: profileError } = await supabase
            .from("profiles")
            .select("role")
            .eq("id", user.id)
            .single();

        if (profileError || profile?.role !== "admin") {
            return NextResponse.json(
                { error: "Forbidden." },
                { status: 403 }
            );
        }

        const { id } = await params;
        const body = await request.json();
        const { status } = body;

        if (!ALLOWED_STATUSES.includes(status)) {
            return NextResponse.json(
                { error: "Invalid order status." },
                { status: 400 }
            );
        }

        // Update order.
        const { data: order, error } = await supabase
            .from("orders")
            .update({ status })
            .eq("id", id)
            .select("id, order_number, status")
            .single();

        if (error) {
            return NextResponse.json(
                { error: error.message },
                { status: 500 }
            );
        }

        return NextResponse.json({
            success: true,
            order,
        });
    } catch (error) {
        return NextResponse.json(
            { error: "Something went wrong." },
            { status: 500 }
        );
    }
}
