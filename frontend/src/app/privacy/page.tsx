import Link from "next/link";

const sections = [
  {
    title: "1. Information We Collect",
    text: "DataTrust collects your email address and account information when you register. We also store account creation details, uploaded dataset information, and records of supported operations such as cleaning and drift analysis."
  },
  {
    title: "2. How We Use Your Information",
    text: "We use account information to authenticate users, provide access to the platform, manage datasets, perform data quality analysis, detect anomalies, compare data drift, and provide data cleaning features."
  },
  {
    title: "3. Uploaded Dataset Privacy",
    text: "Users may upload CSV, XLSX, and JSON files up to 20 MB. Uploaded datasets are processed to provide the requested platform features. You must have permission to upload the data and should avoid uploading sensitive personal or confidential information unless you are authorized to do so."
  },
  {
    title: "4. Data Storage",
    text: "In the current local configuration, account and application records are stored in an SQLite database, while uploaded files are stored in the backend uploads directory. Storage arrangements may change when the platform is deployed or updated. This policy will be revised when production storage providers are introduced."
  },
  {
    title: "5. Passwords and Security",
    text: "Passwords are stored as password hashes rather than plain-text passwords. DataTrust uses authentication tokens to control access to protected features. We take reasonable steps to protect application data, but no storage or transmission method can be guaranteed completely secure."
  },
  {
    title: "6. Data Retention and Deletion",
    text: "Dataset records and their associated original files can be deleted through the dataset deletion feature. Some operational records, temporary files, or backups may have different retention behavior. The current application does not provide a self-service account deletion feature. Contact the platform administrator to request assistance with account deletion."
  },
  {
    title: "7. Sharing of Information",
    text: "DataTrust processes information to operate its features. We do not claim that information is never shared with infrastructure or service providers. If external hosting, database, or file storage providers are introduced, their role and applicable data handling practices must be reflected in this policy."
  },
  {
    title: "8. Your Responsibilities and Rights",
    text: "You are responsible for the datasets you upload and for keeping your account credentials secure. You may request access, correction, or deletion assistance for your account information through the platform administrator, subject to applicable requirements."
  },
  {
    title: "9. Children's Privacy",
    text: "DataTrust is not intended to knowingly collect personal information from children without appropriate authorization. Contact the platform administrator if you believe a child has provided personal information."
  },
  {
    title: "10. Changes to This Policy",
    text: "This Privacy Policy may be updated when platform features, storage arrangements, or applicable requirements change. The latest version and revision date will be published on this page."
  },
  {
    title: "11. Contact",
    text: "For privacy questions, data-related requests, or account deletion assistance, contact the DataTrust platform administrator through the official project contact channel."
  }
]

export default function PrivacyPage() {
  return (
    <main className="min-h-screen bg-[#F0F9FF] px-5 py-12 text-[#082F49]">
      <article className="mx-auto max-w-4xl rounded-3xl bg-white p-6 shadow-xl sm:p-10">
        <Link href="/register" className="text-sm font-semibold text-[#0284C7] hover:underline">
          ← Back to Register
        </Link>

        <h1 className="mt-8 text-3xl font-bold sm:text-4xl">Privacy Policy</h1>
        <p className="mt-3 text-sm text-slate-500">Last updated: December 17, 2026</p>

        <p className="mt-6 leading-7 text-slate-600">
          DataTrust respects your privacy. This policy explains what information
          the platform handles, how it is used, and the choices available to you
          when using our data quality platform.
        </p>

        <section className="mt-8 space-y-6">
          {sections.map((section) => (
            <div key={section.title}>
              <h2 className="text-xl font-bold">{section.title}</h2>
              <p className="mt-2 leading-7 text-slate-600">{section.text}</p>
            </div>
          ))}
        </section>

        <div className="mt-10 border-t border-slate-200 pt-6 text-sm text-slate-500">
          © 2026 DataTrust. All rights reserved.
        </div>
      </article>
    </main>
  );
}
