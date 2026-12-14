import Link from "next/link";
import { readCart } from "@/lib/cart-cookie";

export async function CartLink() {
  const cart = await readCart().catch(() => null);
  const count = cart?.totalQuantity ?? 0;
  return (
    <Link href="/cart" className="text-sm font-medium">
      Cart{count > 0 ? ` (${count})` : ""}
    </Link>
  );
}
