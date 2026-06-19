import { useEffect } from "react";
import { useParams, Link } from "wouter";
import {
  useGetPublicProduct,
  useTrackProductView,
  useTrackWhatsappClick,
  getGetPublicProductQueryKey,
} from "@workspace/api-client-react";
import { Button } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";
import { Badge } from "@/components/ui/badge";
import { MessageCircle, Share2, Copy, ArrowLeft } from "lucide-react";
import { formatCurrency } from "@/lib/format";
import { useToast } from "@/hooks/use-toast";
import { getImageUrl } from "@/lib/imageUrl";

export default function ProductPage() {
  const { slug } = useParams<{ slug: string }>();
  const { toast } = useToast();

  const { data: product, isLoading } = useGetPublicProduct(slug, {
    query: { queryKey: getGetPublicProductQueryKey(slug) },
  });

  const trackView = useTrackProductView();
  const trackClick = useTrackWhatsappClick();

  useEffect(() => {
    if (slug) trackView.mutate({ slug });
  }, [slug]);

  const handleWhatsAppOrder = () => {
    if (!product) return;
    trackClick.mutate({ slug });
    const text = encodeURIComponent(`Hello, I want to order: ${product.title}\nPrice: ${formatCurrency(product.price, product.currency)}`);
    const phone = product.vendorWhatsapp ?? "";
    window.open(`https://wa.me/${phone}?text=${text}`, "_blank");
  };

  const productUrl = `${window.location.origin}/product/${slug}`;

  const handleShare = async () => {
    const shareText = `${product?.title}\n${formatCurrency(product?.price ?? 0, product?.currency ?? "NGN")}\n\nOrder Here:\n${productUrl}`;
    if (navigator.share) {
      try {
        await navigator.share({ title: product?.title, text: shareText, url: productUrl });
      } catch {}
    } else {
      navigator.clipboard.writeText(productUrl);
      toast({ title: "Link copied!" });
    }
  };

  const handleCopyText = () => {
    if (!product) return;
    const text = product.aiCaption || `${product.title}\n${formatCurrency(product.price, product.currency)}\n\nOrder Here:\n${productUrl}`;
    navigator.clipboard.writeText(text);
    toast({ title: "Caption copied!", description: "Paste it on your WhatsApp Status." });
  };

  if (isLoading) {
    return (
      <div className="min-h-screen bg-background max-w-2xl mx-auto px-4 py-8 space-y-4">
        <Skeleton className="aspect-square rounded-xl" />
        <Skeleton className="h-8 w-3/4" />
        <Skeleton className="h-6 w-1/3" />
        <Skeleton className="h-12" />
      </div>
    );
  }

  if (!product) {
    return (
      <div className="min-h-screen bg-background flex items-center justify-center text-center px-4">
        <div>
          <p className="text-3xl font-bold mb-2">Product not found</p>
          <p className="text-muted-foreground">This product doesn't exist or is no longer available.</p>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-background text-foreground">
      <div className="max-w-2xl mx-auto px-4 py-6">
        {product.storeSlug && (
          <Link href={`/store/${product.storeSlug}`}>
            <button className="flex items-center gap-1 text-sm text-muted-foreground hover:text-foreground mb-4 transition-colors">
              <ArrowLeft className="h-4 w-4" />
              Back to store
            </button>
          </Link>
        )}

        <div className="bg-card border rounded-2xl overflow-hidden">
          <div className="aspect-square bg-muted">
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

          <div className="p-6 space-y-4">
            {product.category && (
              <Badge variant="secondary">{product.category}</Badge>
            )}
            <h1 className="text-2xl font-bold">{product.title}</h1>
            <p className="text-3xl font-extrabold text-primary">{formatCurrency(product.price, product.currency)}</p>

            {product.description && (
              <p className="text-muted-foreground leading-relaxed">{product.description}</p>
            )}

            {product.vendorName && (
              <p className="text-sm text-muted-foreground">
                Sold by <span className="font-semibold text-foreground">{product.vendorName}</span>
              </p>
            )}

            <div className="pt-2 space-y-3">
              <Button
                className="w-full font-bold h-12 text-base bg-[#25D366] hover:bg-[#1ebe59] text-white"
                onClick={handleWhatsAppOrder}
              >
                <MessageCircle className="mr-2 h-5 w-5" />
                Order on WhatsApp
              </Button>

              <div className="grid grid-cols-2 gap-3">
                <Button variant="outline" className="font-medium" onClick={handleCopyText}>
                  <Copy className="mr-2 h-4 w-4" />
                  Copy Caption
                </Button>
                <Button variant="outline" className="font-medium" onClick={handleShare}>
                  <Share2 className="mr-2 h-4 w-4" />
                  Share
                </Button>
              </div>
            </div>

            {((product.viewCount ?? 0) > 0 || (product.whatsappClickCount ?? 0) > 0) && (
              <div className="flex gap-4 pt-2 text-sm text-muted-foreground border-t">
                <span>{product.viewCount ?? 0} view{(product.viewCount ?? 0) !== 1 ? "s" : ""}</span>
                <span>{product.whatsappClickCount ?? 0} order tap{(product.whatsappClickCount ?? 0) !== 1 ? "s" : ""}</span>
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
