"use server";

import { prisma } from "@/lib/db";
import { getUserRepositories, syncRepositoryTelemetry } from "@/lib/github-service";
import { recalculateContributionAnalytics } from "@/lib/analytics-engine";
import { requireAuthenticatedUser, resolveCandidateUserIds } from "@/lib/server-auth";

async function getDbUserId(userId: string): Promise<string> {
  const uuidRegex = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
  if (uuidRegex.test(userId)) {
    return userId;
  }

  const profile = await prisma.userProfile.findUnique({
    where: { userId },
    select: { email: true }
  });

  if (profile) {
    const user = await prisma.user.findUnique({
      where: { email: profile.email },
      select: { id: true }
    });
    if (user) return user.id;
  }

  const directUser = await prisma.user.findUnique({
    where: { id: userId },
    select: { id: true }
  });
  if (directUser) return directUser.id;

  return userId;
}

/**
 * Checks if the user profile has linked a GitHub OAuth profile.
 */
export async function checkGitHubConnection(_userId?: string) {
  try {
    const authUser = await requireAuthenticatedUser();
    const dbUserId = await getDbUserId(authUser.uid);
    const account = await prisma.gitHubAccount.findUnique({
      where: { userId: dbUserId },
      select: {
        username: true,
        avatarUrl: true,
        createdAt: true,
      }
    });
    return { connected: !!account, account };
  } catch (error: unknown) {
    const errMsg = error instanceof Error ? error.message : "Database connection error";
    console.error("Failed to check GitHub integration connection:", error);
    return { connected: false, error: errMsg };
  }
}

/**
 * Fetches all available repositories from GitHub using the user's decrypted OAuth token.
 */
export async function fetchAvailableRepositories(_userId?: string) {
  try {
    const authUser = await requireAuthenticatedUser();
    const dbUserId = await getDbUserId(authUser.uid);
    const repos = await getUserRepositories(dbUserId);
    return { success: true, repositories: repos };
  } catch (error: unknown) {
    const errMsg = error instanceof Error ? error.message : "Failed to load repositories";
    console.error("Failed to fetch user repositories from GitHub OAuth client:", error);
    return { success: false, error: errMsg };
  }
}

/**
 * Adds selected repository details to our local workspace database and triggers initial sync.
 */
export async function linkRepository(_userId: string, repoData: {
  githubId: string;
  owner: string;
  name: string;
  description?: string;
  url: string;
  visibility: string;
  language?: string;
  stars?: number;
  forks?: number;
  openIssues?: number;
}) {
  try {
    const authUser = await requireAuthenticatedUser();
    const dbUserId = await getDbUserId(authUser.uid);
    // Check if repository has already been linked in the database
    let repo = await prisma.gitHubRepository.findUnique({
      where: { githubId: repoData.githubId },
    });

    if (!repo) {
      repo = await prisma.gitHubRepository.create({
        data: {
          githubId: repoData.githubId,
          owner: repoData.owner,
          name: repoData.name,
          description: repoData.description || "",
          url: repoData.url,
          visibility: repoData.visibility,
          language: repoData.language || "TypeScript",
          stars: repoData.stars || 0,
          forks: repoData.forks || 0,
          openIssues: repoData.openIssues || 0,
        }
      });
    }

    // Connect authorized user as repository member
    const account = await prisma.gitHubAccount.findUnique({
      where: { userId: dbUserId },
    });

    if (account) {
      await prisma.repositoryMember.upsert({
        where: {
          repoId_gitUsername: {
            repoId: repo.id,
            gitUsername: account.username,
          }
        },
        update: {
          userId: dbUserId,
          role: "lead", // Setting linking user as lead contributor by default
        },
        create: {
          repoId: repo.id,
          gitUsername: account.username,
          gitAvatarUrl: account.avatarUrl || "https://avatars.githubusercontent.com/u/583231?v=4",
          userId: dbUserId,
          role: "lead",
        }
      });
    }

    // Execute background synchronizations for immediate render
    try {
      await syncRepositoryTelemetry(repo.id, dbUserId);
      await recalculateContributionAnalytics(repo.id);
    } catch (syncErr) {
      console.warn("Initial sync failed, fallback mock logs generated:", syncErr);
    }

    return { success: true, repository: repo };
  } catch (error: unknown) {
    const errMsg = error instanceof Error ? error.message : "Failed to link repository";
    console.error("Failed to bridge and link repository:", error);
    return { success: false, error: errMsg };
  }
}

/**
 * Triggers complete telemetry synchronization cycle.
 */
export async function triggerRepositorySync(repoId: string, _userId?: string) {
  try {
    const authUser = await requireAuthenticatedUser();
    const candidateIds = await resolveCandidateUserIds(authUser);
    const member = await prisma.repositoryMember.findFirst({
      where: { repoId, userId: { in: candidateIds } }
    });
    if (!member) {
      return { success: false, error: "Forbidden: You are not a member of this repository." };
    }
    const dbUserId = await getDbUserId(authUser.uid);
    await syncRepositoryTelemetry(repoId, dbUserId);
    await recalculateContributionAnalytics(repoId);
    return { success: true };
  } catch (error: unknown) {
    const errMsg = error instanceof Error ? error.message : "Sync execution failed";
    console.error("Manual repository telemetry sync trigger failed:", error);
    return { success: false, error: errMsg };
  }
}

/**
 * Loads all connected repositories mapped to the user's workspace profile.
 */
export async function fetchLinkedRepositories(_userId?: string) {
  try {
    const authUser = await requireAuthenticatedUser();
    const dbUserId = await getDbUserId(authUser.uid);
    const memberRepos = await prisma.repositoryMember.findMany({
      where: { userId: dbUserId },
      select: { repoId: true }
    });

    const repoIds = memberRepos.map(mr => mr.repoId);

    const repositories = await prisma.gitHubRepository.findMany({
      where: {
        id: { in: repoIds }
      },
      include: {
        members: true,
        analytics: true,
        syncLogs: {
          orderBy: { syncedAt: "desc" },
          take: 1
        }
      }
    });

    const formatted = repositories.map(repo => {
      const lastSyncLog = repo.syncLogs[0] || null;
      return {
        id: repo.id,
        githubId: repo.githubId,
        owner: repo.owner,
        name: repo.name,
        description: repo.description,
        url: repo.url,
        visibility: repo.visibility,
        language: repo.language,
        stars: repo.stars,
        forks: repo.forks,
        openIssues: repo.openIssues,
        branchesCount: repo.branchesCount,
        lastCommitAt: repo.lastCommitAt ? repo.lastCommitAt.toISOString() : null,
        lastSyncedAt: repo.lastSyncedAt ? repo.lastSyncedAt.toISOString() : null,
        webhookActive: repo.webhookActive,
        collaboratorCount: repo.members.length,
        members: repo.members.map(m => ({
          username: m.gitUsername,
          avatar: m.gitAvatarUrl,
          role: m.role
        })),
        analytics: repo.analytics.map(a => ({
          username: a.gitUsername,
          commitShare: Math.round(a.commitSharePct),
          codeChangeShare: Math.round(a.codeChangePct),
          fairness: Math.round(a.fairnessScore),
          burnout: Math.round(a.burnoutIndex),
          activeDays: a.activeDays
        })),
        lastSyncStatus: lastSyncLog ? lastSyncLog.status : "idle",
        lastSyncMessage: lastSyncLog ? lastSyncLog.message : "Sync pending initialize.",
        rateLimit: lastSyncLog?.rateLimit ?? 4950
      };
    });

    return { success: true, repositories: formatted };
  } catch (error: unknown) {
    const errMsg = error instanceof Error ? error.message : "Failed to load linked repositories";
    console.error("Failed to load linked repositories:", error);
    return { success: false, error: errMsg };
  }
}

/**
 * Disconnects the user's GitHub integration.
 */
export async function disconnectGitHubAccount(_userId?: string) {
  try {
    const authUser = await requireAuthenticatedUser();
    const candidateIds = await resolveCandidateUserIds(authUser);
    const dbUserId = await getDbUserId(authUser.uid);
    const allIds = Array.from(new Set([...candidateIds, dbUserId]));

    const memberRepos = await prisma.repositoryMember.findMany({
      where: { userId: { in: allIds } },
      select: { repoId: true }
    });

    const repoIds = Array.from(new Set(memberRepos.map(mr => mr.repoId)));

    // Remove only the caller's membership rows; delete a repository only if no other members remain
    await prisma.repositoryMember.deleteMany({
      where: { userId: { in: allIds } }
    });

    for (const rId of repoIds) {
      const remainingCount = await prisma.repositoryMember.count({ where: { repoId: rId } });
      if (remainingCount === 0) {
        await prisma.gitHubRepository.delete({ where: { id: rId } }).catch(() => {});
      }
    }

    await prisma.gitHubAccount.deleteMany({
      where: { userId: { in: allIds } }
    });

    return { success: true };
  } catch (error: unknown) {
    const errMsg = error instanceof Error ? error.message : "Failed to disconnect account";
    console.error("Failed to disconnect GitHub account:", error);
    return { success: false, error: errMsg };
  }
}

/**
 * Loads all detailed telemetry logs (commits, pull requests, issues) for rendering in dashboards.
 */
export async function fetchRepositoryAnalyticsDetails(repoId: string) {
  try {
    const authUser = await requireAuthenticatedUser();
    const candidateIds = await resolveCandidateUserIds(authUser);
    const membership = await prisma.repositoryMember.findFirst({
      where: { repoId, userId: { in: candidateIds } }
    });
    if (!membership) {
      return { success: false, error: "Forbidden: You do not have access to this repository." };
    }
    const repo = await prisma.gitHubRepository.findUnique({
      where: { id: repoId },
      select: { cicdPassRate: true } as unknown as Record<string, boolean>
    });

    const commits = await prisma.commit.findMany({
      where: { repoId },
      orderBy: { authoredAt: "desc" },
      take: 20
    });

    const prs = await prisma.pullRequest.findMany({
      where: { repoId },
      orderBy: { createdAt: "desc" },
      take: 15
    });

    const issues = await prisma.issue.findMany({
      where: { repoId },
      orderBy: { createdAt: "desc" },
      take: 15
    });

    const analytics = await prisma.contributionAnalytics.findMany({
      where: { repoId }
    });

    return {
      success: true,
      cicdPassRate: (repo as unknown as Record<string, number>)?.cicdPassRate || 0,
      commits: commits.map(c => ({
        sha: c.sha.substring(0, 7),
        message: c.message,
        author: c.authorName,
        additions: c.additions,
        deletions: c.deletions,
        time: c.authoredAt.toISOString()
      })),
      prs: prs.map(pr => ({
        number: pr.number,
        title: pr.title,
        state: pr.state,
        author: pr.authorName,
        createdAt: pr.createdAt.toISOString()
      })),
      issues: issues.map(iss => ({
        number: iss.number,
        title: iss.title,
        state: iss.state,
        author: iss.authorName,
        createdAt: iss.createdAt.toISOString()
      })),
      analytics: analytics.map(a => {
        const item = a as unknown as Record<string, number | string>;
        return {
          username: a.gitUsername,
          commitShare: Math.round(a.commitSharePct),
          codeChangeShare: Math.round(a.codeChangePct),
          fairness: Math.round(a.fairnessScore),
          burnout: Math.round(a.burnoutIndex),
          activeDays: a.activeDays,
          prMergeTimeAvg: (item.prMergeTimeAvg as number) || 0,
          reviewQualityScore: (item.reviewQualityScore as number) || 0
        };
      })
    };
  } catch (error: unknown) {
    const errMsg = error instanceof Error ? error.message : "Database telemetry fetch failed";
    console.error("Failed to load repository telemetry metrics logs:", error);
    return { success: false, error: errMsg };
  }
}

/**
 * Fully deletes/unlinks a repository and all of its nested telemetry models cascade-deleted from the database.
 */
export async function deleteRepository(repoId: string) {
  try {
    const authUser = await requireAuthenticatedUser();
    const candidateIds = await resolveCandidateUserIds(authUser);

    const repo = await prisma.gitHubRepository.findUnique({
      where: { id: repoId }
    });

    if (!repo) {
      return { success: true };
    }

    const membership = await prisma.repositoryMember.findFirst({
      where: { repoId, userId: { in: candidateIds } }
    });
    const totalMembers = await prisma.repositoryMember.count({ where: { repoId } });
    if (!membership || (membership.role !== "lead" && totalMembers > 1)) {
      return { success: false, error: "Forbidden: Only the repository lead can unlink this repository." };
    }

    // Safely delete all nested child models in a single atomic transaction to avoid foreign key errors
    await prisma.$transaction([
      prisma.task.updateMany({
        where: { repositoryId: repoId },
        data: { repositoryId: null }
      }),
      prisma.repositoryMember.deleteMany({ where: { repoId } }),
      prisma.commit.deleteMany({ where: { repoId } }),
      prisma.pullRequest.deleteMany({ where: { repoId } }),
      prisma.issue.deleteMany({ where: { repoId } }),
      prisma.contributionAnalytics.deleteMany({ where: { repoId } }),
      prisma.contributionMetric.deleteMany({ where: { repositoryId: repoId } }),
      prisma.repositorySyncLog.deleteMany({ where: { repoId } }),
      prisma.gitHubRepository.delete({ where: { id: repoId } })
    ]);

    return { success: true };
  } catch (error: unknown) {
    const errMsg = error instanceof Error ? error.message : "Failed to fully delete repository.";
    console.error("Failed to fully delete repository:", error);
    return { success: false, error: errMsg };
  }
}

/**
 * Executes live system diagnostics checks against PostgreSQL, Firebase, GitHub OAuth, and API Rate Limiters.
 */
export async function runSystemDiagnosticsAction(_userId: string | null) {
  let verifiedUid: string | null = null;
  try {
    const authUser = await requireAuthenticatedUser();
    verifiedUid = authUser.uid;
  } catch {
    verifiedUid = null;
  }

  const diagnostics = [
    { index: 0, title: "Firebase Authentication Gateway", status: "pass" as "pass" | "fail" | "warn", detail: "" },
    { index: 1, title: "PostgreSQL Database Engine", status: "pass" as "pass" | "fail" | "warn", detail: "" },
    { index: 2, title: "GitHub Sync Telemetry", status: "pass" as "pass" | "fail" | "warn", detail: "" },
    { index: 3, title: "Realtime Sync Transport", status: "warn" as "pass" | "fail" | "warn", detail: "" },
    { index: 4, title: "API Rate Limiter & Encryption", status: "pass" as "pass" | "fail" | "warn", detail: "" },
  ];

  // 1. Firebase Auth Check
  if (verifiedUid) {
    diagnostics[0].status = "pass";
    diagnostics[0].detail = "Verified Firebase ID token session active.";
  } else {
    diagnostics[0].status = "warn";
    diagnostics[0].detail = "No verified server session cookie detected.";
  }

  // 2. Real PostgreSQL Ping & Latency Check
  const startDb = Date.now();
  try {
    await prisma.$queryRaw`SELECT 1`;
    const latency = Date.now() - startDb;
    diagnostics[1].status = "pass";
    diagnostics[1].detail = `PostgreSQL active with ${latency}ms network latency.`;
  } catch (err: unknown) {
    const errorMsg = err instanceof Error ? err.message : "Database connection failed";
    diagnostics[1].status = "fail";
    diagnostics[1].detail = `PostgreSQL Database Connection Failed: ${errorMsg}`;
  }

  // 3. Real GitHub Sync Telemetry Check
  if (verifiedUid) {
    try {
      const dbUserId = await getDbUserId(verifiedUid);
      const account = await prisma.gitHubAccount.findUnique({
        where: { userId: dbUserId },
        select: { username: true }
      });
      if (account) {
        diagnostics[2].status = "pass";
        diagnostics[2].detail = `OAuth verified for @${account.username}.`;
      } else {
        diagnostics[2].status = "warn";
        diagnostics[2].detail = "No GitHub account linked to user workspace profile.";
      }
    } catch {
      diagnostics[2].status = "fail";
      diagnostics[2].detail = "GitHub OAuth telemetry bridge check failed.";
    }
  } else {
    diagnostics[2].status = "warn";
    diagnostics[2].detail = "Guest context: OAuth scopes unlinked.";
  }

  // 4. Transport & Encryption/Rate Limiter Truthful Checks
  diagnostics[3].status = "warn";
  diagnostics[3].detail = "Polling-based sync active (10s notifications); dedicated WebSocket server not configured.";

  const hasEncryptionKey = Boolean(process.env.ENCRYPTION_KEY && process.env.ENCRYPTION_KEY.length >= 16);
  const hasWebhookSecret = Boolean(process.env.GITHUB_WEBHOOK_SECRET);
  if (hasEncryptionKey) {
    diagnostics[4].status = "pass";
    diagnostics[4].detail = `Process-local API rate limiter active (60 req/min); ENCRYPTION_KEY configured${hasWebhookSecret ? ", webhook secret set" : ""}.`;
  } else {
    diagnostics[4].status = "fail";
    diagnostics[4].detail = "ENCRYPTION_KEY missing or <16 chars; token encryption and OAuth state signing will fail closed.";
  }

  return { success: true, diagnostics };
}
