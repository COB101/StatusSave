import { useState, useRef, useEffect } from "react";
import { useLocation, useParams } from "wouter";
import {
  useCreateProduct,
  useGetProduct,
  useUpdateProduct,
  useGenerateCaption,
  useRequestUploadUrl,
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
import { ArrowLeft, Upload, Sparkles, Copy, Package } from "lucide-react";
import { useToast } from "@/hooks/use-toast";
import { formatCurrency } from "@/lib/format";
import { getImageUrl } from "@/lib/imageUrl";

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
    category: "",
    isActive: true,
    imageUrl: "",
  });
  const [previewUrl, setPreviewUrl] = useState<string | null>(null);
  const [isUploadingImage, setIsUploadingImage] = useState(false);
  const [initialized, setInitialized] = useState(false);

  const { data: existing, isLoading: isLoadingExisting } = useGetProduct(
    id ?? "",
    { query: { enabled: mode === "edit" && !!id, queryKey: getGetProductQueryKey(id ?? "") } }
  );

  const create = useCreateProduct();
  const update = useUpdateProduct();
  const generateCaption = useGenerateCaption();
  const requestUpload = useRequestUploadUrl();

  useEffect(() => {
    if (existing && !initialized) {
      setForm({
        title: existing.title ?? "",
        description: existing.description ?? "",
        price: String(existing.price ?? ""),
        category: existing.category ?? "",
        isActive: existing.isActive ?? true,
        imageUrl: existing.imageUrl ?? "",
      });
      if (existing.imageUrl) {
        setPreviewUrl(getImageUrl(existing.imageUrl) ?? null);
      }
      setInitialized(true);
    }
  }, [existing, initialized]);

  const handleImageSelect = async (file: File) => {
    setPreviewUrl(URL.createObjectURL(file));
    setIsUploadingImage(true);
    try {
      const { uploadUrl, objectPath } = await requestUpload.mutateAsync({
        data: { fileName: file.name, contentType: file.type },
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

    const payload = {
      title: form.title,
      description: form.description || undefined,
      price: Number(form.price),
      currency: "NGN",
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
        onSuccess: (data) => {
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

            <div className="grid gap-1.5">
              <Label htmlFor="price">Price (₦) *</Label>
              <Input
                id="price"
                type="number"
                placeholder="e.g. 18000"
                value={form.price}
                onChange={(e) => setForm((f) => ({ ...f, price: e.target.value }))}
                min="0"
                step="0.01"
                required
              />
              {form.price && !isNaN(Number(form.price)) && Number(form.price) > 0 && (
                <p className="text-sm text-muted-foreground">{formatCurrency(Number(form.price), "NGN")}</p>
              )}
            </div>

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

        {mode === "new" && (
          <div className="text-sm text-muted-foreground bg-muted/50 rounded-lg p-3">
            Save this product first, then you can generate a WhatsApp caption for it.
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
    </div>
  );
}

