import { useState, useMemo } from "react";
import { Link, useParams } from "wouter";
import {
  useGetPublicStore,
  useGetPublicStoreProducts,
  getGetPublicStoreQueryKey,
  getGetPublicStoreProductsQueryKey,
} from "@workspace/api-client-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Skeleton } from "@/components/ui/skeleton";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { MessageCircle, Search } from "lucide-react";
import { formatCurrency } from "@/lib/format";
import { getImageUrl } from "@/lib/imageUrl";

export default function StorePage() {
  const { storeSlug } = useParams<{ storeSlug: string }>();
  const [query, setQuery] = useState("");

  const { data: store, isLoading: isLoadingStore } = useGetPublicStore(storeSlug, {
    query: { queryKey: getGetPublicStoreQueryKey(storeSlug) },
  });

  const { data: products, isLoading: isLoadingProducts } = useGetPublicStoreProducts(storeSlug, {
    query: { queryKey: getGetPublicStoreProductsQueryKey(storeSlug) },
  });

  const filtered = useMemo(() => {
    if (!products) return [];
    const q = query.trim().toLowerCase();
    if (!q) return products;
    return products.filter(
      (p) =>
        p.title.toLowerCase().includes(q) ||
        (p.category ?? "").toLowerCase().includes(q) ||
        (p.description ?? "").toLowerCase().includes(q)
    );
  }, [products, query]);

  if (isLoadingStore) {
    return (
      <div className="min-h-screen bg-background">
        <div className="max-w-4xl mx-auto px-4 py-8 space-y-6">
          <Skeleton className="h-24 rounded-xl" />
          <Skeleton className="h-10 rounded-lg" />
          <div className="grid gap-4 grid-cols-2 sm:grid-cols-3">
            {Array.from({ length: 6 }).map((_, i) => <Skeleton key={i} className="aspect-square rounded-xl" />)}
          </div>
        </div>
      </div>
    );
  }

  if (!store) {
    return (
      <div className="min-h-screen bg-background flex items-center justify-center text-center px-4">
        <div>
          <p className="text-3xl font-bold mb-2">Store not found</p>
          <p className="text-muted-foreground">This store doesn't exist or has been removed.</p>
        </div>
      </div>
    );
  }

  const waLink = store.whatsappNumber ? `https://wa.me/${store.whatsappNumber}` : null;

  return (
    <div className="min-h-screen bg-background text-foreground">
      <div className="max-w-4xl mx-auto px-4 py-8">
        <div className="flex flex-col sm:flex-row items-center sm:items-start gap-4 mb-6 p-6 bg-card rounded-xl border">
          <Avatar className="w-16 h-16 shrink-0">
            <AvatarImage src={getImageUrl(store.avatarUrl)} alt={store.storeName ?? ""} />
            <AvatarFallback className="text-2xl font-bold bg-primary/10 text-primary">
              {(store.storeName ?? storeSlug ?? "S")[0]?.toUpperCase()}
            </AvatarFallback>
          </Avatar>
          <div className="flex-1 text-center sm:text-left">
            <h1 className="text-2xl font-bold">{store.storeName}</h1>
            <p className="text-muted-foreground text-sm mt-1">
              {store.productCount} product{store.productCount !== 1 ? "s" : ""}
            </p>
          </div>
          {waLink && (
            <a href={waLink} target="_blank" rel="noopener noreferrer">
              <Button className="font-bold bg-[#25D366] hover:bg-[#1ebe59] text-white">
                <MessageCircle className="mr-2 h-4 w-4" />
                Chat on WhatsApp
              </Button>
            </a>
          )}
        </div>

        {(products?.length ?? 0) > 0 && (
          <div className="relative mb-5">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground pointer-events-none" />
            <Input
              type="search"
              placeholder="Search products…"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              className="pl-9"
            />
          </div>
        )}

        {isLoadingProducts ? (
          <div className="grid gap-4 grid-cols-2 sm:grid-cols-3">
            {Array.from({ length: 6 }).map((_, i) => <Skeleton key={i} className="aspect-square rounded-xl" />)}
          </div>
        ) : filtered.length === 0 ? (
          <p className="text-center text-muted-foreground py-12">
            {query ? `No products match "${query}"` : "No products available yet."}
          </p>
        ) : (
          <div className="grid gap-4 grid-cols-2 sm:grid-cols-3">
            {filtered.map((product) => (
              <Link key={product.id} href={`/product/${product.slug}`}>
                <div className="bg-card border rounded-xl overflow-hidden cursor-pointer hover:shadow-md transition-shadow">
                  <div className="aspect-square bg-muted overflow-hidden">
                    {product.imageUrl ? (
                      <img
                        src={getImageUrl(product.imageUrl)}
                        alt={product.title}
                        className="w-full h-full object-cover"
                      />
                    ) : (
                      <div className="w-full h-full bg-muted/50" />
                    )}
                  </div>
                  <div className="p-3">
                    <p className="font-medium text-sm line-clamp-2">{product.title}</p>
                    <p className="text-primary font-bold mt-1">{formatCurrency(product.price, product.currency)}</p>
                  </div>
                </div>
              </Link>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
