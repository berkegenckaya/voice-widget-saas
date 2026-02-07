"use client";

import { useState, useEffect } from "react";
import { useRouter } from "next/navigation";
import { Button } from "@/components/ui/button";
import {
  ArrowLeft,
  ExternalLink,
  Copy,
  Check,
  Loader2,
  AlertCircle,
  ShieldCheck,
  ChevronRight,
  Globe,
  User,
  Zap,
} from "lucide-react";
import Link from "next/link";
import { cn } from "@/lib/utils";

interface Customer {
  id: string;
  email: string;
}

interface DemoResponse {
  token: string;
  demoUrl: string;
  expiresAt?: string;
}

interface VerificationDetails {
  screenshot_url?: string;
  prompt?: any;
  expires_at?: string;
  checks?: {
    screenshot_url_valid: boolean;
    prompt_valid: boolean;
    not_expired: boolean;
  };
}

export default function NewDemoPage() {
  const router = useRouter();
  const [isCreating, setIsCreating] = useState(false);
  const [isVerifying, setIsVerifying] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const [form, setForm] = useState({
    leadIdentifier: "",
    url: "",
    primaryColor: "#6366f1",
  });

  const [demoResult, setDemoResult] = useState<DemoResponse | null>(null);
  const [verification, setVerification] = useState<{
    ok: boolean;
    error: string | null;
    details: VerificationDetails | null;
  } | null>(null);
  const [copied, setCopied] = useState(false);

  const handleCreateDemo = async (e: React.FormEvent) => {
    e.preventDefault();
    setIsCreating(true);
    setError(null);
    setDemoResult(null);
    setVerification(null);

    try {
      const res = await fetch("/api/admin/create-demo", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(form),
      });

      const data = await res.json();

      if (!res.ok) {
        throw new Error(data.error || "Failed to create demo");
      }

      setDemoResult(data);

      // Auto-verify once
      if (data.token) {
        verifyDemo(data.token);
      }
    } catch (err: any) {
      setError(err.message);
    } finally {
      setIsCreating(false);
    }
  };

  const verifyDemo = async (token: string) => {
    setIsVerifying(true);
    try {
      const res = await fetch("/api/admin/verify-demo", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ token }),
      });
      const data = await res.json();
      setVerification(data);
    } catch (err: any) {
      setVerification({ ok: false, error: err.message, details: null });
    } finally {
      setIsVerifying(false);
    }
  };

  const copyToClipboard = (text: string) => {
    navigator.clipboard.writeText(text);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  return (
    <div className="dark min-h-screen bg-background text-foreground selection:bg-primary/20">
      <nav className="border-b border-border/40 bg-background/80 backdrop-blur-xl sticky top-0 z-50">
        <div className="max-w-4xl mx-auto px-6 h-16 flex items-center justify-between">
          <Link
            href="/admin"
            className="flex items-center gap-2 text-muted-foreground hover:text-foreground transition-colors group"
          >
            <ArrowLeft className="w-4 h-4 group-hover:-translate-x-1 transition-transform" />
            <span className="text-sm font-medium">Back to Dashboard</span>
          </Link>
          <div className="flex items-center gap-2">
            <ShieldCheck className="w-5 h-5 text-primary" />
            <span className="font-bold tracking-tight">Demo Builder</span>
          </div>
        </div>
      </nav>

      <main className="max-w-4xl mx-auto px-6 py-12">
        <div className="mb-10 text-center">
          <h1 className="text-4xl font-extrabold tracking-tight mb-3 bg-gradient-to-r from-primary to-purple-400 bg-clip-text text-transparent">
            Create New Demo
          </h1>
          <p className="text-muted-foreground text-lg">
            Deploy a personalized voice assistant demo for potential customers.
          </p>
        </div>

        <div className="grid gap-8">
          {/* Form Card */}
          <div className="bg-card border border-border/50 rounded-2xl p-8 shadow-xl shadow-primary/5">
            <form onSubmit={handleCreateDemo} className="space-y-6">
              <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                <div className="space-y-2">
                  <label className="text-sm font-semibold text-foreground flex items-center gap-2">
                    <User className="w-4 h-4 text-primary" />
                    Lead Identifier (Email/Name)
                  </label>
                  <input
                    placeholder="e.g. lead@example.com"
                    type="text"
                    required
                    value={form.leadIdentifier}
                    onChange={(e) =>
                      setForm({ ...form, leadIdentifier: e.target.value })
                    }
                    className="w-full px-4 py-2.5 bg-background border border-border rounded-lg focus:outline-none focus:ring-2 focus:ring-primary/20"
                  />
                </div>

                <div className="space-y-2">
                  <label className="text-sm font-semibold text-foreground flex items-center gap-2">
                    <Globe className="w-4 h-4 text-primary" />
                    Website URL
                  </label>
                  <input
                    placeholder="https://example.com"
                    type="url"
                    required
                    value={form.url}
                    onChange={(e) => setForm({ ...form, url: e.target.value })}
                    className="w-full px-4 py-2.5 bg-background border border-border rounded-lg focus:outline-none focus:ring-2 focus:ring-primary/20"
                  />
                </div>

                <div className="space-y-2">
                  <label className="text-sm font-semibold text-foreground flex items-center gap-2">
                    <div
                      className="w-4 h-4 rounded-full border border-border"
                      style={{ backgroundColor: form.primaryColor }}
                    />
                    Widget Primary Color
                  </label>
                  <div className="flex gap-3">
                    <input
                      type="color"
                      value={form.primaryColor}
                      onChange={(e) =>
                        setForm({ ...form, primaryColor: e.target.value })
                      }
                      className="h-10 w-20 rounded-lg cursor-pointer border border-border p-1 bg-background"
                    />
                    <input
                      type="text"
                      placeholder="#6366f1"
                      value={form.primaryColor}
                      onChange={(e) =>
                        setForm({ ...form, primaryColor: e.target.value })
                      }
                      className="flex-1 px-4 py-2.5 bg-background border border-border rounded-lg font-mono text-sm"
                    />
                  </div>
                </div>
              </div>

              {error && (
                <div className="bg-destructive/10 border border-destructive/20 text-destructive text-sm p-4 rounded-xl flex items-start gap-3">
                  <AlertCircle className="w-5 h-5 flex-shrink-0" />
                  <p>{error}</p>
                </div>
              )}

              <Button
                type="submit"
                disabled={isCreating}
                className="w-full h-12 bg-primary hover:bg-primary/90 text-primary-foreground font-bold rounded-xl shadow-lg shadow-primary/20 transition-all hover:scale-[1.01] active:scale-[0.99]"
              >
                {isCreating ? (
                  <>
                    <Loader2 className="w-5 h-5 mr-3 animate-spin" />
                    Building Demo...
                  </>
                ) : (
                  <>
                    <Zap className="w-5 h-5 mr-3" />
                    Create Demo
                  </>
                )}
              </Button>
            </form>
          </div>

          {/* Results Section */}
          {demoResult && (
            <div className="animate-in fade-in slide-in-from-bottom-5 duration-500">
              <div className="bg-card border border-primary/20 rounded-2xl p-8 shadow-2xl relative overflow-hidden">
                <div className="absolute top-0 right-0 p-4">
                  <div className="bg-primary/10 text-primary px-3 py-1 rounded-full text-xs font-bold animate-pulse">
                    Live Now
                  </div>
                </div>

                <h2 className="text-xl font-bold mb-6 flex items-center gap-2">
                  <ShieldCheck className="w-6 h-6 text-emerald-500" />
                  Demo Successfully Created
                </h2>

                <div className="space-y-6">
                  <div className="space-y-2">
                    <label className="text-xs font-bold text-muted-foreground uppercase tracking-widest">
                      Demo URL
                    </label>
                    <div className="flex gap-2">
                      <div className="flex-1 bg-muted/30 border border-border rounded-xl px-4 py-3 font-mono text-sm truncate">
                        {demoResult.demoUrl}
                      </div>
                      <Button
                        variant="ghost"
                        size="icon"
                        onClick={() => copyToClipboard(demoResult.demoUrl)}
                        className="h-11 w-11 hover:bg-muted"
                      >
                        {copied ? (
                          <Check className="w-4 h-4 text-emerald-500" />
                        ) : (
                          <Copy className="w-4 h-4" />
                        )}
                      </Button>
                      <Link href={demoResult.demoUrl} target="_blank">
                        <Button
                          variant="ghost"
                          size="icon"
                          className="h-11 w-11 hover:bg-muted"
                        >
                          <ExternalLink className="w-4 h-4" />
                        </Button>
                      </Link>
                    </div>
                  </div>

                  <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                    <div className="space-y-1">
                      <span className="text-xs font-bold text-muted-foreground uppercase tracking-widest">
                        Token
                      </span>
                      <p className="font-mono text-sm">{demoResult.token}</p>
                    </div>
                    {demoResult.expiresAt && (
                      <div className="space-y-1">
                        <span className="text-xs font-bold text-muted-foreground uppercase tracking-widest">
                          Expires At
                        </span>
                        <p className="text-sm">
                          {new Date(demoResult.expiresAt).toLocaleString()}
                        </p>
                      </div>
                    )}
                  </div>

                  <div className="pt-4 border-t border-border/50">
                    <div className="flex items-center justify-between mb-4">
                      <h3 className="font-bold flex items-center gap-2">
                        Verification Status
                        {isVerifying && (
                          <Loader2 className="w-4 h-4 animate-spin text-primary" />
                        )}
                      </h3>
                      {!isVerifying && (
                        <Button
                          variant="outline"
                          size="sm"
                          onClick={() => verifyDemo(demoResult.token)}
                          className="text-xs"
                        >
                          Re-Verify
                        </Button>
                      )}
                    </div>

                    {verification ? (
                      <div
                        className={cn(
                          "rounded-xl p-4 border",
                          verification.ok
                            ? "bg-emerald-500/5 border-emerald-500/20"
                            : "bg-red-500/5 border-red-500/20",
                        )}
                      >
                        <div className="flex items-center gap-3 mb-3">
                          <div
                            className={cn(
                              "w-2 h-2 rounded-full",
                              verification.ok ? "bg-emerald-500" : "bg-red-500",
                            )}
                          />
                          <span
                            className={cn(
                              "font-bold",
                              verification.ok
                                ? "text-emerald-500"
                                : "text-red-500",
                            )}
                          >
                            {verification.ok
                              ? "All checks passed"
                              : verification.error || "Validation failed"}
                          </span>
                        </div>

                        {verification.details && (
                          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 text-xs">
                            <CheckItem
                              label="Screenshot"
                              status={
                                verification.details.checks
                                  ?.screenshot_url_valid
                              }
                            />
                            <CheckItem
                              label="System Prompt"
                              status={verification.details.checks?.prompt_valid}
                            />
                            <CheckItem
                              label="Within Expiry"
                              status={verification.details.checks?.not_expired}
                            />
                          </div>
                        )}
                      </div>
                    ) : (
                      <p className="text-sm text-muted-foreground italic">
                        Waiting for verification...
                      </p>
                    )}
                  </div>
                </div>
              </div>
            </div>
          )}
        </div>
      </main>
    </div>
  );
}

function CheckItem({
  label,
  status,
}: {
  label: string;
  status: boolean | undefined;
}) {
  return (
    <div className="flex items-center gap-2 text-muted-foreground">
      {status === true ? (
        <Check className="w-3 h-3 text-emerald-500" />
      ) : status === false ? (
        <AlertCircle className="w-3 h-3 text-red-500" />
      ) : (
        <Loader2 className="w-3 h-3 animate-spin" />
      )}
      <span>{label}</span>
    </div>
  );
}
