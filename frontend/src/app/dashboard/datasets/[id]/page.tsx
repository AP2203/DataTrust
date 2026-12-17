"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { useParams } from "next/navigation";
import {
  ArrowLeft, Database, FileSpreadsheet, RefreshCw,
  CheckCircle2, AlertTriangle, XCircle
} from "lucide-react";

const API_URL = process.env.NEXT_PUBLIC_API_URL || "http://localhost:8000";

type Profile = {
  dataset_id: number;
  filename: string;
  total_rows: number;
  total_columns: number;
  columns: {
    name: string;
    data_type: string;
    missing_values: number;
    missing_percentage: number;
    unique_values: number;
    sample_values: unknown[];
    numeric_statistics?: {
      minimum: number;
      maximum: number;
      mean: number;
      median: number;
    };
  }[];
};

type Quality = {
  overall_score: number;
  quality_status: string;
  completeness_score: number;
  uniqueness_score: number;
  validity_score: number | null;
  missing_cells: number;
  duplicate_rows: number;
};

type Anomalies = {
  available: boolean;
  message?: string;
  anomaly_count: number;
  anomaly_rows: unknown[];
};

function Metric({ label, value }: { label: string; value: string | number }) {
  return (
    <div className="rounded-2xl border border-sky-100 bg-white p-5 shadow-sm">
      <p className="text-sm text-slate-500">{label}</p>
      <p className="mt-2 text-2xl font-bold text-[#082F49]">{value}</p>
    </div>
  );
}

function Score({ label, value }: { label: string; value: number | null }) {
  return (
    <div className="rounded-xl bg-sky-50 p-4">
      <div className="flex justify-between gap-3 text-sm">
        <span className="font-medium text-slate-600">{label}</span>
        <strong className="text-[#082F49]">
          {value === null ? "Not available" : `${value}%`}
        </strong>
      </div>
      {value !== null && (
        <div className="mt-3 h-2 overflow-hidden rounded-full bg-sky-100">
          <div
            className="h-full rounded-full bg-[#0284C7]"
            style={{ width: `${Math.min(100, Math.max(0, value))}%` }}
          />
        </div>
      )}
    </div>
  );
}

export default function DatasetDetailsPage() {
  const params = useParams();
  const id = params.id as string;

  const [profile, setProfile] = useState<Profile | null>(null);
  const [quality, setQuality] = useState<Quality | null>(null);
  const [anomalies, setAnomalies] = useState<Anomalies | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  useEffect(() => {
    async function loadDetails() {
      const token = localStorage.getItem("datatrust_token");

      if (!token) {
        setError("Please log in to view dataset details.");
        setLoading(false);
        return;
      }

      try {
        setLoading(true);
        setError("");

        const headers = { Authorization: `Bearer ${token}` };

        const [profileRes, qualityRes, anomalyRes] = await Promise.all([
          fetch(`${API_URL}/api/datasets/${id}/profile`, { headers }),
          fetch(`${API_URL}/api/datasets/${id}/quality`, { headers }),
          fetch(`${API_URL}/api/datasets/${id}/anomalies`, { headers }),
        ]);

        const [profileData, qualityData, anomalyData] = await Promise.all([
          profileRes.json(),
          qualityRes.json(),
          anomalyRes.json(),
        ]);

        if (!profileRes.ok) {
          throw new Error(profileData.detail || "Could not load dataset profile.");
        }
        if (!qualityRes.ok) {
          throw new Error(qualityData.detail || "Could not load quality report.");
        }
        if (!anomalyRes.ok) {
          throw new Error(anomalyData.detail || "Could not load anomaly report.");
        }

        setProfile(profileData);
        setQuality(qualityData.report);
        setAnomalies(anomalyData.result);
      } catch (err) {
        setError(err instanceof Error ? err.message : "Something went wrong.");
      } finally {
        setLoading(false);
      }
    }

    if (id) loadDetails();
  }, [id]);

  if (loading) {
    return (
      <div className="flex min-h-72 items-center justify-center">
        <RefreshCw className="animate-spin text-[#0284C7]" size={30} />
      </div>
    );
  }

  if (error || !profile || !quality || !anomalies) {
    return (
      <div className="rounded-2xl border border-red-100 bg-white p-8 text-center">
        <XCircle className="mx-auto text-red-500" size={32} />
        <p className="mt-3 font-semibold text-red-600">
          {error || "Dataset details could not be loaded."}
        </p>
        <Link href="/dashboard/datasets" className="mt-5 inline-flex items-center gap-2 text-sm font-semibold text-[#0284C7]">
          <ArrowLeft size={16} /> Back to Datasets
        </Link>
      </div>
    );
  }

  return (
    <div className="space-y-8">
      <div>
        <Link
          href="/dashboard/datasets"
          className="inline-flex items-center gap-2 text-sm font-semibold text-[#0284C7] hover:underline"
        >
          <ArrowLeft size={17} /> Back to Datasets
        </Link>

        <p className="mt-6 text-sm font-semibold uppercase tracking-widest text-[#0284C7]">
          Dataset Details
        </p>
        <h1 className="mt-2 break-words text-2xl font-bold text-[#082F49] sm:text-3xl">
          {profile.filename}
        </h1>
        <p className="mt-2 text-sm text-slate-500">
          Detailed overview, column profile, quality and anomaly analysis.
        </p>
      </div>

      <section className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <Metric label="Total Rows" value={profile.total_rows.toLocaleString()} />
        <Metric label="Total Columns" value={profile.total_columns} />
        <Metric label="Quality Score" value={`${quality.overall_score}%`} />
        <Metric label="Anomalies Found" value={anomalies.anomaly_count} />
      </section>

      <section className="rounded-3xl border border-sky-100 bg-white p-6 shadow-sm">
        <div className="flex items-center gap-3">
          <div className="rounded-xl bg-sky-50 p-3 text-[#0284C7]">
            <Database size={22} />
          </div>
          <div>
            <h2 className="text-xl font-bold text-[#082F49]">Dataset Overview</h2>
            <p className="text-sm text-slate-500">Basic information about your file.</p>
          </div>
        </div>

        <div className="mt-5 grid gap-4 sm:grid-cols-2">
          <Metric label="Dataset ID" value={profile.dataset_id} />
          <Metric label="Total Data Points" value={(profile.total_rows * profile.total_columns).toLocaleString()} />
        </div>
      </section>

      <section className="rounded-3xl border border-sky-100 bg-white p-6 shadow-sm">
        <div className="flex items-center gap-3">
          <div className="rounded-xl bg-sky-50 p-3 text-[#0284C7]">
            <FileSpreadsheet size={22} />
          </div>
          <div>
            <h2 className="text-xl font-bold text-[#082F49]">Data Profile</h2>
            <p className="text-sm text-slate-500">Column-wise statistics and sample values.</p>
          </div>
        </div>

        <div className="mt-5 space-y-4">
          {profile.columns.map((column) => (
            <div key={column.name} className="rounded-2xl border border-sky-100 p-5">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <h3 className="font-bold text-[#082F49]">{column.name}</h3>
                <span className="rounded-lg bg-sky-50 px-3 py-1 text-xs font-semibold text-[#0284C7]">
                  {column.data_type}
                </span>
              </div>

              <div className="mt-4 grid grid-cols-2 gap-3 sm:grid-cols-3">
                <Metric label="Missing Values" value={column.missing_values} />
                <Metric label="Missing %" value={`${column.missing_percentage}%`} />
                <Metric label="Unique Values" value={column.unique_values} />
              </div>

              <div className="mt-4">
                <p className="text-xs font-semibold uppercase text-slate-400">Sample Values</p>
                <p className="mt-2 break-words text-sm text-slate-600">
                  {column.sample_values.map((value) =>
                    typeof value === "object" ? JSON.stringify(value) : String(value)
                  ).join(" · ") || "No sample values"}
                </p>
              </div>

              {column.numeric_statistics && (
                <div className="mt-4 grid grid-cols-2 gap-3 text-sm sm:grid-cols-4">
                  <p><span className="text-slate-400">Min:</span> {column.numeric_statistics.minimum}</p>
                  <p><span className="text-slate-400">Max:</span> {column.numeric_statistics.maximum}</p>
                  <p><span className="text-slate-400">Mean:</span> {column.numeric_statistics.mean}</p>
                  <p><span className="text-slate-400">Median:</span> {column.numeric_statistics.median}</p>
                </div>
              )}
            </div>
          ))}
        </div>
      </section>

      <section className="rounded-3xl border border-sky-100 bg-white p-6 shadow-sm">
        <h2 className="text-xl font-bold text-[#082F49]">Data Quality Report</h2>
        <p className="mt-1 text-sm text-slate-500">Quality measurements for this dataset.</p>

        <div className="mt-5 flex flex-wrap items-center gap-3">
          <span className="text-4xl font-bold text-[#0284C7]">{quality.overall_score}%</span>
          <span className="rounded-full bg-sky-50 px-3 py-1 text-sm font-semibold text-[#0284C7]">
            {quality.quality_status}
          </span>
        </div>

        <div className="mt-6 grid gap-4 sm:grid-cols-2">
          <Score label="Completeness" value={quality.completeness_score} />
          <Score label="Uniqueness" value={quality.uniqueness_score} />
          <Score label="Validity" value={quality.validity_score} />
        </div>

        <div className="mt-5 grid gap-4 sm:grid-cols-2">
          <Metric label="Missing Cells" value={quality.missing_cells} />
          <Metric label="Duplicate Rows" value={quality.duplicate_rows} />
        </div>
      </section>

      <section className="rounded-3xl border border-sky-100 bg-white p-6 shadow-sm">
        <div className="flex items-center gap-3">
          <div className="rounded-xl bg-amber-50 p-3 text-amber-600">
            <AlertTriangle size={22} />
          </div>
          <div>
            <h2 className="text-xl font-bold text-[#082F49]">Anomaly Detection</h2>
            <p className="text-sm text-slate-500">Unusual records detected by the analysis.</p>
          </div>
        </div>

        <div className="mt-5 flex items-center gap-3">
          {anomalies.available ? (
            <CheckCircle2 className="text-emerald-600" size={22} />
          ) : (
            <AlertTriangle className="text-amber-600" size={22} />
          )}
          <p className="text-sm text-slate-600">
            {anomalies.message || (anomalies.available ? "Anomaly analysis completed." : "Anomaly analysis is unavailable.")}
          </p>
        </div>

        <div className="mt-5">
          <Metric label="Anomalies Found" value={anomalies.anomaly_count} />
        </div>

        {anomalies.anomaly_rows.length > 0 && (
          <div className="mt-5">
            <h3 className="mb-3 font-semibold text-[#082F49]">Detected Anomaly Rows</h3>
            <pre className="max-h-80 overflow-auto rounded-xl bg-slate-50 p-4 text-xs text-slate-700">
              {JSON.stringify(anomalies.anomaly_rows, null, 2)}
            </pre>
          </div>
        )}
      </section>
    </div>
  );
}
