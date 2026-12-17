import Link from "next/link";

export default function TermsPage() {
  return (
    <main className="min-h-screen bg-[#F0F9FF] px-5 py-12 text-[#082F49]">
      <article className="mx-auto max-w-4xl rounded-3xl bg-white p-6 shadow-xl sm:p-10">
        <Link href="/register" className="text-sm font-semibold text-[#0284C7] hover:underline">
          ← Back to Register
        </Link>

        <h1 className="mt-8 text-3xl font-bold sm:text-4xl">Terms and Conditions</h1>
        <p className="mt-3 text-sm text-slate-500">Last updated: December 17, 2026</p>

        <p className="mt-6 leading-7 text-slate-600">
          Welcome to DataTrust. By creating an account or using our platform,
          you agree to these Terms and Conditions. Please read them carefully.
        </p>

        <section className="mt-8 space-y-6">
          <div>
            <h2 className="text-xl font-bold">1. About DataTrust</h2>
            <p className="mt-2 leading-7 text-slate-600">
              DataTrust provides tools for dataset uploading, profiling, data
              quality analysis, anomaly detection, data drift analysis and data
              cleaning. Features may change as the platform develops.
            </p>
          </div>

          <div>
            <h2 className="text-xl font-bold">2. Account Registration</h2>
            <p className="mt-2 leading-7 text-slate-600">
              You must provide accurate registration information and keep your
              login credentials secure. You are responsible for activity
              performed through your account. Do not share your password.
            </p>
          </div>

          <div>
            <h2 className="text-xl font-bold">3. Uploaded Data</h2>
            <p className="mt-2 leading-7 text-slate-600">
              You must have the rights and permissions needed to upload and
              process your datasets. Do not upload unlawful, harmful, or
              unauthorized personal or confidential information. You remain
              responsible for your data and its use.
            </p>
          </div>

          <div>
            <h2 className="text-xl font-bold">4. Acceptable Use</h2>
            <p className="mt-2 leading-7 text-slate-600">
              You agree not to misuse the platform, attempt unauthorized access,
              interfere with its operation, upload malicious files, or use it
              for unlawful activities.
            </p>
          </div>

          <div>
            <h2 className="text-xl font-bold">5. Analysis Results</h2>
            <p className="mt-2 leading-7 text-slate-600">
              Data quality scores, anomaly alerts, drift results and cleaning
              suggestions are automated outputs. They may not be completely
              accurate or suitable for every situation. Review results before
              making important decisions or applying changes to your data.
            </p>
          </div>

          <div>
            <h2 className="text-xl font-bold">6. Availability</h2>
            <p className="mt-2 leading-7 text-slate-600">
              We aim to keep DataTrust available and reliable, but we cannot
              guarantee uninterrupted or error-free service. Features may be
              updated, suspended or discontinued.
            </p>
          </div>

          <div>
            <h2 className="text-xl font-bold">7. Account Suspension</h2>
            <p className="mt-2 leading-7 text-slate-600">
              Access may be restricted or suspended if these terms are
              violated, the platform is misused, or suspension is required
              for security or legal reasons.
            </p>
          </div>

          <div>
            <h2 className="text-xl font-bold">8. Limitation of Liability</h2>
            <p className="mt-2 leading-7 text-slate-600">
              To the extent permitted by applicable law, DataTrust is provided
              on an as-available basis. You are responsible for reviewing
              important analysis results and maintaining appropriate backups
              of your original data.
            </p>
          </div>

          <div>
            <h2 className="text-xl font-bold">9. Changes to These Terms</h2>
            <p className="mt-2 leading-7 text-slate-600">
              We may update these terms as the platform evolves. Updated terms
              will be published on this page with a revised date.
            </p>
          </div>

          <div>
            <h2 className="text-xl font-bold">10. Contact</h2>
            <p className="mt-2 leading-7 text-slate-600">
              For questions about these terms, contact the DataTrust platform
              administrator through the official project contact channel.
            </p>
          </div>
        </section>

        <div className="mt-10 border-t border-slate-200 pt-6 text-sm text-slate-500">
          © 2026 DataTrust. All rights reserved.
        </div>
      </article>
    </main>
  );
}
