import { useState, useRef, useEffect } from "react";
import { useLocation, useParams } from "wouter";
import {
  useCreateProduct,
  useGetProduct,
  useUpdateProduct,
  useGenerateCaption,
  useRequestUploadUrl,
  useGetMyProfile,
  getListProductsQueryKey,
  getGetProductQueryKey,
} from "@workspace/api-client-react";
import { useQueryClient } from "@tanstack/react-query";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Switch } from "@/components/ui/switch";
import { Skeleton } from "@/components/ui/skeleton";
import { ArrowLeft, Upload, Sparkles, Copy, Package, Share2 } from "lucide-react";
import { useToast } from "@/hooks/use-toast";
import { formatCurrency } from "@/lib/format";
import { getImageUrl } from "@/lib/imageUrl";
import { CURRENCIES } from "@/lib/currencies";
import ShareStatusModal from "@/components/status-card/ShareStatusModal";

const CATEGORIES = [
  "Fashion", "Food & Drinks", "Beauty & Skincare", "Electronics",
  "Home & Living", "Books & Stationery", "Art & Crafts", "Other"
];

interface ProductFormProps {
  mode: "new" | "edit";
}

export default function ProductForm({ mode }: ProductFormProps) {
  const { id } = useParams<{ id: string }>();
  const [, setLocation] = useLocation();
  const queryClient = useQueryClient();
  const { toast } = useToast();
  const fileRef = useRef<HTMLInputElement>(null);

  const [form, setForm] = useState({
    title: "",
    description: "",
    price: "",
    currency: "",
    category: "",
    isActive: true,
    imageUrl: "",
  });
  const [previewUrl, setPreviewUrl] = useState<string | null>(null);
  const [isUploadingImage, setIsUploadingImage] = useState(false);
  const [initialized, setInitialized] = useState(false);
  const [showStatusModal, setShowStatusModal] = useState(false);

  const { data: existing, isLoading: isLoadingExisting } = useGetProduct(
    id ?? "",
    { query: { enabled: mode === "edit" && !!id, queryKey: getGetProductQueryKey(id ?? "") } }
  );
  const { data: profile } = useGetMyProfile();

  const create = useCreateProduct();
  const update = useUpdateProduct();
  const generateCaption = useGenerateCaption();
  const requestUpload = useRequestUploadUrl();

  useEffect(() => {
    if (mode === "edit" && existing && !initialized) {
      setForm({
        title: existing.title ?? "",
        description: existing.description ?? "",
        price: String(existing.price ?? ""),
        currency: existing.currency ?? profile?.preferredCurrency ?? "NGN",
        category: existing.category ?? "",
        isActive: existing.isActive ?? true,
        imageUrl: existing.imageUrl ?? "",
      });
      if (existing.imageUrl) {
        setPreviewUrl(getImageUrl(existing.imageUrl) ?? null);
      }
      setInitialized(true);
    }
  }, [existing, initialized, mode, profile]);

  // For new products, set currency from vendor profile once loaded
  useEffect(() => {
    if (mode === "new" && !initialized && profile) {
      setForm((f) => ({ ...f, currency: profile.preferredCurrency ?? "NGN" }));
      setInitialized(true);
    }
  }, [profile, initialized, mode]);

  const handleImageSelect = async (file: File) => {
    setPreviewUrl(URL.createObjectURL(file));
    setIsUploadingImage(true);
    try {
      const { uploadUrl, objectPath } = await requestUpload.mutateAsync({
        data: { fileName: file.name, contentType: file.type, fileSize: file.size },
      });
      await fetch(uploadUrl, { method: "PUT", body: file, headers: { "Content-Type": file.type } });
      setForm((f) => ({ ...f, imageUrl: objectPath }));
      toast({ title: "Image uploaded" });
    } catch {
      toast({ title: "Image upload failed", variant: "destructive" });
    } finally {
      setIsUploadingImage(false);
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!form.title || !form.price) {
      toast({ title: "Title and price are required", variant: "destructive" });
      return;
    }
    if (!form.currency) {
      toast({ title: "Please select a currency", variant: "destructive" });
      return;
    }

    const payload = {
      title: form.title,
      description: form.description || undefined,
      price: Number(form.price),
      currency: form.currency as any,
      imageUrl: form.imageUrl || undefined,
      category: form.category || undefined,
      isActive: form.isActive,
    };

    if (mode === "new") {
      create.mutate(
        { data: payload },
        {
          onSuccess: (product) => {
            queryClient.invalidateQueries({ queryKey: getListProductsQueryKey() });
            toast({ title: "Product created!" });
            setLocation(`/dashboard/products/${product.id}/edit`);
          },
          onError: () => toast({ title: "Failed to create product", variant: "destructive" }),
        }
      );
    } else {
      update.mutate(
        { id: id!, data: payload },
        {
          onSuccess: () => {
            queryClient.invalidateQueries({ queryKey: getListProductsQueryKey() });
            queryClient.invalidateQueries({ queryKey: getGetProductQueryKey(id!) });
            toast({ title: "Product saved!" });
          },
          onError: () => toast({ title: "Failed to save", variant: "destructive" }),
        }
      );
    }
  };

  const handleGenerateCaption = () => {
    if (!id) return;
    generateCaption.mutate(
      { id },
      {
        onSuccess: () => {
          queryClient.invalidateQueries({ queryKey: getGetProductQueryKey(id) });
          toast({ title: "Caption generated!" });
        },
        onError: () => toast({ title: "Caption generation failed", variant: "destructive" }),
      }
    );
  };

  if (mode === "edit" && isLoadingExisting) {
    return (
      <div className="space-y-4 max-w-2xl">
        <Skeleton className="h-8 w-48" />
        <Skeleton className="h-96 rounded-xl" />
      </div>
    );
  }

  const isPending = create.isPending || update.isPending;
  const activeCurrency = form.currency || "NGN";

  return (
    <div className="space-y-6 max-w-2xl">
      <div className="flex items-center gap-3">
        <button
          className="text-muted-foreground hover:text-foreground transition-colors"
          onClick={() => setLocation("/dashboard/products")}
        >
          <ArrowLeft className="h-5 w-5" />
        </button>
        <h1 className="text-2xl font-bold tracking-tight">
          {mode === "new" ? "New Product" : "Edit Product"}
        </h1>
      </div>

      <form onSubmit={handleSubmit} className="space-y-6">
        <Card>
          <CardHeader>
            <CardTitle className="text-base">Product Image</CardTitle>
          </CardHeader>
          <CardContent>
            <div
              className="relative aspect-square max-w-xs mx-auto rounded-xl border-2 border-dashed border-muted-foreground/30 bg-muted overflow-hidden cursor-pointer hover:border-primary/50 transition-colors"
              onClick={() => fileRef.current?.click()}
            >
              {previewUrl ? (
                <img src={previewUrl} alt="Preview" className="w-full h-full object-cover" />
              ) : (
                <div className="flex flex-col items-center justify-center w-full h-full text-muted-foreground gap-2 p-4 text-center">
                  <Package className="h-10 w-10 opacity-30" />
                  <p className="text-sm font-medium">Tap to upload product image</p>
                </div>
              )}
              {isUploadingImage && (
                <div className="absolute inset-0 bg-black/50 flex items-center justify-center">
                  <div className="text-white text-sm font-medium animate-pulse">Uploading...</div>
                </div>
              )}
              <div className="absolute bottom-2 right-2 bg-primary text-primary-foreground rounded-full p-2 shadow">
                <Upload className="h-4 w-4" />
              </div>
            </div>
            <input
              ref={fileRef}
              type="file"
              accept="image/*"
              className="hidden"
              onChange={(e) => { if (e.target.files?.[0]) handleImageSelect(e.target.files[0]); }}
            />
          </CardContent>
        </Card>

        <Card>
          <CardHeader><CardTitle className="text-base">Product Details</CardTitle></CardHeader>
          <CardContent className="space-y-4">
            <div className="grid gap-1.5">
              <Label htmlFor="title">Product Name *</Label>
              <Input
                id="title"
                placeholder="e.g. Ankara Print Dress"
                value={form.title}
                onChange={(e) => setForm((f) => ({ ...f, title: e.target.value }))}
                required
              />
            </div>

            <div className="grid grid-cols-2 gap-3">
              <div className="grid gap-1.5">
                <Label htmlFor="price">Price *</Label>
                <Input
                  id="price"
                  type="number"
                  placeholder="0"
                  value={form.price}
                  onChange={(e) => setForm((f) => ({ ...f, price: e.target.value }))}
                  min="0"
                  step="0.01"
                  required
                />
              </div>
              <div className="grid gap-1.5">
                <Label htmlFor="currency">Currency *</Label>
                <select
                  id="currency"
                  value={form.currency}
                  onChange={(e) => setForm((f) => ({ ...f, currency: e.target.value }))}
                  required
                  className="flex h-9 w-full rounded-md border border-input bg-transparent px-3 py-1 text-sm shadow-sm transition-colors focus:outline-none focus:ring-1 focus:ring-ring"
                >
                  <option value="" disabled>Select…</option>
                  {CURRENCIES.map((c) => (
                    <option key={c.code} value={c.code}>
                      {c.symbol} {c.code} — {c.name}
                    </option>
                  ))}
                </select>
              </div>
            </div>

            {form.price && !isNaN(Number(form.price)) && Number(form.price) > 0 && (
              <p className="text-sm text-muted-foreground -mt-2">
                {formatCurrency(Number(form.price), activeCurrency)}
              </p>
            )}

            <div className="grid gap-1.5">
              <Label htmlFor="description">Description</Label>
              <Textarea
                id="description"
                placeholder="Describe your product..."
                value={form.description}
                onChange={(e) => setForm((f) => ({ ...f, description: e.target.value }))}
                rows={3}
              />
            </div>

            <div className="grid gap-1.5">
              <Label htmlFor="category">Category</Label>
              <select
                id="category"
                value={form.category}
                onChange={(e) => setForm((f) => ({ ...f, category: e.target.value }))}
                className="flex h-9 w-full rounded-md border border-input bg-transparent px-3 py-1 text-sm shadow-sm transition-colors focus:outline-none focus:ring-1 focus:ring-ring"
              >
                <option value="">Select category</option>
                {CATEGORIES.map((c) => <option key={c} value={c}>{c}</option>)}
              </select>
            </div>

            <div className="flex items-center justify-between">
              <div>
                <Label htmlFor="isActive">Active</Label>
                <p className="text-xs text-muted-foreground mt-0.5">Visible on your public store</p>
              </div>
              <Switch
                id="isActive"
                checked={form.isActive}
                onCheckedChange={(checked) => setForm((f) => ({ ...f, isActive: checked }))}
              />
            </div>
          </CardContent>
        </Card>

        {mode === "edit" && id && (
          <Card>
            <CardHeader>
              <CardTitle className="text-base flex items-center gap-2">
                <Sparkles className="h-4 w-4 text-primary" />
                AI Caption Generator
              </CardTitle>
            </CardHeader>
            <CardContent className="space-y-3">
              {existing?.aiCaption ? (
                <div className="bg-muted rounded-lg p-3">
                  <p className="text-sm whitespace-pre-line">{existing.aiCaption}</p>
                  <button
                    type="button"
                    className="mt-2 flex items-center gap-1 text-xs text-primary font-medium"
                    onClick={() => {
                      navigator.clipboard.writeText(existing.aiCaption!);
                      toast({ title: "Caption copied!" });
                    }}
                  >
                    <Copy className="h-3 w-3" /> Copy to clipboard
                  </button>
                </div>
              ) : (
                <p className="text-sm text-muted-foreground">Generate a WhatsApp Status caption for this product.</p>
              )}
              <Button
                type="button"
                variant="outline"
                onClick={handleGenerateCaption}
                disabled={generateCaption.isPending}
                className="font-medium"
              >
                <Sparkles className="mr-2 h-4 w-4" />
                {generateCaption.isPending ? "Generating..." : existing?.aiCaption ? "Regenerate Caption" : "Generate Caption"}
              </Button>
            </CardContent>
          </Card>
        )}

        {mode === "edit" && id && (
          <Card className="border-[#25D366]/30 bg-[#25D366]/5">
            <CardHeader>
              <CardTitle className="text-base flex items-center gap-2">
                <svg className="h-4 w-4 text-[#25D366]" viewBox="0 0 24 24" fill="currentColor">
                  <path d="M17.472 14.382c-.297-.149-1.758-.867-2.03-.967-.273-.099-.471-.148-.67.15-.197.297-.767.966-.94 1.164-.173.199-.347.223-.644.075-.297-.15-1.255-.463-2.39-1.475-.883-.788-1.48-1.761-1.653-2.059-.173-.297-.018-.458.13-.606.134-.133.298-.347.446-.52.149-.174.198-.298.298-.497.099-.198.05-.371-.025-.52-.075-.149-.669-1.612-.916-2.207-.242-.579-.487-.5-.669-.51-.173-.008-.371-.01-.57-.01-.198 0-.52.074-.792.372-.272.297-1.04 1.016-1.04 2.479 0 1.462 1.065 2.875 1.213 3.074.149.198 2.096 3.2 5.077 4.487.709.306 1.262.489 1.694.625.712.227 1.36.195 1.871.118.571-.085 1.758-.719 2.006-1.413.248-.694.248-1.289.173-1.413-.074-.124-.272-.198-.57-.347m-5.421 7.403h-.004a9.87 9.87 0 01-5.031-1.378l-.361-.214-3.741.982.998-3.648-.235-.374a9.86 9.86 0 01-1.51-5.26c.001-5.45 4.436-9.884 9.888-9.884 2.64 0 5.122 1.03 6.988 2.898a9.825 9.825 0 012.893 6.994c-.003 5.45-4.437 9.884-9.885 9.884m8.413-18.297A11.815 11.815 0 0012.05 0C5.495 0 .16 5.335.157 11.892c0 2.096.547 4.142 1.588 5.945L.057 24l6.305-1.654a11.882 11.882 0 005.683 1.448h.005c6.554 0 11.89-5.335 11.893-11.893a11.821 11.821 0 00-3.48-8.413z"/>
                </svg>
                Share to WhatsApp Status
              </CardTitle>
            </CardHeader>
            <CardContent className="space-y-3">
              <p className="text-sm text-muted-foreground">
                Generate a branded product card — perfect size for WhatsApp Status.
              </p>
              <Button
                type="button"
                className="font-bold bg-[#25D366] hover:bg-[#1ebe59] text-white"
                onClick={() => setShowStatusModal(true)}
              >
                <Share2 className="mr-2 h-4 w-4" />
                Create Status Card
              </Button>
            </CardContent>
          </Card>
        )}

        {mode === "new" && (
          <div className="text-sm text-muted-foreground bg-muted/50 rounded-lg p-3">
            Save this product first, then you can generate a WhatsApp caption and Status card.
          </div>
        )}

        <div className="flex gap-3">
          <Button type="submit" disabled={isPending || isUploadingImage} className="font-bold flex-1 sm:flex-none sm:min-w-32">
            {isPending ? "Saving..." : mode === "new" ? "Create Product" : "Save Changes"}
          </Button>
          <Button
            type="button"
            variant="outline"
            onClick={() => setLocation("/dashboard/products")}
          >
            Cancel
          </Button>
        </div>
      </form>

      {showStatusModal && (
        <ShareStatusModal
          product={{
            title: form.title,
            price: Number(form.price) || 0,
            currency: activeCurrency,
            imageUrl: form.imageUrl || existing?.imageUrl,
            description: form.description || existing?.description,
            category: form.category || existing?.category,
          }}
          store={{
            storeName: profile?.storeName ?? profile?.fullName,
            whatsappNumber: profile?.whatsappNumber,
            storeSlug: profile?.storeSlug,
          }}
          onClose={() => setShowStatusModal(false)}
        />
      )}
    </div>
  );
}
