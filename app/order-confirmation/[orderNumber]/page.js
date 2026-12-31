
import Link from "next/link";
import StoreHeader from "@/app/components/StoreHeader";

export const instant = false;

export default async function OrderConfirmationPage({ params }) {

    const { orderNumber } = await params;

    return (
        <main className="min-h-screen bg-white text-black">
            <StoreHeader />

            <section className="mx-auto flex max-w-2xl flex-col items-center px-5 py-24 text-center">
                <div className="mb-8 flex h-16 w-16 items-center justify-center rounded-full border-2 border-[#F414A8]">
                    <span className="text-3xl text-[#F414A8]">✓</span>
                </div>

                <p className="mb-4 text-[10px] tracking-[0.25em] text-[#F414A8]">
                    PRINTWORKS / ORDER CONFIRMATION
                </p>

                <h1 className="text-3xl font-bold tracking-tight md:text-4xl">
                    ORDER PLACED.
                </h1>

                <p className="mt-5 max-w-md text-xs leading-6 text-neutral-500">
                    Your order has been successfully recorded.
                    Keep your order reference for future communication.
                </p>

                <div className="mt-12 w-full border border-transparent bg-[linear-gradient(white,white)_padding-box,var(--brand-gradient)_border-box] p-6">
                    <p className="text-[10px] tracking-widest text-neutral-500">
                        ORDER REFERENCE
                    </p>

                    <p className="mt-4 break-all text-lg font-bold">
                        {orderNumber}
                    </p>
                </div>

                <Link
                    href="/shop"
                    className="brand-button mt-10 inline-block px-10 py-5 text-xs font-bold tracking-widest !text-white"
                >
                    CONTINUE SHOPPING
                </Link>
            </section>
        </main>
    );
}
