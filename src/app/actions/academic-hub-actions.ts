"use server";

import { prisma } from "@/lib/db";
import { randomUUID } from "node:crypto";
import { getAuthenticatedUser, requireAuthenticatedUser, requireWorkspaceMember } from "@/lib/server-auth";
import { getEffectiveWorkspacePlan, PLAN_GRACE_DAYS } from "@/lib/workspace-plans";

export interface AcademicHubMetadata {
  id: string;
  slug: string;
  name: string;
  type: string;
  institution: string;
  description: string;
  icon: string;
  bannerGradient: string;
  createdAt: Date;
  memberCount: number;
  projectCount: number;
  isMember?: boolean;
}

export interface AcademicHubDetails extends AcademicHubMetadata {
  accessRestricted: boolean;
  memberRole: string | null;
  canManageMembers: boolean;
  totalCommits: number;
  totalLinesChanged: number;
  averageFairness: number | null;
  members: Array<{ id: string; hubId: string; userId: string; role: string; joinedAt: Date; fullName: string }>;
  projects: Array<{
    id: string;
    hubId: string;
    workspaceId?: string | null;
    repositoryId?: string | null;
    projectName: string;
    description?: string | null;
    linkedAt: Date;
    workspace?: {
      id: string;
      name: string;
      members?: Array<{ id: string; userId: string }>;
        tasks?: Array<{ id: string; title: string; status: string; repositoryId?: string | null }>;
    } | null;
    repository?: {
      id: string;
      name: string;
      commits?: Array<{ id: string; sha: string; message: string; authorName: string; authoredAt: Date }>;
      analytics?: Array<{ codeChangePct?: number; fairnessScore?: number }>;
    } | null;
  }>;
  auditLogs: Array<{
    id: string;
    actorUserId: string;
    eventType: string;
    targetUserId: string | null;
    workspaceId: string | null;
    details: unknown;
    createdAt: Date;
  }>;
}

// Cast prisma as dynamic accessor to ensure compatibility across all IDE language server versions
const db = prisma as unknown as {
  academicHub: {
    upsert: (args: Record<string, unknown>) => Promise<unknown>;
    findMany: (args: Record<string, unknown>) => Promise<Array<Record<string, unknown>>>;
    findUnique: (args: Record<string, unknown>) => Promise<Record<string, unknown> | null>;
  };
  academicHubMember: {
    upsert: (args: Record<string, unknown>) => Promise<unknown>;
    findUnique: (args: Record<string, unknown>) => Promise<Record<string, unknown> | null>;
    update: (args: Record<string, unknown>) => Promise<unknown>;
  };
  academicHubProject: {
    findFirst: (args: Record<string, unknown>) => Promise<Record<string, unknown> | null>;
    findMany: (args: Record<string, unknown>) => Promise<Array<Record<string, unknown>>>;
    create: (args: Record<string, unknown>) => Promise<Record<string, unknown>>;
  };
};

async function createAcademicHubAuditLog(input: {
  hubId: string;
  actorUserId: string;
  eventType: string;
  targetUserId?: string | null;
  workspaceId?: string | null;
  details?: Record<string, unknown>;
}) {
  await prisma.$executeRaw`
    INSERT INTO "AcademicHubAuditLog"
      ("id", "hubId", "actorUserId", "eventType", "targetUserId", "workspaceId", "details", "createdAt")
    VALUES
      (${randomUUID()}, ${input.hubId}, ${input.actorUserId}, ${input.eventType}, ${input.targetUserId ?? null}, ${input.workspaceId ?? null}, ${input.details ? JSON.stringify(input.details) : null}::jsonb, NOW())
  `;
}

/**
 * Fetch all 5 Academic Hubs with real database aggregated statistics
 */
export async function fetchAcademicHubsAction(_userId?: string): Promise<AcademicHubMetadata[]> {
  try {
    const hubs = await db.academicHub.findMany({
      where: { status: "ACTIVE" },
      orderBy: { createdAt: "asc" },
      include: {
        projects: {
          select: {
            workspace: {
              select: {
                plan: true,
                planPeriodEndsAt: true,
                members: { select: { userId: true } },
              },
            },
          },
        },
      }
    });

    const activeHubs = hubs.flatMap((hub: Record<string, unknown>) => {
      const projects = (hub.projects || []) as Array<{ workspace?: { plan: string; planPeriodEndsAt: Date | null; members: Array<{ userId: string }> } | null }>;
      const activeProjects = projects.filter((project) => project.workspace && getEffectiveWorkspacePlan(project.workspace.plan, project.workspace.planPeriodEndsAt) === "INSTITUTION");
      if (activeProjects.length === 0) return [];
      return [{ hub, activeProjects }];
    });

    const authenticatedUser = await getAuthenticatedUser();
    return activeHubs.map(({ hub: h, activeProjects }) => {
      const activeMemberIds = new Set(activeProjects.flatMap((project) => project.workspace?.members.map((member) => member.userId) || []));

      return {
        id: String(h.id || ""),
        slug: String(h.slug || ""),
        name: String(h.name || ""),
        type: String(h.type || ""),
        institution: String(h.institution || ""),
        description: String(h.description || ""),
        icon: String(h.icon || "GraduationCap"),
        bannerGradient: String(h.bannerGradient || ""),
        createdAt: h.createdAt instanceof Date ? h.createdAt : new Date(),
        memberCount: activeMemberIds.size,
        projectCount: activeProjects.length,
        isMember: Boolean(authenticatedUser && activeMemberIds.has(authenticatedUser.uid))
      };
    });
  } catch (error) {
    console.error("Error fetching academic hubs:", error);
    return [];
  }
}

/**
 * Fetch a single Academic Hub by slug with detailed live metrics, projects, and members
 */
export async function fetchAcademicHubBySlugAction(slug: string, userId?: string): Promise<AcademicHubDetails | null> {
  try {
    const publicHub = await prisma.academicHub.findUnique({
      where: { slug, status: "ACTIVE" },
      include: { _count: { select: { members: true, projects: true } } },
    });
    if (!publicHub) return null;

    const authUser = await getAuthenticatedUser();
    const linkedProjects = await prisma.academicHubProject.findMany({
      where: { hubId: publicHub.id, workspaceId: { not: null } },
      include: { workspace: { select: { id: true, plan: true, planPeriodEndsAt: true } } },
    });
    const linkedWorkspaceIds = linkedProjects
      .filter((project) => project.workspace && getEffectiveWorkspacePlan(project.workspace.plan, project.workspace.planPeriodEndsAt) === "INSTITUTION")
      .map((project) => project.workspaceId)
      .filter((id): id is string => Boolean(id));
    if (linkedWorkspaceIds.length === 0 && !authUser?.isAdmin) return null;
    const hubMember = authUser ? await prisma.academicHubMember.findUnique({
      where: { hubId_userId: { hubId: publicHub.id, userId: authUser.uid } },
    }) : null;
    const workspaceMemberships = authUser && linkedWorkspaceIds.length > 0
      ? await prisma.workspaceMember.findMany({
          where: { workspaceId: { in: linkedWorkspaceIds }, userId: authUser.uid },
          select: { workspaceId: true },
        })
      : [];
    const authorizedWorkspaceIds = new Set(workspaceMemberships.map((membership) => membership.workspaceId));
    const isHubOwner = Boolean(authUser && publicHub.createdByUserId === authUser.uid && authorizedWorkspaceIds.size > 0);
    const isActiveHubMember = Boolean(hubMember && (authorizedWorkspaceIds.size > 0 || authUser?.isAdmin));
    const isHubAdmin = Boolean(isActiveHubMember && hubMember?.role === "HUB_ADMIN");
    const canManageMembers = Boolean(authUser?.isAdmin || isHubOwner || isHubAdmin);
    const memberRole = isActiveHubMember && typeof hubMember?.role === "string" ? hubMember.role : (isHubOwner ? "HUB_ADMIN" : null);
    const hasWorkspaceAccess = authorizedWorkspaceIds.size > 0;
    const canViewDetails = Boolean(authUser?.isAdmin || isHubOwner || isActiveHubMember || hasWorkspaceAccess);

    if (!canViewDetails) {
      return {
        id: publicHub.id,
        slug: publicHub.slug,
        name: publicHub.name,
        type: publicHub.type,
        institution: publicHub.institution,
        description: publicHub.description,
        icon: publicHub.icon,
        bannerGradient: publicHub.bannerGradient,
        createdAt: publicHub.createdAt,
        memberCount: publicHub._count.members,
        projectCount: publicHub._count.projects,
        isMember: false,
        accessRestricted: true,
        memberRole: null,
        canManageMembers: false,
        totalCommits: 0,
        totalLinesChanged: 0,
        averageFairness: null,
        members: [],
        projects: [],
        auditLogs: [],
      };
    }

    const hub = await db.academicHub.findUnique({
      where: { slug },
      include: {
        members: true,
        projects: {
          include: {
            workspace: {
              include: {
                members: true,
                contributions: true,
                tasks: { select: { id: true, title: true, status: true, repositoryId: true } },
              }
            },
            repository: {
              include: {
                analytics: true,
                commits: { take: 10, orderBy: { authoredAt: "desc" } }
              }
            }
          }
        },
      }
    });

    if (!hub) return null;

    const projectList = (hub.projects || []) as Array<Record<string, unknown>>;
    const canViewInstitutionReports = Boolean(authUser?.isAdmin || isHubOwner || ["HUB_ADMIN", "FACULTY"].includes(memberRole || ""));
    const visibleProjectList = canViewInstitutionReports
      ? projectList.filter((project) => linkedWorkspaceIds.includes(String(project.workspaceId)))
      : projectList.filter((project) => authorizedWorkspaceIds.has(String(project.workspaceId)));
    const visibleWorkspaceIds = visibleProjectList.map((project) => String(project.workspaceId || "")).filter(Boolean);
    const linkedTasks = visibleWorkspaceIds.length > 0
      ? await prisma.task.findMany({
          where: { workspaceId: { in: visibleWorkspaceIds }, repositoryId: { not: null } },
          select: { repositoryId: true },
        })
      : [];
    const repoIds = Array.from(new Set([
      ...visibleProjectList.map((project) => String(project.repositoryId || "")).filter(Boolean),
      ...linkedTasks.map((task) => task.repositoryId).filter((id): id is string => Boolean(id)),
    ]));
    const [commitCount, commitChanges, repoAnalytics] = repoIds.length > 0
      ? await Promise.all([
          prisma.commit.count({ where: { repoId: { in: repoIds } } }),
          prisma.commit.aggregate({
            where: { repoId: { in: repoIds } },
            _sum: { additions: true, deletions: true },
          }),
          prisma.contributionAnalytics.findMany({
            where: { repoId: { in: repoIds } },
            select: { fairnessScore: true },
          }),
        ])
      : [0, { _sum: { additions: 0, deletions: 0 } }, [] as Array<{ fairnessScore: number }>];
    const totalCommits = commitCount;
    const totalLinesChanged = (commitChanges._sum.additions || 0) + (commitChanges._sum.deletions || 0);
    const validFairnessScores = repoAnalytics.map((row) => row.fairnessScore).filter((score) => score > 0);
    const averageFairness = validFairnessScores.length > 0
      ? Math.round(validFairnessScores.reduce((sum, score) => sum + score, 0) / validFairnessScores.length)
      : null;

    const memberList = (hub.members || []) as Array<{ id: string; hubId: string; userId: string; role: string; joinedAt: Date }>;
    const isMember = Boolean(isActiveHubMember || hasWorkspaceAccess);
    const visibleMembers = canViewInstitutionReports
      ? memberList
      : memberList.filter((member) => member.userId === authUser?.uid);
    const memberProfiles = visibleMembers.length > 0
      ? await prisma.userProfile.findMany({
          where: { userId: { in: visibleMembers.map((member) => member.userId) } },
          select: { userId: true, fullName: true },
        })
      : [];
    const profileNames = new Map(memberProfiles.map((profile) => [profile.userId, profile.fullName]));
    const auditLogs = canViewInstitutionReports
      ? await prisma.$queryRaw<AcademicHubDetails["auditLogs"]>`
          SELECT "id", "actorUserId", "eventType", "targetUserId", "workspaceId", "details", "createdAt"
          FROM "AcademicHubAuditLog"
          WHERE "hubId" = ${hub.id}
          ORDER BY "createdAt" DESC
          LIMIT 25
        `
      : [];

    return {
      id: String(hub.id || ""),
      slug: String(hub.slug || ""),
      name: String(hub.name || ""),
      type: String(hub.type || ""),
      institution: String(hub.institution || ""),
      description: String(hub.description || ""),
      icon: String(hub.icon || "GraduationCap"),
      bannerGradient: String(hub.bannerGradient || ""),
      createdAt: hub.createdAt instanceof Date ? hub.createdAt : new Date(),
      memberCount: memberList.length,
      projectCount: visibleProjectList.length,
      totalCommits,
      totalLinesChanged,
      averageFairness,
      isMember,
      accessRestricted: false,
      memberRole,
      canManageMembers,
      members: visibleMembers.map((member) => ({
        ...member,
        fullName: profileNames.get(member.userId) || "Institution member",
      })),
      projects: visibleProjectList as unknown as AcademicHubDetails["projects"],
      auditLogs,
    };
  } catch (error) {
    console.error(`Error fetching academic hub by slug '${slug}':`, error);
    return null;
  }
}

/**
 * Join an Academic Hub
 */
export async function joinAcademicHubAction(hubId: string) {
  try {
    const authUser = await requireAuthenticatedUser();
    const userId = authUser.uid;
    const hub = await prisma.academicHub.findUnique({ where: { id: hubId, status: "ACTIVE" } });
    if (!hub) return { success: false, error: "Verified academic hub not found." };
    const workspaceLinks = await prisma.academicHubProject.findMany({
      where: { hubId, workspaceId: { not: null } },
      include: { workspace: { select: { id: true, plan: true, planPeriodEndsAt: true } } },
    });
    const workspaceIds = workspaceLinks
      .filter((project) => project.workspace && getEffectiveWorkspacePlan(project.workspace.plan, project.workspace.planPeriodEndsAt) === "INSTITUTION")
      .map((project) => project.workspaceId)
      .filter((id): id is string => Boolean(id));
    const workspaceMembership = workspaceIds.length > 0
      ? await prisma.workspaceMember.findFirst({ where: { workspaceId: { in: workspaceIds }, userId } })
      : null;
    if (!workspaceMembership && !authUser.isAdmin) {
      return { success: false, error: "Join this hub through an approved institution workspace. Hub roles are assigned by its administrator." };
    }

    const member = await db.academicHubMember.upsert({
      where: {
        hubId_userId: {
          hubId,
          userId
        }
      },
      update: {},
      create: {
        hubId,
        userId,
        role: "STUDENT"
      }
    });

    return { success: true, member };
  } catch (error) {
    console.error("Error joining academic hub:", error);
    return { success: false, error: String(error) };
  }
}

export async function updateAcademicHubMemberRoleAction(hubId: string, targetUserId: string, role: string) {
  try {
    const authUser = await requireAuthenticatedUser();
    const hub = await prisma.academicHub.findUnique({ where: { id: hubId, status: "ACTIVE" } });
    if (!hub) return { success: false, error: "Verified academic hub not found." };
    const activeAdminMembership = await prisma.workspaceMember.findFirst({
      where: {
        userId: authUser.uid,
        workspace: {
          plan: "INSTITUTION",
          planPeriodEndsAt: { gt: new Date(Date.now() - PLAN_GRACE_DAYS * 24 * 60 * 60 * 1000) },
          academicHubProjects: { some: { hubId } },
        },
      },
      select: { id: true },
    });
    const currentMember = await prisma.academicHubMember.findUnique({
      where: { hubId_userId: { hubId, userId: authUser.uid } },
      select: { role: true },
    });
    const activeHubLink = await prisma.academicHubProject.findFirst({
      where: {
        hubId,
        workspace: { plan: "INSTITUTION", planPeriodEndsAt: { gt: new Date(Date.now() - PLAN_GRACE_DAYS * 24 * 60 * 60 * 1000) } },
      },
      select: { id: true },
    });
    const activeHubAdmin = Boolean(activeHubLink && currentMember?.role === "HUB_ADMIN");
    if (!authUser.isAdmin && !activeAdminMembership && !activeHubAdmin) {
      return { success: false, error: "Only the institution hub administrator can manage roles." };
    }
    const allowedRoles = ["STUDENT", "FACULTY", "MENTOR", "HUB_ADMIN"];
    if (!allowedRoles.includes(role)) return { success: false, error: "Invalid institution role." };
    const membership = await prisma.academicHubMember.findUnique({
      where: { hubId_userId: { hubId, userId: targetUserId } },
    });
    if (!membership) return { success: false, error: "This user is not a member of the hub." };
    const updated = await prisma.academicHubMember.update({
      where: { id: membership.id },
      data: { role },
    });
    await createAcademicHubAuditLog({ hubId, actorUserId: authUser.uid, eventType: "MEMBER_ROLE_UPDATED", targetUserId, details: { role } });
    return { success: true, member: updated };
  } catch (error) {
    console.error("Error updating academic hub member role:", error);
    return { success: false, error: "Could not update the institution role." };
  }
}

/**
 * Link a Workspace to an Academic Hub
 */
export async function linkWorkspaceToHubAction(
  hubId: string, 
  workspaceId: string, 
  projectName: string, 
  description?: string
) {
  try {
    const { authUser } = await requireWorkspaceMember(workspaceId, ["Owner", "Admin"]);
    const workspace = await prisma.workspace.findUnique({ where: { id: workspaceId } });
    if (!workspace || getEffectiveWorkspacePlan(workspace.plan, workspace.planPeriodEndsAt) !== "INSTITUTION") {
      return { success: false, error: "Only an active Institution workspace can share data with academic hubs." };
    }
    const hub = await prisma.academicHub.findUnique({ where: { id: hubId, status: "ACTIVE" } });
    if (!hub) return { success: false, error: "Verified academic hub not found." };
    const existing = await db.academicHubProject.findFirst({
      where: { hubId, workspaceId }
    });

    if (existing) {
      return { success: true, project: existing, message: "Workspace already linked to this hub." };
    }

    const project = await db.academicHubProject.create({
      data: {
        hubId,
        workspaceId,
        projectName,
        description
      }
    });

    const workspaceMembers = await prisma.workspaceMember.findMany({
      where: { workspaceId },
      select: { userId: true, role: true },
    });
    await prisma.academicHubMember.createMany({
      data: workspaceMembers.map((member) => ({
        hubId,
        userId: member.userId,
        role: member.role === "Owner" || member.role === "Admin" ? "HUB_ADMIN" : "STUDENT",
      })),
      skipDuplicates: true,
    });
    await createAcademicHubAuditLog({ hubId, actorUserId: authUser.uid, eventType: "WORKSPACE_LINKED", workspaceId, details: { projectName: projectName.trim() } });

    return { success: true, project };
  } catch (error) {
    console.error("Error linking workspace to academic hub:", error);
    return { success: false, error: String(error) };
  }
}

export async function syncAcademicHubRosterAction(hubId: string) {
  try {
    const authUser = await requireAuthenticatedUser();
    const hub = await prisma.academicHub.findUnique({ where: { id: hubId, status: "ACTIVE" } });
    if (!hub) return { success: false, error: "Verified academic hub not found." };

    const activeLinks = await prisma.academicHubProject.findMany({
      where: { hubId, workspaceId: { not: null } },
      include: { workspace: { select: { id: true, plan: true, planPeriodEndsAt: true } } },
    });
    const activeWorkspaceIds = activeLinks
      .filter((link) => link.workspace && getEffectiveWorkspacePlan(link.workspace.plan, link.workspace.planPeriodEndsAt) === "INSTITUTION")
      .map((link) => link.workspaceId)
      .filter((id): id is string => Boolean(id));
    const activeAdminMembership = activeWorkspaceIds.length > 0
      ? await prisma.workspaceMember.findFirst({
          where: { workspaceId: { in: activeWorkspaceIds }, userId: authUser.uid, role: { in: ["Owner", "Admin"] } },
          select: { id: true },
        })
      : null;
    const hubMembership = await prisma.academicHubMember.findUnique({
      where: { hubId_userId: { hubId, userId: authUser.uid } },
      select: { role: true },
    });
    const activeHubAdmin = Boolean(activeWorkspaceIds.length > 0 && hubMembership?.role === "HUB_ADMIN");
    if (!authUser.isAdmin && !activeAdminMembership && !activeHubAdmin) {
      return { success: false, error: "Only an institution administrator can sync this roster." };
    }

    const workspaceMembers = activeWorkspaceIds.length > 0
      ? await prisma.workspaceMember.findMany({ where: { workspaceId: { in: activeWorkspaceIds } }, select: { userId: true, role: true } })
      : [];
    const currentUserIds = Array.from(new Set(workspaceMembers.map((member) => member.userId)));
    const before = await prisma.academicHubMember.findMany({
      where: { hubId },
      select: { userId: true, role: true },
    });
    const beforeIds = new Set(before.map((member) => member.userId));
    await prisma.academicHubMember.createMany({
      data: workspaceMembers.map((member) => ({
        hubId,
        userId: member.userId,
        role: member.role === "Owner" || member.role === "Admin" ? "HUB_ADMIN" : "STUDENT",
      })),
      skipDuplicates: true,
    });
    const activeUserIds = new Set(currentUserIds);
    const staleStudentIds = before.filter((member) => member.role === "STUDENT" && !activeUserIds.has(member.userId)).map((member) => member.userId);
    if (staleStudentIds.length > 0) {
      await prisma.academicHubMember.deleteMany({ where: { hubId, role: "STUDENT", userId: { in: staleStudentIds } } });
    }
    const added = currentUserIds.filter((id) => !beforeIds.has(id)).length;
    await createAcademicHubAuditLog({
      hubId,
      actorUserId: authUser.uid,
      eventType: "ROSTER_SYNCED",
      details: { activeWorkspaces: activeWorkspaceIds.length, added, removed: staleStudentIds.length },
    });
    return { success: true, added, removed: staleStudentIds.length, workspaceCount: activeWorkspaceIds.length };
  } catch (error) {
    console.error("Failed to sync institution hub roster:", error);
    return { success: false, error: "Could not sync the institution roster." };
  }
}

export async function recordAcademicHubReportExportAction(hubId: string) {
  try {
    const authUser = await requireAuthenticatedUser();
    const [hub, hubMembership] = await Promise.all([
      prisma.academicHub.findUnique({ where: { id: hubId, status: "ACTIVE" }, select: { id: true } }),
      prisma.academicHubMember.findUnique({ where: { hubId_userId: { hubId, userId: authUser.uid } }, select: { role: true } }),
    ]);
    if (!hub) return { success: false, error: "Verified academic hub not found." };
    const activeAdminMembership = await prisma.workspaceMember.findFirst({
      where: {
        userId: authUser.uid,
        role: { in: ["Owner", "Admin"] },
        workspace: {
          plan: "INSTITUTION",
          planPeriodEndsAt: { gt: new Date(Date.now() - PLAN_GRACE_DAYS * 24 * 60 * 60 * 1000) },
          academicHubProjects: { some: { hubId } },
        },
      },
      select: { id: true },
    });
    const activeHubLink = await prisma.academicHubProject.findFirst({
      where: { hubId, workspace: { plan: "INSTITUTION", planPeriodEndsAt: { gt: new Date(Date.now() - PLAN_GRACE_DAYS * 24 * 60 * 60 * 1000) } } },
      select: { id: true },
    });
    const activeFaculty = Boolean(activeHubLink && ["FACULTY", "HUB_ADMIN"].includes(hubMembership?.role || ""));
    const allowed = authUser.isAdmin || Boolean(activeAdminMembership) || activeFaculty;
    if (!allowed) return { success: false, error: "Faculty report access is required." };
    await createAcademicHubAuditLog({ hubId, actorUserId: authUser.uid, eventType: "FACULTY_REPORT_EXPORTED" });
    return { success: true };
  } catch (error) {
    console.error("Failed to record faculty report export:", error);
    return { success: false, error: "Could not record the report export." };
  }
}
