
import StoreHeader from "@/app/components/StoreHeader";
import CheckoutForm from "./CheckoutForm";

export const metadata = {
    title: "Checkout — PRINTWORKS",
    description: "Complete your PW order.",
};

export default function CheckoutPage() {
    return (
        <main className="min-h-screen bg-white text-black">
            <StoreHeader />

            <section className="mx-auto max-w-5xl px-5 py-12 md:px-8">
                <CheckoutForm />
            </section>
        </main>
    );
}
