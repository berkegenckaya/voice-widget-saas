"use client";

import { useEffect, useState, useCallback } from "react";
import { useRouter } from "next/navigation";
import {
  Activity,
  ArrowLeft,
  Clock,
  Zap,
  TrendingUp,
  History,
  MessageSquare,
  X,
} from "lucide-react";
import {
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  ResponsiveContainer,
  Legend,
  AreaChart,
  Area,
} from "recharts";
import { Button } from "@/components/ui/button";
import Link from "next/link";
import * as XLSX from "xlsx";

interface Session {
  id: string;
  timestamp: string;
  duration: number;
  origin: string;
  transcript?: { role: "user" | "assistant"; content: string }[];
  audio_url?: string;
  summary?: string;
}

interface DailyData {
  date: string;
  calls: number;
  duration: number;
}

export default function AnalyticsPage() {
  const [dailyData, setDailyData] = useState<DailyData[]>([]);
  const [sessions, setSessions] = useState<Session[]>([]);
  const [range, setRange] = useState("24h");
  const [loading, setLoading] = useState(true);
  const [selectedSession, setSelectedSession] = useState<Session | null>(null);
  const [showTranscript, setShowTranscript] = useState(false);
  const router = useRouter();

  const fetchData = useCallback(async () => {
    setLoading(true);
    try {
      const res = await fetch(`/api/customer/stats?range=${range}`);
      if (res.status === 401) {
        router.push("/customer/login");
        return;
      }
      const data = await res.json();
      setDailyData(data.dailyUsage || []);
      setSessions(data.sessions || []);
    } catch (err) {
      console.error("Failed to fetch analytics data", err);
    } finally {
      setLoading(false);
    }
  }, [router, range]);

  useEffect(() => {
    fetchData();
  }, [fetchData]);

  const formatDuration = (seconds: number) => {
    const mins = Math.floor(seconds / 60);
    const secs = seconds % 60;
    return `${mins}m ${secs}s`;
  };

  const formatDate = (isoString: string) => {
    return new Date(isoString).toLocaleString("en-US", {
      month: "short",
      day: "numeric",
      hour: "2-digit",
      minute: "2-digit",
    });
  };

  const handleDownloadXLSX = () => {
    if (sessions.length === 0) return;

    // Prepare data for XLSX
    const data = sessions.map((s) => ({
      "Session ID": `#${s.id}`,
      Duration: formatDuration(s.duration),
      "Duration (Seconds)": s.duration,
      "Origin Domain": s.origin,
      Date: new Date(s.timestamp).toLocaleDateString(),
      Time: new Date(s.timestamp).toLocaleTimeString(),
      "Timestamp (UTC)": s.timestamp,
    }));

    // Create worksheet
    const ws = XLSX.utils.json_to_sheet(data);
    const wb = XLSX.utils.book_new();
    XLSX.utils.book_append_sheet(wb, ws, "Connection History");

    // Fix column widths
    const wscols = [
      { wch: 15 }, // ID
      { wch: 12 }, // Duration
      { wch: 18 }, // Duration Sec
      { wch: 25 }, // Origin
      { wch: 12 }, // Date
      { wch: 12 }, // Time
      { wch: 25 }, // Timestamp
    ];
    ws["!cols"] = wscols;

    // Trigger download
    XLSX.writeFile(
      wb,
      `voice_assistant_analytics_${range}_${
        new Date().toISOString().split("T")[0]
      }.xlsx`
    );
  };

  return (
    <div className="dark min-h-screen bg-[#0A0A0B] text-foreground font-sans selection:bg-primary/20">
      {/* Background Decor */}
      <div className="fixed top-0 left-0 w-full h-full overflow-hidden -z-10 opacity-20 pointer-events-none">
        <div className="absolute top-[-10%] left-[-10%] w-[40%] h-[40%] bg-primary/20 rounded-full blur-[120px]" />
        <div className="absolute bottom-[-10%] right-[-10%] w-[40%] h-[40%] bg-blue-500/10 rounded-full blur-[120px]" />
      </div>

      {/* Navigation */}
      <nav className="border-b border-white/5 bg-black/40 backdrop-blur-xl sticky top-0 z-50">
        <div className="max-w-7xl mx-auto px-6 h-16 flex items-center justify-between">
          <div className="flex items-center gap-6">
            <div className="h-4 w-px bg-white/10 hidden md:block" />
            <div className="flex items-center gap-2">
              <Activity className="w-5 h-5 text-primary" />
              <span className="font-bold tracking-tight">
                Analytics Deep Dive
              </span>
            </div>
          </div>
          <Link href="/customer/dashboard">
            <Button
              variant="ghost"
              size="sm"
              className="gap-2 text-muted-foreground hover:text-white group"
            >
              <ArrowLeft className="w-4 h-4 group-hover:-translate-x-1 transition-transform" />
              Back to Dashboard
            </Button>
          </Link>
        </div>
      </nav>

      <main className="max-w-7xl mx-auto px-6 py-10">
        <div className="flex flex-col md:flex-row justify-between items-start md:items-center gap-4 mb-10">
          <div>
            <h1 className="text-3xl font-bold text-white mb-2">
              Detailed Usage
            </h1>
            <p className="text-muted-foreground">
              Deep dive into your voice assistant performance.
            </p>
          </div>

          <div className="flex bg-black/40 p-1 rounded-xl border border-white/5">
            {[
              { id: "24h", label: "24 Hours" },
              { id: "7d", label: "7 Days" },
              { id: "30d", label: "30 Days" },
              { id: "90d", label: "90 Days" },
            ].map((r) => (
              <Button
                key={r.id}
                size="sm"
                variant="ghost"
                onClick={() => setRange(r.id)}
                className={`h-9 px-4 text-xs hover:cursor-pointer font-bold uppercase tracking-wider transition-all rounded-lg ${
                  range === r.id
                    ? "bg-primary text-black shadow-lg shadow-primary/20"
                    : "text-muted-foreground hover:text-white"
                }`}
              >
                {r.label}
              </Button>
            ))}
          </div>
        </div>

        {/* Big Chart Section */}
        <div className="bg-[#121214] border border-white/5 rounded-[2rem] p-8 shadow-2xl mb-10">
          <div className="flex items-center gap-3 mb-10">
            <div className="bg-primary/10 p-3 rounded-2xl">
              <TrendingUp className="w-6 h-6 text-primary" />
            </div>
            <div>
              <h2 className="text-xl font-bold text-white">
                Engagement Trends
              </h2>
              <p className="text-xs text-muted-foreground mt-0.5">
                Sessions and cumulative talk time
              </p>
            </div>
          </div>

          <div className="h-[400px] w-full">
            {loading ? (
              <div className="h-full flex items-center justify-center opacity-30">
                <div className="animate-pulse flex flex-col items-center">
                  <div className="w-12 h-12 rounded-full border-4 border-primary/20 border-t-primary animate-spin" />
                </div>
              </div>
            ) : (
              <ResponsiveContainer width="100%" height="100%">
                <AreaChart data={dailyData}>
                  <defs>
                    <linearGradient
                      id="primaryGradient"
                      x1="0"
                      y1="0"
                      x2="0"
                      y2="1"
                    >
                      <stop offset="5%" stopColor="#8B5CF6" stopOpacity={0.3} />
                      <stop offset="95%" stopColor="#8B5CF6" stopOpacity={0} />
                    </linearGradient>
                    <linearGradient
                      id="blueGradient"
                      x1="0"
                      y1="0"
                      x2="0"
                      y2="1"
                    >
                      <stop offset="5%" stopColor="#3B82F6" stopOpacity={0.3} />
                      <stop offset="95%" stopColor="#3B82F6" stopOpacity={0} />
                    </linearGradient>
                  </defs>
                  <CartesianGrid
                    strokeDasharray="3 3"
                    stroke="#ffffff05"
                    vertical={false}
                  />
                  <XAxis
                    dataKey="date"
                    stroke="#4b5563"
                    fontSize={11}
                    tickLine={false}
                    axisLine={false}
                    dy={15}
                  />
                  <YAxis
                    stroke="#4b5563"
                    fontSize={11}
                    tickLine={false}
                    axisLine={false}
                    dx={-15}
                  />
                  <Tooltip
                    contentStyle={{
                      backgroundColor: "#18181b",
                      border: "1px solid #ffffff10",
                      borderRadius: "16px",
                      padding: "12px",
                    }}
                    itemStyle={{ fontSize: "13px", padding: "4px 0" }}
                    cursor={{ stroke: "#ffffff10", strokeWidth: 2 }}
                  />
                  <Legend
                    verticalAlign="top"
                    height={50}
                    align="right"
                    iconType="circle"
                    wrapperStyle={{
                      fontSize: "11px",
                      textTransform: "uppercase",
                      letterSpacing: "2px",
                      paddingBottom: "20px",
                    }}
                  />
                  <Area
                    type="monotone"
                    dataKey="calls"
                    name="Handshakes"
                    stroke="#8B5CF6"
                    strokeWidth={3}
                    fillOpacity={1}
                    fill="url(#primaryGradient)"
                    activeDot={{ r: 6, strokeWidth: 0, fill: "#8B5CF6" }}
                  />
                  <Area
                    type="monotone"
                    dataKey="duration"
                    name="Minutes"
                    stroke="#3B82F6"
                    strokeWidth={3}
                    fillOpacity={1}
                    fill="url(#blueGradient)"
                    activeDot={{ r: 6, strokeWidth: 0, fill: "#3B82F6" }}
                  />
                </AreaChart>
              </ResponsiveContainer>
            )}
          </div>
        </div>

        {/* History Section */}
        <div className="grid grid-cols-1 gap-10">
          <div className="bg-[#121214] border border-white/5 rounded-[2rem] overflow-hidden shadow-2xl">
            <div className="p-8 border-b border-white/5 bg-gradient-to-r from-white/[0.02] to-transparent">
              <div className="flex items-center gap-3">
                <div className="bg-blue-500/10 p-3 rounded-2xl">
                  <History className="w-6 h-6 text-blue-400" />
                </div>
                <div>
                  <h2 className="text-xl font-bold text-white">
                    Connection History
                  </h2>
                  <p className="text-xs text-muted-foreground mt-0.5">
                    Most recent 50 interactions
                  </p>
                </div>
              </div>
            </div>

            <div className="overflow-x-auto">
              <table className="w-full text-left border-collapse">
                <thead>
                  <tr className="bg-black/20">
                    <th className="px-8 py-5 text-[10px] font-bold text-gray-500 uppercase tracking-widest border-b border-white/5">
                      Session
                    </th>
                    <th className="px-8 py-5 text-[10px] font-bold text-gray-500 uppercase tracking-widest border-b border-white/5 text-center">
                      Duration
                    </th>

                    <th className="px-8 py-5 text-[10px] font-bold text-gray-500 uppercase tracking-widest border-b border-white/5 text-right">
                      Time
                    </th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-white/5">
                  {sessions.length === 0 && !loading ? (
                    <tr>
                      <td
                        colSpan={4}
                        className="px-8 py-20 text-center text-gray-500 italic"
                      >
                        No connection logs found for this period.
                      </td>
                    </tr>
                  ) : (
                    sessions.map((session) => (
                      <tr
                        key={session.id}
                        className="hover:bg-white/[0.02] transition-colors group"
                      >
                        <td className="px-8 py-5">
                          <div className="flex items-center gap-3">
                            <div className="bg-blue-500/20 w-8 h-8 rounded-lg flex items-center justify-center">
                              <Zap className="w-4 h-4 text-blue-400" />
                            </div>
                            <span className="font-mono text-xs text-gray-400">
                              #{session.id}
                            </span>
                          </div>
                        </td>
                        <td className="px-8 py-5 text-center">
                          <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-emerald-500/10 text-emerald-500 text-xs font-bold border border-emerald-500/20">
                            <Clock className="w-3 h-3" />
                            {formatDuration(session.duration)}
                          </span>
                        </td>

                        <td className="px-8 py-5 text-right">
                          <div className="flex flex-col items-end gap-2">
                            <div className="flex flex-col items-end">
                              <span className="text-sm font-bold text-white">
                                {formatDate(session.timestamp)}
                              </span>
                              <span className="text-[10px] text-gray-500 font-medium">
                                UTC
                              </span>
                            </div>
                            {session.transcript &&
                              session.transcript.length > 0 && (
                                <Button
                                  size="sm"
                                  variant="outline"
                                  onClick={() => setSelectedSession(session)}
                                  className="h-7 px-3 text-[10px] border-primary/20 text-primary hover:bg-primary/10 rounded-lg gap-1.5"
                                >
                                  <MessageSquare className="w-3 h-3" />
                                  View Details
                                </Button>
                              )}
                          </div>
                        </td>
                      </tr>
                    ))
                  )}
                </tbody>
              </table>
            </div>

            <div className="p-8 bg-black/20 border-t border-white/5 flex items-center justify-between">
              <p className="text-xs text-gray-500">
                Showing last 50 connections
              </p>
              <Button
                variant="ghost"
                onClick={handleDownloadXLSX}
                disabled={sessions.length === 0}
                className="text-xs text-primary h-auto p-0 hover:bg-transparent hover:underline disabled:opacity-30 disabled:no-underline"
              >
                Download XLSX
              </Button>
            </div>
          </div>
        </div>

        {/* Transcript Modal */}
        {selectedSession && (
          <div className="fixed inset-0 z-[100] flex items-center justify-center p-4">
            <div
              className="absolute inset-0 bg-black/80 backdrop-blur-sm"
              onClick={() => setSelectedSession(null)}
            />
            <div className="relative w-full max-w-2xl bg-[#121214] border border-white/10 rounded-[2rem] shadow-2xl overflow-hidden flex flex-col max-h-[80vh]">
              {/* Header */}
              <div className="p-6 border-b border-white/5 flex items-center justify-between bg-gradient-to-r from-white/[0.02] to-transparent">
                <div className="flex items-center gap-3">
                  <div className="bg-primary/10 p-2 rounded-xl">
                    <MessageSquare className="w-5 h-5 text-primary" />
                  </div>
                  <div>
                    <h3 className="text-sm font-bold text-white">
                      Conversation Transcript
                    </h3>
                    <p className="text-[10px] text-muted-foreground uppercase tracking-widest mt-0.5">
                      Session #{selectedSession.id.slice(0, 8)}
                    </p>
                  </div>
                </div>
                <div className="flex items-center gap-4">
                  <Button
                    variant="ghost"
                    size="icon"
                    onClick={() => {
                      setSelectedSession(null);
                      setShowTranscript(false);
                    }}
                    className="rounded-full hover:bg-white/5"
                  >
                    <X className="w-4 h-4" />
                  </Button>
                </div>
              </div>

              {/* Content */}
              <div className="flex-1 overflow-y-auto p-6 space-y-6">
                {selectedSession.audio_url && (
                  <div className="flex items-center gap-2 bg-black/40 px-3 py-1.5 rounded-xl border border-white/5">
                    <span className="text-[10px] text-muted-foreground font-bold uppercase tracking-wider">
                      Recording
                    </span>
                    <audio
                      src={selectedSession.audio_url}
                      controls
                      className="h-8 w-full  custom-audio-player opacity-80 hover:opacity-100 transition-opacity"
                    />
                  </div>
                )}
                {selectedSession.summary && (
                  <div className="bg-primary/5 border border-primary/20 rounded-2xl p-5 mb-2">
                    <h4 className="text-[10px] text-primary font-bold uppercase tracking-widest mb-2">
                      Summary
                    </h4>
                    <p className="text-sm text-gray-300 leading-relaxed italic">
                      "{selectedSession.summary}"
                    </p>
                  </div>
                )}

                {/*   <div className="space-y-4">
                  <Button
                    variant="ghost"
                    onClick={() => setShowTranscript(!showTranscript)}
                    className="w-full justify-between text-[10px] font-bold uppercase tracking-widest text-gray-500 hover:text-white hover:bg-white/5 py-6"
                  >
                    <span>Full Conversation History</span>
                    <span className="text-lg">
                      {showTranscript ? "−" : "+"}
                    </span>
                  </Button>

                  {showTranscript && (
                    <div className="space-y-6 pt-2 animate-in fade-in slide-in-from-top-2 duration-300">
                      {selectedSession.transcript?.map((msg, i) => (
                        <div
                          key={i}
                          className={`flex flex-col ${
                            msg.role === "user" ? "items-end" : "items-start"
                          }`}
                        >
                          <div
                            className={`max-w-[85%] rounded-2xl px-4 py-3 text-sm ${
                              msg.role === "user"
                                ? "bg-primary text-black font-medium rounded-tr-none"
                                : "bg-white/5 text-gray-300 border border-white/5 rounded-tl-none"
                            }`}
                          >
                            {msg.content}
                          </div>
                          <span className="text-[9px] uppercase tracking-widest font-bold text-gray-600 mt-1.5 px-1">
                            {msg.role === "user" ? "Visitor" : "AI Assistant"}
                          </span>
                        </div>
                      ))}
                    </div>
                  )}
                </div> */}
              </div>

              {/* Footer */}
              <div className="p-6 bg-black/20 border-t border-white/5 flex justify-end">
                <Button
                  variant="outline"
                  onClick={() => {
                    setSelectedSession(null);
                    setShowTranscript(false);
                  }}
                  className="rounded-xl border-white/10"
                >
                  Close
                </Button>
              </div>
            </div>
          </div>
        )}
      </main>
    </div>
  );
}
