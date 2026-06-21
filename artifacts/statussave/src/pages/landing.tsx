import { Link } from "wouter";
import { Button } from "@/components/ui/button";

export default function LandingPage() {
  return (
    <div className="min-h-[100dvh] bg-background text-foreground flex flex-col">
      <header className="px-6 py-4 flex items-center justify-between border-b">
        <div className="flex items-center gap-2">
          <div className="w-8 h-8 rounded-full bg-primary flex items-center justify-center text-primary-foreground font-bold">
            S
          </div>
          <span className="font-bold text-xl tracking-tight">StatusSave</span>
        </div>
        <div className="flex gap-4">
          <Link href="/sign-in">
            <Button variant="ghost" className="font-medium">Log in</Button>
          </Link>
          <Link href="/sign-up">
            <Button className="font-medium bg-primary hover:bg-primary/90">Get Started</Button>
          </Link>
        </div>
      </header>

      <main className="flex-1 flex flex-col items-center justify-center px-6 py-12 text-center">
        <div className="inline-flex items-center rounded-full border px-3 py-1 text-sm font-semibold mb-6 bg-muted/50">
          <span className="flex h-2 w-2 rounded-full bg-primary mr-2"></span>
          Built for WhatsApp Businesses
        </div>
        
        <h1 className="text-4xl md:text-6xl font-extrabold tracking-tight max-w-3xl mb-6">
          Your shop that never closes, even when your Status disappears.
        </h1>
        
        <p className="text-lg md:text-xl text-muted-foreground max-w-2xl mb-10">
          Upload products, get permanent links, share to WhatsApp, and receive orders directly — in any currency, from anywhere. The simplest way to run a WhatsApp shop.
        </p>

        <div className="flex flex-col sm:flex-row gap-4 w-full sm:w-auto">
          <Link href="/sign-up">
            <Button size="lg" className="w-full sm:w-auto font-bold text-md px-8 h-14 bg-primary hover:bg-primary/90 text-primary-foreground">
              Create your free shop
            </Button>
          </Link>
          <Link href="/sign-in">
            <Button size="lg" variant="outline" className="w-full sm:w-auto font-bold text-md px-8 h-14">
              I already have an account
            </Button>
          </Link>
        </div>
      </main>
    </div>
  );
}
