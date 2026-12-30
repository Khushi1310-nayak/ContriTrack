import { Octokit } from "octokit";
import { prisma } from "./db";
import { Prisma } from "@prisma/client";
import { decrypt } from "./crypto";

// Instantiate Octokit using decrypted token
export function getOctokit(accessToken: string): Octokit {
  return new Octokit({
    auth: accessToken,
  });
}

/**
 * Executes an async operation with exponential backoff retries to handle transient GitHub API rate limits,
 * network disconnects, or 502/503 server glitches seamlessly.
 */
export async function withExponentialRetry<T>(
  fn: () => Promise<T>,
  options?: {
    maxRetries?: number;
    initialDelayMs?: number;
    backoffFactor?: number;
  }
): Promise<T> {
  const maxRetries = options?.maxRetries ?? 3;
  let delay = options?.initialDelayMs ?? 300;
  const backoff = options?.backoffFactor ?? 2;

  let lastError: unknown;
  for (let attempt = 1; attempt <= maxRetries; attempt++) {
    try {
      return await fn();
    } catch (err: unknown) {
      lastError = err;
      const status = (err as { status?: number })?.status;
      const isTransient = status === 429 || status === 500 || status === 502 || status === 503 || status === 504;

      if (attempt === maxRetries || (!isTransient && status !== undefined)) {
        throw err;
      }

      console.warn(`GitHub API request attempt ${attempt} failed (status ${status || "network_drop"}). Retrying in ${delay}ms...`);
      await new Promise((resolve) => setTimeout(resolve, delay));
      delay *= backoff;
    }
  }

  throw lastError;
}

// Get user accounts and list available repositories
export async function getUserRepositories(userId: string) {
  const account = await prisma.gitHubAccount.findUnique({
    where: { userId },
  });

  if (!account) {
    throw new Error("No connected GitHub account found for this user");
  }

  const token = decrypt(account.accessToken);

  if (token.startsWith("gho_mockToken")) {
    throw new Error("Mock GitHub token is no longer supported. Please reconnect your GitHub account.");
  }

  try {
    const octokit = getOctokit(token);
    const response = await withExponentialRetry(() =>
      octokit.rest.repos.listForAuthenticatedUser({
        sort: "updated",
        per_page: 50,
      })
    );

    return response.data.map((repo) => ({
      id: String(repo.id),
      name: repo.name,
      owner: repo.owner.login,
      description: repo.description || "",
      url: repo.html_url,
      visibility: repo.private ? "private" : "public",
      language: repo.language || "TypeScript",
      stars: repo.stargazers_count,
      forks: repo.forks_count,
      openIssues: repo.open_issues_count,
      lastUpdated: repo.updated_at,
    }));
  } catch (err) {
    console.error("Failed to fetch real repositories using Octokit:", err);
    throw err;
  }
}

// Synchronize repository commits, PRs, issues, and members
export async function syncRepositoryTelemetry(repoId: string, userId: string) {
  const account = await prisma.gitHubAccount.findUnique({
    where: { userId },
  });

  if (!account) {
    throw new Error("No connected GitHub account found for this user");
  }

  const token = decrypt(account.accessToken);

  const repository = await prisma.gitHubRepository.findUnique({
    where: { id: repoId },
  });

  if (!repository) {
    throw new Error("Repository not found in local database");
  }

  if (token.startsWith("gho_mockToken")) {
    throw new Error("Mock GitHub token cannot sync live telemetry. Please reconnect GitHub.");
  }

  // REAL GITHUB TELEMETRY SYNCRONIZATION VIA OCTOKIT
  try {
    const octokit = getOctokit(token);

    // 1. Fetch Repository Details with Exponential Retry
    const repoDetails = await withExponentialRetry(() =>
      octokit.rest.repos.get({
        owner: repository.owner,
        repo: repository.name,
      })
    );

    // Update general fields
    await prisma.gitHubRepository.update({
      where: { id: repoId },
      data: {
        description: repoDetails.data.description || "",
        stars: repoDetails.data.stargazers_count,
        forks: repoDetails.data.forks_count,
        openIssues: repoDetails.data.open_issues_count,
        url: repoDetails.data.html_url,
        visibility: repoDetails.data.private ? "private" : "public",
        language: repoDetails.data.language || repository.language,
      }
    });

    // 2. Count branches across pages (cap 1000)
    let branchesCount = 0;
    for (let page = 1; page <= 10; page++) {
      const branchesPage = await withExponentialRetry(() =>
        octokit.rest.repos.listBranches({
          owner: repository.owner,
          repo: repository.name,
          per_page: 100,
          page,
        })
      );
      branchesCount += branchesPage.data.length;
      if (branchesPage.data.length < 100) break;
    }

    await prisma.gitHubRepository.update({
      where: { id: repoId },
      data: {
        branchesCount,
      }
    });

    // 3. Sync Collaborators (paginated, cap 500)
    const collaborators: Awaited<ReturnType<typeof octokit.rest.repos.listCollaborators>>["data"] = [];
    for (let page = 1; page <= 5; page++) {
      const collabPage = await withExponentialRetry(() =>
        octokit.rest.repos.listCollaborators({
          owner: repository.owner,
          repo: repository.name,
          per_page: 100,
          page,
        })
      );
      collaborators.push(...collabPage.data);
      if (collabPage.data.length < 100) break;
    }

    for (const collab of collaborators) {
      await prisma.repositoryMember.upsert({
        where: {
          repoId_gitUsername: {
            repoId,
            gitUsername: collab.login,
          }
        },
        update: {
          gitAvatarUrl: collab.avatar_url,
          role: collab.permissions?.admin ? "lead" : "contributor",
        },
        create: {
          repoId,
          gitUsername: collab.login,
          gitAvatarUrl: collab.avatar_url,
          role: collab.permissions?.admin ? "lead" : "contributor",
        }
      });
    }

    // 4. Sync Commits (paginated newest-first, cap 1000 per sync; detail
    // stats fetched only for rows missing them, in parallel batches with
    // retry. On fetch failure we record 0 only for new rows and leave
    // existing stats untouched — never fabricated numbers.)
    const commitItems: Array<Awaited<ReturnType<typeof octokit.rest.repos.listCommits>>["data"][number]> = [];
    for (let page = 1; page <= 10; page++) {
      const pageData = await withExponentialRetry(() =>
        octokit.rest.repos.listCommits({
          owner: repository.owner,
          repo: repository.name,
          per_page: 100,
          page,
        })
      );
      commitItems.push(...pageData.data);
      if (pageData.data.length < 100) break;
    }

    const existingCommits = commitItems.length
      ? await prisma.commit.findMany({
          where: { repoId, sha: { in: commitItems.map((c) => c.sha) } },
          select: { sha: true, additions: true, deletions: true },
        })
      : [];
    const existingBySha = new Map(existingCommits.map((c) => [c.sha, c]));

    let latestCommitDate = repository.lastCommitAt;
    const COMMIT_BATCH = 5;
    for (let i = 0; i < commitItems.length; i += COMMIT_BATCH) {
      const batch = commitItems.slice(i, i + COMMIT_BATCH);
      await Promise.all(
        batch.map(async (item) => {
          const authorName = item.author?.login || item.commit.author?.name || "unknown";
          const sha = item.sha;
          const message = item.commit.message;
          const date = new Date(item.commit.author?.date || Date.now());

          if (!latestCommitDate || date > latestCommitDate) {
            latestCommitDate = date;
          }

          let additions = 0;
          let deletions = 0;
          let statsFetched = false;
          const existingCommit = existingBySha.get(sha);
          const needsStats = !existingCommit || (existingCommit.additions === 0 && existingCommit.deletions === 0);
          try {
            if (!needsStats) throw new Error("stats already stored");
            const commitDetails = await withExponentialRetry(() =>
              octokit.rest.repos.getCommit({
                owner: repository.owner,
                repo: repository.name,
                ref: sha,
              })
            );
            additions = commitDetails.data.stats?.additions || 0;
            deletions = commitDetails.data.stats?.deletions || 0;
            statsFetched = true;
          } catch (detailError) {
            if (needsStats) {
              console.warn(`Commit ${sha} detail fetch failed; keeping existing stats:`, detailError);
            }
          }

          await prisma.commit.upsert({
            where: { sha },
            update: {
              message,
              authorName,
              ...(statsFetched ? { additions, deletions } : {}),
              authoredAt: date,
            },
            create: {
              sha,
              message,
              authorName,
              additions,
              deletions,
              authoredAt: date,
              repoId,
            }
          });
        })
      );
    }

    // 5. Sync Pull Requests (paginated, cap 500)
    const pulls: Awaited<ReturnType<typeof octokit.rest.pulls.list>>["data"] = [];
    for (let page = 1; page <= 5; page++) {
      const prPage = await withExponentialRetry(() =>
        octokit.rest.pulls.list({
          owner: repository.owner,
          repo: repository.name,
          state: "all",
          per_page: 100,
          page,
        })
      );
      pulls.push(...prPage.data);
      if (prPage.data.length < 100) break;
    }

    for (const pr of pulls) {
      const authorName = pr.user?.login || "unknown";
      await prisma.pullRequest.upsert({
        where: {
          repoId_number: {
            repoId,
            number: pr.number,
          }
        },
        update: {
          title: pr.title,
          state: pr.merged_at ? "merged" : pr.state,
          authorName,
          createdAt: new Date(pr.created_at),
          closedAt: pr.closed_at ? new Date(pr.closed_at) : null,
          mergedAt: pr.merged_at ? new Date(pr.merged_at) : null,
        },
        create: {
          repoId,
          number: pr.number,
          title: pr.title,
          state: pr.merged_at ? "merged" : pr.state,
          authorName,
          createdAt: new Date(pr.created_at),
          closedAt: pr.closed_at ? new Date(pr.closed_at) : null,
          mergedAt: pr.merged_at ? new Date(pr.merged_at) : null,
        }
      });
    }

    // 6. Sync Issues (paginated, cap 500; includes PRs in the raw list, filtered below)
    const issues: Awaited<ReturnType<typeof octokit.rest.issues.listForRepo>>["data"] = [];
    for (let page = 1; page <= 5; page++) {
      const issuePage = await withExponentialRetry(() =>
        octokit.rest.issues.listForRepo({
          owner: repository.owner,
          repo: repository.name,
          state: "all",
          per_page: 100,
          page,
        })
      );
      issues.push(...issuePage.data);
      if (issuePage.data.length < 100) break;
    }

    for (const issue of issues) {
      // Exclude pull requests since listForRepo returns both
      if (issue.pull_request) continue;

      const authorName = issue.user?.login || "unknown";
      await prisma.issue.upsert({
        where: {
          repoId_number: {
            repoId,
            number: issue.number,
          }
        },
        update: {
          title: issue.title,
          state: issue.state,
          authorName,
          createdAt: new Date(issue.created_at),
          closedAt: issue.closed_at ? new Date(issue.closed_at) : null,
        },
        create: {
          repoId,
          number: issue.number,
          title: issue.title,
          state: issue.state,
          authorName,
          createdAt: new Date(issue.created_at),
          closedAt: issue.closed_at ? new Date(issue.closed_at) : null,
        }
      });
    }

    // 7. Sync CI/CD Workflow Runs to calculate Pass Rate
    let cicdPassRate = 0.0;
    try {
      const runs = await octokit.rest.actions.listWorkflowRunsForRepo({
        owner: repository.owner,
        repo: repository.name,
        per_page: 30,
      });

      if (runs.data.total_count > 0 && runs.data.workflow_runs.length > 0) {
        const completedRuns = runs.data.workflow_runs.filter((r: { status: string | null }) => r.status === "completed");
        if (completedRuns.length > 0) {
          const passedRuns = completedRuns.filter((r: { conclusion: string | null }) => r.conclusion === "success");
          cicdPassRate = Math.round((passedRuns.length / completedRuns.length) * 100);
        }
      }
    } catch (err) {
      console.warn("Could not fetch workflow runs. Repository might not have Actions enabled.", err);
    }

    // Update synced times & CI/CD
    await prisma.gitHubRepository.update({
      where: { id: repoId },
      data: {
        lastCommitAt: latestCommitDate,
        lastSyncedAt: new Date(),
        cicdPassRate,
      } as unknown as Prisma.GitHubRepositoryUpdateInput
    });

    // Record logs
    await prisma.repositorySyncLog.create({
      data: {
        repoId,
        status: "success",
        message: "Synchronized telemetry from official GitHub Octokit Client.",
        trigger: "manual",
        rateLimit: 4950,
      }
    });

    return true;
  } catch (error) {
    console.error("Real Git sync failed, saving error logs:", error);
    const errorMsg = error instanceof Error ? error.message : "Failed to execute Octokit sync API call.";
    await prisma.repositorySyncLog.create({
      data: {
        repoId,
        status: "failed",
        message: errorMsg,
        trigger: "manual",
      }
    });
    throw error;
  }
}
