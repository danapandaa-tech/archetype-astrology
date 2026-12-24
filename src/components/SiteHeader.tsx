import { Link } from "@tanstack/react-router";
import { Menu } from "lucide-react";
import { useState } from "react";
import mark from "@/assets/oracle-mark.png";
import { Sheet, SheetContent, SheetTitle, SheetTrigger } from "@/components/ui/sheet";
import { useProfile } from "@/lib/store";

export const NAV = [
  { to: "/chart", label: "Natal Chart" },
  { to: "/rectified", label: "Rectification" },
  { to: "/transits", label: "Quantum Transits" },
  { to: "/moon", label: "Moon" },
  { to: "/chiron", label: "Chiron" },
  { to: "/dreams", label: "Dreams" },
  { to: "/archetypes", label: "Archetypes" },
  { to: "/journal", label: "Journal" },
  { to: "/astrologer", label: "Astrologer" },
] as const;

export function SiteHeader() {
  const [open, setOpen] = useState(false);
  const [profile] = useProfile();
  return (
    <header className="sticky top-0 z-40 border-b border-border bg-background/70 backdrop-blur-xl">
      <div className="mx-auto flex h-16 max-w-7xl items-center gap-4 px-4">
        <Link to="/" className="flex items-center gap-2">
          <img src={mark} alt="" width={36} height={36} className="h-9 w-9" />
          <span className="font-display text-xl font-semibold tracking-wide text-iridescent">Archetype Astrology</span>
        </Link>
        <nav className="ml-auto hidden items-center gap-1 xl:flex">
          {NAV.map((n) => (
              <Link key={n.to} to={n.to} className="rounded-full px-2 py-1.5 text-sm text-muted-foreground transition-colors hover:text-foreground" activeProps={{ className: "bg-secondary text-foreground" }}>
              {n.label}
            </Link>
          ))}
        </nav>
        <Link to="/profile" className="ml-auto flex h-11 w-11 items-center justify-center overflow-hidden rounded-full border border-border bg-secondary font-display text-primary lg:ml-2" aria-label="Your profile">
          {profile.avatar ? <img src={profile.avatar} alt="" className="h-full w-full object-cover" /> : (profile.name?.[0]?.toUpperCase() ?? "✦")}
        </Link>
        <Sheet open={open} onOpenChange={setOpen}>
          <SheetTrigger className="rounded-full border border-border p-3 xl:hidden" aria-label="Open menu"><Menu className="h-5 w-5" /></SheetTrigger>
          <SheetContent side="right" className="border-border bg-background">
            <SheetTitle className="font-display text-2xl text-iridescent">Cosmic Navigation</SheetTitle>
            <nav className="mt-6 flex flex-col gap-1">
              {[{ to: "/", label: "Home" }, ...NAV, { to: "/profile", label: "Profile" }].map((n) => (
                <Link key={n.to} to={n.to} onClick={() => setOpen(false)} className="rounded-lg px-3 py-3 font-display text-xl text-muted-foreground hover:bg-secondary hover:text-foreground" activeProps={{ className: "bg-secondary text-primary" }} activeOptions={{ exact: n.to === "/" }}>
                  {n.label}
                </Link>
              ))}
            </nav>
          </SheetContent>
        </Sheet>
      </div>
    </header>
  );
}

export function PageTitle({ eyebrow, title, children }: { eyebrow: string; title: string; children?: React.ReactNode }) {
  return (
    <div className="mb-8">
      <p className="text-xs uppercase tracking-[0.3em] text-primary">{eyebrow}</p>
      <h1 className="mt-2 font-display text-4xl font-medium md:text-5xl">{title}</h1>
      {children && <p className="mt-3 max-w-2xl text-muted-foreground">{children}</p>}
    </div>
  );
}

export function NeedChart() {
  return (
    <div className="glass rounded-2xl p-8 text-center">
      <p className="font-display text-2xl">Your sky has not yet been mapped.</p>
      <p className="mt-2 text-muted-foreground">Create your natal chart to unlock this reading.</p>
      <Link to="/chart" className="mt-5 inline-flex rounded-full bg-primary px-5 py-2.5 text-sm font-medium text-primary-foreground">Cast my chart</Link>
    </div>
  );
}
