
import { NextResponse } from "next/server";
import { createClient } from "@/lib/supabase/server";

const ALLOWED_SIZES = ["S", "M", "L", "XL", "XXL"];
const MAX_ITEMS = 30;
const MAX_QUANTITY = 20;

function cleanText(value, maxLength = 255) {
    if (typeof value !== "string") return "";
    return value.trim().slice(0, maxLength);
}

function validateEmail(email) {
    return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email);
}

function validatePhone(phone) {
    return /^[+()\d\s-]{7,25}$/.test(phone);
}

function getStockError(message) {
    const text = String(message || "").toLowerCase();

    if (text.includes("insufficient stock")) {
        return "The requested quantity is no longer available. Please reduce the quantity in your cart and try again.";
    }

    if (
        text.includes("unavailable") ||
        text.includes("inactive") ||
        text.includes("not active")
    ) {
        return "One or more products in your cart are no longer available. Please review your cart.";
    }

    if (
        text.includes("stock") ||
        text.includes("out of stock")
    ) {
        return "There has been a stock change. Please review your cart and try again.";
    }

    return null;
}

export async function POST(request) {
    try {
        const body = await request.json();

        const customerName = cleanText(body.customerName, 100);
        const customerEmail = cleanText(body.customerEmail, 255).toLowerCase();
        const customerPhone = cleanText(body.customerPhone, 25);

        if (!customerName || customerName.length < 2) {
            return NextResponse.json(
                { error: "Please enter your full name." },
                { status: 400 }
            );
        }

        if (!validateEmail(customerEmail)) {
            return NextResponse.json(
                { error: "Please enter a valid email address." },
                { status: 400 }
            );
        }

        if (!validatePhone(customerPhone)) {
            return NextResponse.json(
                { error: "Please enter a valid phone number." },
                { status: 400 }
            );
        }

        if (!Array.isArray(body.items) || body.items.length === 0) {
            return NextResponse.json(
                { error: "Your cart is empty." },
                { status: 400 }
            );
        }

        if (body.items.length > MAX_ITEMS) {
            return NextResponse.json(
                { error: "Your cart contains too many items." },
                { status: 400 }
            );
        }

        const items = [];

        for (const item of body.items) {
            if (!item || typeof item !== "object") {
                return NextResponse.json(
                    { error: "Invalid product in your cart." },
                    { status: 400 }
                );
            }

            const productId = cleanText(item.productId, 50);
            const size = cleanText(item.size, 10).toUpperCase();
            const quantity = Number(item.quantity);

            const validUuid =
                /^[0-9a-f]{8}-[0-9a-f]{4}-[1-8][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i.test(productId);

            if (!validUuid) {
                return NextResponse.json(
                    { error: "Invalid product in your cart." },
                    { status: 400 }
                );
            }

            if (!ALLOWED_SIZES.includes(size)) {
                return NextResponse.json(
                    { error: "Invalid product size." },
                    { status: 400 }
                );
            }

            if (
                !Number.isInteger(quantity) ||
                quantity < 1 ||
                quantity > MAX_QUANTITY
            ) {
                return NextResponse.json(
                    { error: "Invalid product quantity." },
                    { status: 400 }
                );
            }

            items.push({
                product_id: productId,
                size,
                quantity,
            });
        }

        const supabase = await createClient();

        const { data, error } = await supabase.rpc("place_pw_order", {
            p_customer_name: customerName,
            p_customer_email: customerEmail,
            p_customer_phone: customerPhone,
            p_items: items,
        });

        if (error) {
            console.error("Order creation error:", error);

            const stockError = getStockError(error.message);

            if (stockError) {
                return NextResponse.json(
                    { error: stockError },
                    { status: 409 }
                );
            }

            return NextResponse.json(
                {
                    error: "We could not place your order. Please try again.",
                },
                { status: 500 }
            );
        }

        if (!data?.success || !data?.order_number) {
            return NextResponse.json(
                {
                    error: "Order confirmation could not be generated.",
                },
                { status: 500 }
            );
        }

        return NextResponse.json(
            {
                success: true,
                orderNumber: data.order_number,
                total: data.total,
                currency: data.currency,
            },
            { status: 201 }
        );
    } catch (error) {
        console.error("Checkout API error:", error);

        if (error instanceof SyntaxError) {
            return NextResponse.json(
                { error: "Invalid request data." },
                { status: 400 }
            );
        }

        return NextResponse.json(
            {
                error: "Something went wrong while placing your order.",
            },
            { status: 500 }
        );
    }
}
