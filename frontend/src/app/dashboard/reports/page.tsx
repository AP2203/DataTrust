"use client";

import { formatDate, formatDateTime } from "@/lib/date";


import { useEffect, useState } from "react";
import { motion } from "framer-motion";
import {
  FileText, Database, Sparkles, GitCompareArrows,
  Download, RefreshCw, AlertCircle, CheckCircle2,
  Clock, BarChart3
} from "lucide-react";

const API_URL = process.env.NEXT_PUBLIC_API_URL || "http://localhost:8000";

type Dataset = {
  id: number;
  filename: string;
  file_type: string;
  row_count: number;
  column_count: number;
  created_at: string;
};

type Cleaning = {
  id: number;
  original_filename: string;
  cleaned_filename: string;
  row_count: number;
  column_count: number;
  created_at: string;
};

type Drift = {
  id: number;
  reference_filename: string;
  current_filename: string;
  compared_columns: number;
  drift_report: {
    column_results?: Record<string, {
      drift_score: number | null;
      drift_status: string;
      method: string;
    }>;
  };
  created_at: string;
};

export default function ReportsPage() {
  const [datasets, setDatasets] = useState<Dataset[]>([]);
  const [cleanings, setCleanings] = useState<Cleaning[]>([]);
  const [drifts, setDrifts] = useState<Drift[]>([]);
  const [loading, setLoading] = useState(true);
  const [errors, setErrors] = useState<string[]>([]);
  const [exporting, setExporting] = useState(false);

  async function loadReports() {
    setLoading(true);
    setErrors([]);

    const token = localStorage.getItem("datatrust_token");

    if (!token) {
      setErrors(["Please log in to view your reports."]);
      setLoading(false);
      return;
    }

    const headers = { Authorization: `Bearer ${token}` };

    const requests = await Promise.allSettled([
      fetch(`${API_URL}/api/datasets`, { headers }),
      fetch(`${API_URL}/api/clean/history`, { headers }),
      fetch(`${API_URL}/api/drift/history`, { headers }),
    ]);

    const messages: string[] = [];

    async function readResult<T>(
      result: PromiseSettledResult<Response>,
      label: string,
      key: string
    ): Promise<T | null> {
      if (result.status === "rejected") {
        messages.push(`${label}: Could not connect to the API.`);
        return null;
      }

      if (!result.value.ok) {
        messages.push(`${label}: API returned an error (${result.value.status}).`);
        return null;
      }

      try {
        const data = await result.value.json();
        return data as T;
      } catch {
        messages.push(`${label}: Invalid response from server.`);
        return null;
      }
    }

    const [datasetData, cleaningData, driftData] = await Promise.all([
      readResult<{ datasets?: Dataset[] }>(requests[0], "Datasets", "datasets"),
      readResult<{ history?: Cleaning[] }>(requests[1], "Cleaning history", "history"),
      readResult<{ history?: Drift[] }>(requests[2], "Drift history", "history"),
    ]);

    setDatasets(datasetData?.datasets || []);
    setCleanings(cleaningData?.history || []);
    setDrifts(driftData?.history || []);
    setErrors(messages);
    setLoading(false);
  }

  useEffect(() => {
    loadReports();
  }, []);

  function escapeCSV(value: unknown) {
    const text = String(value ?? "");
    return `"${text.replace(/"/g, '""')}"`;
  }

  function exportCSV() {
    setExporting(true);

    try {
      const rows: string[][] = [
        ["Record Type", "ID", "Primary File", "Secondary File", "Rows", "Columns", "Date", "Details"],
      ];

      datasets.forEach((item) => {
        rows.push([
          "Dataset",
          String(item.id),
          item.filename,
          "",
          String(item.row_count),
          String(item.column_count),
          item.created_at,
          item.file_type,
        ]);
      });

      cleanings.forEach((item) => {
        rows.push([
          "Cleaning",
          String(item.id),
          item.original_filename,
          item.cleaned_filename,
          String(item.row_count),
          String(item.column_count),
          item.created_at,
          "Cleaning completed",
        ]);
      });

      drifts.forEach((item) => {
        const results = Object.values(item.drift_report?.column_results || {});
        const high = results.filter((column) => column.drift_status === "High").length;
        const moderate = results.filter((column) => column.drift_status === "Moderate").length;

        rows.push([
          "Drift",
          String(item.id),
          item.reference_filename,
          item.current_filename,
          "",
          String(item.compared_columns),
          item.created_at,
          `${high} high drift, ${moderate} moderate drift`,
        ]);
      });

      const csv = rows.map((row) => row.map(escapeCSV).join(",")).join("\r\n");
      const blob = new Blob(["\uFEFF" + csv], { type: "text/csv;charset=utf-8;" });
      const url = URL.createObjectURL(blob);
      const link = document.createElement("a");
      link.href = url;
      link.download = "datatrust-report.csv";
      link.click();
      URL.revokeObjectURL(url);
    } finally {
      setExporting(false);
    }
  }

  const stats = [
    { label: "Total datasets", value: datasets.length, icon: Database, color: "bg-sky-100 text-sky-700" },
    { label: "Cleaning operations", value: cleanings.length, icon: Sparkles, color: "bg-emerald-100 text-emerald-700" },
    { label: "Drift comparisons", value: drifts.length, icon: GitCompareArrows, color: "bg-violet-100 text-violet-700" },
  ];

  const recent = [
    ...datasets.map((item) => ({
      id: `dataset-${item.id}`,
      title: item.filename,
      type: "Dataset uploaded",
      date: item.created_at,
      icon: Database,
    })),
    ...cleanings.map((item) => ({
      id: `clean-${item.id}`,
      title: `${item.original_filename} → ${item.cleaned_filename}`,
      type: "Data cleaning",
      date: item.created_at,
      icon: Sparkles,
    })),
    ...drifts.map((item) => ({
      id: `drift-${item.id}`,
      title: `${item.reference_filename} compared with ${item.current_filename}`,
      type: "Drift comparison",
      date: item.created_at,
      icon: GitCompareArrows,
    })),
  ].sort((a, b) => new Date(b.date).getTime() - new Date(a.date).getTime()).slice(0, 8);

  return (
    <div className="min-h-screen space-y-7 bg-slate-50/70 p-4 sm:p-6 lg:p-8">
      <motion.div
        initial={{ opacity: 0, y: 18 }}
        animate={{ opacity: 1, y: 0 }}
        className="flex flex-col justify-between gap-4 sm:flex-row sm:items-center"
      >
        <div className="flex items-center gap-4">
          <div className="rounded-2xl bg-sky-100 p-3 text-sky-700">
            <FileText size={27} />
          </div>
          <div>
            <p className="mb-1 text-sm font-semibold text-sky-600">WORKSPACE INSIGHTS</p>
            <h1 className="text-3xl font-bold tracking-tight text-[#082F49]">Reports</h1>
            <p className="mt-2 text-sm text-slate-500">
              Review your dataset activity and export your records.
            </p>
          </div>
        </div>

        <div className="flex gap-2">
          <button
            onClick={loadReports}
            disabled={loading}
            className="flex items-center justify-center gap-2 rounded-xl border border-slate-200 bg-white px-4 py-3 text-sm font-semibold text-[#082F49] hover:bg-slate-50 disabled:opacity-50"
          >
            <RefreshCw size={17} className={loading ? "animate-spin" : ""} />
            Refresh
          </button>
          <button
            onClick={exportCSV}
            disabled={loading || exporting || (datasets.length + cleanings.length + drifts.length === 0)}
            className="flex items-center justify-center gap-2 rounded-xl bg-gradient-to-r from-[#082F49] to-[#0284C7] px-4 py-3 text-sm font-semibold text-white shadow-md hover:opacity-90 disabled:cursor-not-allowed disabled:opacity-50"
          >
            <Download size={17} />
            {exporting ? "Exporting..." : "Export CSV"}
          </button>
        </div>
      </motion.div>

      {errors.length > 0 && (
        <div className="space-y-2 rounded-xl border border-amber-200 bg-amber-50 p-4 text-sm text-amber-800">
          {errors.map((message) => (
            <p key={message} className="flex items-center gap-2">
              <AlertCircle size={17} /> {message}
            </p>
          ))}
        </div>
      )}

      {loading ? (
        <div className="flex min-h-64 items-center justify-center gap-3 text-slate-500">
          <RefreshCw className="animate-spin" /> Loading your reports...
        </div>
      ) : (
        <>
          <div className="grid gap-5 sm:grid-cols-2 xl:grid-cols-3">
            {stats.map((stat, index) => {
              const Icon = stat.icon;
              return (
                <motion.div
                  key={stat.label}
                  initial={{ opacity: 0, y: 18 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{ delay: index * 0.08 }}
                  className="rounded-2xl border border-slate-100 bg-white p-6 shadow-sm"
                >
                  <div className="flex items-center justify-between">
                    <div>
                      <p className="text-sm text-slate-500">{stat.label}</p>
                      <p className="mt-3 text-3xl font-bold text-[#082F49]">
                        {stat.value.toLocaleString()}
                      </p>
                    </div>
                    <div className={`rounded-xl p-3 ${stat.color}`}>
                      <Icon size={24} />
                    </div>
                  </div>
                </motion.div>
              );
            })}
          </div>

          <div className="grid gap-6 xl:grid-cols-[1.5fr_1fr]">
            <motion.section
              initial={{ opacity: 0, y: 15 }}
              animate={{ opacity: 1, y: 0 }}
              className="rounded-2xl border border-slate-100 bg-white p-6 shadow-sm"
            >
              <div className="mb-6 flex items-center gap-3">
                <BarChart3 className="text-sky-600" size={22} />
                <div>
                  <h2 className="font-semibold text-[#082F49]">Dataset summary</h2>
                  <p className="text-xs text-slate-400">Your uploaded datasets</p>
                </div>
              </div>

              {datasets.length ? (
                <div className="overflow-x-auto">
                  <table className="w-full min-w-[500px] text-left text-sm">
                    <thead className="bg-slate-50 text-xs uppercase text-slate-500">
                      <tr>
                        <th className="rounded-l-lg px-4 py-3">Dataset</th>
                        <th className="px-4 py-3">Rows</th>
                        <th className="px-4 py-3">Columns</th>
                        <th className="rounded-r-lg px-4 py-3">Format</th>
                      </tr>
                    </thead>
                    <tbody>
                      {datasets.map((item) => (
                        <tr key={item.id} className="border-b border-slate-100 last:border-0">
                          <td className="max-w-48 truncate px-4 py-4 font-medium text-[#082F49]" title={item.filename}>
                            {item.filename}
                          </td>
                          <td className="px-4 py-4 text-slate-600">{item.row_count.toLocaleString()}</td>
                          <td className="px-4 py-4 text-slate-600">{item.column_count}</td>
                          <td className="px-4 py-4 uppercase text-slate-500">{item.file_type}</td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              ) : (
                <div className="rounded-xl bg-slate-50 p-8 text-center">
                  <Database className="mx-auto mb-2 text-slate-400" size={25} />
                  <p className="text-sm text-slate-500">No datasets uploaded yet.</p>
                </div>
              )}
            </motion.section>

            <motion.section
              initial={{ opacity: 0, y: 15 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: 0.1 }}
              className="rounded-2xl border border-slate-100 bg-white p-6 shadow-sm"
            >
              <div className="mb-5 flex items-center gap-3">
                <Clock className="text-sky-600" size={22} />
                <div>
                  <h2 className="font-semibold text-[#082F49]">Recent activity</h2>
                  <p className="text-xs text-slate-400">Latest workspace records</p>
                </div>
              </div>

              {recent.length ? (
                <div className="space-y-4">
                  {recent.map((item) => {
                    const Icon = item.icon;
                    return (
                      <div key={item.id} className="flex gap-3">
                        <div className="mt-1 rounded-lg bg-sky-50 p-2 text-sky-700">
                          <Icon size={17} />
                        </div>
                        <div className="min-w-0 flex-1">
                          <p className="truncate text-sm font-medium text-[#082F49]" title={item.title}>
                            {item.title}
                          </p>
                          <p className="mt-1 text-xs text-slate-500">{item.type}</p>
                          <p className="mt-1 text-xs text-slate-400">
                            {formatDateTime(item.date)}
                          </p>
                        </div>
                      </div>
                    );
                  })}
                </div>
              ) : (
                <div className="rounded-xl bg-slate-50 p-8 text-center">
                  <Clock className="mx-auto mb-2 text-slate-400" size={25} />
                  <p className="text-sm text-slate-500">No recent activity.</p>
                </div>
              )}
            </motion.section>
          </div>

          <motion.section
            initial={{ opacity: 0, y: 15 }}
            animate={{ opacity: 1, y: 0 }}
            className="rounded-2xl border border-slate-100 bg-white p-6 shadow-sm"
          >
            <div className="mb-5 flex items-center gap-3">
              <GitCompareArrows className="text-sky-600" size={22} />
              <div>
                <h2 className="font-semibold text-[#082F49]">Drift comparison summary</h2>
                <p className="text-xs text-slate-400">Distribution changes from previous comparisons</p>
              </div>
            </div>

            {drifts.length ? (
              <div className="space-y-3">
                {drifts.slice(0, 5).map((item) => {
                  const results = Object.values(item.drift_report?.column_results || {});
                  const high = results.filter((column) => column.drift_status === "High").length;
                  const moderate = results.filter((column) => column.drift_status === "Moderate").length;
                  const low = results.filter((column) => column.drift_status === "Low").length;

                  return (
                    <div key={item.id} className="flex flex-col justify-between gap-3 rounded-xl bg-slate-50 p-4 sm:flex-row sm:items-center">
                      <div className="min-w-0">
                        <p className="break-all text-sm font-semibold text-[#082F49]">
                          {item.reference_filename} → {item.current_filename}
                        </p>
                        <p className="mt-1 text-xs text-slate-500">
                          {item.compared_columns} columns compared · {formatDateTime(item.created_at)}
                        </p>
                      </div>
                      <div className="flex flex-wrap gap-2 text-xs font-semibold">
                        <span className="rounded-full bg-rose-100 px-3 py-1 text-rose-700">{high} High</span>
                        <span className="rounded-full bg-amber-100 px-3 py-1 text-amber-700">{moderate} Moderate</span>
                        <span className="rounded-full bg-emerald-100 px-3 py-1 text-emerald-700">{low} Low</span>
                      </div>
                    </div>
                  );
                })}
              </div>
            ) : (
              <p className="rounded-xl bg-slate-50 p-8 text-center text-sm text-slate-500">
                No drift comparisons available yet.
              </p>
            )}
          </motion.section>

          <motion.div
            initial={{ opacity: 0, y: 12 }}
            animate={{ opacity: 1, y: 0 }}
            className="flex items-start gap-3 rounded-2xl border border-sky-100 bg-sky-50 p-5"
          >
            <CheckCircle2 className="mt-0.5 shrink-0 text-sky-700" size={21} />
            <div>
              <p className="font-semibold text-[#082F49]">Your report data is up to date</p>
              <p className="mt-1 text-sm text-slate-600">
                Reports are generated from your saved dataset, cleaning and drift history.
                Export CSV to keep a copy of these records.
              </p>
            </div>
          </motion.div>
        </>
      )}
    </div>
  );
}
