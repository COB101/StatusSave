import { useState, useRef } from "react";
import { useAuth } from "@/lib/auth-context";
import {
  useGetMyProfile,
  useUpdateMyProfile,
  useRequestUploadUrl,
  getGetMyProfileQueryKey,
} from "@workspace/api-client-react";
import { useQueryClient } from "@tanstack/react-query";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Skeleton } from "@/components/ui/skeleton";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { Camera, Save, Copy, ExternalLink } from "lucide-react";
import { getImageUrl } from "@/lib/imageUrl";
import { useToast } from "@/hooks/use-toast";
import { CURRENCIES } from "@/lib/currencies";

export default function SettingsPage() {
  const { user } = useAuth();
  const { data: profile, isLoading } = useGetMyProfile({ query: { queryKey: getGetMyProfileQueryKey() } });
  const update = useUpdateMyProfile();
  const requestUpload = useRequestUploadUrl();
  const queryClient = useQueryClient();
  const { toast } = useToast();
  const fileRef = useRef<HTMLInputElement>(null);

  const [form, setForm] = useState({
    fullName: "",
    storeName: "",
    storeSlug: "",
    whatsappNumber: "",
    phone: "",
    avatarUrl: "",
    preferredCurrency: "NGN",
  });
  const [initialized, setInitialized] = useState(false);

  if (profile && !initialized) {
    setForm({
      fullName: profile.fullName ?? "",
      storeName: profile.storeName ?? "",
      storeSlug: profile.storeSlug ?? "",
      whatsappNumber: profile.whatsappNumber ?? "",
      phone: profile.phone ?? "",
      avatarUrl: profile.avatarUrl ?? "",
      preferredCurrency: profile.preferredCurrency ?? "NGN",
    });
    setInitialized(true);
  }

  const handleSave = () => {
    update.mutate(
      { data: { ...form, preferredCurrency: form.preferredCurrency as any } },
      {
        onSuccess: () => {
          queryClient.invalidateQueries({ queryKey: getGetMyProfileQueryKey() });
          toast({ title: "Settings saved", description: "Your profile has been updated." });
        },
        onError: () => toast({ title: "Failed to save", variant: "destructive" }),
      }
    );
  };

  const handleAvatarUpload = async (file: File) => {
    try {
      const { uploadUrl, objectPath } = await requestUpload.mutateAsync({
        data: { fileName: file.name, contentType: file.type },
      });
      await fetch(uploadUrl, { method: "PUT", body: file, headers: { "Content-Type": file.type } });
      setForm((f) => ({ ...f, avatarUrl: objectPath }));
    } catch {
      toast({ title: "Upload failed", variant: "destructive" });
    }
  };

  const storeUrl = form.storeSlug ? `${window.location.origin}/store/${form.storeSlug}` : null;
  const displayName = form.fullName || user?.email?.split("@")[0] || "Vendor";
  const initials = displayName[0]?.toUpperCase() ?? "V";

  if (isLoading) {
    return (
      <div className="space-y-6 max-w-2xl">
        <Skeleton className="h-8 w-32" />
        <Skeleton className="h-64 rounded-xl" />
      </div>
    );
  }

  return (
    <div className="space-y-6 max-w-2xl">
      <h1 className="text-2xl font-bold tracking-tight">Settings</h1>

      <Card>
        <CardHeader>
          <CardTitle>Profile</CardTitle>
          <CardDescription>Your public vendor identity on StatusSave</CardDescription>
        </CardHeader>
        <CardContent className="space-y-6">
          <div className="flex items-center gap-4">
            <div className="relative">
              <Avatar className="w-16 h-16">
                <AvatarImage
                  src={getImageUrl(form.avatarUrl)}
                  alt={displayName}
                />
                <AvatarFallback className="text-xl font-bold bg-primary/10 text-primary">
                  {initials}
                </AvatarFallback>
              </Avatar>
              <button
                className="absolute -bottom-1 -right-1 bg-primary text-primary-foreground rounded-full p-1"
                onClick={() => fileRef.current?.click()}
              >
                <Camera className="h-3 w-3" />
              </button>
              <input
                ref={fileRef}
                type="file"
                accept="image/*"
                className="hidden"
                onChange={(e) => { if (e.target.files?.[0]) handleAvatarUpload(e.target.files[0]); }}
              />
            </div>
            <div>
              <p className="font-semibold">{displayName}</p>
              <p className="text-sm text-muted-foreground">{user?.email}</p>
            </div>
          </div>

          <div className="grid gap-4">
            <div className="grid gap-1.5">
              <Label htmlFor="fullName">Full Name</Label>
              <Input id="fullName" value={form.fullName} onChange={(e) => setForm((f) => ({ ...f, fullName: e.target.value }))} />
            </div>

            <div className="grid gap-1.5">
              <Label htmlFor="storeName">Store Name</Label>
              <Input id="storeName" value={form.storeName} placeholder="e.g. Mama Nkechi's Store" onChange={(e) => setForm((f) => ({ ...f, storeName: e.target.value }))} />
            </div>

            <div className="grid gap-1.5">
              <Label htmlFor="storeSlug">Store Slug</Label>
              <Input id="storeSlug" value={form.storeSlug} placeholder="e.g. mama-nkechi" onChange={(e) => setForm((f) => ({ ...f, storeSlug: e.target.value.toLowerCase().replace(/[^a-z0-9-]/g, "") }))} />
              {storeUrl && (
                <div className="flex items-center gap-2 mt-1">
                  <p className="text-xs text-muted-foreground truncate">{storeUrl}</p>
                  <button
                    className="text-primary hover:text-primary/80"
                    onClick={() => { navigator.clipboard.writeText(storeUrl); toast({ title: "Copied!" }); }}
                  >
                    <Copy className="h-3.5 w-3.5" />
                  </button>
                  <a href={`/store/${form.storeSlug}`} target="_blank" rel="noopener noreferrer" className="text-primary hover:text-primary/80">
                    <ExternalLink className="h-3.5 w-3.5" />
                  </a>
                </div>
              )}
            </div>

            <div className="grid gap-1.5">
              <Label htmlFor="whatsappNumber">WhatsApp Number</Label>
              <Input id="whatsappNumber" value={form.whatsappNumber} placeholder="e.g. 2348012345678" onChange={(e) => setForm((f) => ({ ...f, whatsappNumber: e.target.value }))} />
              <p className="text-xs text-muted-foreground">International format without the + sign</p>
            </div>

            <div className="grid gap-1.5">
              <Label htmlFor="phone">Phone Number</Label>
              <Input id="phone" value={form.phone} onChange={(e) => setForm((f) => ({ ...f, phone: e.target.value }))} />
            </div>

            <div className="grid gap-1.5">
              <Label htmlFor="preferredCurrency">Default Currency</Label>
              <select
                id="preferredCurrency"
                value={form.preferredCurrency}
                onChange={(e) => setForm((f) => ({ ...f, preferredCurrency: e.target.value }))}
                className="flex h-9 w-full rounded-md border border-input bg-transparent px-3 py-1 text-sm shadow-sm transition-colors focus:outline-none focus:ring-1 focus:ring-ring"
              >
                {CURRENCIES.map((c) => (
                  <option key={c.code} value={c.code}>
                    {c.symbol} {c.code} — {c.name}
                  </option>
                ))}
              </select>
              <p className="text-xs text-muted-foreground">
                New products will default to this currency.
              </p>
            </div>
          </div>

          <Button onClick={handleSave} disabled={update.isPending} className="font-bold w-full sm:w-auto">
            <Save className="mr-2 h-4 w-4" />
            {update.isPending ? "Saving..." : "Save Changes"}
          </Button>
        </CardContent>
      </Card>
    </div>
  );
}
