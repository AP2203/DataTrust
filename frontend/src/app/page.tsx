
"use client";

import { AnimatePresence, motion } from "framer-motion";
import {
  ArrowRight,
  ShieldCheck,
  Database,
  Activity,
  BrainCircuit,
  Sparkles,
  FileSpreadsheet,
  ChartNoAxesCombined,
  CheckCircle2,
  Menu,
  X,
  Zap,
  Search,
  GitCompareArrows,
  FileCheck2,
  LockKeyhole,
} from "lucide-react";
import { useEffect, useState } from "react";

const features = [
  { icon: Database, title: "Smart Data Profiling", description: "Understand your datasets with automatic profiling and detailed statistics." },
  { icon: ShieldCheck, title: "Data Quality Scoring", description: "Measure completeness, uniqueness and validity with clear quality scores." },
  { icon: BrainCircuit, title: "Anomaly Detection", description: "Identify unusual patterns and potential data problems automatically." },
  { icon: Sparkles, title: "Intelligent Cleaning", description: "Preview and clean missing values and duplicate records." },
  { icon: GitCompareArrows, title: "Data Drift Monitoring", description: "Compare datasets and discover meaningful distribution changes." },
  { icon: ChartNoAxesCombined, title: "Quality Analytics", description: "Turn complex data quality information into useful insights." },
  { icon: FileCheck2, title: "Multiple File Formats", description: "Work with CSV, Excel and JSON datasets." },
  { icon: LockKeyhole, title: "Secure Workspace", description: "Protect user data with authenticated access." },
  { icon: Activity, title: "Actionable Reports", description: "Understand issues and track improvements over time." },
];

const metrics = [
  { label: "Overall Quality", value: "98.6%", change: "+2.4%" },
  { label: "Completeness", value: "99.2%", change: "+1.8%" },
  { label: "Anomalies", value: "07", change: "Detected" },
  { label: "Datasets", value: "24", change: "Analyzed" },
];

const bars = [35, 48, 42, 65, 53, 72, 60, 83, 68, 92, 78, 100];

const reveal = {
  hidden: { opacity: 0, y: 28 },
  visible: { opacity: 1, y: 0 },
};

export default function Home() {
  const [menuOpen, setMenuOpen] = useState(false);
  const [showIntro, setShowIntro] = useState(true);

  useEffect(() => {
    const timer = window.setTimeout(() => setShowIntro(false), 2300);
    return () => window.clearTimeout(timer);
  }, []);

  return (
    <main className="overflow-hidden bg-white text-slate-900">
      <AnimatePresence>
        {showIntro && (
          <motion.div
            key="datatrust-intro"
            initial={{ opacity: 1 }}
            exit={{ opacity: 0, scale: 1.03 }}
            transition={{ duration: 0.7 }}
            className="fixed inset-0 z-[100] flex items-center justify-center overflow-hidden bg-gradient-to-br from-[#FFFFFF] via-[#E0F2FE] to-[#BAE6FD] text-slate-900"
          >
            <motion.div
              className="absolute h-72 w-72 rounded-full bg-[#38BDF8]/35 blur-3xl"
              animate={{ scale: [1, 1.35, 1], opacity: [0.35, 0.7, 0.35] }}
              transition={{ duration: 3, repeat: Infinity }}
            />
            <motion.div
              className="absolute h-52 w-52 rounded-full bg-[#0284C7]/25 blur-3xl"
              animate={{ x: [50, -50, 50], y: [-30, 40, -30] }}
              transition={{ duration: 5, repeat: Infinity }}
            />
            <div className="relative z-10 text-center">
              <motion.div
                initial={{ opacity: 0, scale: 0.5, y: 25 }}
                animate={{ opacity: 1, scale: 1, y: 0 }}
                transition={{ duration: 0.9, ease: "easeOut" }}
                className="mx-auto flex h-20 w-20 items-center justify-center rounded-3xl bg-gradient-to-br from-[#0284C7] to-[#38BDF8] text-3xl font-bold text-white shadow-xl shadow-[#0284C7]/30"
              >
                D
              </motion.div>
              <motion.h1
                initial={{ opacity: 0, y: 20 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ delay: 0.25, duration: 0.8 }}
                className="mt-6 bg-gradient-to-r from-[#082F49] to-[#0284C7] bg-clip-text text-4xl font-extrabold tracking-[0.18em] text-transparent sm:text-5xl"
              >
                DATATRUST
              </motion.h1>
              <motion.p
                initial={{ opacity: 0 }}
                animate={{ opacity: 1 }}
                transition={{ delay: 0.65, duration: 0.8 }}
                className="mt-4 text-xs font-medium tracking-[0.3em] text-[#082F49]"
              >
                AUTONOMOUS DATA QUALITY ENGINE
              </motion.p>
              <div className="mx-auto mt-9 h-1 w-48 overflow-hidden rounded-full bg-[#BAE6FD]">
                <motion.div
                  initial={{ scaleX: 0 }}
                  animate={{ scaleX: 1 }}
                  transition={{ duration: 1.5, ease: "easeInOut" }}
                  className="h-full origin-left rounded-full bg-gradient-to-r from-[#0284C7] to-[#38BDF8]"
                />
              </div>
              <motion.p
                initial={{ opacity: 0 }}
                animate={{ opacity: [0.4, 1, 0.4] }}
                transition={{ duration: 1.5, repeat: Infinity }}
                className="mt-4 text-xs text-[#0369A1]"
              >
                Preparing your workspace...
              </motion.p>
            </div>
          </motion.div>
        )}
      </AnimatePresence>
      <nav className="fixed top-0 z-50 w-full border-b border-slate-200/70 bg-white/85 backdrop-blur-xl">
        <div className="mx-auto flex h-20 max-w-7xl items-center justify-between px-6">
          <a href="#" className="flex items-center gap-3">
            <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-[#0284C7] text-white shadow-lg shadow-[#BAE6FD]">
              <ShieldCheck size={23} />
            </div>
            <span className="text-xl font-bold tracking-tight">DataTrust<span className="text-[#0284C7]">.</span></span>
          </a>

          <div className="hidden items-center gap-8 text-sm font-medium text-slate-600 md:flex">
            <a href="#features" className="transition hover:text-[#0284C7]">Features</a>
            <a href="#workflow" className="transition hover:text-[#0284C7]">How it works</a>
            <a href="#quality" className="transition hover:text-[#0284C7]">Quality scoring</a>
          </div>

          <div className="hidden items-center gap-3 md:flex">
            <a href="/login" className="px-4 py-2.5 text-sm font-semibold hover:text-[#0284C7]">Log in</a>
            <a href="/register" className="rounded-xl bg-[#0284C7] px-5 py-3 text-sm font-semibold text-white shadow-lg shadow-[#BAE6FD] transition hover:-translate-y-0.5 hover:bg-[#0369A1]">Get started <ArrowRight className="ml-1 inline" size={16} /></a>
          </div>

          <button onClick={() => setMenuOpen(!menuOpen)} className="rounded-lg p-2 md:hidden" aria-label="Toggle menu">
            {menuOpen ? <X /> : <Menu />}
          </button>
        </div>
        {menuOpen && (
          <div className="space-y-4 border-t border-slate-100 bg-white p-6 md:hidden">
            <a onClick={() => setMenuOpen(false)} href="#features" className="block">Features</a>
            <a onClick={() => setMenuOpen(false)} href="#workflow" className="block">How it works</a>
            <a onClick={() => setMenuOpen(false)} href="/login" className="block">Log in</a>
            <a onClick={() => setMenuOpen(false)} href="/register" className="block font-semibold text-[#0284C7]">Get started</a>
          </div>
        )}
      </nav>

      <section className="relative px-6 pb-24 pt-40">
        <div className="absolute left-1/2 top-10 -z-0 h-[500px] w-[800px] -translate-x-1/2 rounded-full bg-[#E0F2FE]/60 blur-[110px]" />
        <div className="relative mx-auto max-w-7xl text-center">
          <motion.div initial="hidden" animate="visible" variants={reveal} transition={{ duration: 0.7 }}>
            <span className="inline-flex items-center gap-2 rounded-full border border-[#E0F2FE] bg-[#F0F9FF] px-4 py-2 text-sm font-semibold text-[#0369A1]">
              <Sparkles size={15} /> Autonomous Data Quality Engine
            </span>
            <h1 className="mx-auto mt-8 max-w-5xl text-5xl font-bold leading-[1.1] tracking-tight sm:text-6xl lg:text-7xl">
              Your Data Deserves
              <br />
              to Be <span className="bg-gradient-to-r from-[#0284C7] to-[#0284C7] bg-clip-text text-transparent">Trusted.</span>
            </h1>
            <p className="mx-auto mt-7 max-w-2xl text-lg leading-8 text-[#F0F9FF]0">
              Discover hidden data issues, measure quality, detect anomalies and monitor drift — all in one intelligent workspace.
            </p>
            <div className="mt-9 flex flex-col justify-center gap-4 sm:flex-row">
              <a href="/register" className="rounded-xl bg-[#0284C7] px-7 py-4 font-semibold text-white shadow-xl shadow-[#BAE6FD] transition hover:-translate-y-1 hover:bg-[#0369A1]">
                Start analyzing <ArrowRight className="ml-2 inline" size={18} />
              </a>
              <a href="#features" className="rounded-xl border border-slate-200 bg-white px-7 py-4 font-semibold text-slate-700 transition hover:border-[#7DD3FC] hover:text-[#0284C7]">
                Explore platform
              </a>
            </div>
          </motion.div>

          <motion.div initial={{ opacity: 0, y: 55 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.9, delay: 0.25 }} className="mx-auto mt-20 max-w-6xl">
            <div className="overflow-hidden rounded-2xl border border-slate-200 bg-white text-left shadow-2xl shadow-[#E0F2FE]/70">
              <div className="flex items-center justify-between border-b border-slate-100 px-5 py-4">
                <div className="flex items-center gap-3">
                  <div className="flex h-9 w-9 items-center justify-center rounded-lg bg-[#0284C7] text-white"><ShieldCheck size={19} /></div>
                  <div><p className="font-bold">DataTrust</p><p className="text-xs text-slate-400">Workspace overview</p></div>
                </div>
                <span className="rounded-full bg-emerald-50 px-3 py-1.5 text-xs font-semibold text-emerald-700">● System healthy</span>
              </div>
              <div className="grid gap-5 bg-[#F0F9FF]/70 p-5 sm:grid-cols-2 lg:grid-cols-4">
                {metrics.map((metric, index) => (
                  <motion.div key={metric.label} initial={{ opacity: 0, y: 15 }} whileInView={{ opacity: 1, y: 0 }} viewport={{ once: true }} transition={{ delay: index * 0.12 }} className="rounded-xl border border-slate-100 bg-white p-5 shadow-sm">
                    <p className="text-sm text-[#F0F9FF]0">{metric.label}</p>
                    <p className="mt-3 text-3xl font-bold tracking-tight">{metric.value}</p>
                    <p className="mt-2 text-xs font-semibold text-emerald-600">{metric.change}</p>
                  </motion.div>
                ))}
              </div>
              <div className="grid gap-5 p-5 lg:grid-cols-[1.5fr_1fr]">
                <div className="rounded-xl border border-slate-100 p-5">
                  <div className="flex items-center justify-between"><h3 className="font-bold">Quality trend</h3><span className="text-xs text-slate-400">Last 12 periods</span></div>
                  <div className="mt-7 flex h-40 items-end gap-2">
                    {bars.map((height, index) => (
                      <motion.div key={index} initial={{ height: 0 }} whileInView={{ height: `${height}%` }} viewport={{ once: true }} transition={{ duration: 0.7, delay: index * 0.05 }} className="flex-1 rounded-t-md bg-gradient-to-t from-[#0369A1] to-[#38BDF8]" />
                    ))}
                  </div>
                  <div className="mt-3 flex justify-between text-xs text-slate-400"><span>Period 01</span><span>Period 12</span></div>
                </div>
                <div className="rounded-xl border border-slate-100 p-5">
                  <h3 className="font-bold">Quality dimensions</h3>
                  {["Completeness", "Uniqueness", "Validity", "Accuracy"].map((name, index) => (
                    <div key={name} className="mt-5">
                      <div className="mb-2 flex justify-between text-sm"><span className="text-slate-600">{name}</span><span className="font-semibold">{[99, 100, 96, 94][index]}%</span></div>
                      <div className="h-2 overflow-hidden rounded-full bg-slate-100"><motion.div initial={{ width: 0 }} whileInView={{ width: `${[99, 100, 96, 94][index]}%` }} viewport={{ once: true }} transition={{ duration: 1, delay: index * 0.15 }} className="h-full rounded-full bg-gradient-to-r from-[#0284C7] to-[#38BDF8]" /></div>
                    </div>
                  ))}
                </div>
              </div>
              <div className="border-t border-slate-100 px-5 py-3 text-xs text-slate-400">Illustrative dashboard preview · Sample values, not live dataset results</div>
            </div>
          </motion.div>
        </div>
      </section>

      <section id="features" className="bg-[#F0F9FF] px-6 py-28">
        <div className="mx-auto max-w-7xl">
          <motion.div initial="hidden" whileInView="visible" viewport={{ once: true }} variants={reveal} transition={{ duration: 0.6 }} className="mx-auto max-w-2xl text-center">
            <span className="text-sm font-bold uppercase tracking-[0.2em] text-[#0284C7]">One intelligent platform</span>
            <h2 className="mt-4 text-4xl font-bold tracking-tight sm:text-5xl">Everything your data needs to earn trust.</h2>
            <p className="mt-5 leading-7 text-[#F0F9FF]0">From the first upload to ongoing monitoring, bring your data quality workflow together.</p>
          </motion.div>
          <div className="mt-16 grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
            {features.map((feature, index) => (
              <motion.div key={feature.title} initial="hidden" whileInView="visible" viewport={{ once: true }} variants={reveal} transition={{ duration: 0.5, delay: (index % 3) * 0.1 }} whileHover={{ y: -6 }} className="rounded-2xl border border-slate-200/80 bg-white p-7 shadow-sm transition-shadow hover:shadow-xl hover:shadow-[#E0F2FE]/50">
                <div className="flex h-12 w-12 items-center justify-center rounded-xl bg-[#F0F9FF] text-[#0284C7]"><feature.icon size={23} /></div>
                <h3 className="mt-6 text-lg font-bold">{feature.title}</h3>
                <p className="mt-3 text-sm leading-7 text-[#F0F9FF]0">{feature.description}</p>
              </motion.div>
            ))}
          </div>
        </div>
      </section>

      <section id="workflow" className="px-6 py-28">
        <div className="mx-auto max-w-7xl">
          <div className="text-center">
            <span className="text-sm font-bold uppercase tracking-[0.2em] text-[#0284C7]">Simple workflow</span>
            <h2 className="mt-4 text-4xl font-bold tracking-tight sm:text-5xl">From raw data to real confidence.</h2>
          </div>
          <div className="mt-16 grid gap-8 md:grid-cols-4">
            {[
              ["01", "Upload", "Import your CSV, Excel or JSON dataset.", FileSpreadsheet],
              ["02", "Analyze", "Profile data and measure quality.", Search],
              ["03", "Improve", "Detect anomalies and clean your data.", Zap],
              ["04", "Monitor", "Compare datasets and track drift.", Activity],
            ].map(([number, title, description, Icon]) => {
              const StepIcon = Icon as typeof Database;
              return (
                <motion.div key={number as string} whileHover={{ y: -5 }} className="relative rounded-2xl border border-slate-200 p-7">
                  <span className="text-sm font-bold text-[#0284C7]">{number as string}</span>
                  <StepIcon className="mt-7 text-[#0284C7]" size={30} />
                  <h3 className="mt-5 text-xl font-bold">{title as string}</h3>
                  <p className="mt-3 text-sm leading-7 text-[#F0F9FF]0">{description as string}</p>
                </motion.div>
              );
            })}
          </div>
        </div>
      </section>

      <section id="quality" className="bg-[#082F49] px-6 py-28 text-white">
        <div className="mx-auto grid max-w-7xl items-center gap-14 lg:grid-cols-2">
          <div>
            <span className="text-sm font-bold uppercase tracking-[0.2em] text-[#38BDF8]">Quality intelligence</span>
            <h2 className="mt-5 text-4xl font-bold leading-tight sm:text-5xl">Measure what makes your data trustworthy.</h2>
            <p className="mt-6 leading-8 text-slate-400">A clear view of important quality dimensions helps you understand what is healthy, what needs attention and where to improve.</p>
            <a href="/register" className="mt-9 inline-flex items-center rounded-xl bg-[#0284C7] px-6 py-4 font-semibold transition hover:bg-[#0EA5E9]">Explore DataTrust <ArrowRight className="ml-2" size={18} /></a>
          </div>
          <div className="rounded-3xl border border-white/10 bg-white/[0.05] p-8 backdrop-blur">
            {[
              ["Completeness", "Are values present?"],
              ["Uniqueness", "Are records duplicated?"],
              ["Validity", "Do values follow expected rules?"],
              ["Accuracy", "Do values reflect reality?"],
              ["Consistency", "Do values agree across records?"],
            ].map(([name, description], index) => (
              <div key={name} className="flex items-center gap-4 border-b border-white/10 py-5 last:border-0">
                <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-[#0EA5E9]/20 text-[#7DD3FC]"><CheckCircle2 size={21} /></div>
                <div><h3 className="font-semibold">{name}</h3><p className="mt-1 text-sm text-slate-400">{description}</p></div>
                <span className="ml-auto text-sm font-bold text-[#7DD3FC]">0{index + 1}</span>
              </div>
            ))}
          </div>
        </div>
      </section>

      <section className="px-6 py-24">
        <div className="mx-auto max-w-5xl rounded-3xl bg-gradient-to-br from-[#0369A1] via-[#0284C7] to-[#0284C7] px-8 py-16 text-center text-white shadow-2xl shadow-[#BAE6FD] sm:px-16">
          <h2 className="text-4xl font-bold tracking-tight sm:text-5xl">Ready to trust your data?</h2>
          <p className="mx-auto mt-5 max-w-xl leading-7 text-[#E0F2FE]">Start building confidence in every dataset with one intelligent data quality workspace.</p>
          <a href="/register" className="mt-9 inline-flex items-center rounded-xl bg-white px-7 py-4 font-bold text-[#0369A1] transition hover:-translate-y-1 hover:shadow-xl">Get started for free <ArrowRight className="ml-2" size={18} /></a>
        </div>
      </section>

      <footer className="border-t border-slate-200 px-6 py-10">
        <div className="mx-auto flex max-w-7xl flex-col items-center justify-between gap-5 sm:flex-row">
          <div className="flex items-center gap-2 font-bold"><ShieldCheck className="text-blue-600" /> DataTrust</div>
          <p className="text-sm text-slate-500">© {2026} DataTrust. Built for trustworthy data.</p>
        </div>
      </footer>
    </main>
  );
}
