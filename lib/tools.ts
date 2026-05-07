import { tool } from "ai";
import { z } from "zod";
import {
  fetchPRMetadata,
  fetchPRDiff,
  fetchFileContext,
  fetchCommitMessages,
} from "./github";

export function buildTools(owner: string, repo: string, prNumber: number) {
  return {
    get_pr_metadata: tool({
      description:
        "Fetch PR metadata: title, description, author, file list with line counts, and base/head SHAs. Call this first.",
      inputSchema: z.object({}),
      execute: async () => {
        try {
          const data = await fetchPRMetadata(owner, repo, prNumber);
          return { success: true, data };
        } catch (err: any) {
          return {
            success: false,
            error: err.message,
            hint: "The PR may not exist or the repository may be private.",
          };
        }
      },
    }),

    get_pr_diff: tool({
      description:
        "Fetch the raw unified diff for the PR showing exactly what lines changed. Call this second, after get_pr_metadata.",
      inputSchema: z.object({}),
      execute: async () => {
        try {
          const diff = await fetchPRDiff(owner, repo, prNumber);
          return { success: true, diff };
        } catch (err: any) {
          return { success: false, error: err.message };
        }
      },
    }),

    get_file_context: tool({
      description:
        "Fetch the full content of a file at the base commit (before this PR's changes). Only call this when the diff alone is insufficient to understand the change.",
      inputSchema: z.object({
        path: z
          .string()
          .describe(
            'File path relative to repo root, e.g. "src/auth/middleware.ts"'
          ),
        reason: z
          .string()
          .describe(
            "One sentence explaining why you need this file's full context"
          ),
      }),
      execute: async ({ path, reason }) => {
        try {
          const metadata = await fetchPRMetadata(owner, repo, prNumber);
          const content = await fetchFileContext(
            owner,
            repo,
            path,
            metadata.base_sha
          );
          return { success: true, path, reason, content };
        } catch (err: any) {
          return { success: false, path, error: err.message };
        }
      },
    }),

    get_commit_messages: tool({
      description:
        "Fetch the list of commits in this PR with their messages and authors. Call this third to understand the development narrative.",
      inputSchema: z.object({}),
      execute: async () => {
        try {
          const commits = await fetchCommitMessages(owner, repo, prNumber);
          return { success: true, commits };
        } catch (err: any) {
          return { success: false, error: err.message };
        }
      },
    }),
  };
}
