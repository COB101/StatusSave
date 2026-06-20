import { useState, useEffect } from "react";
import { useLocation } from "wouter";
import {
  useUpdateMyProfile,
  useCheckSlugAvailability,
  getCheckSlugAvailabilityQueryKey,
  getGetMyProfileQueryKey,
} from "@workspace/api-client-react";
import { useQueryClient } from "@tanstack/react-query";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Card, CardContent } from "@/components/ui/card";
import { CheckCircle2, XCircle, Loader2, Store, Phone, Globe } from "lucide-react";
import { useToast } from "@/hooks/use-toast";
import { CURRENCIES } from "@/lib/currencies";

const STEPS = [
  { id: 1, label: "Your Info", icon: Store },
  { id: 2, label: "Store URL", icon: Globe },
  { id: 3, label: "Contact", icon: Phone },
] as const;

function toSlug(value: string) {
  return value.toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-+|-+$/g, "");
}

export default function OnboardingPage() {
  const [, setLocation] = useLocation();
  const queryClient = useQueryClient();
  const { toast } = useToast();
  const updateProfile = useUpdateMyProfile();

  const [step, setStep] = useState(1);
  const [fullName, setFullName] = useState("");
  const [storeName, setStoreName] = useState("");
  const [storeSlug, setStoreSlug] = useState("");
  const [slugTouched, setSlugTouched] = useState(false);
  const [debouncedSlug, setDebouncedSlug] = useState("");
  const [whatsappNumber, setWhatsappNumber] = useState("");
  const [preferredCurrency, setPreferredCurrency] = useState("NGN");

  useEffect(() => {
    if (!slugTouched && storeName) {
      setStoreSlug(toSlug(storeName));
    }
  }, [storeName, slugTouched]);

  useEffect(() => {
    const t = setTimeout(() => setDebouncedSlug(storeSlug), 500);
    return () => clearTimeout(t);
  }, [storeSlug]);

  const { data: slugCheck, isFetching: isCheckingSlug } = useCheckSlugAvailability(
    { slug: debouncedSlug },
    { query: { queryKey: getCheckSlugAvailabilityQueryKey({ slug: debouncedSlug }), enabled: debouncedSlug.length >= 2, retry: false } }
  );

  const slugOk = slugCheck?.available === true;
  const slugTaken = debouncedSlug.length >= 2 && !isCheckingSlug && slugCheck?.available === false;

  const handleNext = () => {
    if (step === 1) {
      if (!fullName.trim() || !storeName.trim()) {
        toast({ title: "Please fill in your name and store name", variant: "destructive" });
        return;
      }
    }
    if (step === 2) {
      if (!storeSlug.trim() || storeSlug.length < 2) {
        toast({ title: "Please enter a store URL (min 2 characters)", variant: "destructive" });
        return;
      }
      if (!slugOk) {
        toast({ title: slugTaken ? "That URL is taken — please choose another" : "Checking URL availability…", variant: "destructive" });
        return;
      }
    }
    setStep((s) => s + 1);
  };

  const handleFinish = async () => {
    if (!whatsappNumber.trim()) {
      toast({ title: "Please enter your WhatsApp number", variant: "destructive" });
      return;
    }
    updateProfile.mutate(
      {
        data: {
          fullName,
          storeName,
          storeSlug,
          whatsappNumber,
          preferredCurrency: preferredCurrency as any,
        },
      },
      {
        onSuccess: () => {
          queryClient.invalidateQueries({ queryKey: getGetMyProfileQueryKey() });
          setLocation("/dashboard");
        },
        onError: () => toast({ title: "Failed to save profile", variant: "destructive" }),
      }
    );
  };

  return (
    <div className="flex min-h-[100dvh] items-center justify-center bg-muted/30 px-4 py-8">
      <div className="w-full max-w-md space-y-6">
        <div className="text-center space-y-1">
          <div className="flex items-center justify-center gap-2 mb-4">
            <div className="w-9 h-9 rounded-full bg-primary flex items-center justify-center text-primary-foreground font-bold text-lg">S</div>
            <span className="font-bold text-xl tracking-tight">StatusSave</span>
          </div>
          <h1 className="text-2xl font-bold">Set up your shop</h1>
          <p className="text-muted-foreground text-sm">Just 3 quick steps to go live</p>
        </div>

        <div className="flex items-center justify-between px-2">
          {STEPS.map((s, i) => (
            <div key={s.id} className="flex items-center flex-1">
              <div className={`flex items-center gap-2 ${step >= s.id ? "text-primary" : "text-muted-foreground"}`}>
                <div className={`w-8 h-8 rounded-full flex items-center justify-center text-xs font-bold border-2 transition-colors ${step > s.id ? "bg-primary border-primary text-primary-foreground" : step === s.id ? "border-primary text-primary" : "border-muted-foreground/30 text-muted-foreground"}`}>
                  {step > s.id ? "✓" : s.id}
                </div>
                <span className="text-xs font-medium hidden sm:block">{s.label}</span>
              </div>
              {i < STEPS.length - 1 && (
                <div className={`flex-1 h-px mx-2 transition-colors ${step > s.id ? "bg-primary" : "bg-muted-foreground/20"}`} />
              )}
            </div>
          ))}
        </div>

        <Card className="shadow-sm">
          <CardContent className="pt-6 space-y-4">
            {step === 1 && (
              <>
                <div className="space-y-1.5">
                  <Label htmlFor="fullName">Your Name *</Label>
                  <Input
                    id="fullName"
                    placeholder="e.g. Ngozi Adeyemi"
                    value={fullName}
                    onChange={(e) => setFullName(e.target.value)}
                    autoFocus
                  />
                </div>
                <div className="space-y-1.5">
                  <Label htmlFor="storeName">Store Name *</Label>
                  <Input
                    id="storeName"
                    placeholder="e.g. Ngozi Fashion House"
                    value={storeName}
                    onChange={(e) => setStoreName(e.target.value)}
                  />
                  <p className="text-xs text-muted-foreground">This is the name customers will see on your store</p>
                </div>
              </>
            )}

            {step === 2 && (
              <>
                <div className="space-y-1.5">
                  <Label htmlFor="storeSlug">Your Store URL *</Label>
                  <div className="relative">
                    <Input
                      id="storeSlug"
                      placeholder="e.g. ngozi-fashion"
                      value={storeSlug}
                      onChange={(e) => { setStoreSlug(toSlug(e.target.value)); setSlugTouched(true); }}
                      className={`pr-9 ${slugTaken ? "border-destructive focus-visible:ring-destructive" : slugOk ? "border-green-500 focus-visible:ring-green-500" : ""}`}
                    />
                    <div className="absolute right-3 top-1/2 -translate-y-1/2">
                      {isCheckingSlug && debouncedSlug.length >= 2 && <Loader2 className="h-4 w-4 animate-spin text-muted-foreground" />}
                      {!isCheckingSlug && slugOk && <CheckCircle2 className="h-4 w-4 text-green-500" />}
                      {!isCheckingSlug && slugTaken && <XCircle className="h-4 w-4 text-destructive" />}
                    </div>
                  </div>
                  {storeSlug && (
                    <p className="text-xs text-muted-foreground">
                      Your store will be at: <span className="font-mono text-foreground">/store/{storeSlug}</span>
                    </p>
                  )}
                  {slugTaken && (
                    <p className="text-xs text-destructive">That URL is already taken — try another one</p>
                  )}
                  {slugOk && (
                    <p className="text-xs text-green-600">✓ Available!</p>
                  )}
                </div>
              </>
            )}

            {step === 3 && (
              <>
                <div className="space-y-1.5">
                  <Label htmlFor="whatsapp">WhatsApp Number *</Label>
                  <Input
                    id="whatsapp"
                    placeholder="e.g. 2348012345678"
                    value={whatsappNumber}
                    onChange={(e) => setWhatsappNumber(e.target.value.replace(/[^0-9]/g, ""))}
                    type="tel"
                    autoFocus
                  />
                  <p className="text-xs text-muted-foreground">International format, no + sign. Customers use this to order.</p>
                </div>
                <div className="space-y-1.5">
                  <Label htmlFor="currency">Default Currency</Label>
                  <select
                    id="currency"
                    value={preferredCurrency}
                    onChange={(e) => setPreferredCurrency(e.target.value)}
                    className="flex h-9 w-full rounded-md border border-input bg-transparent px-3 py-1 text-sm shadow-sm transition-colors focus:outline-none focus:ring-1 focus:ring-ring"
                  >
                    {CURRENCIES.map((c) => (
                      <option key={c.code} value={c.code}>{c.symbol} {c.code} — {c.name}</option>
                    ))}
                  </select>
                </div>
              </>
            )}

            <div className="flex gap-3 pt-2">
              {step > 1 && (
                <Button variant="outline" onClick={() => setStep((s) => s - 1)} className="flex-1">
                  Back
                </Button>
              )}
              {step < 3 ? (
                <Button onClick={handleNext} className="flex-1 font-bold">
                  Continue
                </Button>
              ) : (
                <Button
                  onClick={handleFinish}
                  className="flex-1 font-bold bg-primary"
                  disabled={updateProfile.isPending}
                >
                  {updateProfile.isPending ? "Setting up…" : "Launch My Shop 🚀"}
                </Button>
              )}
            </div>
          </CardContent>
        </Card>

        <p className="text-center text-xs text-muted-foreground">
          You can change all of this later in Settings
        </p>
      </div>
    </div>
  );
}
