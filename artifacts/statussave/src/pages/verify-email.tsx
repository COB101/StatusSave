import { useState } from "react";
import { supabase } from "@/lib/supabase";
import { Button } from "@/components/ui/button";
import { useToast } from "@/hooks/use-toast";
import { useAuth } from "@/lib/auth-context";

export default function VerifyEmailPage() {
  const { user, signOut } = useAuth();
  const { toast } = useToast();
  const [resending, setResending] = useState(false);
  const [resent, setResent] = useState(false);

  const handleResend = async () => {
    if (!user?.email) return;
    setResending(true);
    const { error } = await supabase.auth.resend({ type: "signup", email: user.email });
    setResending(false);
    if (error) {
      toast({ title: "Failed to resend", description: error.message, variant: "destructive" });
    } else {
      setResent(true);
      toast({ title: "Email sent!", description: "Check your inbox for the confirmation link." });
    }
  };

  return (
    <div className="flex min-h-[100dvh] items-center justify-center bg-background px-4">
      <div className="w-full max-w-sm text-center space-y-6">
        <div className="w-20 h-20 rounded-full bg-primary/10 flex items-center justify-center mx-auto text-4xl">
          📬
        </div>
        <div className="space-y-2">
          <h2 className="text-2xl font-bold">Verify your email</h2>
          <p className="text-muted-foreground text-sm">
            We sent a confirmation link to{" "}
            <strong className="text-foreground">{user?.email}</strong>.
            Click it to activate your account.
          </p>
        </div>
        <div className="space-y-3">
          {resent ? (
            <p className="text-sm text-green-600 font-medium">✓ Email resent — check your inbox</p>
          ) : (
            <Button
              onClick={handleResend}
              disabled={resending}
              variant="outline"
              className="w-full font-semibold"
            >
              {resending ? "Sending…" : "Resend Confirmation Email"}
            </Button>
          )}
          <Button
            variant="ghost"
            className="w-full text-muted-foreground text-sm"
            onClick={signOut}
          >
            Sign out and try another account
          </Button>
        </div>
      </div>
    </div>
  );
}
