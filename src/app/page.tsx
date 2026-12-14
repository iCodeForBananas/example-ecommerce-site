import Image from "next/image";
import Link from "next/link";
import { formatMoney, getProducts, usingSampleStore } from "@/lib/shopify";

export default async function Home() {
  const products = await getProducts();

  return (
    <>
      <h1 className="mb-2 text-3xl font-semibold tracking-tight">Shop all</h1>
      {usingSampleStore && (
        <p className="mb-8 text-sm text-black/60 dark:text-white/60">
          Showing Shopify&apos;s sample catalog. Set SHOPIFY_STORE_DOMAIN and
          SHOPIFY_STOREFRONT_ACCESS_TOKEN to use your store.
        </p>
      )}
      <ul className="grid grid-cols-2 gap-6 md:grid-cols-3 lg:grid-cols-4">
        {products.map((product) => (
          <li key={product.id}>
            <Link href={`/products/${product.handle}`} className="group block">
              <div className="aspect-square overflow-hidden rounded-lg bg-black/5 dark:bg-white/5">
                {product.featuredImage && (
                  <Image
                    src={product.featuredImage.url}
                    alt={product.featuredImage.altText ?? product.title}
                    width={600}
                    height={600}
                    sizes="(min-width: 1024px) 25vw, (min-width: 768px) 33vw, 50vw"
                    className="h-full w-full object-cover transition group-hover:scale-105"
                  />
                )}
              </div>
              <h2 className="mt-3 text-sm font-medium">{product.title}</h2>
              <p className="text-sm text-black/60 dark:text-white/60">
                {formatMoney(product.priceRange.minVariantPrice)}
              </p>
            </Link>
          </li>
        ))}
      </ul>
    </>
  );
}
