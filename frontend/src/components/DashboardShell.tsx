"use client";

import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import {
  LayoutDashboard, Database, ScanSearch, ShieldCheck,
  Activity, GitCompareArrows, FileText, Sparkles, LogOut, Menu, X
} from "lucide-react";
import { useState } from "react";

const navigation = [
  { name: "Overview", href: "/dashboard", icon: LayoutDashboard },
  { name: "Datasets", href: "/dashboard/datasets", icon: Database },
  { name: "Profiling", href: "/dashboard/profiling", icon: ScanSearch },
  { name: "Quality", href: "/dashboard/quality", icon: ShieldCheck },
  { name: "Anomalies", href: "/dashboard/anomalies", icon: Activity },
  { name: "Drift", href: "/dashboard/drift", icon: GitCompareArrows },
  { name: "Data Cleaning", href: "/dashboard/cleaning", icon: Sparkles },
  { name: "Reports", href: "/dashboard/reports", icon: FileText },
];

export default function DashboardShell({ children }: { children: React.ReactNode }) {
  const pathname = usePathname();
  const router = useRouter();
  const [mobileOpen, setMobileOpen] = useState(false);

  function logout() {
    localStorage.removeItem("datatrust_token");
    router.push("/login");
  }

  const sidebar = (
    <aside className="flex h-full w-64 flex-col bg-[#082F49] text-white">
      <div className="flex h-20 items-center gap-3 border-b border-white/10 px-6">
        <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-[#0284C7] text-xl font-bold">D</div>
        <div>
          <p className="text-lg font-bold tracking-wide">DataTrust</p>
          <p className="text-xs text-sky-200">Data Quality Engine</p>
        </div>
      </div>
      <div className="px-4 pt-7">
        <p className="mb-3 px-3 text-xs font-semibold uppercase tracking-widest text-slate-400">Workspace</p>
        <nav className="space-y-1">
          {navigation.map((item) => {
            const active = pathname === item.href;
            const Icon = item.icon;
            return (
              <Link key={item.href} href={item.href}
                onClick={() => setMobileOpen(false)}
                className={`flex items-center gap-3 rounded-xl px-3 py-3 text-sm font-medium transition ${active ? "bg-[#0284C7] text-white shadow-lg shadow-sky-950/30" : "text-slate-300 hover:bg-white/10 hover:text-white"}`}>
                <Icon size={19} /> {item.name}
              </Link>
            );
          })}
        </nav>
      </div>
      <div className="mt-auto border-t border-white/10 p-4">
        <div className="mb-4 rounded-xl bg-white/5 p-3">
          <p className="text-xs text-slate-400">Workspace status</p>
          <p className="mt-1 flex items-center gap-2 text-sm font-medium">
            <span className="h-2 w-2 rounded-full bg-emerald-400" /> Ready to analyze
          </p>
        </div>
        <button onClick={logout} className="flex w-full items-center gap-3 rounded-xl px-3 py-3 text-sm text-slate-300 hover:bg-white/10 hover:text-white">
          <LogOut size={18} /> Sign out
        </button>
      </div>
    </aside>
  );

  return (
    <div className="min-h-screen bg-[#F0F9FF] text-[#082F49]">
      <div className="hidden lg:fixed lg:inset-y-0 lg:flex">{sidebar}</div>
      {mobileOpen && (
        <div className="fixed inset-0 z-50 lg:hidden">
          <button aria-label="Close navigation" onClick={() => setMobileOpen(false)} className="absolute inset-0 bg-slate-950/50" />
          <div className="relative h-full w-72">{sidebar}</div>
          <button aria-label="Close menu" onClick={() => setMobileOpen(false)} className="absolute left-60 top-5 rounded-lg bg-white p-2 text-[#082F49]"><X size={20}/></button>
        </div>
      )}
      <div className="min-w-0 w-full lg:pl-64">
        <header className="sticky top-0 z-30 flex h-20 items-center justify-between border-b border-sky-100 bg-white/90 px-5 backdrop-blur-xl sm:px-8">
          <div className="flex items-center gap-3">
            <button onClick={() => setMobileOpen(true)} className="rounded-lg p-2 hover:bg-sky-50 lg:hidden"><Menu size={22}/></button>
            <div>
              <p className="text-xs text-slate-500">DataTrust Workspace</p>
              <h1 className="text-lg font-bold">{navigation.find(n => n.href === pathname)?.name || "Dashboard"}</h1>
            </div>
          </div>
          <div className="flex items-center gap-3">
            <span className="hidden text-sm text-slate-500 sm:block">Data quality at a glance</span>
            <div className="flex h-10 w-10 items-center justify-center rounded-full bg-sky-100 font-bold text-[#0284C7]">DT</div>
          </div>
        </header>
        <main className="mx-auto w-full min-w-0 max-w-[1600px] overflow-x-auto p-4 sm:p-8">{children}</main>
      </div>
    </div>
  );
}
