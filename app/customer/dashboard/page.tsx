"use client";

import { useEffect, useState, useCallback } from "react";
import { useRouter } from "next/navigation";
import { cn } from "@/lib/utils";
import {
  Activity,
  LogOut,
  BarChart3,
  Clock,
  Zap,
  ChevronRight,
  TrendingUp,
  Image as ImageIcon,
  Upload,
  Sun,
  Moon,
  Globe,
  Settings,
  Code,
  Copy,
  Check,
} from "lucide-react";
import {
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  ResponsiveContainer,
  AreaChart,
  Area,
} from "recharts";
import { Button } from "@/components/ui/button";
import Link from "next/link";

interface Stats {
  totalCalls: number;
  totalDuration: number;
  sessionCount: number;
}

interface Customer {
  id: string;
  email: string;
  username: string;
  api_key: string;
  system_prompt: string;
  primary_color: string;
  greeting_prompt: string;
  plan: string;
}

interface DailyData {
  date: string;
  calls: number;
  duration: number;
}

export default function CustomerDashboard() {
  const [customer, setCustomer] = useState<Customer | null>(null);
  const [stats, setStats] = useState<Stats | null>(null);
  const [dailyData, setDailyData] = useState<DailyData[]>([]);
  const [loading, setLoading] = useState(true);
  const [copiedKey, setCopiedKey] = useState<string | null>(null);
  const router = useRouter();

  const [saveStatus, setSaveStatus] = useState<
    "idle" | "saving" | "saved" | "error"
  >("idle");
  const [settings, setSettings] = useState({
    system_prompt: "",
    greeting_prompt: "",
    primary_color: "",
    openai_api_key: "",
    widget_title: "",
    widget_icon_url: "",
    theme: "light",
  });

  const fetchData = useCallback(async () => {
    try {
      const res = await fetch("/api/customer/stats");
      if (res.status === 401) {
        router.push("/customer/login");
        return;
      }
      const data = await res.json();
      setCustomer(data.customer);
      setStats(data.stats);
      setDailyData(data.dailyUsage || []);

      // Fetch settings separately or use data.customer if available
      // Adding it here for consistency with the settings API
      const settingsRes = await fetch(
        `/api/customers/settings?key=${data.customer.api_key}`
      );
      const settingsData = await settingsRes.json();
      if (settingsData.success) {
        setSettings({
          system_prompt: settingsData.settings.system_prompt || "",
          greeting_prompt: settingsData.settings.greeting_prompt || "",
          primary_color: settingsData.settings.primary_color || "",
          openai_api_key: settingsData.settings.openai_api_key || "",
          widget_title: settingsData.settings.widget_title || "Voice Assistant",
          widget_icon_url: settingsData.settings.widget_icon_url || "",
          theme: settingsData.settings.theme || "light",
        });
      }
    } catch (err) {
      console.error("Failed to fetch dashboard data", err);
    } finally {
      setLoading(false);
    }
  }, [router]);

  useEffect(() => {
    fetchData();
  }, [fetchData]);

  const handleSaveSettings = async () => {
    if (!customer) return;
    setSaveStatus("saving");
    try {
      const res = await fetch(
        `/api/customers/settings?key=${customer.api_key}`,
        {
          method: "PATCH",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify(settings),
        }
      );
      const data = await res.json();
      if (data.success) {
        setSaveStatus("saved");
        setSettings((prev) => ({
          ...prev,
          openai_api_key: data.settings.openai_api_key,
        }));
        setTimeout(() => setSaveStatus("idle"), 3000);
      } else {
        setSaveStatus("error");
      }
    } catch (e) {
      setSaveStatus("error");
    }
  };

  const handleIconUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    const formData = new FormData();
    formData.append("file", file);

    try {
      const res = await fetch("/api/customers/upload-icon", {
        method: "POST",
        body: formData,
      });
      const data = await res.json();
      if (data.url) {
        setSettings((prev) => ({ ...prev, widget_icon_url: data.url }));
      } else {
        alert(data.error || "Upload failed");
      }
    } catch (err) {
      console.error("Upload error:", err);
      alert("Failed to upload icon");
    }
  };

  const handleLogout = async () => {
    await fetch("/api/auth/customer/logout", { method: "POST" });
    router.push("/customer/login");
  };

  const copyToClipboard = (text: string, id: string) => {
    navigator.clipboard.writeText(text);
    setCopiedKey(id);
    setTimeout(() => setCopiedKey(null), 2000);
  };

  const getEmbedCode = (apiKey: string) => {
    const origin =
      typeof window !== "undefined" ? window.location.origin : "...";
    return `<script src="${origin}/embed.js?key=${apiKey}"></script>`;
  };

  if (loading) {
    return (
      <div className="dark min-h-screen bg-[#0A0A0B] flex items-center justify-center">
        <div className="animate-spin rounded-full h-12 w-12 border-t-2 border-primary" />
      </div>
    );
  }

  if (!customer) return null;

  return (
    <div className="dark min-h-screen bg-[#0A0A0B] text-foreground font-sans selection:bg-primary/20">
      {/* Abstract Background */}
      <div className="fixed top-0 left-0 w-full h-full overflow-hidden -z-10 opacity-30 pointer-events-none">
        <div className="absolute top-[-20%] right-[-10%] w-[50%] h-[50%] bg-primary/10 rounded-full blur-[150px]" />
      </div>

      {/* Navigation */}
      <nav className="border-b border-white/5 bg-black/40 backdrop-blur-xl sticky top-0 z-50">
        <div className="max-w-7xl mx-auto px-6 h-16 flex items-center justify-between">
          <div className="flex items-center gap-3">
            <div className="bg-primary/10 p-2 rounded-xl">
              <Activity className="w-5 h-5 text-primary" />
            </div>
            <span className="font-bold text-lg tracking-tight">
              Customer Portal
            </span>
          </div>
          <div className="flex items-center gap-4">
            <div className="hidden md:block text-right">
              <p className="text-sm font-medium text-white">{customer.email}</p>
              <p className="text-[10px] text-muted-foreground uppercase tracking-widest">
                Premium Plan
              </p>
            </div>
            <Button
              variant="ghost"
              size="icon"
              onClick={handleLogout}
              className="rounded-xl hover:bg-red-500/10 hover:text-red-400 group"
            >
              <LogOut className="w-5 h-5 group-hover:-translate-x-0.5 transition-transform" />
            </Button>
          </div>
        </div>
      </nav>

      <main className="max-w-7xl mx-auto px-6 py-10">
        {/* Welcome Section */}
        <div className="mb-10">
          <h1 className="text-3xl font-bold text-white mb-2">
            Hello, @{customer.username}
          </h1>
          <p className="text-muted-foreground">
            Here&apos;s an overview of your voice assistant&apos;s activity.
          </p>
        </div>

        {/* Stats Grid */}
        <div className="grid grid-cols-1 md:grid-cols-3 gap-6 mb-10">
          <InsightCard
            title="Total Handshakes"
            value={stats?.totalCalls.toLocaleString() || "0"}
            icon={<Zap className="w-4 h-4 text-amber-500" />}
            trend="Total connection attempts"
          />

          <InsightCard
            title="Total Talk Time"
            value={`${Math.floor((stats?.totalDuration || 0) / 60)}m ${
              (stats?.totalDuration || 0) % 60
            }s`}
            icon={<Clock className="w-4 h-4 text-blue-500" />}
            trend="Cumulative duration"
          />
          <InsightCard
            title="Total Sessions"
            value={stats?.sessionCount.toLocaleString() || "0"}
            icon={<BarChart3 className="w-4 h-4 text-purple-500" />}
            trend="Logged interactions"
          />
        </div>

        {/* Analytics Snapshot */}
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-8 mb-10">
          <div className="lg:col-span-2 bg-[#121214] border border-white/5 rounded-3xl p-8 shadow-xl">
            <div className="flex items-center justify-between mb-8">
              <div className="flex items-center gap-3">
                <TrendingUp className="w-5 h-5 text-primary" />
                <h2 className="text-xl font-bold text-white">Usage snapshot</h2>
              </div>
              <Link href="/customer/analytics">
                <Button
                  size="sm"
                  variant="outline"
                  className="h-8 gap-2 border-primary/20 text-primary hover:bg-primary/10"
                >
                  <span>Deep Dive</span>
                  <ChevronRight className="w-4 h-4" />
                </Button>
              </Link>
            </div>

            <div className="h-[300px] w-full mt-4">
              <ResponsiveContainer width="100%" height="100%">
                <AreaChart data={dailyData.slice(-7)}>
                  <defs>
                    <linearGradient id="colorCalls" x1="0" y1="0" x2="0" y2="1">
                      <stop offset="5%" stopColor="#8B5CF6" stopOpacity={0.3} />
                      <stop offset="95%" stopColor="#8B5CF6" stopOpacity={0} />
                    </linearGradient>
                    <linearGradient
                      id="colorDuration"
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
                    fontSize={10}
                    tickLine={false}
                    axisLine={false}
                    dy={10}
                  />
                  <YAxis
                    stroke="#4b5563"
                    fontSize={10}
                    tickLine={false}
                    axisLine={false}
                    dx={-10}
                  />
                  <Tooltip
                    contentStyle={{
                      backgroundColor: "#18181b",
                      border: "1px solid #ffffff10",
                      borderRadius: "12px",
                    }}
                    itemStyle={{ fontSize: "12px" }}
                  />
                  <Area
                    type="monotone"
                    dataKey="calls"
                    name="Sessions"
                    stroke="#8B5CF6"
                    strokeWidth={3}
                    fillOpacity={1}
                    fill="url(#colorCalls)"
                  />
                  <Area
                    type="monotone"
                    dataKey="duration"
                    name="Minutes"
                    stroke="#3B82F6"
                    strokeWidth={3}
                    fillOpacity={1}
                    fill="url(#colorDuration)"
                  />
                </AreaChart>
              </ResponsiveContainer>
            </div>
          </div>

          <div className="bg-[#121214] border border-white/5 rounded-3xl p-8 shadow-xl flex flex-col justify-center items-center text-center">
            <div className="bg-blue-500/10 p-4 rounded-full mb-6">
              <Globe className="w-8 h-8 text-blue-400" />
            </div>
            <h3 className="text-xl font-bold text-white mb-3">
              Want more details?
            </h3>
            <p className="text-sm text-gray-500 mb-8 leading-relaxed">
              View detailed connection history, daily, weekly, and monthly
              trends to optimize your widget performance.
            </p>
            <Link href="/customer/analytics" className="w-full">
              <Button className="w-full h-12 rounded-2xl bg-primary hover:bg-primary/90">
                Open Full Analytics
              </Button>
            </Link>
          </div>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-2 gap-8">
          {/* Integration Section */}
          <div className="space-y-8">
            <div className="bg-[#121214] border border-white/5 rounded-3xl p-8 shadow-xl">
              <div className="flex items-center gap-3 mb-6">
                <Code className="w-5 h-5 text-primary" />
                <h2 className="text-xl font-bold text-white">
                  Embed Integration
                </h2>
              </div>

              <div className="space-y-6">
                <div>
                  <p className="text-sm text-gray-400 mb-3">
                    Your API Key (Keep this secret)
                  </p>
                  <div className="flex items-center gap-3 bg-black/40 border border-white/5 rounded-xl p-4 group">
                    <code className="text-xs font-mono text-primary flex-1 truncate">
                      {customer.api_key}
                    </code>
                    <Button
                      variant="ghost"
                      size="sm"
                      onClick={() => copyToClipboard(customer.api_key, "key")}
                      className="h-8 gap-2"
                    >
                      {copiedKey === "key" ? (
                        <Check className="w-3 h-3 text-green-500" />
                      ) : (
                        <Copy className="w-3 h-3" />
                      )}
                      <span className="text-[10px]">
                        {copiedKey === "key" ? "Copied" : "Copy"}
                      </span>
                    </Button>
                  </div>
                </div>

                <div>
                  <p className="text-sm text-gray-400 mb-3">
                    Copy this script into your HTML
                  </p>
                  <div className="relative bg-black/40 border border-white/5 rounded-xl p-4 group overflow-hidden">
                    <pre className="text-xs font-mono text-gray-300 whitespace-pre-wrap break-all leading-relaxed">
                      {getEmbedCode(customer.api_key)}
                    </pre>
                    <div className="absolute top-2 right-2 opacity-0 group-hover:opacity-100 transition-opacity">
                      <Button
                        size="sm"
                        onClick={() =>
                          copyToClipboard(
                            getEmbedCode(customer.api_key),
                            "embed"
                          )
                        }
                        className="h-8 gap-2"
                      >
                        {copiedKey === "embed" ? (
                          <Check className="w-3 h-3" />
                        ) : (
                          <Copy className="w-3 h-3" />
                        )}
                        <span className="text-[10px]">Copy Code</span>
                      </Button>
                    </div>
                  </div>
                </div>
              </div>
            </div>

            <div className="bg-gradient-to-br from-primary/10 to-transparent border border-primary/20 rounded-3xl p-8">
              <div className="flex items-start justify-between">
                <div>
                  <h3 className="text-lg font-bold text-white mb-2">
                    Need help with integration?
                  </h3>
                  <p className="text-sm text-gray-400 max-w-md">
                    Our developer documentation covers advanced configurations,
                    brand customization, and API limits.
                  </p>
                </div>
                <Link href="https://t.me/itsnotbg" target="_blank">
                  <Button
                    variant="outline"
                    className="rounded-xl hover:cursor-pointer border-primary/30 text-primary hover:bg-primary/10"
                  >
                    Contact Support
                  </Button>
                </Link>
              </div>
            </div>
          </div>

          {/* Configuration sidebar */}
          <div className="space-y-6">
            <div className="bg-[#121214] border border-white/5 rounded-3xl p-8 shadow-xl">
              <div className="flex items-center gap-3 mb-6">
                <Settings className="w-5 h-5 text-gray-400" />
                <h2 className="text-lg font-bold text-white">
                  Widget Settings
                </h2>
              </div>

              <div className="space-y-6">
                <div>
                  <label className="text-[10px] uppercase tracking-widest text-gray-500 font-bold mb-2 block">
                    Brand Color
                  </label>
                  <div className="flex items-center gap-3">
                    <input
                      type="color"
                      value={settings.primary_color}
                      onChange={(e) =>
                        setSettings({
                          ...settings,
                          primary_color: e.target.value,
                        })
                      }
                      className="w-10 h-10 rounded-xl bg-transparent border border-white/10 cursor-pointer overflow-hidden"
                    />
                    <input
                      type="text"
                      value={settings.primary_color}
                      onChange={(e) =>
                        setSettings({
                          ...settings,
                          primary_color: e.target.value,
                        })
                      }
                      className="font-mono text-sm text-gray-300 bg-transparent border-none focus:ring-0 w-24"
                    />
                  </div>
                </div>

                <div>
                  <label className="text-[10px] uppercase tracking-widest text-gray-500 font-bold mb-2 block">
                    System persona
                  </label>
                  <textarea
                    value={settings.system_prompt}
                    onChange={(e) =>
                      setSettings({
                        ...settings,
                        system_prompt: e.target.value,
                      })
                    }
                    className="w-full bg-black/30 rounded-xl p-4 border border-white/5 text-sm text-gray-400 leading-relaxed italic h-32 outline-none focus:border-primary/30 transition-colors"
                  />
                </div>

                <div>
                  <label className="text-[10px] uppercase tracking-widest text-gray-500 font-bold mb-2 block">
                    Widget Title
                  </label>
                  <input
                    type="text"
                    value={settings.widget_title}
                    onChange={(e) =>
                      setSettings({
                        ...settings,
                        widget_title: e.target.value,
                      })
                    }
                    className="w-full bg-black/30 rounded-xl p-4 border border-white/5 text-sm text-gray-400 outline-none focus:border-primary/30 transition-colors"
                    placeholder="e.g. My Custom Assistant"
                  />
                </div>

                <div>
                  <label className="text-[10px] uppercase tracking-widest text-gray-500 font-bold mb-2 block">
                    Widget Icon
                  </label>
                  <div className="flex items-center gap-4">
                    <div className="w-12 h-12 rounded-full bg-black/30 border border-white/5 flex items-center justify-center overflow-hidden">
                      {settings.widget_icon_url ? (
                        <img
                          src={settings.widget_icon_url}
                          alt="Icon"
                          className="w-full h-full object-cover"
                        />
                      ) : (
                        <ImageIcon className="w-5 h-5 text-gray-600" />
                      )}
                    </div>
                    <label className="flex items-center gap-2 px-3 py-2 bg-white/5 hover:bg-white/10 rounded-lg cursor-pointer transition-colors border border-white/5">
                      <Upload className="w-4 h-4 text-gray-400" />
                      <span className="text-xs text-gray-400">Upload Icon</span>
                      <input
                        type="file"
                        className="hidden"
                        accept="image/*"
                        onChange={handleIconUpload}
                      />
                    </label>
                    {settings.widget_icon_url && (
                      <button
                        onClick={() =>
                          setSettings({ ...settings, widget_icon_url: "" })
                        }
                        className="text-[10px] text-red-500/50 hover:text-red-500 transition-colors"
                      >
                        Remove
                      </button>
                    )}
                  </div>
                </div>

                <div>
                  <label className="text-[10px] uppercase tracking-widest text-gray-500 font-bold mb-2 block">
                    Widget Theme
                  </label>
                  <div className="flex bg-black/30 p-1 rounded-xl border border-white/5 w-fit">
                    <button
                      onClick={() =>
                        setSettings({ ...settings, theme: "light" })
                      }
                      className={cn(
                        "flex items-center gap-2 px-4 py-2 rounded-lg text-xs font-medium transition-all",
                        settings.theme === "light"
                          ? "bg-white/10 text-white"
                          : "text-gray-500 hover:text-gray-300"
                      )}
                    >
                      <Sun className="w-4 h-4" />
                      Light
                    </button>
                    <button
                      onClick={() =>
                        setSettings({ ...settings, theme: "dark" })
                      }
                      className={cn(
                        "flex items-center gap-2 px-4 py-2 rounded-lg text-xs font-medium transition-all",
                        settings.theme === "dark"
                          ? "bg-white/10 text-white"
                          : "text-gray-500 hover:text-gray-300"
                      )}
                    >
                      <Moon className="w-4 h-4" />
                      Dark
                    </button>
                  </div>
                </div>

                <div>
                  <label className="text-[10px] uppercase tracking-widest text-gray-500 font-bold mb-2 block">
                    Greeting Example
                  </label>
                  <textarea
                    placeholder="e.g. 'Hello! How can I help?' (Leave blank for default)"
                    value={settings.greeting_prompt}
                    onChange={(e) =>
                      setSettings({
                        ...settings,
                        greeting_prompt: e.target.value,
                      })
                    }
                    className="w-full bg-black/30 rounded-xl p-4 border border-white/5 text-sm text-gray-400 leading-relaxed italic h-24 outline-none focus:border-primary/30 transition-colors"
                  />
                  <p className="text-[9px] text-gray-600 mt-2">
                    This example will be used to guide the AI&apos;s initial
                    greeting.
                  </p>
                </div>

                <div>
                  <label className="text-[10px] uppercase tracking-widest text-gray-500 font-bold mb-2 block">
                    OpenAI API Key (Optional)
                  </label>
                  <input
                    type="password"
                    value={settings.openai_api_key}
                    onChange={(e) =>
                      setSettings({
                        ...settings,
                        openai_api_key: e.target.value,
                      })
                    }
                    placeholder="sk-..."
                    className="w-full bg-black/30 rounded-xl p-4 border border-white/5 text-sm text-gray-400 font-mono outline-none focus:border-primary/30 transition-colors"
                  />
                  <p className="text-[9px] text-gray-600 mt-2">
                    Leave blank to use system API key.
                  </p>
                </div>

                <div className="pt-4 border-t border-white/5">
                  <Button
                    className="w-full h-10 rounded-xl bg-primary hover:bg-primary/90 text-sm font-bold disabled:opacity-50"
                    onClick={handleSaveSettings}
                    disabled={saveStatus === "saving"}
                  >
                    {saveStatus === "saving" ? "Saving..." : "Save Changes"}
                  </Button>
                  {saveStatus === "saved" && (
                    <p className="text-[10px] text-green-500 text-center mt-2 flex items-center justify-center gap-1">
                      <Check className="w-3 h-3" /> Saved!
                    </p>
                  )}
                  {saveStatus === "error" && (
                    <p className="text-[10px] text-red-500 text-center mt-2">
                      Failed to save.
                    </p>
                  )}
                </div>
              </div>
            </div>

            <div className="bg-[#121214] border border-white/5 rounded-3xl p-6 shadow-xl flex items-center justify-between group cursor-pointer hover:border-primary/20 transition-all">
              <div className="flex items-center gap-3">
                <div className="bg-blue-500/10 p-2 rounded-lg">
                  <Globe className="w-4 h-4 text-blue-400" />
                </div>
                <div>
                  <p className="text-sm font-bold text-white">
                    Want to learn more?
                  </p>
                  <p className="text-xs text-gray-500">
                    Contact with the sales team
                  </p>
                </div>
              </div>
              <ChevronRight className="w-4 h-4 text-gray-600 group-hover:text-primary transition-colors" />
            </div>
          </div>
        </div>
      </main>
    </div>
  );
}

function InsightCard({
  title,
  value,
  icon,
  trend,
}: {
  title: string;
  value: string;
  icon: React.ReactNode;
  trend: string;
}) {
  return (
    <div className="bg-[#121214] border border-white/5 rounded-3xl p-6 shadow-xl hover:border-white/10 transition-colors">
      <div className="flex items-center justify-between mb-4">
        <div className="bg-white/5 p-2.5 rounded-2xl">{icon}</div>
        <span className="text-[10px] font-bold text-gray-500 uppercase tracking-widest">
          {title}
        </span>
      </div>
      <div className="flex items-baseline gap-2">
        <h3 className="text-3xl font-bold text-white">{value}</h3>
      </div>
      {trend && (
        <div className="mt-4 flex items-center gap-2 text-xs font-medium text-gray-500">
          <div className="w-1.5 h-1.5 rounded-full bg-primary/40" />
          {trend}
        </div>
      )}
    </div>
  );
}
