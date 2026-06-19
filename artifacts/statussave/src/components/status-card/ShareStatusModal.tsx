import { useRef, useState } from "react";
import { toPng } from "html-to-image";
import { Button } from "@/components/ui/button";
import { Download, Share2, X } from "lucide-react";
import { useToast } from "@/hooks/use-toast";
import StatusCard, { type StatusCardProduct, type StatusCardStore } from "./StatusCard";

interface ShareStatusModalProps {
  product: StatusCardProduct;
  store: StatusCardStore;
  onClose: () => void;
}

export default function ShareStatusModal({ product, store, onClose }: ShareStatusModalProps) {
  const cardRef = useRef<HTMLDivElement>(null);
  const [isGenerating, setIsGenerating] = useState(false);
  const { toast } = useToast();

  const download = async () => {
    if (!cardRef.current) return;
    setIsGenerating(true);
    try {
      const dataUrl = await toPng(cardRef.current, {
        pixelRatio: 2,
        quality: 0.98,
        cacheBust: true,
        width: 540,
        height: 960,
      });
      const link = document.createElement("a");
      link.download = `${product.title.replace(/\s+/g, "-").toLowerCase()}-status.png`;
      link.href = dataUrl;
      link.click();
      toast({ title: "Downloaded! Open WhatsApp → Status → Add" });
    } catch {
      toast({ title: "Failed to generate image", variant: "destructive" });
    } finally {
      setIsGenerating(false);
    }
  };

  const share = async () => {
    if (!cardRef.current) return;
    setIsGenerating(true);
    try {
      const dataUrl = await toPng(cardRef.current, {
        pixelRatio: 2,
        quality: 0.98,
        cacheBust: true,
        width: 540,
        height: 960,
      });
      const blob = await fetch(dataUrl).then((r) => r.blob());
      const file = new File([blob], `${product.title}-status.png`, { type: "image/png" });
      if (navigator.canShare?.({ files: [file] })) {
        await navigator.share({ files: [file], title: product.title });
      } else {
        const link = document.createElement("a");
        link.download = file.name;
        link.href = dataUrl;
        link.click();
        toast({ title: "Downloaded — share via WhatsApp Status" });
      }
    } catch {
      toast({ title: "Failed to share", variant: "destructive" });
    } finally {
      setIsGenerating(false);
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/70 backdrop-blur-sm"
      onClick={(e) => { if (e.target === e.currentTarget) onClose(); }}
    >
      <div className="bg-card border rounded-2xl shadow-2xl w-full max-w-sm overflow-hidden">
        {/* Header */}
        <div className="flex items-center justify-between px-5 py-4 border-b">
          <div>
            <h2 className="font-bold text-base">Share to WhatsApp Status</h2>
            <p className="text-xs text-muted-foreground mt-0.5">
              Download this card, then post it as your WhatsApp Status
            </p>
          </div>
          <button
            onClick={onClose}
            className="text-muted-foreground hover:text-foreground transition-colors p-1"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        {/* Card preview — scaled down from 540×960 to fit modal */}
        <div className="flex justify-center py-5 px-4 bg-muted/30">
          <div
            style={{
              transform: "scale(0.52)",
              transformOrigin: "top center",
              width: 540,
              height: 960,
              marginBottom: "calc((960px * 0.52) - 960px)",
              borderRadius: 16,
              overflow: "hidden",
              boxShadow: "0 8px 40px rgba(0,0,0,0.3)",
            }}
          >
            <StatusCard ref={cardRef} product={product} store={store} />
          </div>
        </div>

        {/* Actions */}
        <div className="px-5 pb-5 space-y-3">
          <Button
            className="w-full font-bold bg-[#25D366] hover:bg-[#1ebe59] text-white"
            onClick={share}
            disabled={isGenerating}
          >
            <Share2 className="mr-2 h-4 w-4" />
            {isGenerating ? "Generating…" : "Share Card"}
          </Button>
          <Button
            className="w-full font-semibold"
            variant="outline"
            onClick={download}
            disabled={isGenerating}
          >
            <Download className="mr-2 h-4 w-4" />
            {isGenerating ? "Generating…" : "Download PNG"}
          </Button>
          <p className="text-xs text-center text-muted-foreground">
            Open WhatsApp → Status → <span className="font-semibold">+</span> → Photo &amp; Video → select the downloaded image
          </p>
        </div>
      </div>
    </div>
  );
}
