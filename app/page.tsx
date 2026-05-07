"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";

const EXAMPLES = [
  {
    label: "vercel/next.js #93268 - fix dev overlay layout",
    url: "https://github.com/vercel/next.js/pull/93268",
  },
  {
    label: "expressjs/express #7217 - fix path traversal (security)",
    url: "https://github.com/expressjs/express/pull/7217",
  },
  {
    label: "expressjs/express #7215 - feat: strict status codes",
    url: "https://github.com/expressjs/express/pull/7215",
  },
];

export default function HomePage() {
  const [url, setUrl] = useState("");
  const [error, setError] = useState("");
  const router = useRouter();

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    setError("");
    if (!url.trim()) {
      setError("Please enter a GitHub PR URL");
      return;
    }
    router.push(`/analyze?url=${encodeURIComponent(url.trim())}`);
  };

  return (
    <main className="min-h-screen flex items-center justify-center bg-background p-4">
      <Card className="w-full max-w-lg">
        <CardHeader>
          <CardTitle className="text-3xl font-bold">PR Analyzer</CardTitle>
          <CardDescription>
            Paste a public GitHub pull request URL for an AI-powered code
            review.
          </CardDescription>
        </CardHeader>
        <CardContent>
          <form onSubmit={handleSubmit} className="space-y-4">
            <Input
              type="url"
              value={url}
              onChange={(e) => setUrl(e.target.value)}
              placeholder="https://github.com/owner/repo/pull/123"
              className="font-mono text-sm"
              autoFocus
            />
            {error && <p className="text-sm text-destructive">{error}</p>}
            <Button type="submit" className="w-full">
              Analyze PR
            </Button>
          </form>

          <div className="mt-6 space-y-1">
            <p className="text-xs text-muted-foreground font-medium">
              Try an example:
            </p>
            {EXAMPLES.map((ex) => (
              <button
                key={ex.url}
                type="button"
                onClick={() => setUrl(ex.url)}
                className="block text-xs text-blue-500 hover:underline font-mono"
              >
                {ex.label}
              </button>
            ))}
          </div>
        </CardContent>
      </Card>
    </main>
  );
}
