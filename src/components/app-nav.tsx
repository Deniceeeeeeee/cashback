import Link from "next/link";
import { Button } from "@/components/ui/button";

export function AppNav() {
  return (
    <header className="sticky top-0 z-20 border-b border-white/10 bg-midnight/80 backdrop-blur-xl">
      <div className="mx-auto flex max-w-6xl items-center justify-between px-4 py-4">
        <Link href="/dashboard" className="font-display text-xl font-bold text-white">Cashback Lens</Link>
        <nav className="flex items-center gap-2 text-sm text-slate-300">
          <Button asChild variant="ghost"><Link href="/dashboard">Dashboard</Link></Button>
          <Button asChild variant="ghost"><Link href="/dashboard/plasma">Plasma</Link></Button>
          <Button asChild variant="ghost"><Link href="/dashboard/etherfi">ether.fi</Link></Button>
          <Button asChild variant="secondary"><Link href="/admin">Admin</Link></Button>
        </nav>
      </div>
    </header>
  );
}
