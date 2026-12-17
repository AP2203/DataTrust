"use client";

import { formatDate, formatDateTime } from "@/lib/date";


import { useEffect, useState } from "react";
import { motion } from "framer-motion";
import {
  Activity, Database, Upload, RefreshCw, AlertTriangle,
  CheckCircle2, History, GitCompareArrows
} from "lucide-react";

const API_URL = process.env.NEXT_PUBLIC_API_URL || "http://localhost:8000";

type DriftColumn = {
  method: string;
  drift_score: number | null;
  drift_status: string;
  missing_rate_change: number;
};

type DriftReport = {
  reference_rows: number;
  current_rows: number;
  compared_columns: number;
  reference_only_columns: string[];
  current_only_columns: string[];
  column_results: Record<string, DriftColumn>;
};

type HistoryItem = {
  id: number;
  reference_filename: string;
  current_filename: string;
  compared_columns: number;
  drift_report: DriftReport;
  created_at: string;
};

export default function DriftPage() {
  const [referenceFile, setReferenceFile] = useState<File | null>(null);
  const [currentFile, setCurrentFile] = useState<File | null>(null);
  const [report, setReport] = useState<DriftReport | null>(null);
  const [history, setHistory] = useState<HistoryItem[]>([]);
  const [loading, setLoading] = useState(false);
  const [historyLoading, setHistoryLoading] = useState(true);
  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");

  const headers = () => ({
    Authorization: `Bearer ${localStorage.getItem("datatrust_token") || ""}`,
  });

  async function loadHistory() {
    try {
      const response = await fetch(`${API_URL}/api/drift/history`, {
        headers: headers(),
      });
      if (!response.ok) throw new Error("Unable to load drift history.");
      const data = await response.json();
      setHistory(data.history || []);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Unable to load history.");
    } finally {
      setHistoryLoading(false);
    }
  }

  useEffect(() => {
    loadHistory();
  }, []);

  async function compareDatasets() {
    if (!referenceFile || !currentFile) {
      setError("Please select both reference and current datasets.");
      return;
    }

    setLoading(true);
    setError("");
    setSuccess("");
    setReport(null);

    try {
      const formData = new FormData();
      formData.append("reference_file", referenceFile);
      formData.append("current_file", currentFile);

      const response = await fetch(`${API_URL}/api/drift/compare`, {
        method: "POST",
        headers: headers(),
        body: formData,
      });

      const data = await response.json().catch(() => ({}));

      if (!response.ok) {
        throw new Error(data.detail || "Drift comparison failed.");
      }

      setReport(data.drift_report);
      setSuccess("Dataset comparison completed successfully.");
      await loadHistory();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Something went wrong.");
    } finally {
      setLoading(false);
    }
  }

  function statusStyle(status: string) {
    switch (status.toLowerCase()) {
      case "low":
        return "bg-emerald-50 text-emerald-700";
      case "moderate":
        return "bg-amber-50 text-amber-700";
      case "high":
        return "bg-rose-50 text-rose-700";
      default:
        return "bg-slate-100 text-slate-600";
    }
  }

  const columns = report ? Object.entries(report.column_results) : [];

  return (
    <div className="min-h-screen space-y-7 bg-slate-50/70 p-4 sm:p-6 lg:p-8">
      <motion.div
        initial={{ opacity: 0, y: 18 }}
        animate={{ opacity: 1, y: 0 }}
        className="flex items-center gap-4"
      >
        <div className="rounded-2xl bg-sky-100 p-3 text-sky-700">
          <GitCompareArrows size={27} />
        </div>
        <div>
          <p className="mb-1 text-sm font-semibold text-sky-600">DATA MONITORING</p>
          <h1 className="text-3xl font-bold tracking-tight text-[#082F49]">
            Data Drift
          </h1>
          <p className="mt-2 text-sm text-slate-500">
            Compare datasets to identify changes in data distributions.
          </p>
        </div>
      </motion.div>

      {error && (
        <div className="flex items-center gap-3 rounded-xl border border-rose-200 bg-rose-50 p-4 text-sm text-rose-700">
          <AlertTriangle size={19} /> {error}
        </div>
      )}

      {success && (
        <div className="flex items-center gap-3 rounded-xl border border-emerald-200 bg-emerald-50 p-4 text-sm text-emerald-700">
          <CheckCircle2 size={19} /> {success}
        </div>
      )}

      <motion.section
        initial={{ opacity: 0, y: 15 }}
        animate={{ opacity: 1, y: 0 }}
        className="rounded-2xl border border-slate-100 bg-white p-6 shadow-sm"
      >
        <div className="mb-6">
          <h2 className="font-semibold text-[#082F49]">Compare two datasets</h2>
          <p className="mt-1 text-sm text-slate-500">
            Select the original dataset and the newer dataset to compare.
          </p>
        </div>

        <div className="grid gap-5 md:grid-cols-2">
          {[
            {
              label: "Reference dataset",
              description: "Your original or baseline dataset.",
              file: referenceFile,
              setFile: setReferenceFile,
            },
            {
              label: "Current dataset",
              description: "The latest dataset to compare against.",
              file: currentFile,
              setFile: setCurrentFile,
            },
          ].map((item) => (
            <div key={item.label}>
              <label className="mb-2 block text-sm font-semibold text-slate-700">
                {item.label}
              </label>
              <label className="flex min-h-40 cursor-pointer flex-col items-center justify-center rounded-xl border-2 border-dashed border-sky-200 bg-sky-50/50 p-5 text-center transition hover:border-sky-400 hover:bg-sky-50">
                <Upload className="mb-3 text-sky-600" size={27} />
                <span className="text-sm font-semibold text-[#082F49]">
                  {item.file?.name || "Choose CSV, XLSX or JSON"}
                </span>
                <span className="mt-2 text-xs text-slate-500">
                  {item.description}
                </span>
                <input
                  type="file"
                  accept=".csv,.xlsx,.json"
                  className="hidden"
                  onChange={(e) => {
                    item.setFile(e.target.files?.[0] || null);
                    setReport(null);
                    setError("");
                    setSuccess("");
                  }}
                />
              </label>
            </div>
          ))}
        </div>

        <button
          onClick={compareDatasets}
          disabled={loading || !referenceFile || !currentFile}
          className="mt-6 flex w-full items-center justify-center gap-2 rounded-xl bg-gradient-to-r from-[#082F49] to-[#0284C7] px-5 py-3 font-semibold text-white shadow-md transition hover:opacity-90 disabled:cursor-not-allowed disabled:opacity-50 sm:w-auto"
        >
          {loading ? (
            <><RefreshCw size={18} className="animate-spin" /> Comparing...</>
          ) : (
            <><Activity size={18} /> Compare datasets</>
          )}
        </button>
      </motion.section>

      {report && (
        <>
          <motion.div
            initial={{ opacity: 0, y: 15 }}
            animate={{ opacity: 1, y: 0 }}
            className="rounded-2xl bg-gradient-to-br from-[#082F49] to-[#0369A1] p-6 text-white shadow-lg"
          >
            <h2 className="text-xl font-semibold">Drift analysis results</h2>
            <p className="mt-1 text-sm text-sky-200">
              Comparison completed successfully.
            </p>
            <div className="mt-6 grid grid-cols-2 gap-5 sm:grid-cols-3">
              {[
                ["Reference rows", report.reference_rows],
                ["Current rows", report.current_rows],
                ["Compared columns", report.compared_columns],
              ].map(([label, value]) => (
                <div key={label}>
                  <p className="text-xs text-sky-200">{label}</p>
                  <p className="mt-2 text-3xl font-bold">
                    {Number(value).toLocaleString()}
                  </p>
                </div>
              ))}
            </div>
          </motion.div>

          <motion.section
            initial={{ opacity: 0, y: 15 }}
            animate={{ opacity: 1, y: 0 }}
            className="overflow-hidden rounded-2xl border border-slate-100 bg-white shadow-sm"
          >
            <div className="border-b border-slate-100 p-6">
              <h2 className="font-semibold text-[#082F49]">Column drift details</h2>
              <p className="mt-1 text-xs text-slate-500">
                PSI for numerical columns and TVD for categorical columns.
              </p>
            </div>

            <div className="overflow-x-auto">
              <table className="w-full min-w-[650px] text-left text-sm">
                <thead className="bg-slate-50 text-xs uppercase text-slate-500">
                  <tr>
                    <th className="px-5 py-4">Column</th>
                    <th className="px-5 py-4">Method</th>
                    <th className="px-5 py-4">Drift score</th>
                    <th className="px-5 py-4">Status</th>
                    <th className="px-5 py-4">Missing rate change</th>
                  </tr>
                </thead>
                <tbody>
                  {columns.map(([name, item]) => (
                    <tr key={name} className="border-t border-slate-100">
                      <td className="break-all px-5 py-4 font-medium text-slate-700">{name}</td>
                      <td className="px-5 py-4 text-slate-500">{item.method}</td>
                      <td className="px-5 py-4 font-semibold text-[#082F49]">
                        {item.drift_score === null ? "N/A" : item.drift_score.toFixed(4)}
                      </td>
                      <td className="px-5 py-4">
                        <span className={`rounded-full px-3 py-1 text-xs font-semibold ${statusStyle(item.drift_status)}`}>
                          {item.drift_status}
                        </span>
                      </td>
                      <td className="px-5 py-4 text-slate-600">
                        {(item.missing_rate_change * 100).toFixed(2)}%
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </motion.section>

          <div className="grid gap-5 md:grid-cols-2">
            {[
              ["Reference-only columns", report.reference_only_columns],
              ["Current-only columns", report.current_only_columns],
            ].map(([title, values]) => (
              <section key={title as string} className="rounded-2xl border border-slate-100 bg-white p-6 shadow-sm">
                <h2 className="font-semibold text-[#082F49]">{title as string}</h2>
                {(values as string[]).length ? (
                  <div className="mt-4 flex flex-wrap gap-2">
                    {(values as string[]).map((name) => (
                      <span key={name} className="rounded-lg bg-amber-50 px-3 py-2 text-xs text-amber-700">
                        {name}
                      </span>
                    ))}
                  </div>
                ) : (
                  <p className="mt-3 text-sm text-emerald-600">No unmatched columns.</p>
                )}
              </section>
            ))}
          </div>
        </>
      )}

      <motion.section
        initial={{ opacity: 0, y: 15 }}
        animate={{ opacity: 1, y: 0 }}
        className="rounded-2xl border border-slate-100 bg-white p-6 shadow-sm"
      >
        <div className="mb-5 flex items-center gap-3">
          <History className="text-sky-600" size={21} />
          <div>
            <h2 className="font-semibold text-[#082F49]">Comparison history</h2>
            <p className="text-xs text-slate-400">Your previous drift analyses</p>
          </div>
        </div>

        {historyLoading ? (
          <div className="flex items-center gap-2 text-sm text-slate-500">
            <RefreshCw size={17} className="animate-spin" /> Loading history...
          </div>
        ) : history.length ? (
          <div className="space-y-3">
            {history.map((item) => (
              <div key={item.id} className="flex flex-col justify-between gap-2 rounded-xl bg-slate-50 p-4 sm:flex-row sm:items-center">
                <div className="min-w-0">
                  <p className="break-all text-sm font-semibold text-[#082F49]">
                    {item.reference_filename} → {item.current_filename}
                  </p>
                  <p className="mt-1 text-xs text-slate-500">
                    {item.compared_columns} columns compared
                  </p>
                </div>
                <span className="text-xs text-slate-400">
                  {formatDateTime(item.created_at)}
                </span>
              </div>
            ))}
          </div>
        ) : (
          <div className="rounded-xl bg-slate-50 p-8 text-center">
            <Database className="mx-auto mb-2 text-slate-400" size={25} />
            <p className="text-sm text-slate-500">No comparison history yet.</p>
          </div>
        )}
      </motion.section>
    </div>
  );
}
