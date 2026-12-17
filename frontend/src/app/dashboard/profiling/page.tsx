"use client";

import { useCallback, useEffect, useState } from "react";
import { motion, AnimatePresence } from "framer-motion";
import {
  ScanSearch, Database, RefreshCw, AlertCircle,
  CheckCircle2, Hash, Rows3, Columns3
} from "lucide-react";

const API_URL = process.env.NEXT_PUBLIC_API_URL || "http://localhost:8000";

type Dataset = {
  id: number;
  filename: string;
};

type Column = {
  name: string;
  data_type: string;
  missing_values: number;
  missing_percentage: number;
  unique_values: number;
  sample_values: (string | number | boolean | null)[];
  numeric_statistics?: {
    minimum: number;
    maximum: number;
    mean: number;
    median: number;
  };
};

type Profile = {
  dataset_id: number;
  filename: string;
  total_rows: number;
  total_columns: number;
  columns: Column[];
};

export default function ProfilingPage() {
  const [datasets, setDatasets] = useState<Dataset[]>([]);
  const [selectedId, setSelectedId] = useState("");
  const [profile, setProfile] = useState<Profile | null>(null);
  const [loading, setLoading] = useState(false);
  const [initialLoading, setInitialLoading] = useState(true);
  const [error, setError] = useState("");

  const loadDatasets = useCallback(async () => {
    const token = localStorage.getItem("datatrust_token");
    if (!token) {
      setError("Please log in to access profiling.");
      setInitialLoading(false);
      return;
    }

    try {
      const response = await fetch(`${API_URL}/api/datasets`, {
        headers: { Authorization: `Bearer ${token}` },
      });
      const data = await response.json();
      if (!response.ok) throw new Error(data.detail || "Unable to load datasets.");
      setDatasets(data.datasets || []);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Unable to load datasets.");
    } finally {
      setInitialLoading(false);
    }
  }, []);

  useEffect(() => {
    loadDatasets();
  }, [loadDatasets]);

  const loadProfile = useCallback(async (id: string) => {
    if (!id) {
      setProfile(null);
      return;
    }

    const token = localStorage.getItem("datatrust_token");
    if (!token) {
      setError("Please log in again.");
      return;
    }

    setLoading(true);
    setError("");
    setProfile(null);

    try {
      const response = await fetch(`${API_URL}/api/datasets/${id}/profile`, {
        headers: { Authorization: `Bearer ${token}` },
      });
      const data = await response.json();
      if (!response.ok) throw new Error(data.detail || "Profiling failed.");
      setProfile(data);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Unable to generate profile.");
    } finally {
      setLoading(false);
    }
  }, []);

  const selectedDataset = datasets.find(d => String(d.id) === selectedId);

  return (
    <div className="space-y-8">
      <motion.div initial={{ opacity: 0, y: 18 }} animate={{ opacity: 1, y: 0 }}>
        <p className="text-sm font-semibold uppercase tracking-widest text-[#0284C7]">Explore your data</p>
        <h2 className="mt-2 text-3xl font-bold">Data Profiling</h2>
        <p className="mt-2 text-slate-500">Understand your columns, data types, missing values and numeric distributions.</p>
      </motion.div>

      <motion.section
        initial={{ opacity: 0, y: 18 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ delay: 0.1 }}
        className="rounded-2xl border border-sky-100 bg-white p-6 shadow-sm"
      >
        <div className="flex items-center gap-3">
          <div className="rounded-xl bg-sky-50 p-3 text-[#0284C7]"><ScanSearch size={22}/></div>
          <div>
            <h3 className="font-bold">Select a dataset</h3>
            <p className="text-sm text-slate-500">Choose an uploaded file to generate its profile.</p>
          </div>
        </div>

        <div className="mt-5 flex flex-col gap-3 sm:flex-row">
          <select
            value={selectedId}
            onChange={e => {
              setSelectedId(e.target.value);
              loadProfile(e.target.value);
            }}
            disabled={initialLoading || datasets.length === 0}
            className="min-h-12 flex-1 rounded-xl border border-sky-200 bg-white px-4 text-sm outline-none focus:border-[#0284C7] focus:ring-2 focus:ring-sky-100"
          >
            <option value="">
              {initialLoading ? "Loading datasets..." : datasets.length ? "Choose a dataset" : "No datasets available"}
            </option>
            {datasets.map(d => <option key={d.id} value={d.id}>{d.filename}</option>)}
          </select>

          <motion.button
            whileHover={{ scale: 1.03 }}
            whileTap={{ scale: 0.96 }}
            disabled={!selectedId || loading}
            onClick={() => loadProfile(selectedId)}
            className="flex items-center justify-center gap-2 rounded-xl bg-[#0284C7] px-5 py-3 text-sm font-semibold text-white hover:bg-[#0369A1] disabled:opacity-50"
          >
            <RefreshCw size={17} className={loading ? "animate-spin" : ""}/>
            Refresh profile
          </motion.button>
        </div>
      </motion.section>

      <AnimatePresence>
        {error && (
          <motion.div initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0 }} className="flex items-center gap-2 rounded-xl bg-red-50 p-4 text-sm text-red-700">
            <AlertCircle size={18}/> {error}
          </motion.div>
        )}
      </AnimatePresence>

      {loading && (
        <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} className="flex flex-col items-center rounded-2xl border border-sky-100 bg-white p-12">
          <RefreshCw size={30} className="animate-spin text-[#0284C7]"/>
          <p className="mt-4 text-sm text-slate-500">Analyzing your dataset...</p>
        </motion.div>
      )}

      <AnimatePresence mode="wait">
        {profile && !loading && (
          <motion.div key={profile.dataset_id} initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: -10 }} transition={{ duration: 0.35 }} className="space-y-6">
            <div className="flex items-center gap-2 text-sm font-semibold text-emerald-700">
              <CheckCircle2 size={18}/> Profile generated for {profile.filename}
            </div>

            <div className="grid gap-4 sm:grid-cols-3">
              {[
                { label: "Total rows", value: profile.total_rows, icon: Rows3 },
                { label: "Total columns", value: profile.total_columns, icon: Columns3 },
                { label: "Total cells", value: profile.total_rows * profile.total_columns, icon: Hash },
              ].map((item, index) => {
                const Icon = item.icon;
                return (
                  <motion.div key={item.label} initial={{ opacity: 0, y: 15 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: index * 0.08 }} className="rounded-2xl border border-sky-100 bg-white p-5 shadow-sm">
                    <div className="flex items-center justify-between">
                      <p className="text-sm text-slate-500">{item.label}</p>
                      <div className="rounded-xl bg-sky-50 p-3 text-[#0284C7]"><Icon size={20}/></div>
                    </div>
                    <p className="mt-4 text-3xl font-bold">{item.value.toLocaleString()}</p>
                  </motion.div>
                );
              })}
            </div>

            <section>
              <div className="mb-4">
                <h3 className="text-xl font-bold">Column details</h3>
                <p className="mt-1 text-sm text-slate-500">Statistics calculated from your original dataset.</p>
              </div>

              <div className="grid gap-4 xl:grid-cols-2">
                {profile.columns.map((column, index) => (
                  <motion.article
                    key={column.name}
                    initial={{ opacity: 0, y: 18 }}
                    animate={{ opacity: 1, y: 0 }}
                    transition={{ delay: Math.min(index * 0.06, 0.5) }}
                    whileHover={{ y: -3 }}
                    className="rounded-2xl border border-sky-100 bg-white p-5 shadow-sm"
                  >
                    <div className="flex items-start justify-between gap-3">
                      <div className="min-w-0">
                        <h4 className="break-words font-bold">{column.name}</h4>
                        <p className="mt-1 text-xs text-[#0284C7]">{column.data_type}</p>
                      </div>
                      <span className="shrink-0 rounded-lg bg-sky-50 px-3 py-1 text-xs font-semibold text-[#0284C7]">
                        {column.unique_values} unique
                      </span>
                    </div>

                    <div className="mt-5 grid grid-cols-2 gap-3">
                      <div className="rounded-xl bg-slate-50 p-3">
                        <p className="text-xs text-slate-500">Missing values</p>
                        <p className="mt-1 text-lg font-bold">{column.missing_values}</p>
                      </div>
                      <div className="rounded-xl bg-slate-50 p-3">
                        <p className="text-xs text-slate-500">Missing percentage</p>
                        <p className="mt-1 text-lg font-bold">{column.missing_percentage}%</p>
                      </div>
                    </div>

                    <div className="mt-4">
                      <div className="mb-2 flex justify-between text-xs text-slate-500">
                        <span>Data completeness</span>
                        <span>{100 - column.missing_percentage}%</span>
                      </div>
                      <div className="h-2 overflow-hidden rounded-full bg-slate-100">
                        <motion.div initial={{ width: 0 }} animate={{ width: `${100 - column.missing_percentage}%` }} transition={{ duration: 0.8, delay: 0.2 }} className="h-full rounded-full bg-[#0284C7]"/>
                      </div>
                    </div>

                    {column.numeric_statistics && (
                      <div className="mt-5 border-t border-slate-100 pt-4">
                        <p className="mb-3 text-xs font-bold uppercase tracking-wider text-slate-500">Numeric statistics</p>
                        <div className="grid grid-cols-2 gap-3 text-sm">
                          <p><span className="text-slate-400">Minimum:</span> <strong>{column.numeric_statistics.minimum.toLocaleString()}</strong></p>
                          <p><span className="text-slate-400">Maximum:</span> <strong>{column.numeric_statistics.maximum.toLocaleString()}</strong></p>
                          <p><span className="text-slate-400">Mean:</span> <strong>{column.numeric_statistics.mean.toLocaleString()}</strong></p>
                          <p><span className="text-slate-400">Median:</span> <strong>{column.numeric_statistics.median.toLocaleString()}</strong></p>
                        </div>
                      </div>
                    )}

                    <div className="mt-5 border-t border-slate-100 pt-4">
                      <p className="mb-2 text-xs font-bold uppercase tracking-wider text-slate-500">Sample values</p>
                      <div className="flex flex-wrap gap-2">
                        {column.sample_values.length ? column.sample_values.map((value, i) => (
                          <span key={i} className="max-w-full truncate rounded-lg bg-sky-50 px-3 py-1.5 text-xs text-[#075985]">
                            {String(value)}
                          </span>
                        )) : <span className="text-xs text-slate-400">No non-empty sample values</span>}
                      </div>
                    </div>
                  </motion.article>
                ))}
              </div>
            </section>
          </motion.div>
        )}
      </AnimatePresence>

      {!loading && !profile && !error && !initialLoading && datasets.length === 0 && (
        <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} className="rounded-2xl border border-dashed border-sky-200 bg-white p-12 text-center">
          <Database size={32} className="mx-auto text-[#0284C7]"/>
          <h3 className="mt-4 font-bold">No datasets to profile</h3>
          <p className="mt-2 text-sm text-slate-500">Upload a dataset first from the Datasets page.</p>
        </motion.div>
      )}
    </div>
  );
}
