# PR Analyzer

 This app accepts a public GitHub PR URL, fetches PR metadata/diff/commit history through read-only tools, streams a structured review, and supports follow-up questions.

## Run

```bash
npm install
npm run dev
```

Required environment variables:

```bash
OPENAI_API_KEY=...
GITHUB_TOKEN=...
```

Then open `http://localhost:3000`.

## Eval

Run the lightweight regression suite against a running app:

```bash
EVAL_API_URL=http://localhost:3000 npm run eval
```

The eval uses a small set of real PRs and rubric checks for verdict quality, correct framing, risk awareness, and obvious hallucination regressions.

## Notes

- Next.js App Router, AI SDK, OpenAI, Octokit.
- Tools are read-only and scoped to the parsed PR URL.
- Agent runs are bounded by step count, request timeout, and a simple per-IP rate limit.
