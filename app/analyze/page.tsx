"use client";

import { Suspense, useEffect, useRef, useState } from "react";
import { useSearchParams, useRouter } from "next/navigation";
import { useChat } from "@ai-sdk/react";
import { DefaultChatTransport, isTextUIPart, type UIMessage } from "ai";
import {
  Card,
  CardContent,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Separator } from "@/components/ui/separator";
import { StreamingText } from "@/components/StreamingText";
import { ChatInterface } from "@/components/ChatInterface";

function getMessageText(msg: UIMessage): string {
  return msg.parts.filter(isTextUIPart).map((p) => p.text).join("");
}

function AnalyzeContent() {
  const searchParams = useSearchParams();
  const router = useRouter();
  const url = searchParams.get("url");
  const initialized = useRef(false);
  const [chatInput, setChatInput] = useState("");

  const { messages, sendMessage, status, error } = useChat({
    transport: new DefaultChatTransport({ api: "/api/analyze" }),
  });

  useEffect(() => {
    if (url && !initialized.current) {
      initialized.current = true;
      sendMessage({ text: url });
    }
  }, [url, sendMessage]);

  if (!url) {
    router.push("/");
    return null;
  }

  const isLoading = status === "submitted" || status === "streaming";
  const analysisMessage = messages.find((m) => m.role === "assistant");
  const analysisText = analysisMessage ? getMessageText(analysisMessage) : "";
  const chatVisible = (!isLoading && !!analysisMessage) || messages.length > 2;

  const followUpMessages = messages.slice(2).map((m) => ({
    id: m.id,
    role: m.role as "user" | "assistant",
    content: getMessageText(m),
  }));

  const handleChatSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!chatInput.trim() || isLoading) return;
    const text = chatInput.trim();
    setChatInput("");
    await sendMessage({ text });
  };

  return (
    <main className="min-h-screen bg-background">
      <div className="max-w-4xl mx-auto p-6 space-y-6">
        <div className="flex items-center justify-between">
          <h1 className="text-2xl font-bold">PR Analyzer</h1>
          <Button variant="outline" size="sm" onClick={() => router.push("/")}>
            Analyze another PR
          </Button>
        </div>

        <Card>
          <CardHeader className="pb-3">
            <p className="text-xs text-muted-foreground font-medium">
              Analyzing
            </p>
            <p className="font-mono text-sm break-all">{url}</p>
          </CardHeader>
        </Card>

        {isLoading && !analysisMessage && (
          <Card>
            <CardContent className="pt-6">
              <div className="flex items-center gap-2 text-sm text-muted-foreground">
                <span className="inline-block h-2 w-2 rounded-full bg-blue-500 animate-pulse" />
                Analyzing PR...
              </div>
            </CardContent>
          </Card>
        )}

        {analysisMessage && (
          <Card>
            <CardHeader className="pb-2">
              <CardTitle className="text-sm flex items-center gap-2">
                Analysis
                {isLoading && (
                  <span className="inline-block h-2 w-2 rounded-full bg-blue-500 animate-pulse" />
                )}
              </CardTitle>
            </CardHeader>
            <CardContent>
              <StreamingText content={analysisText} />
            </CardContent>
          </Card>
        )}

        {error && (
          <Card className="border-destructive">
            <CardContent className="pt-6">
              <p className="text-sm text-destructive">{error.message}</p>
            </CardContent>
          </Card>
        )}

        {chatVisible && (
          <>
            <Separator />
            <Card
              className="flex flex-col overflow-hidden"
              style={{ height: "500px" }}
            >
              <CardHeader className="pb-2 shrink-0">
                <CardTitle className="text-sm">Follow-up Questions</CardTitle>
              </CardHeader>
              <CardContent className="flex-1 overflow-hidden p-0">
                <ChatInterface
                  messages={followUpMessages}
                  input={chatInput}
                  onInputChange={setChatInput}
                  onSubmit={handleChatSubmit}
                  isLoading={isLoading}
                />
              </CardContent>
            </Card>
          </>
        )}
      </div>
    </main>
  );
}

export default function AnalyzePage() {
  return (
    <Suspense
      fallback={
        <div className="min-h-screen flex items-center justify-center text-muted-foreground">
          Loading...
        </div>
      }
    >
      <AnalyzeContent />
    </Suspense>
  );
}
