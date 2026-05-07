import { TEST_CASES } from "./test-cases.js";

const API_URL = (process.env.EVAL_API_URL ?? "http://localhost:3000") + "/api/analyze";
const PASS_THRESHOLD = 0.7;

function buildRequestBody(prUrl: string): string {
  return JSON.stringify({
    messages: [
      {
        id: "eval-msg-1",
        role: "user",
        parts: [{ type: "text", text: prUrl }],
      },
    ],
  });
}

async function collectAnalysisText(response: Response): Promise<string> {
  if (!response.body) throw new Error("Response has no body");

  const reader = response.body.getReader();
  const decoder = new TextDecoder();
  let buffer = "";
  let text = "";

  while (true) {
    const { done, value } = await reader.read();
    if (done) break;
    buffer += decoder.decode(value, { stream: true });

    const lines = buffer.split("\n");
    buffer = lines.pop() ?? "";

    for (const line of lines) {
      if (!line.startsWith("data: ")) continue;
      try {
        const event = JSON.parse(line.slice(6));
        if (event.type === "text-delta" && typeof event.delta === "string") {
          text += event.delta;
        }
      } catch {
      }
    }
  }

  if (buffer.startsWith("data: ")) {
    try {
      const event = JSON.parse(buffer.slice(6));
      if (event.type === "text-delta" && typeof event.delta === "string") {
        text += event.delta;
      }
    } catch {}
  }

  return text;
}

interface Result {
  testName: string;
  url: string;
  passed: number;
  total: number;
  items: Array<{ description: string; pass: boolean }>;
  error?: string;
}

async function runTestCase(
  name: string,
  url: string,
  rubric: typeof TEST_CASES[0]["rubric"]
): Promise<Result> {
  console.log(`\n  Fetching analysis for ${name}...`);

  let analysis = "";
  try {
    const response = await fetch(API_URL, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: buildRequestBody(url),
    });

    if (!response.ok) {
      const body = await response.text();
      return {
        testName: name,
        url,
        passed: 0,
        total: rubric.length,
        items: rubric.map((r) => ({ description: r.description, pass: false })),
        error: `HTTP ${response.status}: ${body}`,
      };
    }

    analysis = await collectAnalysisText(response);

    if (!analysis.trim()) {
      return {
        testName: name,
        url,
        passed: 0,
        total: rubric.length,
        items: rubric.map((r) => ({ description: r.description, pass: false })),
        error: "Empty analysis received",
      };
    }
  } catch (err: any) {
    return {
      testName: name,
      url,
      passed: 0,
      total: rubric.length,
      items: rubric.map((r) => ({ description: r.description, pass: false })),
      error: err.message,
    };
  }

  const items = rubric.map((r) => ({
    description: r.description,
    pass: r.check(analysis),
  }));

  return {
    testName: name,
    url,
    passed: items.filter((i) => i.pass).length,
    total: items.length,
    items,
  };
}

function printResult(result: Result) {
  const status = result.error
    ? "ERROR"
    : result.passed === result.total
      ? "PASS"
      : "PARTIAL";
  console.log(`\n${status}: ${result.testName} (${result.url})`);

  if (result.error) {
    console.log(`  ERROR: ${result.error}`);
    return;
  }

  for (const item of result.items) {
    console.log(`  ${item.pass ? "PASS" : "FAIL"}  ${item.description}`);
  }

  console.log(`  Score: ${result.passed}/${result.total}`);
}

async function main() {
  console.log(`\nPR Analysis Eval: ${TEST_CASES.length} test cases`);
  console.log(`API: ${API_URL}`);
  console.log("-".repeat(60));

  const results: Result[] = [];

  for (const tc of TEST_CASES) {
    const result = await runTestCase(tc.name, tc.url, tc.rubric);
    printResult(result);
    results.push(result);
  }

  const totalPassed = results.reduce((sum, r) => sum + r.passed, 0);
  const totalItems = results.reduce((sum, r) => sum + r.total, 0);
  const overallRate = totalItems > 0 ? totalPassed / totalItems : 0;

  console.log("\n" + "-".repeat(60));
  console.log(`Overall: ${totalPassed}/${totalItems} rubric items passed (${Math.round(overallRate * 100)}%)`);

  if (overallRate < PASS_THRESHOLD) {
    console.log(`FAIL: below ${Math.round(PASS_THRESHOLD * 100)}% threshold`);
    process.exit(1);
  } else {
    console.log(`PASS: at or above ${Math.round(PASS_THRESHOLD * 100)}% threshold`);
  }
}

main().catch((err) => {
  console.error("Eval runner crashed:", err);
  process.exit(1);
});
