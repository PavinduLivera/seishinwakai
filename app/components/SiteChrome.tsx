"use client";

import { usePathname } from "next/navigation";
import Navbar from "./Navbar";
import Footer from "./Footer";
import SupabaseHydrator from "./SupabaseHydrator";

export default function SiteChrome({ children }: { children: React.ReactNode }) {
  const pathname = usePathname();
  const isPortalRoute =
    pathname?.startsWith("/admin") || pathname?.startsWith("/portal");

  if (isPortalRoute) {
    return (
      <>
        <SupabaseHydrator />
        {children}
      </>
    );
  }

  return (
    <>
      <SupabaseHydrator />
      <div className="print:hidden">
        <Navbar />
      </div>
      <main className="flex-1">{children}</main>
      <div className="print:hidden">
        <Footer />
      </div>
    </>
  );
}
