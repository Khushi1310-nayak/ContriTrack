"use server";

import { prisma } from "@/lib/db";
import { Prisma } from "@prisma/client";
import { requireAdminUser, requireWorkspaceMember } from "@/lib/server-auth";
import { randomUUID } from "node:crypto";
import {
  ACADEMIC_HUB_CATEGORIES,
  getCurrentPlanPeriod,
  getEffectiveWorkspacePlan,
  isWorkspacePlan,
  WORKSPACE_PLANS,
  type WorkspacePlanName,
} from "@/lib/workspace-plans";

export async function getWorkspacePlanSummary(workspaceId: string) {
  try {
    const membership = await requireWorkspaceMember(workspaceId);
    const workspace = await prisma.workspace.findUnique({
      where: { id: workspaceId },
      include: { _count: { select: { members: true } } },
    });
    if (!workspace) return { success: false, error: "Workspace not found." };

    const period = getCurrentPlanPeriod(workspace.planPeriodStartedAt);
    const plan = getEffectiveWorkspacePlan(workspace.plan, workspace.planPeriodEndsAt);
    const [aiGenerationsUsed, pendingRequest] = await Promise.all([
      prisma.workspaceAIUsage.count({
        where: {
          workspaceId,
          status: "SUCCESS",
          createdAt: { gte: period.startsAt, lt: period.endsAt },
        },
      }),
      prisma.workspacePlanRequest.findFirst({
        where: { workspaceId, status: "PENDING" },
        select: { id: true, requestedPlan: true, requestedAt: true },
      }),
    ]);

    return {
      success: true,
      currentUserRole: membership.role,
      plan,
      planName: WORKSPACE_PLANS[plan].label,
      memberCount: workspace._count.members,
      memberLimit: WORKSPACE_PLANS[plan].memberLimit,
      aiGenerationsUsed,
      aiGenerationsLimit: WORKSPACE_PLANS[plan].aiGenerationsPerSemester,
      periodEndsAt: period.endsAt.toISOString(),
      planPeriodEndsAt: workspace.planPeriodEndsAt?.toISOString() || null,
      pendingRequest,
    };
  } catch (error) {
    console.error("Failed to get workspace plan summary:", error);
    return { success: false, error: "Could not load workspace plan details." };
  }
}

export async function requestWorkspacePlanUpgrade(input: {
  workspaceId: string;
  requestedPlan: string;
  institutionName?: string;
  institutionWebsite?: string;
}) {
  try {
    const { authUser, role } = await requireWorkspaceMember(input.workspaceId);
    if (role !== "Owner") {
      return { success: false, error: "Only the workspace owner can request a plan change." };
    }
    if (input.requestedPlan !== "TEAM" && input.requestedPlan !== "INSTITUTION") {
      return { success: false, error: "Choose a valid upgrade plan." };
    }

    const workspace = await prisma.workspace.findUnique({
      where: { id: input.workspaceId },
      include: { _count: { select: { members: true } } },
    });
    if (!workspace) return { success: false, error: "Workspace not found." };

    const currentPlan = getEffectiveWorkspacePlan(workspace.plan, workspace.planPeriodEndsAt);
    if (currentPlan === input.requestedPlan) {
      return { success: false, error: "This workspace already has that plan." };
    }

    const requestedPlan = input.requestedPlan as WorkspacePlanName;
    if (workspace._count.members < WORKSPACE_PLANS[requestedPlan].minimumMemberCount) {
      return {
        success: false,
        error: `${WORKSPACE_PLANS[requestedPlan].label} plans require at least ${WORKSPACE_PLANS[requestedPlan].minimumMemberCount} workspace members.`,
      };
    }
    if (workspace._count.members > WORKSPACE_PLANS[requestedPlan].memberLimit) {
      return {
        success: false,
        error: `This plan supports up to ${WORKSPACE_PLANS[requestedPlan].memberLimit} members. Remove members before requesting it.`,
      };
    }

    const existingRequest = await prisma.workspacePlanRequest.findFirst({
      where: { workspaceId: workspace.id, status: "PENDING" },
      select: { id: true },
    });
    if (existingRequest) {
      return { success: false, error: "This workspace already has a pending plan request." };
    }

    let institutionName: string | null = null;
    let institutionWebsite: string | null = null;
    if (requestedPlan === "INSTITUTION") {
      institutionName = input.institutionName?.trim() || "";
      institutionWebsite = input.institutionWebsite?.trim() || "";
      if (!institutionName || !institutionWebsite) {
        return { success: false, error: "Institution name and official website are required for verification." };
      }
      try {
        const website = new URL(institutionWebsite);
        if (website.protocol !== "https:") throw new Error("HTTPS required");
      } catch {
        return { success: false, error: "Enter a valid HTTPS institution website." };
      }
    }

    const submitted = await prisma.$transaction(async (transaction) => {
      const pending = await transaction.workspacePlanRequest.findFirst({
        where: { workspaceId: workspace.id, status: "PENDING" },
        select: { id: true },
      });
      if (pending) return false;
      await transaction.workspacePlanRequest.create({
        data: {
          workspaceId: workspace.id,
          requestedBy: authUser.uid,
          requestedPlan,
          institutionName,
          institutionWebsite,
        },
      });
      return true;
    }, { isolationLevel: Prisma.TransactionIsolationLevel.Serializable });
    if (!submitted) return { success: false, error: "This workspace already has a pending plan request." };

    return { success: true, message: "Your request is pending administrator review." };
  } catch (error) {
    console.error("Failed to request workspace plan:", error);
    return { success: false, error: "Could not submit the plan request." };
  }
}

export async function getPendingWorkspacePlanRequests() {
  try {
    await requireAdminUser();
    const requests = await prisma.workspacePlanRequest.findMany({
      where: { status: "PENDING" },
      include: {
        workspace: {
          include: { _count: { select: { members: true } } },
        },
      },
      orderBy: { requestedAt: "asc" },
    });
    return { success: true, requests };
  } catch (error) {
    console.error("Failed to fetch plan requests:", error);
    return { success: false, error: "Administrator access is required." };
  }
}

export async function reviewWorkspacePlanRequest(requestId: string, decision: "APPROVE" | "REJECT", reviewNote?: string) {
  try {
    const admin = await requireAdminUser();
    const request = await prisma.workspacePlanRequest.findUnique({
      where: { id: requestId },
      include: {
        workspace: { include: { _count: { select: { members: true } } } },
      },
    });
    if (!request || request.status !== "PENDING") {
      return { success: false, error: "This request is no longer pending." };
    }
    if (!isWorkspacePlan(request.requestedPlan) || request.requestedPlan === "FREE") {
      return { success: false, error: "This request contains an invalid plan." };
    }

    if (decision === "APPROVE" && (
      request.workspace._count.members < WORKSPACE_PLANS[request.requestedPlan].minimumMemberCount
      || request.workspace._count.members > WORKSPACE_PLANS[request.requestedPlan].memberLimit
    )) {
      return { success: false, error: "The workspace membership is outside this plan's member range." };
    }

    const reviewedAt = new Date();
    const period = getCurrentPlanPeriod(reviewedAt, reviewedAt);
    await prisma.$transaction(async (transaction) => {
      const claimedRequest = await transaction.workspacePlanRequest.updateMany({
        where: { id: request.id, status: "PENDING" },
        data: {
          status: decision === "APPROVE" ? "APPROVED" : "REJECTED",
          reviewNote: reviewNote?.trim() || null,
          reviewedBy: admin.uid,
          reviewedAt,
        },
      });
      if (claimedRequest.count !== 1) throw new Error("This request was already reviewed by another administrator.");

      if (decision === "APPROVE") {
        await transaction.workspace.update({
          where: { id: request.workspaceId },
          data: {
            plan: request.requestedPlan,
            planPeriodStartedAt: period.startsAt,
            planPeriodEndsAt: period.endsAt,
          },
        });

        if (request.requestedPlan === "INSTITUTION" && request.institutionName && request.institutionWebsite) {
          const workspaceMembers = await transaction.workspaceMember.findMany({
            where: { workspaceId: request.workspaceId },
            select: { userId: true, role: true },
          });

          for (const category of ACADEMIC_HUB_CATEGORIES) {
            let hub = await transaction.academicHub.findFirst({
              where: { institution: request.institutionName, type: category.type, status: "ACTIVE" },
            });

            if (!hub) {
              const institutionSlug = request.institutionName
                .toLowerCase()
                .normalize("NFKD")
                .replace(/[\u0300-\u036f]/g, "")
                .replace(/[^a-z0-9]+/g, "-")
                .replace(/^-|-$/g, "")
                .slice(0, 60) || "institution";
              hub = await transaction.academicHub.create({
                data: {
                  slug: `${institutionSlug}-${category.type}-${randomUUID().slice(0, 8)}`,
                  name: category.name,
                  type: category.type,
                  institution: request.institutionName,
                  institutionWebsite: request.institutionWebsite,
                  description: category.description,
                  icon: category.icon,
                  bannerGradient: category.bannerGradient,
                  status: "ACTIVE",
                  createdByUserId: request.requestedBy,
                  verifiedByUserId: admin.uid,
                  verifiedAt: reviewedAt,
                },
              });
            }

            const existingProject = await transaction.academicHubProject.findFirst({
              where: { hubId: hub.id, workspaceId: request.workspaceId },
              select: { id: true },
            });
            if (!existingProject) {
              await transaction.academicHubProject.create({
                data: {
                  hubId: hub.id,
                  workspaceId: request.workspaceId,
                  projectName: request.workspace.name,
                  description: `Workspace shared with the verified ${request.institutionName} institution hub.`,
                },
              });
            }

            await transaction.academicHubMember.createMany({
              data: workspaceMembers.map((member) => ({
                hubId: hub!.id,
                userId: member.userId,
          role: member.role === "Owner" || member.role === "Admin" ? "HUB_ADMIN" : "STUDENT",
              })),
              skipDuplicates: true,
            });
            await transaction.$executeRaw`
              INSERT INTO "AcademicHubAuditLog"
                ("id", "hubId", "actorUserId", "eventType", "workspaceId", "details", "createdAt")
              VALUES
                (${randomUUID()}, ${hub.id}, ${admin.uid}, 'INSTITUTION_WORKSPACE_APPROVED', ${request.workspaceId}, ${JSON.stringify({ requestId: request.id, category: category.type })}::jsonb, ${reviewedAt})
            `;
          }
        }

      }
    });

    return { success: true };
  } catch (error) {
    console.error("Failed to review workspace plan request:", error);
    return { success: false, error: "Could not review this plan request." };
  }
}
