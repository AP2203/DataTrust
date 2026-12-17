"use client";

import { useEffect, useState } from "react";
import { motion } from "framer-motion";
import {
  Activity, ShieldCheck, AlertTriangle, Database,
  RefreshCw, CheckCircle2, XCircle, BarChart3
} from "lucide-react";

const API_URL = process.env.NEXT_PUBLIC_API_URL || "http://localhost:8000";

type Dataset = {
  id: number;
  filename: string;
};

type Report = {
  total_rows: number;
  total_columns: number;
  total_cells: number;
  missing_cells: number;
  duplicate_rows: number;
  completeness_score: number;
  uniqueness_score: number;
  validity_score: number | null;
  overall_score: number;
  quality_status: string;
  checked_values: number;
  invalid_values: number;
  missing_by_column: Record<string, number>;
  invalid_by_column: Record<string, number>;
};

type QualityData = {
  dataset_id: number;
  filename: string;
  report: Report;
};

export default function QualityPage() {
  const [datasets, setDatasets] = useState<Dataset[]>([]);
  const [selectedId, setSelectedId] = useState("");
  const [quality, setQuality] = useState<QualityData | null>(null);
  const [loadingDatasets, setLoadingDatasets] = useState(true);
  const [loadingQuality, setLoadingQuality] = useState(false);
  const [error, setError] = useState("");

  const getHeaders = () => ({
    Authorization: `Bearer ${localStorage.getItem("datatrust_token") || ""}`,
  });

  useEffect(() => {
    async function loadDatasets() {
      try {
        const response = await fetch(`${API_URL}/api/datasets`, {
          headers: getHeaders(),
        });

        if (!response.ok) throw new Error("Unable to load datasets.");

        const data = await response.json();
        setDatasets(data.datasets || []);

        if (data.datasets?.length) {
          setSelectedId(String(data.datasets[0].id));
        }
      } catch (err) {
        setError(err instanceof Error ? err.message : "Something went wrong.");
      } finally {
        setLoadingDatasets(false);
      }
    }

    loadDatasets();
  }, []);

  useEffect(() => {
    if (!selectedId) {
      setQuality(null);
      return;
    }

    async function loadQuality() {
      setLoadingQuality(true);
      setError("");
      setQuality(null);

      try {
        const response = await fetch(
          `${API_URL}/api/datasets/${selectedId}/quality`,
          { headers: getHeaders() }
        );

        if (!response.ok) {
          const data = await response.json().catch(() => ({}));
          throw new Error(data.detail || "Unable to load quality report.");
        }

        setQuality(await response.json());
      } catch (err) {
        setError(err instanceof Error ? err.message : "Something went wrong.");
      } finally {
        setLoadingQuality(false);
      }
    }

    loadQuality();
  }, [selectedId]);

  const report = quality?.report;

  const scoreColor = (score: number | null) => {
    if (score === null) return "text-slate-400";
    if (score >= 90) return "text-emerald-600";
    if (score >= 75) return "text-sky-600";
    if (score >= 50) return "text-amber-600";
    return "text-rose-600";
  };

  const metrics = [
    {
      label: "Overall Quality",
      value: report?.overall_score,
      icon: ShieldCheck,
      description: report?.quality_status || "Overall dataset score",
    },
    {
      label: "Completeness",
      value: report?.completeness_score,
      icon: Database,
      description: "Based on missing values",
    },
    {
      label: "Uniqueness",
      value: report?.uniqueness_score,
      icon: Activity,
      description: "Based on duplicate rows",
    },
    {
      label: "Validity",
      value: report?.validity_score ?? null,
      icon: CheckCircle2,
      description: report?.validity_score === null
        ? "No supported rules detected"
        : `${report?.invalid_values ?? 0} invalid values`,
    },
  ];

  return (
    <div className="min-h-screen space-y-7 bg-slate-50/70 p-4 sm:p-6 lg:p-8">
      <motion.div
        initial={{ opacity: 0, y: 18 }}
        animate={{ opacity: 1, y: 0 }}
        className="flex flex-col justify-between gap-5 sm:flex-row sm:items-center"
      >
        <div>
          <p className="mb-2 text-sm font-semibold text-sky-600">DATA QUALITY CENTER</p>
          <h1 className="text-3xl font-bold tracking-tight text-[#082F49]">
            Quality Analysis
          </h1>
          <p className="mt-2 text-sm text-slate-500">
            Understand the health and reliability of your datasets.
          </p>
        </div>

        <div className="flex items-center gap-2 rounded-xl border border-slate-200 bg-white px-3 py-2.5 shadow-sm">
          <Database size={17} className="text-sky-600" />
          <select
            value={selectedId}
            onChange={(e) => setSelectedId(e.target.value)}
            disabled={loadingDatasets || datasets.length === 0}
            className="max-w-[220px] bg-transparent text-sm font-medium text-slate-700 outline-none"
          >
            {datasets.length === 0 && <option value="">No datasets available</option>}
            {datasets.map((dataset) => (
              <option key={dataset.id} value={dataset.id}>
                {dataset.filename}
              </option>
            ))}
          </select>
        </div>
      </motion.div>

      {error && (
        <div className="flex items-center gap-3 rounded-xl border border-rose-200 bg-rose-50 p-4 text-sm text-rose-700">
          <AlertTriangle size={19} />
          {error}
        </div>
      )}

      {loadingDatasets || loadingQuality ? (
        <div className="flex min-h-64 flex-col items-center justify-center gap-3 rounded-2xl border border-slate-200 bg-white">
          <RefreshCw className="animate-spin text-sky-600" size={30} />
          <p className="text-sm text-slate-500">Analyzing dataset quality...</p>
        </div>
      ) : !datasets.length ? (
        <div className="rounded-2xl border border-dashed border-slate-300 bg-white px-6 py-16 text-center">
          <Database className="mx-auto mb-4 text-slate-400" size={38} />
          <h2 className="font-semibold text-[#082F49]">No datasets found</h2>
          <p className="mt-2 text-sm text-slate-500">
            Upload a dataset from the Datasets page to begin quality analysis.
          </p>
        </div>
      ) : report ? (
        <>
          <motion.div
            initial={{ opacity: 0, y: 15 }}
            animate={{ opacity: 1, y: 0 }}
            className="rounded-2xl bg-gradient-to-br from-[#082F49] to-[#0369A1] p-6 text-white shadow-lg sm:p-8"
          >
            <div className="flex flex-col justify-between gap-6 sm:flex-row sm:items-center">
              <div>
                <p className="text-sm text-sky-200">Selected dataset</p>
                <h2 className="mt-2 break-all text-xl font-semibold">
                  {quality.filename}
                </h2>
                <p className="mt-3 text-sm text-sky-100">
                  {report.total_rows.toLocaleString()} rows · {report.total_columns} columns
                </p>
                <div className="mt-5 inline-flex items-center gap-2 rounded-full bg-white/15 px-4 py-2 text-sm">
                  <CheckCircle2 size={16} />
                  {report.quality_status}
                </div>
              </div>

              <div className="flex h-36 w-36 shrink-0 flex-col items-center justify-center self-center rounded-full border-[9px] border-sky-300/40 bg-white/10 sm:self-auto">
                <span className="text-4xl font-bold">
                  {report.overall_score.toFixed(1)}
                </span>
                <span className="mt-1 text-xs text-sky-100">Overall score / 100</span>
              </div>
            </div>
          </motion.div>

          <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
            {metrics.map((metric, index) => {
              const Icon = metric.icon;
              return (
                <motion.div
                  key={metric.label}
                  initial={{ opacity: 0, y: 15 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{ delay: index * 0.08 }}
                  className="rounded-2xl border border-slate-100 bg-white p-5 shadow-sm transition hover:-translate-y-1 hover:shadow-md"
                >
                  <div className="flex items-center justify-between">
                    <span className="text-sm font-medium text-slate-500">
                      {metric.label}
                    </span>
                    <span className="rounded-xl bg-sky-50 p-2 text-sky-600">
                      <Icon size={19} />
                    </span>
                  </div>
                  <p className={`mt-4 text-3xl font-bold ${scoreColor(metric.value ?? null)}`}>
                    {metric.value === null || metric.value === undefined
                      ? "N/A"
                      : `${metric.value.toFixed(1)}%`}
                  </p>
                  <p className="mt-2 text-xs text-slate-400">{metric.description}</p>
                  {metric.value !== null && metric.value !== undefined && (
                    <div className="mt-4 h-2 overflow-hidden rounded-full bg-slate-100">
                      <motion.div
                        initial={{ width: 0 }}
                        animate={{ width: `${Math.min(100, Math.max(0, metric.value))}%` }}
                        transition={{ duration: 0.8 }}
                        className="h-full rounded-full bg-gradient-to-r from-sky-500 to-cyan-400"
                      />
                    </div>
                  )}
                </motion.div>
              );
            })}
          </div>

          <div className="grid gap-5 lg:grid-cols-2">
            <motion.section
              initial={{ opacity: 0, y: 15 }}
              animate={{ opacity: 1, y: 0 }}
              className="rounded-2xl border border-slate-100 bg-white p-6 shadow-sm"
            >
              <div className="mb-5 flex items-center gap-3">
                <BarChart3 className="text-sky-600" size={21} />
                <h2 className="font-semibold text-[#082F49]">Dataset summary</h2>
              </div>
              <div className="grid grid-cols-2 gap-4">
                {[
                  ["Total rows", report.total_rows],
                  ["Total columns", report.total_columns],
                  ["Total cells", report.total_cells],
                  ["Missing cells", report.missing_cells],
                  ["Duplicate rows", report.duplicate_rows],
                  ["Checked values", report.checked_values],
                ].map(([label, value]) => (
                  <div key={label} className="rounded-xl bg-slate-50 p-4">
                    <p className="text-xs text-slate-500">{label}</p>
                    <p className="mt-2 text-xl font-bold text-[#082F49]">
                      {Number(value).toLocaleString()}
                    </p>
                  </div>
                ))}
              </div>
            </motion.section>

            <motion.section
              initial={{ opacity: 0, y: 15 }}
              animate={{ opacity: 1, y: 0 }}
              className="rounded-2xl border border-slate-100 bg-white p-6 shadow-sm"
            >
              <div className="mb-5 flex items-center gap-3">
                <AlertTriangle className="text-amber-500" size={21} />
                <h2 className="font-semibold text-[#082F49]">Data issues</h2>
              </div>

              <div className="mb-5 flex items-center justify-between rounded-xl bg-rose-50 p-4">
                <div>
                  <p className="text-sm font-medium text-rose-800">Invalid values</p>
                  <p className="mt-1 text-xs text-rose-600">Values failing validation rules</p>
                </div>
                <p className="text-2xl font-bold text-rose-700">
                  {report.invalid_values}
                </p>
              </div>

              <div className="mb-3 flex items-center justify-between">
                <h3 className="text-sm font-semibold text-slate-700">Invalid by column</h3>
                <span className="text-xs text-slate-400">
                  {Object.keys(report.invalid_by_column || {}).length} columns
                </span>
              </div>

              {Object.keys(report.invalid_by_column || {}).length ? (
                <div className="space-y-3">
                  {Object.entries(report.invalid_by_column).map(([column, count]) => (
                    <div key={column} className="flex items-center justify-between rounded-lg bg-slate-50 px-4 py-3">
                      <span className="break-all text-sm text-slate-700">{column}</span>
                      <span className="rounded-full bg-rose-100 px-3 py-1 text-xs font-semibold text-rose-700">
                        {count} invalid
                      </span>
                    </div>
                  ))}
                </div>
              ) : (
                <div className="rounded-xl bg-emerald-50 p-5 text-center text-sm text-emerald-700">
                  <CheckCircle2 className="mx-auto mb-2" size={22} />
                  No invalid values detected by supported validation rules.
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
              <XCircle className="text-amber-500" size={21} />
              <h2 className="font-semibold text-[#082F49]">Missing values by column</h2>
            </div>

            {Object.keys(report.missing_by_column || {}).length ? (
              <div className="space-y-3">
                {Object.entries(report.missing_by_column).map(([column, count]) => (
                  <div key={column} className="flex flex-col gap-2 sm:flex-row sm:items-center">
                    <span className="w-full break-all text-sm text-slate-600 sm:w-1/4">
                      {column}
                    </span>
                    <div className="h-2 flex-1 overflow-hidden rounded-full bg-slate-100">
                      <div
                        className="h-full rounded-full bg-amber-400"
                        style={{
                          width: `${report.total_rows ? Math.min(100, count / report.total_rows * 100) : 0}%`,
                        }}
                      />
                    </div>
                    <span className="text-xs font-semibold text-slate-600 sm:w-20 sm:text-right">
                      {count} missing
                    </span>
                  </div>
                ))}
              </div>
            ) : (
              <div className="rounded-xl bg-emerald-50 p-5 text-center text-sm text-emerald-700">
                <CheckCircle2 className="mx-auto mb-2" size={22} />
                No missing values detected.
              </div>
            )}
          </motion.section>
        </>
      ) : null}
    </div>
  );
}
