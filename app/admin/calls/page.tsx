"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { Button } from "@/components/ui/button";
import {
  ArrowLeft,
  Activity,
  Search,
  Users,
  Clock,
  MessageSquare,
  Play,
  FileText,
  ChevronDown,
  ChevronUp,
  ExternalLink,
  User,
  Zap,
  Filter,
} from "lucide-react";
import Link from "next/link";
import { cn } from "@/lib/utils";

interface CallLog {
  id: string;
  session_id: string;
  customer_id: string;
  customer_email?: string;
  is_demo: boolean;
  demo_url?: string;
  lead_identifier?: string;
  duration_seconds: number;
  input_tokens: number;
  output_tokens: number;
  transcript: any;
  audio_url: string;
  summary: string;
  created_at: string;
}

export default function CallLogsPage() {
  const [calls, setCalls] = useState<CallLog[]>([]);
  const [loading, setLoading] = useState(true);
  const [searchQuery, setSearchQuery] = useState("");
  const [expandedSession, setExpandedSession] = useState<string | null>(null);
  const [filterType, setFilterType] = useState<"all" | "real" | "demo">("all");
  const router = useRouter();

  useEffect(() => {
    fetchCalls();
  }, []);

  const fetchCalls = async () => {
    try {
      const res = await fetch("/api/admin/calls");
      if (res.status === 401) {
        router.push("/admin/login");
        return;
      }
      const data = await res.json();
      if (Array.isArray(data)) {
        setCalls(data);
      }
    } catch (error) {
      console.error("Failed to fetch", error);
    } finally {
      setLoading(false);
    }
  };

  const filteredCalls = calls.filter((call) => {
    const matchesSearch =
      call.customer_email?.toLowerCase().includes(searchQuery.toLowerCase()) ||
      call.lead_identifier?.toLowerCase().includes(searchQuery.toLowerCase()) ||
      call.session_id.toLowerCase().includes(searchQuery.toLowerCase());

    const matchesFilter =
      filterType === "all" ||
      (filterType === "demo" && call.is_demo) ||
      (filterType === "real" && !call.is_demo);

    return matchesSearch && matchesFilter;
  });

  if (loading)
    return (
      <div className="dark min-h-screen bg-background text-foreground flex items-center justify-center">
        <div className="animate-pulse flex flex-col items-center gap-4">
          <div className="h-12 w-12 rounded-full border-4 border-primary border-t-transparent animate-spin" />
          <p className="text-muted-foreground font-medium">
            Loading Call History...
          </p>
        </div>
      </div>
    );

  return (
    <div className="dark min-h-screen bg-background text-foreground font-sans selection:bg-primary/20">
      <nav className="border-b border-border/40 bg-background/80 backdrop-blur-xl sticky top-0 z-50">
        <div className="max-w-7xl mx-auto px-6 h-16 flex items-center justify-between">
          <div className="flex items-center gap-3">
            <Link href="/admin" className="hover:opacity-80 transition-opacity">
              <div className="bg-primary/10 p-2 rounded-lg">
                <Activity className="w-5 h-5 text-primary" />
              </div>
            </Link>
            <span className="font-bold text-lg tracking-tight">
              Call History
            </span>
          </div>
          <div className="flex items-center gap-4">
            <Link href="/admin">
              <Button
                variant="ghost"
                size="sm"
                className="text-muted-foreground hover:text-foreground"
              >
                <ArrowLeft className="w-4 h-4 mr-2" />
                Dashboard
              </Button>
            </Link>
          </div>
        </div>
      </nav>

      <main className="max-w-7xl mx-auto px-6 py-8">
        <div className="mb-8">
          <h1 className="text-3xl font-bold tracking-tight mb-1">
            Detailed Logs
          </h1>
          <p className="text-muted-foreground">
            Review transcripts and recordings for all voice interactions.
          </p>
        </div>

        <div className="flex flex-col md:flex-row gap-4 mb-6">
          <div className="relative flex-1">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-muted-foreground" />
            <input
              type="text"
              placeholder="Search by customer, lead, or session ID..."
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              className="w-full pl-10 pr-4 py-2.5 bg-card border border-border rounded-xl focus:outline-none focus:ring-2 focus:ring-primary/20"
            />
          </div>
          <div className="flex gap-2">
            <select
              value={filterType}
              onChange={(e) => setFilterType(e.target.value as any)}
              className="bg-card border border-border rounded-xl px-4 py-2.5 text-sm font-medium focus:outline-none focus:ring-2 focus:ring-primary/20"
            >
              <option value="all">All Interactions</option>
              <option value="real">Real Widgets</option>
              <option value="demo">Lead Demos</option>
            </select>
            <Button variant="outline" className="rounded-xl px-4">
              <Filter className="w-4 h-4 mr-2" /> Filter
            </Button>
          </div>
        </div>

        <div className="space-y-4">
          {filteredCalls.length === 0 ? (
            <div className="text-center py-20 border border-dashed border-border rounded-2xl bg-card/50">
              <p className="text-muted-foreground">
                No call logs found matching your criteria.
              </p>
            </div>
          ) : (
            filteredCalls.map((call) => (
              <div
                key={call.id}
                className={cn(
                  "bg-card border rounded-2xl overflow-hidden transition-all duration-300",
                  expandedSession === call.session_id
                    ? "border-primary/50 ring-1 ring-primary/20"
                    : "border-border/50 hover:border-border",
                )}
              >
                {/* Log Header */}
                <div
                  className="p-5 flex flex-col md:flex-row md:items-center justify-between gap-4 cursor-pointer"
                  onClick={() =>
                    setExpandedSession(
                      expandedSession === call.session_id
                        ? null
                        : call.session_id,
                    )
                  }
                >
                  <div className="flex items-start gap-4">
                    <div
                      className={cn(
                        "w-10 h-10 rounded-full flex items-center justify-center text-white",
                        call.is_demo
                          ? "bg-amber-500 shadow-lg shadow-amber-500/20"
                          : "bg-primary shadow-lg shadow-primary/20",
                      )}
                    >
                      {call.is_demo ? (
                        <Zap className="w-5 h-5" />
                      ) : (
                        <Users className="w-5 h-5" />
                      )}
                    </div>
                    <div>
                      <div className="flex items-center gap-2 mb-1">
                        <span className="font-bold text-base">
                          {call.is_demo
                            ? call.lead_identifier
                            : call.customer_email || "System User"}
                        </span>
                        {call.is_demo && (
                          <span className="bg-amber-500/10 text-amber-500 text-[10px] font-bold px-1.5 py-0.5 rounded uppercase border border-amber-500/20">
                            Lead Demo
                          </span>
                        )}
                      </div>
                      <div className="flex items-center gap-3 text-xs text-muted-foreground">
                        <span className="flex items-center gap-1.5">
                          <Clock className="w-3.5 h-3.5" />
                          {Math.floor((call.duration_seconds || 0) / 60)}m{" "}
                          {(call.duration_seconds || 0) % 60}s
                        </span>
                        <span>•</span>
                        <span>
                          {new Date(call.created_at).toLocaleString()}
                        </span>
                      </div>
                    </div>
                  </div>

                  <div className="flex items-center gap-3">
                    {call.summary && (
                      <div className="hidden lg:block max-w-xs truncate text-xs text-muted-foreground italic">
                        "{call.summary}"
                      </div>
                    )}
                    <Button variant="ghost" size="sm" className="text-xs gap-2">
                      {expandedSession === call.session_id ? (
                        <>
                          Hide Details <ChevronUp className="w-4 h-4" />
                        </>
                      ) : (
                        <>
                          View Report <ChevronDown className="w-4 h-4" />
                        </>
                      )}
                    </Button>
                  </div>
                </div>

                {/* Expanded Details */}
                {expandedSession === call.session_id && (
                  <div className="px-5 pb-5 pt-2 border-t border-border/30 animate-in slide-in-from-top-2 duration-300">
                    <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
                      {/* Left: Metadata & summary */}
                      <div className="space-y-6">
                        <div className="bg-muted/30 rounded-xl p-4 border border-border/50">
                          <h4 className="text-xs font-bold text-muted-foreground uppercase tracking-wider mb-3">
                            AI Summary
                          </h4>
                          <p className="text-sm leading-relaxed text-foreground/90 font-medium">
                            {call.summary ||
                              "No summary generated for this session."}
                          </p>
                        </div>

                        <div className="grid grid-cols-2 gap-4">
                          <div className="p-3 bg-muted/20 rounded-lg border border-border/30">
                            <span className="text-[10px] font-bold text-muted-foreground uppercase block mb-1">
                              Tokens Used
                            </span>
                            <span className="text-sm font-mono">
                              {call.input_tokens + call.output_tokens} total
                            </span>
                          </div>
                          <div className="p-3 bg-muted/20 rounded-lg border border-border/30">
                            <span className="text-[10px] font-bold text-muted-foreground uppercase block mb-1">
                              Session ID
                            </span>
                            <span className="text-[10px] font-mono truncate block">
                              {call.session_id}
                            </span>
                          </div>
                        </div>

                        {call.is_demo && call.demo_url && (
                          <div className="p-3 bg-muted/20 rounded-lg border border-border/30">
                            <span className="text-[10px] font-bold text-muted-foreground uppercase block mb-1">
                              Demo Source URL
                            </span>
                            <Link
                              href={call.demo_url}
                              target="_blank"
                              className="text-xs text-blue-400 hover:underline flex items-center gap-1.5 truncate"
                            >
                              {call.demo_url}{" "}
                              <ExternalLink className="w-3 h-3" />
                            </Link>
                          </div>
                        )}

                        {call.audio_url && (
                          <div className="space-y-3">
                            <h4 className="text-xs font-bold text-muted-foreground uppercase tracking-wider">
                              Conversation Recording
                            </h4>
                            <audio
                              src={call.audio_url}
                              controls
                              className="w-full h-10"
                            />
                          </div>
                        )}
                      </div>

                      {/* Right: Transcript */}
                      <div className="space-y-3">
                        <h4 className="text-xs font-bold text-muted-foreground uppercase tracking-wider flex items-center gap-2">
                          <MessageSquare className="w-3.5 h-3.5" /> Transcript
                        </h4>
                        <div className="bg-muted/20 rounded-xl p-4 border border-border/50 max-h-[400px] overflow-y-auto space-y-4">
                          {Array.isArray(call.transcript) &&
                          call.transcript.length > 0 ? (
                            call.transcript.map((msg: any, i: number) => (
                              <div
                                key={i}
                                className={cn(
                                  "flex flex-col gap-1",
                                  msg.role === "assistant"
                                    ? "items-start"
                                    : "items-end",
                                )}
                              >
                                <span className="text-[10px] font-bold uppercase text-muted-foreground">
                                  {msg.role}
                                </span>
                                <div
                                  className={cn(
                                    "max-w-[85%] px-3 py-2 rounded-2xl text-sm",
                                    msg.role === "assistant"
                                      ? "bg-muted text-foreground rounded-tl-none border border-border/50"
                                      : "bg-primary text-primary-foreground rounded-tr-none",
                                  )}
                                >
                                  {msg.content}
                                </div>
                              </div>
                            ))
                          ) : (
                            <div className="text-center py-10 text-muted-foreground italic text-xs">
                              No transcript data found.
                            </div>
                          )}
                        </div>
                      </div>
                    </div>
                  </div>
                )}
              </div>
            ))
          )}
        </div>
      </main>
    </div>
  );
}
