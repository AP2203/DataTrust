"use client";

import { useEffect, useState } from "react";
import { motion } from "framer-motion";
import {
  AlertTriangle, Activity, Database, RefreshCw,
  ShieldCheck, CheckCircle2, Info
} from "lucide-react";

const API_URL = process.env.NEXT_PUBLIC_API_URL || "http://localhost:8000";

type Dataset = {
  id: number;
  filename: string;
};

type AnomalyResult = {
  available: boolean;
  message?: string;
  model?: string;
  anomaly_count: number;
  anomaly_rows: number[];
};

type AnalysisData = {
  dataset_id: number;
  filename: string;
  result: AnomalyResult;
};

export default function AnomaliesPage() {
  const [datasets, setDatasets] = useState<Dataset[]>([]);
  const [selectedId, setSelectedId] = useState("");
  const [analysis, setAnalysis] = useState<AnalysisData | null>(null);
  const [loading, setLoading] = useState(true);
  const [analyzing, setAnalyzing] = useState(false);
  const [error, setError] = useState("");

  const headers = () => ({
    Authorization: `Bearer ${localStorage.getItem("datatrust_token") || ""}`,
  });

  useEffect(() => {
    async function loadDatasets() {
      try {
        const response = await fetch(`${API_URL}/api/datasets`, {
          headers: headers(),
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
        setLoading(false);
      }
    }

    loadDatasets();
  }, []);

  useEffect(() => {
    if (!selectedId) {
      setAnalysis(null);
      return;
    }

    async function loadAnalysis() {
      setAnalyzing(true);
      setError("");
      setAnalysis(null);

      try {
        const response = await fetch(
          `${API_URL}/api/datasets/${selectedId}/anomalies`,
          { headers: headers() }
        );

        if (!response.ok) {
          const data = await response.json().catch(() => ({}));
          throw new Error(data.detail || "Unable to analyze anomalies.");
        }

        setAnalysis(await response.json());
      } catch (err) {
        setError(err instanceof Error ? err.message : "Something went wrong.");
      } finally {
        setAnalyzing(false);
      }
    }

    loadAnalysis();
  }, [selectedId]);

  const result = analysis?.result;

  return (
    <div className="min-h-screen space-y-7 bg-slate-50/70 p-4 sm:p-6 lg:p-8">
      <motion.div
        initial={{ opacity: 0, y: 18 }}
        animate={{ opacity: 1, y: 0 }}
        className="flex flex-col justify-between gap-5 sm:flex-row sm:items-center"
      >
        <div>
          <p className="mb-2 text-sm font-semibold text-sky-600">INTELLIGENT DETECTION</p>
          <h1 className="text-3xl font-bold tracking-tight text-[#082F49]">
            Anomaly Detection
          </h1>
          <p className="mt-2 text-sm text-slate-500">
            Find unusual patterns and outliers in your dataset using machine learning.
          </p>
        </div>

        <div className="flex items-center gap-2 rounded-xl border border-slate-200 bg-white px-3 py-2.5 shadow-sm">
          <Database size={17} className="text-sky-600" />
          <select
            value={selectedId}
            onChange={(e) => setSelectedId(e.target.value)}
            disabled={loading || !datasets.length}
            className="max-w-[220px] bg-transparent text-sm font-medium text-slate-700 outline-none"
          >
            {!datasets.length && <option value="">No datasets available</option>}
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

      {loading || analyzing ? (
        <div className="flex min-h-64 flex-col items-center justify-center gap-3 rounded-2xl border border-slate-200 bg-white">
          <RefreshCw className="animate-spin text-sky-600" size={30} />
          <p className="text-sm text-slate-500">
            {loading ? "Loading datasets..." : "Running Isolation Forest analysis..."}
          </p>
        </div>
      ) : !datasets.length ? (
        <div className="rounded-2xl border border-dashed border-slate-300 bg-white px-6 py-16 text-center">
          <Database className="mx-auto mb-4 text-slate-400" size={38} />
          <h2 className="font-semibold text-[#082F49]">No datasets found</h2>
          <p className="mt-2 text-sm text-slate-500">
            Upload a dataset from the Datasets page to detect anomalies.
          </p>
        </div>
      ) : result ? (
        <>
          <motion.div
            initial={{ opacity: 0, y: 15 }}
            animate={{ opacity: 1, y: 0 }}
            className="rounded-2xl bg-gradient-to-br from-[#082F49] to-[#0369A1] p-6 text-white shadow-lg sm:p-8"
          >
            <p className="text-sm text-sky-200">Selected dataset</p>
            <h2 className="mt-2 break-all text-xl font-semibold">{analysis.filename}</h2>
            <div className="mt-6 flex flex-wrap items-center gap-3">
              <span className="inline-flex items-center gap-2 rounded-full bg-white/15 px-4 py-2 text-sm">
                <Activity size={16} />
                {result.model || "Isolation Forest"}
              </span>
              <span className={`inline-flex items-center gap-2 rounded-full px-4 py-2 text-sm ${
                result.available ? "bg-emerald-400/20 text-emerald-100" : "bg-amber-400/20 text-amber-100"
              }`}>
                {result.available ? <CheckCircle2 size={16} /> : <Info size={16} />}
                {result.available ? "Analysis available" : "Analysis unavailable"}
              </span>
            </div>
          </motion.div>

          {result.available ? (
            <>
              <div className="grid gap-4 sm:grid-cols-2">
                <motion.div
                  initial={{ opacity: 0, y: 15 }}
                  animate={{ opacity: 1, y: 0 }}
                  className="rounded-2xl border border-slate-100 bg-white p-6 shadow-sm"
                >
                  <div className="flex items-center justify-between">
                    <p className="text-sm font-medium text-slate-500">Detected anomalies</p>
                    <span className="rounded-xl bg-rose-50 p-2 text-rose-600">
                      <AlertTriangle size={20} />
                    </span>
                  </div>
                  <p className="mt-4 text-4xl font-bold text-rose-600">
                    {result.anomaly_count.toLocaleString()}
                  </p>
                  <p className="mt-2 text-xs text-slate-400">
                    Unusual rows identified by the model
                  </p>
                </motion.div>

                <motion.div
                  initial={{ opacity: 0, y: 15 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{ delay: 0.1 }}
                  className="rounded-2xl border border-slate-100 bg-white p-6 shadow-sm"
                >
                  <div className="flex items-center justify-between">
                    <p className="text-sm font-medium text-slate-500">Detection method</p>
                    <span className="rounded-xl bg-sky-50 p-2 text-sky-600">
                      <ShieldCheck size={20} />
                    </span>
                  </div>
                  <p className="mt-4 text-2xl font-bold text-[#082F49]">
                    Isolation Forest
                  </p>
                  <p className="mt-2 text-xs text-slate-400">
                    Machine learning based outlier detection
                  </p>
                </motion.div>
              </div>

              <motion.section
                initial={{ opacity: 0, y: 15 }}
                animate={{ opacity: 1, y: 0 }}
                className="rounded-2xl border border-slate-100 bg-white p-6 shadow-sm"
              >
                <div className="mb-5 flex items-center justify-between gap-3">
                  <div>
                    <h2 className="font-semibold text-[#082F49]">Anomaly row indexes</h2>
                    <p className="mt-1 text-xs text-slate-400">
                      Row indexes returned by the detection model
                    </p>
                  </div>
                  <span className="rounded-full bg-rose-50 px-3 py-1 text-xs font-semibold text-rose-700">
                    {result.anomaly_rows.length} rows
                  </span>
                </div>

                {result.anomaly_rows.length ? (
                  <div className="flex flex-wrap gap-2">
                    {result.anomaly_rows.map((row, index) => (
                      <motion.span
                        key={`${row}-${index}`}
                        initial={{ opacity: 0, scale: 0.8 }}
                        animate={{ opacity: 1, scale: 1 }}
                        transition={{ delay: Math.min(index * 0.025, 0.5) }}
                        className="rounded-lg border border-rose-100 bg-rose-50 px-3 py-2 text-sm font-semibold text-rose-700"
                      >
                        Row {row}
                      </motion.span>
                    ))}
                  </div>
                ) : (
                  <div className="rounded-xl bg-emerald-50 p-6 text-center text-sm text-emerald-700">
                    <CheckCircle2 className="mx-auto mb-2" size={24} />
                    No anomalies detected in this dataset.
                  </div>
                )}
              </motion.section>
            </>
          ) : (
            <div className="rounded-2xl border border-amber-200 bg-amber-50 p-6">
              <div className="flex items-center gap-3 text-amber-800">
                <Info size={22} />
                <h2 className="font-semibold">More data is required</h2>
              </div>
              <p className="mt-3 text-sm text-amber-700">
                {result.message || "This dataset does not meet the requirements for anomaly detection."}
              </p>
              <p className="mt-2 text-xs text-amber-600">
                Upload a dataset containing at least 10 rows and one numeric column.
              </p>
            </div>
          )}
        </>
      ) : null}
    </div>
  );
}
