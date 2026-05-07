export interface ParsedPRUrl {
  owner: string;
  repo: string;
  number: number;
}

const PR_URL_PATTERN = /^https:\/\/github\.com\/([^/]+)\/([^/]+)\/pull\/(\d+)/;

export function parsePRUrl(url: string): ParsedPRUrl {
  const match = url.trim().match(PR_URL_PATTERN);

  if (!match) {
    throw new Error(
      "Invalid GitHub PR URL. Expected: https://github.com/owner/repo/pull/123"
    );
  }

  const [, owner, repo, numberStr] = match;

  if (
    !/^[a-zA-Z0-9_.-]+$/.test(owner) ||
    !/^[a-zA-Z0-9_.-]+$/.test(repo)
  ) {
    throw new Error("Invalid owner or repository name");
  }

  const number = parseInt(numberStr, 10);

  if (number < 1 || number > 999999) {
    throw new Error("Invalid PR number");
  }

  return { owner, repo, number };
}
