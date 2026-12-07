import Link from "next/link";
import { redirect } from "next/navigation";
import { getAuthenticatedUser } from "@/lib/server-auth";

export const dynamic = "force-dynamic";

export default async function AdminLayout({ children }: { children: React.ReactNode }) {
  const user = await getAuthenticatedUser();

  if (!user) {
    redirect("/auth?mode=login");
  }

  if (!user.isAdmin) {
    return (
      <div className="min-h-screen bg-[#12131e] text-white flex flex-col items-center justify-center px-6">
        <div className="p-8 rounded-3xl border border-white/10 bg-[#1b1c2b]/85 max-w-md w-full text-center space-y-4 shadow-2xl">
          <span className="text-[10px] font-mono text-red-400 uppercase tracking-widest">
            Access Restricted
          </span>
          <h1 className="text-xl font-serif text-white font-light">
            Administrator Privileges Required
          </h1>
          <p className="text-xs text-[#8e94a0] leading-relaxed">
            Your signed-in account does not have verified administrator access for this console.
          </p>
          <Link
            href="/dashboard"
            className="inline-block w-full py-3 rounded-2xl bg-white/5 border border-white/10 hover:border-white/20 text-white text-xs font-semibold tracking-wider transition"
          >
            Return to Dashboard
          </Link>
        </div>
      </div>
    );
  }

  return <>{children}</>;
}
