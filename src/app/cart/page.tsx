import Image from "next/image";
import Link from "next/link";
import { Suspense } from "react";
import { setLineQuantity } from "@/lib/cart";
import { readCart } from "@/lib/cart-cookie";
import { formatMoney } from "@/lib/shopify";

export const metadata = { title: "Cart | Example Store" };

export default function CartPage() {
  return (
    <>
      <h1 className="mb-8 text-3xl font-semibold tracking-tight">Your cart</h1>
      <Suspense fallback={<p>Loading cart…</p>}>
        <CartContents />
      </Suspense>
    </>
  );
}

function QuantityButton({ lineId, quantity, label }: { lineId: string; quantity: number; label: string }) {
  return (
    <form action={setLineQuantity}>
      <input type="hidden" name="lineId" value={lineId} />
      <input type="hidden" name="quantity" value={quantity} />
      <button
        type="submit"
        aria-label={label}
        className="h-8 w-8 rounded-full border border-black/20 text-sm dark:border-white/20"
      >
        {quantity === 0 ? "×" : label.startsWith("Increase") ? "+" : "−"}
      </button>
    </form>
  );
}

async function CartContents() {
  const cart = await readCart();

  if (!cart || cart.lines.length === 0) {
    return (
      <p>
        Your cart is empty.{" "}
        <Link href="/" className="underline">
          Continue shopping
        </Link>
      </p>
    );
  }

  return (
    <div className="grid gap-10 md:grid-cols-[1fr_320px]">
      <ul className="divide-y divide-black/10 dark:divide-white/10">
        {cart.lines.map((line) => {
          const { product } = line.merchandise;
          return (
            <li key={line.id} className="flex gap-4 py-4">
              <div className="h-24 w-24 shrink-0 overflow-hidden rounded-md bg-black/5 dark:bg-white/5">
                {product.featuredImage && (
                  <Image
                    src={product.featuredImage.url}
                    alt={product.featuredImage.altText ?? product.title}
                    width={192}
                    height={192}
                    className="h-full w-full object-cover"
                  />
                )}
              </div>
              <div className="flex flex-1 flex-col justify-between">
                <div className="flex justify-between gap-4">
                  <div>
                    <Link href={`/products/${product.handle}`} className="font-medium">
                      {product.title}
                    </Link>
                    {line.merchandise.title !== "Default Title" && (
                      <p className="text-sm text-black/60 dark:text-white/60">{line.merchandise.title}</p>
                    )}
                  </div>
                  <p className="text-sm">{formatMoney(line.cost.totalAmount)}</p>
                </div>
                <div className="flex items-center gap-3">
                  <QuantityButton lineId={line.id} quantity={line.quantity - 1} label="Decrease quantity" />
                  <span className="w-6 text-center text-sm">{line.quantity}</span>
                  <QuantityButton lineId={line.id} quantity={line.quantity + 1} label="Increase quantity" />
                  <QuantityButton lineId={line.id} quantity={0} label="Remove item" />
                </div>
              </div>
            </li>
          );
        })}
      </ul>
      <aside className="h-fit rounded-lg border border-black/10 p-6 dark:border-white/10">
        <div className="flex justify-between">
          <span>Subtotal</span>
          <span className="font-medium">{formatMoney(cart.cost.subtotalAmount)}</span>
        </div>
        <p className="mt-1 text-xs text-black/60 dark:text-white/60">
          Taxes and shipping are calculated at checkout.
        </p>
        <a
          href={cart.checkoutUrl}
          className="mt-6 block rounded-full bg-foreground px-6 py-3 text-center font-medium text-background hover:opacity-90"
        >
          Checkout
        </a>
      </aside>
    </div>
  );
}
