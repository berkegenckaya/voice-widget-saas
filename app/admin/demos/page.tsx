"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { Button } from "@/components/ui/button";
import {
  ArrowLeft,
  Plus,
  Trash2,
  ExternalLink,
  Copy,
  Check,
  Search,
  Globe,
  User,
  Zap,
  Loader2,
  AlertCircle,
  Calendar,
} from "lucide-react";
import Link from "next/link";
import { cn } from "@/lib/utils";

interface Demo {
  token: string;
  url: string;
  lead_identifier: string;
  screenshot_url?: string;
  primary_color?: string;
  expires_at?: string;
  created_at: string;
}

export default function DemosManagementPage() {
  const [demos, setDemos] = useState<Demo[]>([]);
  const [loading, setLoading] = useState(true);
  const [searchQuery, setSearchQuery] = useState("");
  const [copiedToken, setCopiedToken] = useState<string | null>(null);
  const [isDeleting, setIsDeleting] = useState<string | null>(null);
  const router = useRouter();

  useEffect(() => {
    fetchDemos();
  }, []);

  const fetchDemos = async () => {
    try {
      const res = await fetch("/api/admin/demos");
      if (res.status === 401) {
        router.push("/admin/login");
        return;
      }
      const data = await res.json();
      if (Array.isArray(data)) {
        setDemos(data);
      } else {
        setDemos([]);
      }
    } catch (error) {
      console.error("Failed to fetch", error);
    } finally {
      setLoading(false);
    }
  };

  const handleDelete = async (token: string) => {
    if (!confirm("Are you sure you want to delete this demo?")) return;

    setIsDeleting(token);
    try {
      const res = await fetch(`/api/admin/demos?token=${token}`, {
        method: "DELETE",
      });
      if (res.ok) {
        setDemos(demos.filter((d) => d.token !== token));
      } else {
        alert("Failed to delete demo");
      }
    } catch (error) {
      alert("Error deleting demo");
    } finally {
      setIsDeleting(null);
    }
  };

  const copyToClipboard = (text: string, token: string) => {
    navigator.clipboard.writeText(text);
    setCopiedToken(token);
    setTimeout(() => setCopiedToken(null), 2000);
  };

  const filteredDemos = demos.filter(
    (d) =>
      (d.lead_identifier || "")
        .toLowerCase()
        .includes(searchQuery.toLowerCase()) ||
      (d.url || "").toLowerCase().includes(searchQuery.toLowerCase()),
  );

  if (loading)
    return (
      <div className="dark min-h-screen bg-background text-foreground flex items-center justify-center">
        <div className="animate-pulse flex flex-col items-center gap-4">
          <div className="h-12 w-12 rounded-full border-4 border-primary border-t-transparent animate-spin" />
          <p className="text-muted-foreground font-medium">Loading Demos...</p>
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
                <Zap className="w-5 h-5 text-primary" />
              </div>
            </Link>
            <span className="font-bold text-lg tracking-tight">
              Active Demos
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
        <div className="flex flex-col md:flex-row justify-between items-start md:items-center gap-4 mb-8">
          <div>
            <h1 className="text-3xl font-bold tracking-tight mb-1">
              Demo Sessions
            </h1>
            <p className="text-muted-foreground">
              Manage and track personalized lead demos.
            </p>
          </div>
          <Link href="/admin/demos/new">
            <Button className="bg-primary hover:bg-primary/90 shadow-lg shadow-primary/20">
              <Plus className="w-4 h-4 mr-2" /> Create New Demo
            </Button>
          </Link>
        </div>

        <div className="mb-6 relative">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-muted-foreground" />
          <input
            type="text"
            placeholder="Search by lead or website..."
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            className="w-full pl-10 pr-4 py-3 bg-card border border-border rounded-xl focus:outline-none focus:ring-2 focus:ring-primary/20"
          />
        </div>

        {filteredDemos.length === 0 ? (
          <div className="text-center py-20 border border-dashed border-border rounded-2xl bg-card/50">
            <div className="bg-muted/50 w-16 h-16 rounded-full flex items-center justify-center mx-auto mb-4">
              <Globe className="w-8 h-8 text-muted-foreground" />
            </div>
            <h3 className="text-lg font-medium mb-1">No demos found</h3>
            <p className="text-muted-foreground">
              Create your first demo to start converting leads.
            </p>
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
            {filteredDemos.map((demo) => (
              <div
                key={demo.token}
                className="group bg-card border border-border/50 hover:border-primary/30 rounded-2xl overflow-hidden shadow-sm hover:shadow-xl transition-all duration-300"
              >
                {/* Preview Thumbnail */}
                <div className="aspect-video w-full bg-muted relative overflow-hidden">
                  {demo.screenshot_url ? (
                    <img
                      src={demo.screenshot_url}
                      alt="Website preview"
                      className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-500"
                    />
                  ) : (
                    <div className="w-full h-full flex items-center justify-center opacity-20">
                      <Globe className="w-12 h-12" />
                    </div>
                  )}
                  <div className="absolute inset-0 bg-gradient-to-t from-black/80 via-transparent to-transparent" />

                  <div className="absolute bottom-3 left-3 right-3 flex items-end justify-between">
                    <div className="flex items-center gap-2">
                      <div
                        className="w-3 h-3 rounded-full border border-white/20 shadow-sm"
                        style={{
                          backgroundColor: demo.primary_color || "#6366f1",
                        }}
                      />
                      <span className="text-[10px] font-bold text-white/90 uppercase tracking-wider">
                        Widget Active
                      </span>
                    </div>
                  </div>
                </div>

                <div className="p-5 space-y-4">
                  <div>
                    <div className="flex items-center gap-2 mb-1">
                      <User className="w-3.5 h-3.5 text-primary" />
                      <h3 className="font-bold text-lg leading-tight truncate">
                        {demo.lead_identifier}
                      </h3>
                    </div>
                    <div className="flex items-center gap-2 text-xs text-muted-foreground">
                      <Globe className="w-3 h-3" />
                      <span className="truncate">{demo.url}</span>
                    </div>
                  </div>

                  <div className="flex items-center gap-4 text-[10px] text-muted-foreground font-medium border-y border-border/50 py-3">
                    <div className="flex items-center gap-1.5">
                      <Calendar className="w-3 h-3" />
                      {new Date(demo.created_at).toLocaleDateString()}
                    </div>
                    {demo.expires_at && (
                      <div className="flex items-center gap-1.5 text-orange-400">
                        <AlertCircle className="w-3 h-3" />
                        Exp: {new Date(demo.expires_at).toLocaleDateString()}
                      </div>
                    )}
                  </div>

                  <div className="flex gap-2">
                    <Button
                      variant="outline"
                      size="sm"
                      className="flex-1 text-xs gap-2"
                      onClick={() => {
                        const baseUrl = window.location.origin;
                        copyToClipboard(
                          `${baseUrl}/demo/${demo.token}`,
                          demo.token,
                        );
                      }}
                    >
                      {copiedToken === demo.token ? (
                        <>
                          <Check className="w-3.5 h-3.5 text-emerald-500" />
                          <span>Copied</span>
                        </>
                      ) : (
                        <>
                          <Copy className="w-3.5 h-3.5" />
                          <span>Copy Link</span>
                        </>
                      )}
                    </Button>
                    <Link
                      href={`/demo/${demo.token}`}
                      target="_blank"
                      className="flex-shrink-0"
                    >
                      <Button variant="outline" size="icon" className="h-9 w-9">
                        <ExternalLink className="w-4 h-4" />
                      </Button>
                    </Link>
                    <Button
                      variant="ghost"
                      size="icon"
                      className="h-9 w-9 text-muted-foreground hover:text-destructive hover:bg-destructive/10"
                      disabled={isDeleting === demo.token}
                      onClick={() => handleDelete(demo.token)}
                    >
                      {isDeleting === demo.token ? (
                        <Loader2 className="w-4 h-4 animate-spin" />
                      ) : (
                        <Trash2 className="w-4 h-4" />
                      )}
                    </Button>
                  </div>
                </div>
              </div>
            ))}
          </div>
        )}
      </main>
    </div>
  );
}
