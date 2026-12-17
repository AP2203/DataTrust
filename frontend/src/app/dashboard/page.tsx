"use client";

import { formatDate, formatDateTime } from "@/lib/date";


import { useEffect, useState } from "react";
import Link from "next/link";
import {
  Database, ShieldCheck, Activity, TrendingUp,
  ArrowUpRight, Upload, ScanSearch, FileText
} from "lucide-react";

const API = process.env.NEXT_PUBLIC_API_URL || "http://localhost:8000";

type Dataset = {
  id: number;
  filename: string;
  file_type?: string;
  row_count?: number;
  column_count?: number;
  created_at?: string;
};

type Activity = {
  id: number | string;
  kind: string;
  title: string;
  detail: string;
  created_at: string;
};

const shortcuts = [
  { title: "Upload Dataset", description: "Add a CSV, Excel or JSON file.", href: "/dashboard/datasets", icon: Upload },
  { title: "Data Profiling", description: "Explore columns and data patterns.", href: "/dashboard/profiling", icon: ScanSearch },
  { title: "Quality Analysis", description: "Check completeness and validity.", href: "/dashboard/quality", icon: ShieldCheck },
  { title: "View Reports", description: "Review your analysis reports.", href: "/dashboard/reports", icon: FileText },
];

export default function DashboardPage() {
  const [stats, setStats] = useState({
    datasets: 0,
    quality: null as number | null,
    anomalies: 0,
    drift: 0,
  });
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [recentDatasets, setRecentDatasets] = useState<Dataset[]>([]);
  const [recentActivities, setRecentActivities] = useState<Activity[]>([]);

  useEffect(() => {
    let active = true;

    async function loadDashboard() {
      try {
        const token = localStorage.getItem("datatrust_token");
        if (!token) throw new Error("Please login to view your dashboard.");

        const headers = { Authorization: `Bearer ${token}` };

        const [datasetResponse, driftResponse, cleaningResponse] = await Promise.all([
          fetch(`${API}/api/datasets`, { headers }),
          fetch(`${API}/api/drift/history`, { headers }),
          fetch(`${API}/api/clean/history`, { headers }),
        ]);

        if (!datasetResponse.ok) {
          throw new Error("Unable to load datasets. Please login again.");
        }

        const datasetData = await datasetResponse.json();
        const datasets: Dataset[] = datasetData.datasets || [];

        const qualityResults = await Promise.allSettled(
          datasets.map(async (dataset) => {
            const response = await fetch(
              `${API}/api/datasets/${dataset.id}/quality`, { headers }
            );
            if (!response.ok) throw new Error("Quality request failed");
            return response.json();
          })
        );

        const anomalyResults = await Promise.allSettled(
          datasets.map(async (dataset) => {
            const response = await fetch(
              `${API}/api/datasets/${dataset.id}/anomalies`, { headers }
            );
            if (!response.ok) throw new Error("Anomaly request failed");
            return response.json();
          })
        );

        const scores = qualityResults
          .filter((item): item is PromiseFulfilledResult<any> => item.status === "fulfilled")
          .map(item => item.value.report?.overall_score)
          .filter((score): score is number => typeof score === "number");

        const average = scores.length
          ? Number((scores.reduce((sum, score) => sum + score, 0) / scores.length).toFixed(2))
          : null;

        const anomalyCount = anomalyResults.reduce((total, item) => {
          return total + (item.status === "fulfilled"
            ? (item.value.result?.anomaly_count || 0) : 0);
        }, 0);

        const driftData = driftResponse.ok
          ? await driftResponse.json()
          : { total_records: 0, history: [] };

        const cleaningData = cleaningResponse.ok
          ? await cleaningResponse.json()
          : { history: [] };

        const activities: Activity[] = [
          ...(cleaningData.history || []).map((item: any) => ({
            id: item.id,
            kind: "Cleaning",
            title: "Dataset cleaned",
            detail: `${item.original_filename} → ${item.cleaned_filename}`,
            created_at: item.created_at,
          })),
          ...(driftData.history || []).map((item: any) => ({
            id: item.id,
            kind: "Drift",
            title: "Drift comparison completed",
            detail: `${item.reference_filename} → ${item.current_filename}`,
            created_at: item.created_at,
          })),
        ].sort((a, b) =>
          new Date(b.created_at).getTime() - new Date(a.created_at).getTime()
        ).slice(0, 5);

        if (active) {
          setRecentDatasets(datasets.slice(0, 5));
          setRecentActivities(activities);
          setStats({
            datasets: datasetData.total_datasets ?? datasets.length,
            quality: average,
            anomalies: anomalyCount,
            drift: driftData.total_records ?? 0,
          });
        }
      } catch (err) {
        if (active) {
          setError(err instanceof Error ? err.message : "Something went wrong.");
        }
      } finally {
        if (active) setLoading(false);
      }
    }

    loadDashboard();
    return () => { active = false; };
  }, []);

  const metrics = [
    { title: "Total Datasets", value: stats.datasets.toString(), note: "Uploaded datasets", icon: Database },
    { title: "Average Quality", value: stats.quality === null ? "—" : `${stats.quality}%`, note: "Average overall quality", icon: ShieldCheck },
    { title: "Anomalies Found", value: stats.anomalies.toString(), note: "Across analyzed datasets", icon: Activity },
    { title: "Drift Checks", value: stats.drift.toString(), note: "Total drift comparisons", icon: TrendingUp },
  ];

  return (
    <div className="space-y-8">
      <section className="relative overflow-hidden rounded-3xl bg-gradient-to-br from-[#082F49] via-[#075985] to-[#0284C7] p-7 text-white shadow-xl sm:p-10">
        <div className="absolute -right-16 -top-24 h-72 w-72 rounded-full bg-sky-300/20 blur-3xl" />
        <div className="relative max-w-2xl">
          <p className="text-sm font-semibold uppercase tracking-widest text-sky-200">Your workspace</p>
          <h2 className="mt-3 text-3xl font-bold sm:text-4xl">Welcome to DataTrust.</h2>
          <p className="mt-3 max-w-xl leading-7 text-sky-100">Understand your data, discover quality issues and build confidence in every dataset.</p>
          <Link href="/dashboard/datasets" className="mt-6 inline-flex items-center gap-2 rounded-xl bg-white px-5 py-3 text-sm font-bold text-[#075985] transition hover:bg-sky-50">
            <Upload size={17}/> Get started <ArrowUpRight size={17}/>
          </Link>
        </div>
      </section>

      <section>
        <div className="mb-4">
          <h2 className="text-xl font-bold">Workspace overview</h2>
          <p className="mt-1 text-sm text-slate-500">Your dataset activity and quality metrics.</p>
        </div>

        {error && <p className="mb-4 rounded-xl border border-red-200 bg-red-50 p-4 text-sm text-red-700">{error}</p>}

        <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
          {metrics.map(item => {
            const Icon = item.icon;
            return (
              <div key={item.title} className="rounded-2xl border border-sky-100 bg-white p-5 shadow-sm transition hover:-translate-y-1 hover:shadow-md">
                <div className="flex items-center justify-between">
                  <p className="text-sm font-medium text-slate-500">{item.title}</p>
                  <div className="rounded-xl bg-sky-50 p-3 text-[#0284C7]"><Icon size={20}/></div>
                </div>
                <p className="mt-5 text-3xl font-bold">
                  {loading ? <span className="animate-pulse text-slate-300">Loading...</span> : item.value}
                </p>
                <p className="mt-1 text-xs text-slate-400">{item.note}</p>
              </div>
            );
          })}
        </div>
      </section>

      <section className="grid gap-6 xl:grid-cols-2">
        <div className="rounded-2xl border border-sky-100 bg-white p-5 shadow-sm">
          <div className="mb-5 flex items-center justify-between">
            <div>
              <h2 className="text-lg font-bold">Recent Datasets</h2>
              <p className="mt-1 text-sm text-slate-500">Your latest uploaded files.</p>
            </div>
            <Link href="/dashboard/datasets" className="text-sm font-semibold text-[#0284C7] hover:underline">
              View all <ArrowUpRight size={14} className="inline"/>
            </Link>
          </div>

          {loading ? (
            <p className="py-6 text-sm text-slate-400">Loading datasets...</p>
          ) : recentDatasets.length === 0 ? (
            <p className="py-6 text-center text-sm text-slate-400">No datasets uploaded yet.</p>
          ) : (
            <div className="divide-y divide-slate-100">
              {recentDatasets.map(dataset => (
                <div key={dataset.id} className="flex items-center gap-3 py-3">
                  <div className="rounded-xl bg-sky-50 p-3 text-[#0284C7]">
                    <Database size={19}/>
                  </div>
                  <div className="min-w-0 flex-1">
                    <p className="truncate text-sm font-semibold text-slate-800">{dataset.filename}</p>
                    <p className="mt-1 text-xs text-slate-500">
                      {(dataset.file_type || "File").toUpperCase()} · {dataset.row_count ?? "—"} rows · {dataset.column_count ?? "—"} columns
                    </p>
                  </div>
                  <span className="whitespace-nowrap text-xs text-slate-400">
                    {dataset.created_at ? formatDate(dataset.created_at) : "—"}
                  </span>
                </div>
              ))}
            </div>
          )}
        </div>

        <div className="rounded-2xl border border-sky-100 bg-white p-5 shadow-sm">
          <div className="mb-5">
            <h2 className="text-lg font-bold">Recent Activity</h2>
            <p className="mt-1 text-sm text-slate-500">Your latest cleaning and drift operations.</p>
          </div>

          {loading ? (
            <p className="py-6 text-sm text-slate-400">Loading activity...</p>
          ) : recentActivities.length === 0 ? (
            <p className="py-6 text-center text-sm text-slate-400">No recent activity yet.</p>
          ) : (
            <div className="divide-y divide-slate-100">
              {recentActivities.map((activity, index) => (
                <div key={`${activity.kind}-${activity.id}-${index}`} className="flex gap-3 py-3">
                  <div className="rounded-xl bg-sky-50 p-3 text-[#0284C7]">
                    <Activity size={19}/>
                  </div>
                  <div className="min-w-0 flex-1">
                    <div className="flex flex-wrap items-center gap-2">
                      <p className="text-sm font-semibold text-slate-800">{activity.title}</p>
                      <span className="rounded-full bg-sky-50 px-2 py-0.5 text-xs font-medium text-[#0284C7]">{activity.kind}</span>
                    </div>
                    <p className="mt-1 truncate text-xs text-slate-500">{activity.detail}</p>
                    <p className="mt-1 text-xs text-slate-400">
                      {activity.created_at ? formatDateTime(activity.created_at) : "—"}
                    </p>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      </section>

      <section>
        <h2 className="text-xl font-bold">Quick actions</h2>
        <p className="mt-1 text-sm text-slate-500">Choose what you want to do next.</p>
        <div className="mt-4 grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
          {shortcuts.map(item => {
            const Icon = item.icon;
            return (
              <Link key={item.title} href={item.href} className="group rounded-2xl border border-sky-100 bg-white p-5 shadow-sm transition hover:-translate-y-1 hover:border-sky-300 hover:shadow-md">
                <div className="mb-5 flex h-11 w-11 items-center justify-center rounded-xl bg-sky-50 text-[#0284C7] transition group-hover:bg-[#0284C7] group-hover:text-white"><Icon size={21}/></div>
                <h3 className="font-bold">{item.title}</h3>
                <p className="mt-2 text-sm leading-6 text-slate-500">{item.description}</p>
                <span className="mt-4 inline-flex items-center gap-1 text-sm font-semibold text-[#0284C7]">Open <ArrowUpRight size={15}/></span>
              </Link>
            );
          })}
        </div>
      </section>

      {stats.datasets === 0 && !loading && (
        <section className="rounded-2xl border border-dashed border-sky-200 bg-white p-8 text-center">
          <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-2xl bg-sky-50 text-[#0284C7]"><Database size={27}/></div>
          <h2 className="mt-4 text-lg font-bold">Your data story starts here</h2>
          <p className="mx-auto mt-2 max-w-md text-sm leading-6 text-slate-500">Upload your first dataset to begin profiling, quality checks and anomaly detection.</p>
          <Link href="/dashboard/datasets" className="mt-5 inline-flex rounded-xl bg-[#0284C7] px-5 py-3 text-sm font-semibold text-white hover:bg-[#0369A1]">Upload your first dataset</Link>
        </section>
      )}

      <p className="text-center text-xs text-slate-400">DataTrust · Autonomous Data Quality Engine</p>
    </div>
  );
}
