import { useEffect, useState } from "react";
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
import ShareStatusModal from "@/components/status-card/ShareStatusModal";

export default function ProductPage() {
  const { slug } = useParams<{ slug: string }>();
  const { toast } = useToast();
  const [showStatusModal, setShowStatusModal] = useState(false);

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

              <Button
                className="w-full font-bold border-[#25D366] text-[#25D366] hover:bg-[#25D366]/10"
                variant="outline"
                onClick={() => setShowStatusModal(true)}
              >
                <svg className="mr-2 h-4 w-4" viewBox="0 0 24 24" fill="currentColor">
                  <path d="M17.472 14.382c-.297-.149-1.758-.867-2.03-.967-.273-.099-.471-.148-.67.15-.197.297-.767.966-.94 1.164-.173.199-.347.223-.644.075-.297-.15-1.255-.463-2.39-1.475-.883-.788-1.48-1.761-1.653-2.059-.173-.297-.018-.458.13-.606.134-.133.298-.347.446-.52.149-.174.198-.298.298-.497.099-.198.05-.371-.025-.52-.075-.149-.669-1.612-.916-2.207-.242-.579-.487-.5-.669-.51-.173-.008-.371-.01-.57-.01-.198 0-.52.074-.792.372-.272.297-1.04 1.016-1.04 2.479 0 1.462 1.065 2.875 1.213 3.074.149.198 2.096 3.2 5.077 4.487.709.306 1.262.489 1.694.625.712.227 1.36.195 1.871.118.571-.085 1.758-.719 2.006-1.413.248-.694.248-1.289.173-1.413-.074-.124-.272-.198-.57-.347m-5.421 7.403h-.004a9.87 9.87 0 01-5.031-1.378l-.361-.214-3.741.982.998-3.648-.235-.374a9.86 9.86 0 01-1.51-5.26c.001-5.45 4.436-9.884 9.888-9.884 2.64 0 5.122 1.03 6.988 2.898a9.825 9.825 0 012.893 6.994c-.003 5.45-4.437 9.884-9.885 9.884m8.413-18.297A11.815 11.815 0 0012.05 0C5.495 0 .16 5.335.157 11.892c0 2.096.547 4.142 1.588 5.945L.057 24l6.305-1.654a11.882 11.882 0 005.683 1.448h.005c6.554 0 11.89-5.335 11.893-11.893a11.821 11.821 0 00-3.48-8.413z"/>
                </svg>
                Share to WhatsApp Status
              </Button>

              <div className="grid grid-cols-2 gap-3">
                <Button variant="outline" className="font-medium" onClick={handleCopyText}>
                  <Copy className="mr-2 h-4 w-4" />
                  Copy Caption
                </Button>
                <Button variant="outline" className="font-medium" onClick={handleShare}>
                  <Share2 className="mr-2 h-4 w-4" />
                  Share Link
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
      {showStatusModal && (
        <ShareStatusModal
          product={{
            title: product.title,
            price: product.price,
            currency: product.currency,
            imageUrl: product.imageUrl,
            description: product.description,
            category: product.category,
          }}
          store={{
            storeName: product.vendorName,
            whatsappNumber: product.vendorWhatsapp,
            storeSlug: product.storeSlug,
          }}
          onClose={() => setShowStatusModal(false)}
        />
      )}
    </div>
  );
}
