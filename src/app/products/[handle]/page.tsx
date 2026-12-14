import Image from "next/image";
import { notFound } from "next/navigation";
import { addToCart } from "@/lib/cart";
import { formatMoney, getProduct, getProducts } from "@/lib/shopify";

export async function generateStaticParams() {
  const products = await getProducts();
  return products.map((p) => ({ handle: p.handle }));
}

export async function generateMetadata({ params }: PageProps<"/products/[handle]">) {
  const product = await getProduct((await params).handle);
  return { title: product ? `${product.title} | Example Store` : "Not found" };
}

export default async function ProductPage({ params }: PageProps<"/products/[handle]">) {
  const product = await getProduct((await params).handle);
  if (!product) notFound();

  const available = product.variants.filter((v) => v.availableForSale);
  const hasOptions = product.variants.length > 1;

  return (
    <div className="grid gap-10 md:grid-cols-2">
      <div className="aspect-square overflow-hidden rounded-lg bg-black/5 dark:bg-white/5">
        {product.featuredImage && (
          <Image
            src={product.featuredImage.url}
            alt={product.featuredImage.altText ?? product.title}
            width={1000}
            height={1000}
            sizes="(min-width: 768px) 50vw, 100vw"
            priority
            className="h-full w-full object-cover"
          />
        )}
      </div>
      <div>
        <h1 className="text-3xl font-semibold tracking-tight">{product.title}</h1>
        <p className="mt-2 text-xl">{formatMoney(product.priceRange.minVariantPrice)}</p>
        <form action={addToCart} className="mt-8 space-y-4">
          {hasOptions ? (
            <label className="block text-sm font-medium">
              Option
              <select
                name="variantId"
                className="mt-1 block w-full rounded-md border border-black/20 bg-transparent px-3 py-2 dark:border-white/20"
              >
                {product.variants.map((v) => (
                  <option key={v.id} value={v.id} disabled={!v.availableForSale}>
                    {v.title} — {formatMoney(v.price)}
                    {v.availableForSale ? "" : " (sold out)"}
                  </option>
                ))}
              </select>
            </label>
          ) : (
            <input type="hidden" name="variantId" value={product.variants[0]?.id} />
          )}
          <button
            type="submit"
            disabled={available.length === 0}
            className="w-full rounded-full bg-foreground px-6 py-3 font-medium text-background transition hover:opacity-90 disabled:opacity-40"
          >
            {available.length ? "Add to cart" : "Sold out"}
          </button>
        </form>
        <p className="mt-8 whitespace-pre-line text-sm leading-6 text-black/70 dark:text-white/70">
          {product.description}
        </p>
      </div>
    </div>
  );
}
