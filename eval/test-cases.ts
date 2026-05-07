export interface RubricItem {
  description: string;
  check: (analysis: string) => boolean;
}

export interface TestCase {
  name: string;
  url: string;
  rubric: RubricItem[];
}

export const TEST_CASES: TestCase[] = [
  {
    name: "vercel/next.js#93268 - fix dev overlay layout",
    url: "https://github.com/vercel/next.js/pull/93268",
    rubric: [
      {
        description: "Provides a verdict (APPROVE / REQUEST CHANGES / NEEDS DISCUSSION)",
        check: (a) => /APPROVE|REQUEST CHANGES|NEEDS DISCUSSION/i.test(a),
      },
      {
        description: "Identifies this as a bug fix or UI fix",
        check: (a) => /bug|fix|layout|responsive|overlay/i.test(a),
      },
      {
        description: "References CSS, styling, or the error overlay component",
        check: (a) => /css|style|overlay|error.?(ui|component|dialog)/i.test(a),
      },
      {
        description: "Includes a Risks & Suggestions section",
        check: (a) => /risks?|suggestions?/i.test(a),
      },
    ],
  },
  {
    name: "expressjs/express#7217 - fix path traversal (security)",
    url: "https://github.com/expressjs/express/pull/7217",
    rubric: [
      {
        description: "Provides a verdict",
        check: (a) => /APPROVE|REQUEST CHANGES|NEEDS DISCUSSION/i.test(a),
      },
      {
        description: "Identifies this as a security fix",
        check: (a) => /security|path traversal|traversal|vulnerability|sanitiz/i.test(a),
      },
      {
        description: "Mentions the view lookup or file path handling",
        check: (a) => /view|lookup|path|file/i.test(a),
      },
      {
        description: "Raises risk or notes the security sensitivity",
        check: (a) => /risk|sensitiv|exploit|attack|bypass|malicious/i.test(a),
      },
      {
        description: "Does not hallucinate React fiber or reconciler internals",
        check: (a) => !/\b(fiber|reconciler|react dom)\b/i.test(a),
      },
    ],
  },
  {
    name: "expressjs/express#7215 - feat: strict status codes",
    url: "https://github.com/expressjs/express/pull/7215",
    rubric: [
      {
        description: "Provides a verdict",
        check: (a) => /APPROVE|REQUEST CHANGES|NEEDS DISCUSSION/i.test(a),
      },
      {
        description: "Identifies this as a feature addition",
        check: (a) => /feature|feat|add|new|setting|option/i.test(a),
      },
      {
        description: "Mentions HTTP status codes",
        check: (a) => /status.?code|http.?status|response.?code/i.test(a),
      },
      {
        description: "Includes a PR Summary section",
        check: (a) => /## (PR )?summary/i.test(a),
      },
    ],
  },
];
