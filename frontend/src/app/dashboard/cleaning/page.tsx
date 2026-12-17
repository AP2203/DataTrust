"use client";

import { formatDate, formatDateTime } from "@/lib/date";


import { useCallback, useEffect, useState } from "react";
import { motion, AnimatePresence } from "framer-motion";
import {
  Upload, FileSpreadsheet, Sparkles, CheckCircle2,
  AlertCircle, RefreshCw, Download, ShieldCheck,
  Clock, XCircle, History, Table2
} from "lucide-react";

const API_URL = process.env.NEXT_PUBLIC_API_URL || "http://localhost:8000";

type Preview = {
  preview_id: string;
  filename: string;
  summary: Record<string, unknown>;
  preview_rows: Record<string, unknown>[];
  expires_at: string;
};

type HistoryItem = {
  id: number;
  original_filename: string;
  cleaned_filename: string;
  row_count: number;
  column_count: number;
  created_at: string;
};

export default function CleaningPage() {
  const [file, setFile] = useState<File | null>(null);
  const [preview, setPreview] = useState<Preview | null>(null);
  const [history, setHistory] = useState<HistoryItem[]>([]);
  const [loading, setLoading] = useState(false);
  const [historyLoading, setHistoryLoading] = useState(true);
  const [message, setMessage] = useState("");
  const [error, setError] = useState("");
  const [downloadName, setDownloadName] = useState("");
  const [processing, setProcessing] = useState(false);

  const token = () => localStorage.getItem("datatrust_token");

  const loadHistory = useCallback(async () => {
    const auth = token();
    if (!auth) {
      setError("Please log in to use Data Cleaning.");
      setHistoryLoading(false);
      return;
    }

    try {
      const response = await fetch(`${API_URL}/api/clean/history`, {
        headers: { Authorization: `Bearer ${auth}` },
      });
      const data = await response.json();
      if (!response.ok) throw new Error(data.detail || "Could not load history.");
      setHistory(data.history || []);
    } catch (err) {
      setError(err instanceof Error ? err.message : "History loading failed.");
    } finally {
      setHistoryLoading(false);
    }
  }, []);

  useEffect(() => {
    loadHistory();
  }, [loadHistory]);

  async function createPreview() {
    if (!file) {
      setError("Please select a dataset first.");
      return;
    }

    if (file.size > 20 * 1024 * 1024) {
      setError("File size must be less than 20 MB.");
      return;
    }

    const auth = token();
    if (!auth) {
      setError("Please log in before uploading.");
      return;
    }

    setLoading(true);
    setError("");
    setMessage("");
    setPreview(null);
    setDownloadName("");

    try {
      const form = new FormData();
      form.append("file", file);

      const response = await fetch(`${API_URL}/api/clean/preview`, {
        method: "POST",
        headers: { Authorization: `Bearer ${auth}` },
        body: form,
      });

      const data = await response.json();
      if (!response.ok) throw new Error(data.detail || "Preview generation failed.");

      setPreview(data);
      setMessage("Preview generated. Review the changes before approval.");
    } catch (err) {
      setError(err instanceof Error ? err.message : "Preview generation failed.");
    } finally {
      setLoading(false);
    }
  }

  async function approveCleaning(approved: boolean) {
    if (!preview) return;

    const auth = token();
    if (!auth) {
      setError("Please log in again.");
      return;
    }

    setProcessing(true);
    setError("");
    setMessage("");

    try {
      const form = new FormData();
      form.append("preview_id", preview.preview_id);
      form.append("approved", String(approved));

      const response = await fetch(`${API_URL}/api/clean/approve`, {
        method: "POST",
        headers: { Authorization: `Bearer ${auth}` },
        body: form,
      });

      const data = await response.json();
      if (!response.ok) throw new Error(data.detail || "Cleaning action failed.");

      if (approved) {
        setDownloadName(data.cleaned_filename);
        setMessage("Cleaning approved successfully. Your cleaned file is ready.");
        await loadHistory();
      } else {
        setMessage("Cleaning preview rejected.");
      }

      setPreview(null);
      setFile(null);
      const input = document.getElementById("clean-file") as HTMLInputElement | null;
      if (input) input.value = "";
    } catch (err) {
      setError(err instanceof Error ? err.message : "Cleaning action failed.");
    } finally {
      setProcessing(false);
    }
  }

  async function downloadFile(filename: string) {
    const auth = token();
    if (!auth) {
      setError("Please log in again.");
      return;
    }

    try {
      setError("");
      const response = await fetch(
        `${API_URL}/api/clean/download/${encodeURIComponent(filename)}`,
        { headers: { Authorization: `Bearer ${auth}` } }
      );

      if (!response.ok) {
        const data = await response.json().catch(() => ({}));
        throw new Error(data.detail || "Download failed.");
      }

      const blob = await response.blob();
      const url = URL.createObjectURL(blob);
      const link = document.createElement("a");
      link.href = url;
      link.download = filename;
      link.click();
      URL.revokeObjectURL(url);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Download failed.");
    }
  }

  const columns = preview?.preview_rows?.length
    ? Object.keys(preview.preview_rows[0])
    : [];

  return (
    <div className="space-y-8">
      <motion.header
        initial={{ opacity: 0, y: 18 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.5 }}
      >
        <p className="text-sm font-semibold uppercase tracking-widest text-[#0284C7]">
          Data preparation
        </p>
        <h1 className="mt-2 text-3xl font-bold text-[#082F49]">Data Cleaning</h1>
        <p className="mt-2 text-slate-500">
          Detect data issues, review proposed changes and approve your cleaned dataset.
        </p>
      </motion.header>

      <motion.section
        initial={{ opacity: 0, y: 18 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ delay: 0.1 }}
        className="rounded-3xl border border-sky-100 bg-white p-6 shadow-sm sm:p-8"
      >
        <div className="flex items-center gap-3">
          <div className="rounded-xl bg-sky-50 p-3 text-[#0284C7]">
            <Sparkles size={23} />
          </div>
          <div>
            <h2 className="text-lg font-bold text-[#082F49]">Create cleaning preview</h2>
            <p className="text-sm text-slate-500">
              Upload a dataset to review the proposed cleaning changes.
            </p>
          </div>
        </div>

        <label
          htmlFor="clean-file"
          className="mt-6 flex cursor-pointer flex-col items-center justify-center rounded-2xl border-2 border-dashed border-sky-200 bg-sky-50/60 px-5 py-10 text-center transition hover:border-sky-400 hover:bg-sky-50"
        >
          <div className="rounded-2xl bg-white p-4 text-[#0284C7] shadow-sm">
            <FileSpreadsheet size={30} />
          </div>
          <p className="mt-4 font-semibold text-[#082F49]">
            {file ? file.name : "Choose your dataset"}
          </p>
          <p className="mt-2 text-sm text-slate-500">CSV, XLSX or JSON · Maximum 20 MB</p>
          <input
            id="clean-file"
            type="file"
            accept=".csv,.xlsx,.json"
            className="hidden"
            onChange={(e) => {
              setFile(e.target.files?.[0] || null);
              setPreview(null);
              setDownloadName("");
              setError("");
              setMessage("");
            }}
          />
        </label>

        <div className="mt-5 flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
          <p className="text-xs text-slate-400">
            Your original dataset is kept until the preview is approved or rejected.
          </p>
          <button
            onClick={createPreview}
            disabled={!file || loading || processing}
            className="inline-flex items-center justify-center gap-2 rounded-xl bg-[#0284C7] px-6 py-3 text-sm font-semibold text-white shadow-lg shadow-sky-200 transition hover:bg-[#0369A1] disabled:cursor-not-allowed disabled:opacity-50"
          >
            {loading ? <RefreshCw size={17} className="animate-spin" /> : <Sparkles size={17} />}
            {loading ? "Generating preview..." : "Generate Preview"}
          </button>
        </div>

        <AnimatePresence>
          {message && (
            <motion.div
              initial={{ opacity: 0, y: 8 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0 }}
              className="mt-5 flex items-center gap-2 rounded-xl bg-emerald-50 p-3 text-sm text-emerald-700"
            >
              <CheckCircle2 size={18} /> {message}
            </motion.div>
          )}
          {error && (
            <motion.div
              initial={{ opacity: 0, y: 8 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0 }}
              className="mt-5 flex items-center gap-2 rounded-xl bg-red-50 p-3 text-sm text-red-700"
            >
              <AlertCircle size={18} /> {error}
            </motion.div>
          )}
        </AnimatePresence>

        {downloadName && (
          <button
            onClick={() => downloadFile(downloadName)}
            className="mt-5 inline-flex items-center gap-2 rounded-xl bg-emerald-600 px-5 py-3 text-sm font-semibold text-white transition hover:bg-emerald-700"
          >
            <Download size={17} /> Download cleaned dataset
          </button>
        )}
      </motion.section>

      <AnimatePresence>
        {preview && (
          <motion.section
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -10 }}
            className="space-y-6 rounded-3xl border border-sky-100 bg-white p-6 shadow-sm sm:p-8"
          >
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div>
                <p className="text-sm font-semibold uppercase tracking-wider text-[#0284C7]">
                  Review changes
                </p>
                <h2 className="mt-1 text-xl font-bold text-[#082F49]">
                  {preview.filename}
                </h2>
              </div>
              <span className="inline-flex items-center gap-2 rounded-full bg-amber-50 px-3 py-2 text-xs font-semibold text-amber-700">
                <Clock size={14} /> Expires in 30 minutes
              </span>
            </div>

            <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
              {Object.entries(preview.summary || {}).map(([key, value]) => (
                <div key={key} className="rounded-2xl border border-sky-100 bg-sky-50/50 p-4">
                  <p className="text-xs font-medium capitalize text-slate-500">
                    {key.replace(/_/g, " ")}
                  </p>
                  <p className="mt-2 break-words text-xl font-bold text-[#082F49]">
                    {typeof value === "object" && value !== null
                      ? JSON.stringify(value)
                      : String(value ?? "—")}
                  </p>
                </div>
              ))}
            </div>

            <div>
              <div className="mb-3 flex items-center gap-2">
                <Table2 size={19} className="text-[#0284C7]" />
                <h3 className="font-bold text-[#082F49]">Cleaned data preview</h3>
              </div>

              {preview.preview_rows?.length ? (
                <div className="overflow-x-auto rounded-2xl border border-slate-200">
                  <table className="w-full min-w-max text-left text-sm">
                    <thead className="bg-sky-50 text-[#082F49]">
                      <tr>
                        {columns.map((column) => (
                          <th key={column} className="px-4 py-3 font-semibold">
                            {column}
                          </th>
                        ))}
                      </tr>
                    </thead>
                    <tbody>
                      {preview.preview_rows.map((row, index) => (
                        <tr key={index} className="border-t border-slate-100 hover:bg-sky-50/40">
                          {columns.map((column) => (
                            <td key={column} className="max-w-xs truncate px-4 py-3 text-slate-600">
                              {row[column] == null ? "—" : String(row[column])}
                            </td>
                          ))}
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              ) : (
                <p className="rounded-xl bg-slate-50 p-4 text-sm text-slate-500">
                  No preview rows available.
                </p>
              )}
              <p className="mt-2 text-xs text-slate-400">
                Showing up to 10 rows from the cleaned dataset.
              </p>
            </div>

            <div className="flex flex-col gap-3 border-t border-slate-100 pt-5 sm:flex-row sm:justify-end">
              <button
                onClick={() => approveCleaning(false)}
                disabled={processing}
                className="inline-flex items-center justify-center gap-2 rounded-xl border border-red-200 px-5 py-3 text-sm font-semibold text-red-600 transition hover:bg-red-50 disabled:opacity-50"
              >
                <XCircle size={17} /> Reject preview
              </button>
              <button
                onClick={() => approveCleaning(true)}
                disabled={processing}
                className="inline-flex items-center justify-center gap-2 rounded-xl bg-emerald-600 px-5 py-3 text-sm font-semibold text-white transition hover:bg-emerald-700 disabled:opacity-50"
              >
                {processing
                  ? <RefreshCw size={17} className="animate-spin" />
                  : <ShieldCheck size={17} />}
                {processing ? "Processing..." : "Approve and Clean"}
              </button>
            </div>
          </motion.section>
        )}
      </AnimatePresence>

      <motion.section
        initial={{ opacity: 0, y: 18 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ delay: 0.2 }}
        className="rounded-3xl border border-sky-100 bg-white p-6 shadow-sm sm:p-8"
      >
        <div className="mb-5 flex items-center gap-3">
          <div className="rounded-xl bg-sky-50 p-3 text-[#0284C7]">
            <History size={22} />
          </div>
          <div>
            <h2 className="font-bold text-[#082F49]">Cleaning history</h2>
            <p className="text-sm text-slate-500">Your previously approved cleaning operations.</p>
          </div>
        </div>

        {historyLoading ? (
          <div className="flex items-center gap-2 py-8 text-sm text-slate-500">
            <RefreshCw size={17} className="animate-spin" /> Loading history...
          </div>
        ) : history.length ? (
          <div className="overflow-x-auto">
            <table className="w-full min-w-[600px] text-left text-sm">
              <thead className="border-b border-slate-100 text-xs uppercase text-slate-400">
                <tr>
                  <th className="px-3 py-3">Original file</th>
                  <th className="px-3 py-3">Rows</th>
                  <th className="px-3 py-3">Columns</th>
                  <th className="px-3 py-3">Date</th>
                  <th className="px-3 py-3">Download</th>
                </tr>
              </thead>
              <tbody>
                {history.map((item) => (
                  <tr key={item.id} className="border-b border-slate-50">
                    <td className="px-3 py-4 font-medium text-[#082F49]">
                      {item.original_filename}
                    </td>
                    <td className="px-3 py-4 text-slate-600">{item.row_count ?? "—"}</td>
                    <td className="px-3 py-4 text-slate-600">{item.column_count ?? "—"}</td>
                    <td className="px-3 py-4 text-slate-500">
                      {item.created_at ? formatDate(item.created_at) : "—"}
                    </td>
                    <td className="px-3 py-4">
                      <button
                        onClick={() => downloadFile(item.cleaned_filename)}
                        className="inline-flex items-center gap-1 font-semibold text-[#0284C7] hover:text-[#0369A1]"
                      >
                        <Download size={15} /> Download
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        ) : (
          <div className="rounded-2xl bg-slate-50 px-5 py-10 text-center">
            <FileSpreadsheet size={30} className="mx-auto text-slate-300" />
            <p className="mt-3 font-semibold text-slate-600">No cleaning history yet</p>
            <p className="mt-1 text-sm text-slate-400">
              Your approved cleaning operations will appear here.
            </p>
          </div>
        )}
      </motion.section>
    </div>
  );
}
