"use client";

import { formatDate, formatDateTime } from "@/lib/date";


import { useCallback, useEffect, useState } from "react";
import { motion, AnimatePresence } from "framer-motion";
import {
  Upload, FileSpreadsheet, Database, RefreshCw,
  CheckCircle2, AlertCircle, File, Trash2, Eye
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

export default function DatasetsPage() {
  const [datasets, setDatasets] = useState<Dataset[]>([]);
  const [file, setFile] = useState<File | null>(null);
  const [loading, setLoading] = useState(false);
  const [fetching, setFetching] = useState(true);
  const [message, setMessage] = useState("");
  const [error, setError] = useState("");
  const [search, setSearch] = useState("");
  const [fileType, setFileType] = useState("all");
  const [page, setPage] = useState(1);
  const pageSize = 5;

  const filteredDatasets = datasets.filter((dataset) => {
    const matchesSearch = dataset.filename.toLowerCase().includes(search.toLowerCase());
    const matchesType = fileType === "all" || dataset.file_type.toLowerCase() === fileType;
    return matchesSearch && matchesType;
  });

  const totalPages = Math.ceil(filteredDatasets.length / pageSize);
  const paginatedDatasets = filteredDatasets.slice(
    (page - 1) * pageSize,
    page * pageSize
  );

  const loadDatasets = useCallback(async () => {
    const token = localStorage.getItem("datatrust_token");
    if (!token) {
      setError("Please log in to view your datasets.");
      setFetching(false);
      return;
    }

    try {
      const response = await fetch(`${API_URL}/api/datasets`, {
        headers: { Authorization: `Bearer ${token}` },
      });
      const data = await response.json();
      if (!response.ok) throw new Error(data.detail || "Could not load datasets.");
      setDatasets(data.datasets || []);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Something went wrong.");
    } finally {
      setFetching(false);
    }
  }, []);

  useEffect(() => {
    loadDatasets();
  }, [loadDatasets]);

  async function deleteDataset(dataset: Dataset) {
    const confirmed = window.confirm(
      `Are you sure you want to delete "${dataset.filename}"? This action cannot be undone.`
    );

    if (!confirmed) return;

    const token = localStorage.getItem("datatrust_token");
    if (!token) {
      setError("Please log in to delete a dataset.");
      return;
    }

    setError("");
    setMessage("");

    try {
      const response = await fetch(
        `${API_URL}/api/datasets/${dataset.id}`,
        {
          method: "DELETE",
          headers: { Authorization: `Bearer ${token}` },
        }
      );

      const data = await response.json();
      if (!response.ok) {
        throw new Error(data.detail || "Could not delete dataset.");
      }

      setMessage(`Successfully deleted ${dataset.filename}.`);
      await loadDatasets();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Delete failed.");
    }
  }

  async function uploadDataset() {
    if (!file) {
      setError("Please select a CSV, Excel or JSON file.");
      return;
    }

    const token = localStorage.getItem("datatrust_token");
    if (!token) {
      setError("Please log in before uploading a dataset.");
      return;
    }

    setLoading(true);
    setError("");
    setMessage("");

    try {
      const formData = new FormData();
      formData.append("file", file);

      const response = await fetch(`${API_URL}/api/analyze`, {
        method: "POST",
        headers: { Authorization: `Bearer ${token}` },
        body: formData,
      });

      const data = await response.json();
      if (!response.ok) throw new Error(data.detail || "Dataset upload failed.");

      setMessage(`Successfully uploaded and analyzed ${data.filename}.`);
      setFile(null);

      const input = document.getElementById("dataset-file") as HTMLInputElement | null;
      if (input) input.value = "";

      await loadDatasets();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Upload failed.");
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="space-y-8">
      <motion.div
        initial={{ opacity: 0, y: 18 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.5 }}
      >
        <p className="text-sm font-semibold uppercase tracking-widest text-[#0284C7]">Data management</p>
        <h2 className="mt-2 text-3xl font-bold">Your Datasets</h2>
        <p className="mt-2 text-slate-500">Upload, manage and analyze your data files in one place.</p>
      </motion.div>

      <motion.section
        initial={{ opacity: 0, y: 22 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.55, delay: 0.1 }}
        className="rounded-3xl border border-sky-100 bg-white p-6 shadow-sm sm:p-8"
      >
        <div className="flex items-center gap-3">
          <div className="rounded-xl bg-sky-50 p-3 text-[#0284C7]"><Upload size={22}/></div>
          <div>
            <h3 className="text-lg font-bold">Upload a dataset</h3>
            <p className="text-sm text-slate-500">Start your data quality analysis.</p>
          </div>
        </div>

        <motion.label
          whileHover={{ scale: 1.01, borderColor: "#0284C7" }}
          whileTap={{ scale: 0.99 }}
          htmlFor="dataset-file"
          className="mt-6 flex cursor-pointer flex-col items-center justify-center rounded-2xl border-2 border-dashed border-sky-200 bg-sky-50/60 px-5 py-10 text-center transition hover:bg-sky-50"
        >
          <motion.div
            animate={{ y: [0, -6, 0] }}
            transition={{ duration: 2, repeat: Infinity, ease: "easeInOut" }}
            className="rounded-2xl bg-white p-4 text-[#0284C7] shadow-sm"
          >
            <FileSpreadsheet size={30}/>
          </motion.div>
          <p className="mt-4 font-semibold text-[#082F49]">
            {file ? file.name : "Click to choose your dataset"}
          </p>
          <p className="mt-2 text-sm text-slate-500">Supported formats: CSV, XLSX, JSON</p>
          <input
            id="dataset-file"
            type="file"
            accept=".csv,.xlsx,.json"
            className="hidden"
            onChange={(e) => {
              setFile(e.target.files?.[0] || null);
              setError("");
              setMessage("");
            }}
          />
        </motion.label>

        <div className="mt-5 flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
          <p className="text-xs text-slate-400">Maximum file size: 20 MB</p>
          <motion.button
            whileHover={{ scale: 1.03 }}
            whileTap={{ scale: 0.97 }}
            disabled={!file || loading}
            onClick={uploadDataset}
            className="inline-flex items-center justify-center gap-2 rounded-xl bg-[#0284C7] px-6 py-3 text-sm font-semibold text-white shadow-lg shadow-sky-200 transition hover:bg-[#0369A1] disabled:cursor-not-allowed disabled:opacity-50"
          >
            {loading ? <RefreshCw size={17} className="animate-spin"/> : <Upload size={17}/>}
            {loading ? "Uploading and analyzing..." : "Upload and Analyze"}
          </motion.button>
        </div>

        <AnimatePresence mode="wait">
          {message && (
            <motion.div initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0 }} className="mt-4 flex items-center gap-2 rounded-xl bg-emerald-50 p-3 text-sm text-emerald-700">
              <CheckCircle2 size={18}/> {message}
            </motion.div>
          )}
          {error && (
            <motion.div initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0 }} className="mt-4 flex items-center gap-2 rounded-xl bg-red-50 p-3 text-sm text-red-700">
              <AlertCircle size={18}/> {error}
            </motion.div>
          )}
        </AnimatePresence>
      </motion.section>

      <section>
        <motion.div initial={{ opacity: 0, y: 15 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.2 }} className="mb-4 flex items-center justify-between">
          <div>
            <h3 className="text-xl font-bold">Uploaded files</h3>
            <p className="mt-1 text-sm text-slate-500">Your personal dataset collection.</p>
          </div>
          <motion.button whileTap={{ rotate: 180 }} onClick={() => { setFetching(true); loadDatasets(); }} className="rounded-xl border border-sky-100 bg-white p-3 text-[#0284C7] hover:bg-sky-50" aria-label="Refresh datasets">
            <RefreshCw size={18}/>
          </motion.button>
        </motion.div>

        <div className="mb-4 flex flex-col gap-3 sm:flex-row">
          <input
            type="text"
            value={search}
            onChange={(e) => { setSearch(e.target.value); setPage(1); }}
            placeholder="Search datasets by filename..."
            className="w-full rounded-xl border border-sky-100 bg-white px-4 py-3 text-sm outline-none focus:border-[#0284C7]"
          />
          <select
            value={fileType}
            onChange={(e) => { setFileType(e.target.value); setPage(1); }}
            className="rounded-xl border border-sky-100 bg-white px-4 py-3 text-sm outline-none focus:border-[#0284C7]"
          >
            <option value="all">All formats</option>
            <option value="csv">CSV</option>
            <option value="xlsx">XLSX</option>
            <option value="json">JSON</option>
          </select>
        </div>

        {fetching ? (
          <div className="flex justify-center rounded-2xl border border-sky-100 bg-white p-12">
            <RefreshCw className="animate-spin text-[#0284C7]" size={25}/>
          </div>
        ) : filteredDatasets.length === 0 ? (
          <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} className="rounded-2xl border border-dashed border-sky-200 bg-white px-5 py-12 text-center">
            <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-2xl bg-sky-50 text-[#0284C7]"><Database size={27}/></div>
            <h3 className="mt-4 font-bold">No datasets yet</h3>
            <p className="mt-2 text-sm text-slate-500">Upload your first file to see it here.</p>
          </motion.div>
        ) : (
          <div className="grid gap-4">
            <AnimatePresence>
              {paginatedDatasets.map((dataset, index) => (
                <motion.div
                  key={dataset.id}
                  initial={{ opacity: 0, y: 15 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={{ opacity: 0, x: -20 }}
                  transition={{ delay: index * 0.06 }}
                  whileHover={{ y: -2 }}
                  className="flex flex-col gap-4 rounded-2xl border border-sky-100 bg-white p-5 shadow-sm sm:flex-row sm:items-center sm:justify-between"
                >
                  <div className="flex min-w-0 items-center gap-4">
                    <div className="rounded-xl bg-sky-50 p-3 text-[#0284C7]"><File size={22}/></div>
                    <div className="min-w-0">
                      <p className="truncate font-semibold">{dataset.filename}</p>
                      <p className="mt-1 text-xs text-slate-500">{dataset.file_type.toUpperCase()} · {dataset.row_count} rows · {dataset.column_count} columns</p>
                    </div>
                  </div>
                  <div className="flex flex-wrap items-center justify-between gap-3 sm:justify-end">
                    <div className="text-xs text-slate-400 sm:text-right">
                      {formatDate(dataset.created_at)}
                    </div>
                    <a
                      href={`/dashboard/datasets/${dataset.id}`}
                      className="inline-flex items-center gap-2 rounded-xl border border-sky-200 px-3 py-2 text-sm font-semibold text-[#0284C7] transition hover:bg-sky-50"
                    >
                      <Eye size={16} />
                      View Details
                    </a>
                    <button
                      onClick={() => deleteDataset(dataset)}
                      className="inline-flex items-center gap-2 rounded-xl border border-red-100 px-3 py-2 text-sm font-semibold text-red-600 transition hover:bg-red-50"
                      title="Delete dataset"
                    >
                      <Trash2 size={16} />
                      Delete
                    </button>
                  </div>
                </motion.div>
              ))}
            </AnimatePresence>
          </div>
        )}

        {!fetching && totalPages > 1 && (
          <div className="mt-5 flex items-center justify-between rounded-xl border border-sky-100 bg-white p-4">
            <p className="text-sm text-slate-500">
              Page {page} of {totalPages} · {filteredDatasets.length} datasets
            </p>
            <div className="flex gap-2">
              <button
                onClick={() => setPage((current) => Math.max(1, current - 1))}
                disabled={page === 1}
                className="rounded-lg border border-sky-100 px-4 py-2 text-sm disabled:opacity-40"
              >
                Previous
              </button>
              <button
                onClick={() => setPage((current) => Math.min(totalPages, current + 1))}
                disabled={page === totalPages}
                className="rounded-lg bg-[#0284C7] px-4 py-2 text-sm text-white disabled:opacity-40"
              >
                Next
              </button>
            </div>
          </div>
        )}
      </section>
    </div>
  );
}
