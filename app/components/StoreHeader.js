
"use client";

import Link from "next/link";
import Image from "next/image";
import { useCart } from "./CartProvider";

export default function StoreHeader() {
    const { itemCount, hydrated } = useCart();

    return (
        <header className="w-full bg-white text-black">
            <div className="flex items-center justify-between px-5 py-4 md:px-8">
                <Link
                    href="/shop"
                    aria-label="PRINTWORKS home"
                    className="flex items-center"
                >
                    <Image
                        src="/images/printworks-logo.png"
                        alt="PRINTWORKS by Tas"
                        width={90}
                        height={35}
                        priority
                        className="h-auto w-[90px] object-contain md:w-[50px]"
                    />
                </Link>

                <nav className="flex items-center gap-5 text-xs font-medium md:gap-8">
                    <Link
                        href="/shop"
                        className="transition-colors hover:text-[#F414A8]"
                    >
                        SHOP
                    </Link>

                    <Link
                        href="/cart"
                        className="transition-colors hover:text-[#F414A8]"
                    >
                        CART ({hydrated ? itemCount : 0})
                    </Link>
                </nav>
            </div>

            <div className="h-[2px] w-full bg-gradient-to-r from-[#F414A8] via-[#C94ACB] to-[#51D9DE]" />
        </header>
    );
}
