import { Octokit } from "@octokit/rest";

const octokit = new Octokit({
  auth: process.env.GITHUB_TOKEN,
  request: { timeout: 10000 },
});

export async function fetchPRMetadata(
  owner: string,
  repo: string,
  number: number
) {
  const [pr, files] = await Promise.all([
    octokit.pulls.get({ owner, repo, pull_number: number }),
    octokit.pulls.listFiles({ owner, repo, pull_number: number, per_page: 100 }),
  ]);

  return {
    title: pr.data.title,
    body: pr.data.body,
    author: pr.data.user?.login ?? "unknown",
    state: pr.data.state,
    base_sha: pr.data.base.sha,
    head_sha: pr.data.head.sha,
    changed_files: pr.data.changed_files,
    additions: pr.data.additions,
    deletions: pr.data.deletions,
    files: files.data.map((f) => ({
      filename: f.filename,
      status: f.status,
      additions: f.additions,
      deletions: f.deletions,
    })),
  };
}

export async function fetchPRDiff(
  owner: string,
  repo: string,
  number: number
) {
  const response = await octokit.request(
    "GET /repos/{owner}/{repo}/pulls/{pull_number}",
    {
      owner,
      repo,
      pull_number: number,
      headers: { accept: "application/vnd.github.diff" },
    }
  );

  const diff = response.data as unknown as string;
  const MAX_DIFF_CHARS = 16000;

  if (diff.length > MAX_DIFF_CHARS) {
    return (
      diff.slice(0, MAX_DIFF_CHARS) +
      `\n\n[DIFF TRUNCATED — ${diff.length - MAX_DIFF_CHARS} chars omitted]`
    );
  }

  return diff;
}

export async function fetchFileContext(
  owner: string,
  repo: string,
  path: string,
  ref: string
) {
  try {
    const response = await octokit.repos.getContent({ owner, repo, path, ref });

    if (Array.isArray(response.data) || response.data.type !== "file") {
      return `[${path} is a directory, not a file]`;
    }

    const content = Buffer.from(response.data.content, "base64").toString("utf-8");
    const MAX_FILE_CHARS = 16000;

    if (content.length > MAX_FILE_CHARS) {
      return content.slice(0, MAX_FILE_CHARS) + "\n\n[FILE TRUNCATED]";
    }

    return content;
  } catch (err: any) {
    if (err.status === 404) {
      return `[${path} not found at base commit — likely a new file added by this PR]`;
    }
    throw err;
  }
}

export async function fetchCommitMessages(
  owner: string,
  repo: string,
  number: number
) {
  const response = await octokit.pulls.listCommits({
    owner,
    repo,
    pull_number: number,
    per_page: 50,
  });

  return response.data.map((c) => ({
    sha: c.sha.slice(0, 7),
    message: c.commit.message,
    author: c.commit.author?.name ?? "unknown",
  }));
}
