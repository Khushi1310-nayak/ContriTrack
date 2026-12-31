"use client";

import { useRouter } from "next/navigation";
import { motion } from "framer-motion";
import { Check, Sparkles, ArrowRight, Award, ShieldCheck } from "lucide-react";
import { WORKSPACE_PLANS } from "@/lib/workspace-plans";

export default function Pricing() {
  const router = useRouter();

  const handleFreeSignup = () => {
    router.push("/auth?mode=signup");
  };
  const handleUpgradeRequest = (plan: "TEAM" | "INSTITUTION") => router.push(`/upgrade?plan=${plan}`);

  const plans = [
    {
      key: "FREE" as const,
      name: "Free student teams",
      badge: "Free tier",
      desc: "The essential collaboration workflow for a small student team.",
      buttonText: "Get Started for Free",
      onClick: handleFreeSignup,
      buttonClass: "bg-gradient-to-r from-[#F2C1A3] to-[#F8CCAA] text-[#12131e] btn-glow font-bold",
      accentColor: "#F2C1A3",
      isPopular: true
    },
    {
      key: "TEAM" as const,
      name: "Team",
      badge: "Request access",
      desc: "More analytics history and integrations for active project teams.",
      buttonText: `Pay $${WORKSPACE_PLANS.TEAM.priceUsdPerSemester} (₹${WORKSPACE_PLANS.TEAM.priceInrPerSemester})`,
      onClick: () => handleUpgradeRequest("TEAM"),
      buttonClass: "bg-gradient-to-r from-[#F2C1A3] to-[#F8CCAA] text-[#12131e] btn-glow font-bold",
      accentColor: "#CD9FA0",
      isPopular: false
    },
    {
      key: "INSTITUTION" as const,
      name: "Institution",
      badge: "Verified access",
      desc: "Verified workspace sharing, faculty roles, and institution reporting.",
      buttonText: `Pay $${WORKSPACE_PLANS.INSTITUTION.priceUsdPerSemester} (₹${WORKSPACE_PLANS.INSTITUTION.priceInrPerSemester.toLocaleString("en-IN")})`,
      onClick: () => handleUpgradeRequest("INSTITUTION"),
      buttonClass: "bg-gradient-to-r from-[#F2C1A3] to-[#F8CCAA] text-[#12131e] btn-glow font-bold",
      accentColor: "#CD9FA0",
      isPopular: false
    }
  ];

  const accentStyles: Record<string, { bg: string; text: string; bgLight: string }> = {
    "#F2C1A3": {
      bg: "bg-[#F2C1A3]",
      text: "text-[#F2C1A3]",
      bgLight: "bg-[#F2C1A3]/15"
    },
    "#CD9FA0": {
      bg: "bg-[#CD9FA0]",
      text: "text-[#CD9FA0]",
      bgLight: "bg-[#CD9FA0]/15"
    }
  };

  return (
    <section id="pricing" className="relative w-full max-w-7xl mx-auto px-6 py-20 md:py-32 overflow-hidden text-center select-none">
      
      {/* Background ambient sunset glowing rings */}
      <div className="absolute top-1/4 right-[15%] -z-10 h-[450px] w-[450px] rounded-full bg-[#F2C1A3] opacity-[0.03] blur-[140px] pointer-events-none" />
      <div className="absolute bottom-1/4 left-[5%] -z-10 h-[400px] w-[400px] rounded-full bg-[#CD9FA0] opacity-[0.02] blur-[120px] pointer-events-none" />

      {/* Pricing Header */}
      <div className="max-w-3xl mx-auto mb-12 md:mb-16">
        <motion.div
          initial={{ opacity: 0, y: 15 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true }}
          transition={{ duration: 0.5 }}
          className="inline-flex items-center px-3.5 py-1.5 rounded-full bg-white/[0.02] border border-white/5 text-xs font-light text-[#857C91] mb-5 cursor-default hover:bg-white/[0.04] hover:text-white transition duration-300"
        >
          Simple pricing models
        </motion.div>

        <motion.h2
          initial={{ opacity: 0, y: 20 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true }}
          transition={{ duration: 0.6, delay: 0.15 }}
          className="text-3xl md:text-5xl font-normal text-white mb-6 tracking-tight leading-tight font-serif"
        >
          Simple Pricing For Student Teams
        </motion.h2>

        <motion.p
          initial={{ opacity: 0, y: 15 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true }}
          transition={{ duration: 0.6, delay: 0.25 }}
          className="text-[#857C91] text-sm md:text-base font-light leading-relaxed max-w-xl mx-auto"
        >
          Core collaboration stays free for small teams. Paid tiers are billed once per semester via Razorpay — never auto-charged, with a 7-day grace period after expiry.
        </motion.p>
      </div>

      {/* Three workspace tiers */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-5 items-stretch max-w-6xl mx-auto">
        {plans.map((plan, idx) => {
          return (
            <motion.div
              key={idx}
              initial={{ opacity: 0, y: 35 }}
              whileInView={{ opacity: 1, y: 0 }}
              viewport={{ once: true }}
              transition={{ duration: 0.6, delay: idx * 0.15 }}
              whileHover={{ y: -8, scale: plan.isPopular ? 1.02 : 1.01 }}
              className={`relative p-8 rounded-3xl border flex flex-col justify-between backdrop-blur-md transition-all duration-500 overflow-hidden text-left group cursor-default ${
                plan.isPopular 
                  ? "border-[#F2C1A3]/30 bg-[#191a2a]/65 shadow-[0_0_50px_rgba(242,193,163,0.06)] md:scale-105 md:z-10" 
                  : "border-white/5 bg-[#141523]/45 hover:bg-[#181928]/60 shadow-xl"
              }`}
            >
              {/* Popular glow indicators */}
              {plan.isPopular && (
                <>
                  <div className="absolute -top-16 -right-16 h-36 w-36 rounded-full bg-[#F2C1A3]/10 blur-2xl pointer-events-none" />
                  <div className="absolute top-4 right-4 z-20 inline-flex items-center gap-1 px-3 py-1 rounded-full bg-[#F2C1A3]/10 border border-[#F2C1A3]/25 text-[10px] text-[#F2C1A3] font-mono uppercase tracking-widest font-semibold">
                    <Sparkles size={10} />
                    {plan.badge}
                  </div>
                </>
              )}

              {/* Decorative Corner Glow */}
              <div 
                className={`absolute -top-24 -right-24 h-48 w-48 rounded-full opacity-[0.02] group-hover:opacity-[0.08] transition-opacity duration-700 blur-[40px] pointer-events-none ${accentStyles[plan.accentColor]?.bg || "bg-white"}`}
              />

              {/* Top Details */}
              <div className="flex flex-col gap-4">
                <span className="text-[#857C91] text-xs font-mono uppercase tracking-widest block font-medium">
                  {plan.name}
                </span>

                <div className="flex flex-col gap-1 mt-2">
                  <div className="flex items-baseline gap-2.5">
                    <span className="text-4xl md:text-5xl font-serif text-white tracking-tight font-normal">
                      ${WORKSPACE_PLANS[plan.key].priceUsdPerSemester}
                    </span>
                    <span className="text-[#857C91] text-xs font-light">
                      per workspace / semester
                    </span>
                  </div>
                  {WORKSPACE_PLANS[plan.key].priceInrPerSemester > 0 && (
                    <span className="text-[#857C91] text-xs font-light flex items-center gap-2 flex-wrap">
                      {WORKSPACE_PLANS[plan.key].listPriceInrPerSemester > WORKSPACE_PLANS[plan.key].priceInrPerSemester && (
                        <s>₹{WORKSPACE_PLANS[plan.key].listPriceInrPerSemester}</s>
                      )}
                      <span className="text-[#F8CCAA] font-medium">₹{WORKSPACE_PLANS[plan.key].priceInrPerSemester} / semester</span>
                      <span>for Indian student teams</span>
                      {WORKSPACE_PLANS[plan.key].listPriceInrPerSemester > WORKSPACE_PLANS[plan.key].priceInrPerSemester && (
                        <span className="px-2 py-0.5 rounded-full bg-[#F2C1A3]/15 border border-[#F2C1A3]/30 text-[9px] font-mono uppercase tracking-widest text-[#F8CCAA]">
                          Launch offer
                        </span>
                      )}
                    </span>
                  )}
                </div>

                <p className="text-[#857C91] text-xs md:text-sm font-light leading-relaxed mt-1">
                  {plan.desc}
                </p>

                <div className="h-[1px] w-full bg-white/5 my-6" />

                {/* Features Checklist */}
                <div className="flex flex-col gap-3.5">
                  {WORKSPACE_PLANS[plan.key].pricingFeatures.map((feature, fIdx) => {
                    const styles = accentStyles[plan.accentColor] || accentStyles["#F2C1A3"];
                    return (
                      <div key={fIdx} className="flex items-start gap-3 text-xs md:text-sm">
                        <div className={`w-4 h-4 rounded-full flex items-center justify-center shrink-0 mt-0.5 ${styles.bgLight}`}>
                          <Check size={10} className={styles.text} />
                        </div>
                        <span className="text-white/80 font-light group-hover:text-white transition duration-300">
                          {feature}
                        </span>
                      </div>
                    );
                  })}
                </div>
              </div>

              {/* Bottom Actions Button */}
              <div className="mt-8">
                <button
                  onClick={plan.onClick}
                  className={`w-full py-3.5 rounded-full text-xs font-semibold tracking-wide transition duration-300 flex items-center justify-center gap-2 cursor-pointer ${plan.buttonClass}`}
                >
                  {plan.buttonText}
                  <ArrowRight size={12} className="group-hover:translate-x-0.5 transition-transform" />
                </button>
                {plan.key !== "FREE" && (
                  <p className="mt-3 text-center text-[11px] leading-relaxed text-[#857C91] font-light">
                    Only the group admin (workspace owner) purchases — one payment covers everyone in the workspace.
                  </p>
                )}
              </div>
            </motion.div>
          );
        })}
      </div>

      {/* Trust checkmarks under cards */}
      <div className="flex flex-col items-center justify-center gap-3 mt-10 text-[#857C91] text-xs font-light sm:flex-row sm:gap-6">
        <div className="flex items-center gap-1.5">
          <Award size={13} className="text-[#F2C1A3]" />
          <span>Core student plan is free</span>
        </div>
        <div className="w-1 h-1 rounded-full bg-white/10" />
        <div className="flex items-center gap-1.5">
          <ShieldCheck size={13} className="text-[#CD9FA0]" />
          <span>Secure Razorpay checkout · Instant activation</span>
        </div>
      </div>

    </section>
  );
}
