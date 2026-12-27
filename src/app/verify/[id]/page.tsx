import Link from "next/link";
import { prisma } from "@/lib/db";

export const dynamic = "force-dynamic";

export default async function VerifyCertificatePage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;

  // Exact-match only: prefix lookups would let any short fragment verify
  // (and leak the first matching record nondeterministically).
  const report = await prisma.report.findUnique({ where: { id } }).catch(() => null);

  const workspace = report
    ? await prisma.workspace.findUnique({
        where: { id: report.workspaceId },
        select: { name: true },
      })
    : null;

  return (
    <div className="min-h-screen bg-[#0e0f17] text-white flex items-center justify-center p-6 font-sans">
      <div className="max-w-lg w-full rounded-3xl border border-white/10 bg-[#141523]/90 p-8 shadow-2xl space-y-6">
        <div className="flex items-center justify-between border-b border-white/10 pb-4">
          <span className="font-serif text-xl tracking-wide">
            Contri<span className="text-[#F2C1A3]">Track</span>
          </span>
          <span
            className={`px-3 py-1 rounded-full text-[10px] font-mono uppercase tracking-wider border ${
              report
                ? "bg-emerald-500/10 border-emerald-500/30 text-emerald-400"
                : "bg-red-500/10 border-red-500/30 text-red-400"
            }`}
          >
            {report ? "Verified Record" : "Record Not Found"}
          </span>
        </div>

        {report ? (
          <div className="space-y-4">
            <h1 className="text-2xl font-serif font-light text-white">
              Academic Telemetry Certificate
            </h1>
            <p className="text-xs text-[#857C91] leading-relaxed">
              This certificate identifier matches an active report record stored in the ContriTrack database.
            </p>
            <div className="rounded-2xl bg-[#0b0c16] border border-white/5 p-4 space-y-2 text-xs font-mono">
              <div className="flex justify-between gap-4">
                <span className="text-[#857C91]">Certificate ID</span>
                <span className="text-[#F2C1A3] truncate">{report.id}</span>
              </div>
              <div className="flex justify-between gap-4">
                <span className="text-[#857C91]">Report Type</span>
                <span className="text-white uppercase">{report.type}</span>
              </div>
              <div className="flex justify-between gap-4">
                <span className="text-[#857C91]">Workspace</span>
                <span className="text-white">{workspace?.name || "Verified Workspace"}</span>
              </div>
              <div className="flex justify-between gap-4">
                <span className="text-[#857C91]">Issued On</span>
                <span className="text-white">
                  {new Date(report.createdAt).toLocaleDateString()}
                </span>
              </div>
            </div>
          </div>
        ) : (
          <div className="space-y-3">
            <h1 className="text-xl font-serif font-light text-white">
              Certificate Could Not Be Verified
            </h1>
            <p className="text-xs text-[#857C91] leading-relaxed">
              No telemetry report matching ID <span className="font-mono text-white">{id}</span> exists in the registry.
            </p>
          </div>
        )}

        <Link
          href="/"
          className="inline-block w-full text-center py-3 rounded-2xl bg-white/5 border border-white/10 hover:border-white/20 text-xs font-semibold text-white transition"
        >
          Return to ContriTrack
        </Link>
      </div>
    </div>
  );
}
