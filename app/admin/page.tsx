"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { Button } from "@/components/ui/button";
import {
  Plus,
  Trash2,
  Edit2,
  Save,
  X,
  Copy,
  Check,
  Search,
  Settings,
  Users,
  Activity,
  BarChart3,
  ChevronRight,
  Image as ImageIcon,
  Upload,
  MessageSquare,
  Zap,
  Phone,
  Bot,
} from "lucide-react";
import { cn } from "@/lib/utils";
import Link from "next/link";

interface Customer {
  id: string;
  email: string;
  username: string;
  password?: string;
  api_key: string;
  system_prompt: string;
  greeting_prompt: string;
  primary_color: string;
  usage_count: number;
  plan: string;
  created_at: string;
  voice: string;
  widget_title: string;
  widget_icon_url: string;
  model?: string;
  openai_api_key?: string;
  button_icon?: string;
}

export default function AdminDashboard() {
  const [customers, setCustomers] = useState<Customer[]>([]);
  const [loading, setLoading] = useState(true);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [editForm, setEditForm] = useState({
    username: "",
    password: "",
    system_prompt: "",
    greeting_prompt: "",
    primary_color: "",
    voice: "coral",
    widget_title: "",
    widget_icon_url: "",
    model: "",
    openai_key: "",
    button_icon: "phone",
  });
  const [isCreating, setIsCreating] = useState(false);
  const [newForm, setNewForm] = useState({
    email: "",
    username: "",
    password: "",
    system_prompt: "",
    greeting_prompt: "",
    primary_color: "#8B5CF6",
    voice: "coral",
    widget_title: "Voice Assistant",
    widget_icon_url: "",
    model: "gpt-realtime-mini-2025-12-15",
    openai_key: "",
    button_icon: "phone",
  });
  const [copiedKey, setCopiedKey] = useState<string | null>(null);
  const [searchQuery, setSearchQuery] = useState("");
  const router = useRouter();

  useEffect(() => {
    fetchCustomers();
  }, []);

  const fetchCustomers = async () => {
    try {
      const res = await fetch("/api/admin/customers");
      if (res.status === 401) {
        router.push("/admin/login");
        return;
      }
      const data = await res.json();
      if (Array.isArray(data)) {
        setCustomers(data);
      } else {
        console.error("API returned non-array data:", data);
        setCustomers([]);
      }
    } catch (error) {
      console.error("Failed to fetch", error);
    } finally {
      setLoading(false);
    }
  };

  const handleCreate = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      const res = await fetch("/api/admin/customers", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(newForm),
      });
      if (res.ok) {
        setIsCreating(false);
        setNewForm({
          email: "",
          username: "",
          password: "",
          system_prompt: "",
          greeting_prompt: "",
          primary_color: "#8B5CF6",
          voice: "coral",
          widget_title: "Voice Assistant",
          widget_icon_url: "",
          model: "gpt-realtime-mini-2025-12-15",
          openai_key: "",
          button_icon: "phone",
        });
        fetchCustomers();
      }
    } catch (error) {
      alert("Failed to create");
    }
  };

  const handleUpdate = async (id: string) => {
    try {
      const res = await fetch("/api/admin/customers", {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ id, ...editForm }),
      });
      if (res.ok) {
        setEditingId(null);
        fetchCustomers();
      }
    } catch (error) {
      alert("Failed to update");
    }
  };

  const handleDelete = async (id: string) => {
    if (
      !confirm(
        "Are you sure you want to delete this widget? This action cannot be undone.",
      )
    )
      return;
    try {
      const res = await fetch(`/api/admin/customers?id=${id}`, {
        method: "DELETE",
      });
      if (res.ok) fetchCustomers();
    } catch (error) {
      alert("Failed to delete");
    }
  };

  

  const startEditing = (customer: Customer) => {
    setEditingId(customer.id);
    console.log(customer.voice);
    setEditForm({
      username: customer.username || "",
      password: "",
      system_prompt: customer.system_prompt,
      greeting_prompt: customer.greeting_prompt || "",
      primary_color: customer.primary_color,
      voice: customer.voice || "coral",
      widget_title: customer.widget_title || "Voice Assistant",
      widget_icon_url: customer.widget_icon_url || "",
      model: customer.model || "gpt-realtime-mini-2025-12-15",
      openai_key: customer.openai_api_key || "",
      button_icon: customer.button_icon || "phone",
    });
  };

  

  const copyToClipboard = (text: string, id: string) => {
    navigator.clipboard.writeText(text);
    setCopiedKey(id);
    setTimeout(() => setCopiedKey(null), 2000);
  };

  const [embedModalOpen, setEmbedModalOpen] = useState(false);
  const [selectedCustomerForEmbed, setSelectedCustomerForEmbed] =
    useState<Customer | null>(null);

  const openEmbedModal = (customer: Customer) => {
    setSelectedCustomerForEmbed(customer);
    setEmbedModalOpen(true);
  };

  const handleIconUpload = async (file: File, isEdit: boolean) => {
    const formData = new FormData();
    formData.append("file", file);

    try {
      const res = await fetch("/api/customers/upload-icon", {
        method: "POST",
        body: formData,
      });
      const data = await res.json();
      if (data.url) {
        if (isEdit) {
          setEditForm((prev) => ({ ...prev, widget_icon_url: data.url }));
        } else {
          setNewForm((prev) => ({ ...prev, widget_icon_url: data.url }));
        }
      } else {
        alert(data.error || "Upload failed");
      }
    } catch (err) {
      console.error("Upload error:", err);
      alert("Failed to upload icon");
    }
  };

  const getEmbedCode = (apiKey: string) => {
    const origin =
      typeof window !== "undefined"
        ? window.location.origin
        : "https://your-domain.com";
    return `<script src="${origin}/embed.js?key=${apiKey}"></script>`;
  };

  const filteredCustomers = customers.filter(
    (c) =>
      c.email.toLowerCase().includes(searchQuery.toLowerCase()) ||
      c.id.toLowerCase().includes(searchQuery.toLowerCase()),
  );

  if (loading)
    return (
      <div className="dark min-h-screen bg-background text-foreground flex items-center justify-center">
        <div className="animate-pulse flex flex-col items-center gap-4">
          <div className="h-12 w-12 rounded-full border-4 border-primary border-t-transparent animate-spin" />
          <p className="text-muted-foreground font-medium">
            Loading Dashboard...
          </p>
        </div>
      </div>
    );

  return (
    <div className="dark min-h-screen bg-background text-foreground font-sans selection:bg-primary/20">
      {/* Navigation Bar */}
      <nav className="border-b border-border/40 bg-background/80 backdrop-blur-xl sticky top-0 z-50">
        <div className="max-w-7xl mx-auto px-6 h-16 flex items-center justify-between">
          <div className="flex items-center gap-3">
            <div className="bg-primary/10 p-2 rounded-lg">
              <Activity className="w-5 h-5 text-primary" />
            </div>
            <span className="font-bold text-lg tracking-tight">
              Voice Widget Admin
            </span>
          </div>

          <div className="flex items-center gap-4">
            <Link href="/admin/calls">
              <div className="text-sm text-muted-foreground hover:text-foreground cursor-pointer flex items-center gap-1">
                <MessageSquare className="w-3.5 h-3.5" /> Calls
              </div>
            </Link>
            <Link href="/admin/demos">
              <div className="text-sm text-muted-foreground hover:text-foreground cursor-pointer flex items-center gap-1">
                <Zap className="w-3.5 h-3.5" /> Demos
              </div>
            </Link>
            <div className="text-sm text-muted-foreground">
              {customers.length} Active Widgets
            </div>
            <div className="h-4 w-px bg-border" />
            <div className="flex items-center gap-2">
              <div className="w-8 h-8 rounded-full bg-gradient-to-br from-primary to-purple-600 flex items-center justify-center text-primary-foreground font-bold text-xs">
                AD
              </div>
            </div>
          </div>
        </div>
      </nav>

      <main className="max-w-7xl mx-auto px-6 py-8">
        {/* Header Section */}
        <div className="flex flex-col md:flex-row justify-between items-start md:items-center gap-4 mb-8">
          <div>
            <h1 className="text-3xl font-bold tracking-tight mb-1">
              Dashboard Overview
            </h1>
            <p className="text-muted-foreground">
              Manage your voice widgets and customer configurations.
            </p>
          </div>
          <Button
            onClick={() => setIsCreating(true)}
            className="bg-primary hover:bg-primary/90 text-primary-foreground shadow-lg shadow-primary/20 transition-all hover:scale-[1.02] active:scale-[0.98]"
          >
            <Plus className="w-4 h-4 mr-2" /> Create New Widget
          </Button>
        </div>

        {/* Stats Grid */}
        <div className="grid grid-cols-1 md:grid-cols-3 gap-6 mb-8">
          <StatsCard
            title="Total API Calls"
            value={customers.reduce((acc, c) => acc + (c.usage_count || 0), 0)}
            icon={<Activity className="h-4 w-4 text-emerald-500" />}
            description="Across all widgets"
          />
          <StatsCard
            title="Total Widgets"
            value={customers.length}
            icon={<Users className="h-4 w-4 text-blue-500" />}
            description="Active configurations"
          />
          <StatsCard
            title="Avg. Usage"
            value={
              customers.length > 0
                ? Math.round(
                    customers.reduce(
                      (acc, c) => acc + (c.usage_count || 0),
                      0,
                    ) / customers.length,
                  )
                : 0
            }
            icon={<BarChart3 className="h-4 w-4 text-purple-500" />}
            description="Calls per widget"
          />
        </div>

        {/* Usage Breakdown */}
        <div className="mb-8">
          <UsageAnalytics customers={customers} />
        </div>

        {/* Search and Filter */}
        <div className="mb-6 relative">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-muted-foreground" />
          <input
            type="text"
            placeholder="Search by email or ID..."
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            className="w-full pl-10 pr-4 py-3 bg-card border border-border rounded-xl focus:outline-none focus:ring-2 focus:ring-primary/20 transition-all placeholder:text-muted-foreground/50"
          />
        </div>

        {/* Create Form Modal Overlay */}
        {isCreating && (
          <div className="fixed inset-0 bg-black/60 backdrop-blur-sm z-50 flex items-center justify-center p-4 animate-in fade-in duration-200">
            <div className="bg-card border border-border rounded-2xl p-6 w-full max-w-lg shadow-2xl animate-in zoom-in-95 duration-200 max-h-[90vh] flex flex-col">
              <div className="flex justify-between items-center mb-6 flex-shrink-0">
                <h2 className="text-xl font-bold">Create New Widget</h2>
                <Button
                  variant="ghost"
                  size="icon"
                  onClick={() => setIsCreating(false)}
                  className="rounded-full hover:bg-muted"
                >
                  <X className="w-4 h-4" />
                </Button>
              </div>
              <form
                onSubmit={handleCreate}
                className="space-y-5 overflow-y-auto px-1"
              >
                <div className="space-y-2">
                  <label className="text-sm font-medium text-muted-foreground">
                    Customer Email
                  </label>
                  <input
                    placeholder="customer@example.com"
                    type="email"
                    required
                    value={newForm.email}
                    onChange={(e) =>
                      setNewForm({ ...newForm, email: e.target.value })
                    }
                    className="w-full px-4 py-2.5 bg-muted/50 border border-border rounded-lg focus:outline-none focus:ring-2 focus:ring-primary/20 transition-all"
                  />
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <div className="space-y-2">
                    <label className="text-sm font-medium text-muted-foreground">
                      Username
                    </label>
                    <input
                      placeholder="johndoe"
                      required
                      value={newForm.username}
                      onChange={(e) =>
                        setNewForm({ ...newForm, username: e.target.value })
                      }
                      className="w-full px-4 py-2.5 bg-muted/50 border border-border rounded-lg focus:outline-none focus:ring-2 focus:ring-primary/20 transition-all"
                    />
                  </div>
                  <div className="space-y-2">
                    <label className="text-sm font-medium text-muted-foreground">
                      Password
                    </label>
                    <input
                      placeholder="••••••••"
                      type="password"
                      required
                      value={newForm.password}
                      onChange={(e) =>
                        setNewForm({ ...newForm, password: e.target.value })
                      }
                      className="w-full px-4 py-2.5 bg-muted/50 border border-border rounded-lg focus:outline-none focus:ring-2 focus:ring-primary/20 transition-all"
                    />
                  </div>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <div className="space-y-2">
                    <label className="text-sm font-medium text-muted-foreground">
                      Brand Color
                    </label>
                    <div className="flex gap-3">
                      <input
                        type="color"
                        value={newForm.primary_color}
                        onChange={(e) =>
                          setNewForm({
                            ...newForm,
                            primary_color: e.target.value,
                          })
                        }
                        className="h-11 w-20 rounded-lg cursor-pointer border border-border p-1 bg-muted/50"
                      />
                      <input
                        type="text"
                        value={newForm.primary_color}
                        onChange={(e) =>
                          setNewForm({
                            ...newForm,
                            primary_color: e.target.value,
                          })
                        }
                        className="flex-1 px-4 py-2.5 bg-muted/50 border border-border rounded-lg uppercase font-mono text-sm"
                      />
                    </div>
                  </div>
                  <div className="space-y-2">
                    <label className="text-sm font-medium text-muted-foreground">
                      Voice
                    </label>
                    <select
                      value={newForm.voice}
                      onChange={(e) =>
                        setNewForm({ ...newForm, voice: e.target.value })
                      }
                      className="w-full px-4 py-2.5 bg-muted/50 border border-border rounded-lg focus:outline-none focus:ring-2 focus:ring-primary/20 appearance-none"
                    >
                      <option value="alloy">Alloy</option>
                      <option value="echo">Echo</option>
                      <option value="shimmer">Shimmer</option>
                      <option value="ash">Ash</option>
                      <option value="ballad">Ballad</option>
                      <option value="coral">Coral (Default)</option>
                      <option value="sage">Sage</option>
                      <option value="verse">Verse</option>
                      <option value="marin">Marin</option>
                    </select>
                  </div>
                </div>

                <div className="space-y-2">
                  <label className="text-sm font-medium text-muted-foreground">
                    Model
                  </label>
                  <select
                    value={newForm.model}
                    onChange={(e) =>
                      setNewForm({ ...newForm, model: e.target.value })
                    }
                    className="w-full px-4 py-2.5 bg-muted/50 border border-border rounded-lg focus:outline-none focus:ring-2 focus:ring-primary/20 appearance-none"
                  >
                    <option value="gpt-realtime-mini-2025-12-15">
                      GPT Realtime Mini (2025-12-15)
                    </option>
                    <option value="gpt-4o-realtime-preview">
                      GPT-4o Realtime (2024-12-17)
                    </option>
                  </select>
                </div>

                <div className="space-y-2">
                  <label className="text-sm font-medium text-muted-foreground">
                    System Prompt
                  </label>
                  <textarea
                    placeholder="You are a helpful assistant..."
                    value={newForm.system_prompt}
                    onChange={(e) =>
                      setNewForm({ ...newForm, system_prompt: e.target.value })
                    }
                    className="w-full px-4 py-3 bg-muted/50 border border-border rounded-lg focus:outline-none focus:ring-2 focus:ring-primary/20 transition-all min-h-[100px] resize-none"
                  />
                </div>

                <div className="space-y-2">
                  <label className="text-sm font-medium text-muted-foreground">
                    Greeting Example
                  </label>
                  <textarea
                    placeholder="e.g. 'Hello! How can I help?'"
                    value={newForm.greeting_prompt}
                    onChange={(e) =>
                      setNewForm({
                        ...newForm,
                        greeting_prompt: e.target.value,
                      })
                    }
                    className="w-full px-4 py-3 bg-muted/50 border border-border rounded-lg focus:outline-none focus:ring-2 focus:ring-primary/20 transition-all min-h-[80px] resize-none"
                  />
                </div>

                <div className="space-y-2">
                  <label className="text-sm font-medium text-muted-foreground">
                    Widget Title
                  </label>
                  <input
                    placeholder="e.g. 'My Voice Assistant'"
                    value={newForm.widget_title}
                    onChange={(e) =>
                      setNewForm({
                        ...newForm,
                        widget_title: e.target.value,
                      })
                    }
                    className="w-full px-4 py-2.5 bg-muted/50 border border-border rounded-lg focus:outline-none focus:ring-2 focus:ring-primary/20 transition-all"
                  />
                </div>

                <div className="space-y-2">
                  <label className="text-sm font-medium text-muted-foreground">
                    Widget Icon
                  </label>
                  <div className="flex items-center gap-4 p-3 bg-muted/30 rounded-lg border border-border/50">
                    <div className="w-12 h-12 rounded-full bg-muted border border-border flex items-center justify-center overflow-hidden">
                      {newForm.widget_icon_url ? (
                        <img
                          src={newForm.widget_icon_url}
                          alt="Icon"
                          className="w-full h-full object-cover"
                        />
                      ) : (
                        <ImageIcon className="w-5 h-5 text-muted-foreground" />
                      )}
                    </div>
                    <div className="flex flex-col gap-1.5">
                      <label className="flex items-center gap-2 px-3 py-1.5 bg-background hover:bg-muted rounded-md cursor-pointer transition-colors border border-border text-xs font-medium">
                        <Upload className="w-3.5 h-3.5 text-muted-foreground" />
                        <span>Upload Icon</span>
                        <input
                          type="file"
                          className="hidden"
                          accept="image/*"
                          onChange={(e) => {
                            const file = e.target.files?.[0];
                            if (file) handleIconUpload(file, false);
                          }}
                        />
                      </label>
                      {newForm.widget_icon_url && (
                        <button
                          onClick={() =>
                            setNewForm({ ...newForm, widget_icon_url: "" })
                          }
                          className="text-[10px] text-red-500 hover:underline text-left"
                        >
                          Remove icon
                        </button>
                      )}
                    </div>
                  </div>
                </div>

                <div className="space-y-2">
                  <label className="text-sm font-medium text-muted-foreground">
                    Button Icon
                  </label>
                  <div className="flex gap-3">
                    {(["phone", "robot"] as const).map((icon) => (
                      <button
                        key={icon}
                        type="button"
                        onClick={() => setNewForm({ ...newForm, button_icon: icon })}
                        className={`flex-1 flex flex-col items-center gap-2 py-3 rounded-lg border transition-all ${
                          newForm.button_icon === icon
                            ? "border-primary bg-primary/10 text-primary"
                            : "border-border bg-muted/30 text-muted-foreground hover:border-primary/40"
                        }`}
                      >
                        {icon === "phone" ? (
                          <Phone className="w-5 h-5" />
                        ) : (
                          <Bot className="w-5 h-5" />
                        )}
                        <span className="text-xs font-medium capitalize">{icon === "robot" ? "Robot" : "Phone (Default)"}</span>
                      </button>
                    ))}
                  </div>
                </div>

                <div className="flex justify-end gap-3 pt-2">
                  <Button
                    type="button"
                    variant="ghost"
                    onClick={() => setIsCreating(false)}
                  >
                    Cancel
                  </Button>
                  <Button
                    type="submit"
                    className="bg-primary hover:bg-primary/90"
                  >
                    Create Widget
                  </Button>
                </div>
              </form>
            </div>
          </div>
        )}

        {/* Embed Code Modal */}
        {embedModalOpen && selectedCustomerForEmbed && (
          <div className="fixed inset-0 bg-black/60 backdrop-blur-sm z-50 flex items-center justify-center p-4 animate-in fade-in duration-200">
            <div className="bg-card border border-border rounded-2xl p-6 w-full max-w-2xl shadow-2xl animate-in zoom-in-95 duration-200">
              <div className="flex justify-between items-center mb-6">
                <div>
                  <h2 className="text-xl font-bold">Embed Widget</h2>
                  <p className="text-sm text-muted-foreground mt-1">
                    Add this code to your website to install the widget.
                  </p>
                </div>
                <Button
                  variant="ghost"
                  size="icon"
                  onClick={() => setEmbedModalOpen(false)}
                  className="rounded-full hover:bg-muted"
                >
                  <X className="w-4 h-4" />
                </Button>
              </div>

              <div className="space-y-4">
                <div className="bg-muted/50 rounded-xl p-4 border border-border font-mono text-sm overflow-x-auto relative group">
                  <pre className="whitespace-pre-wrap break-all text-foreground/90">
                    {getEmbedCode(selectedCustomerForEmbed.api_key)}
                  </pre>
                  <Button
                    size="sm"
                    className="absolute top-2 right-2 opacity-0 group-hover:opacity-100 transition-opacity"
                    onClick={() =>
                      copyToClipboard(
                        getEmbedCode(selectedCustomerForEmbed.api_key),
                        "embed-code",
                      )
                    }
                  >
                    {copiedKey === "embed-code" ? (
                      <>
                        <Check className="w-3 h-3 mr-1" /> Copied
                      </>
                    ) : (
                      <>
                        <Copy className="w-3 h-3 mr-1" /> Copy Code
                      </>
                    )}
                  </Button>
                </div>

                <div className="bg-blue-500/10 border border-blue-500/20 rounded-lg p-4">
                  <h4 className="text-sm font-semibold text-blue-400 mb-1">
                    Installation Instructions
                  </h4>
                  <p className="text-sm text-blue-300/80">
                    Paste this code snippet just before the closing{" "}
                    <code className="bg-blue-500/20 px-1 rounded text-blue-200">
                      &lt;/body&gt;
                    </code>{" "}
                    tag of your website.
                  </p>
                </div>

                <div className="flex justify-end pt-2">
                  <Button onClick={() => setEmbedModalOpen(false)}>Done</Button>
                </div>
              </div>
            </div>
          </div>
        )}

        {/* Customers Grid */}
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {filteredCustomers.length === 0 ? (
            <div className="text-center py-20 border border-dashed border-border rounded-2xl bg-card/50">
              <div className="bg-muted/50 w-16 h-16 rounded-full flex items-center justify-center mx-auto mb-4">
                <Users className="w-8 h-8 text-muted-foreground" />
              </div>
              <h3 className="text-lg font-medium mb-1">No widgets found</h3>
              <p className="text-muted-foreground">
                Try adjusting your search or create a new widget.
              </p>
            </div>
          ) : (
            filteredCustomers.map((customer) => (
              <div
                key={customer.id}
                className="group bg-card border border-border/50 hover:border-primary/30 rounded-xl p-4 sm:p-6 shadow-sm hover:shadow-md transition-all duration-200"
              >
                <div className="flex flex-col gap-6 items-start">
                  <div className="flex-1 w-full space-y-4">
                    {/* Header Row */}
                    <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                      <div className="flex flex-col sm:flex-row items-start sm:items-center gap-3">
                        <div
                          className="w-10 h-10 rounded-full flex items-center justify-center text-white font-bold shadow-sm flex-shrink-0"
                          style={{ backgroundColor: customer.primary_color }}
                        >
                          {customer.email.charAt(0).toUpperCase()}
                        </div>
                        <div>
                          <h3 className="font-semibold text-lg leading-none mb-1 break-all">
                            {customer.email}
                          </h3>
                          <div className="flex items-center gap-2 text-xs text-muted-foreground flex-wrap">
                            <span className="bg-primary/10 text-primary px-1.5 py-0.5 rounded uppercase font-medium">
                              {customer.plan || "free"}
                            </span>
                            <span>•</span>
                            <span className="text-foreground font-medium">
                              @{customer.username || "no-username"}
                            </span>
                            <span>•</span>
                            <span className="font-medium text-foreground">
                              {customer.usage_count || 0} calls
                            </span>
                            <span>•</span>
                            <span className="bg-muted/30 px-1.5 py-0.5 rounded capitalize">
                              {customer.voice || "coral"}
                            </span>
                            <span>•</span>
                            <span className="bg-primary/5 text-primary/80 px-1.5 py-0.5 rounded text-[10px] font-medium border border-primary/10">
                              {customer.model === "gpt-realtime-mini-2025-12-15"
                                ? "GPT Mini (2025)"
                                : customer.model === "gpt-4o-realtime-preview"
                                  ? "GPT-4o"
                                  : customer.model || "GPT Mini"}
                            </span>
                            <span>•</span>
                            <span className="truncate max-w-[100px]">
                              ID: {customer.id.slice(0, 8)}...
                            </span>
                            <span>•</span>
                            <span>
                              Created{" "}
                              {new Date(
                                customer.created_at,
                              ).toLocaleDateString()}
                            </span>
                          </div>
                        </div>
                      </div>

                      {/* Actions for non-editing state */}
                      {editingId !== customer.id && (
                        <div className="flex gap-2 opacity-100 sm:opacity-0 group-hover:opacity-100 transition-opacity self-end sm:self-auto">
                          <Button
                            size="sm"
                            variant="outline"
                            className="h-8 gap-2"
                            onClick={() => openEmbedModal(customer)}
                          >
                            <code className="text-xs">&lt;/&gt;</code> Get Code
                          </Button>
                          <Button
                            size="icon"
                            variant="ghost"
                            className="h-8 w-8 text-muted-foreground hover:text-primary"
                            onClick={() => startEditing(customer)}
                          >
                            <Edit2 className="w-4 h-4" />
                          </Button>
                          <Button
                            size="icon"
                            variant="ghost"
                            className="h-8 w-8 text-muted-foreground hover:text-destructive"
                            onClick={() => handleDelete(customer.id)}
                          >
                            <Trash2 className="w-4 h-4" />
                          </Button>
                        </div>
                      )}
                    </div>

                    {/* API Key Section */}
                    <div className="bg-muted/30 rounded-lg p-3 flex flex-col sm:flex-row items-start sm:items-center justify-between group/key border border-border/50 gap-3 sm:gap-0">
                      <div className="flex items-center gap-2 overflow-hidden w-full sm:w-auto">
                        <span className="text-xs font-medium text-muted-foreground uppercase tracking-wider flex-shrink-0">
                          API Key
                        </span>
                        <code className="text-xs font-mono text-foreground/80 truncate flex-1 sm:flex-none">
                          {customer.api_key}
                        </code>
                      </div>
                      <Button
                        variant="ghost"
                        size="sm"
                        className="h-6 px-2 text-xs gap-1.5 hover:bg-background w-full sm:w-auto justify-center sm:justify-start"
                        onClick={() =>
                          copyToClipboard(customer.api_key, customer.id)
                        }
                      >
                        {copiedKey === customer.id ? (
                          <>
                            <Check className="w-3 h-3 text-green-500" />
                            <span className="text-green-500">Copied</span>
                          </>
                        ) : (
                          <>
                            <Copy className="w-3 h-3" />
                            <span>Copy</span>
                          </>
                        )}
                      </Button>
                    </div>

                    {/* Content Section */}
                    {editingId === customer.id ? (
                      <div className="bg-muted/30 border border-primary/20 rounded-xl p-4 space-y-4 animate-in fade-in slide-in-from-top-2">
                        <div className="space-y-2">
                          <label className="text-xs font-medium text-muted-foreground uppercase">
                            System Prompt
                          </label>
                          <textarea
                            value={editForm.system_prompt}
                            onChange={(e) =>
                              setEditForm({
                                ...editForm,
                                system_prompt: e.target.value,
                              })
                            }
                            className="w-full px-3 py-2 rounded-lg bg-background border border-border text-sm min-h-[100px] focus:ring-2 focus:ring-primary/20 outline-none"
                            placeholder="System Prompt"
                          />
                        </div>
                        <div className="space-y-2">
                          <label className="text-xs font-medium text-muted-foreground uppercase">
                            Greeting Example
                          </label>
                          <textarea
                            value={editForm.greeting_prompt}
                            onChange={(e) =>
                              setEditForm({
                                ...editForm,
                                greeting_prompt: e.target.value,
                              })
                            }
                            className="w-full px-3 py-2 rounded-lg bg-background border border-border text-sm min-h-[80px] focus:ring-2 focus:ring-primary/20 outline-none"
                            placeholder="Greeting Example"
                          />
                        </div>
                        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                          <div className="space-y-2">
                            <label className="text-xs font-medium text-muted-foreground uppercase">
                              Username
                            </label>
                            <input
                              value={editForm.username}
                              onChange={(e) =>
                                setEditForm({
                                  ...editForm,
                                  username: e.target.value,
                                })
                              }
                              className="w-full px-3 py-2 rounded-lg bg-background border border-border text-sm focus:ring-2 focus:ring-primary/20 outline-none"
                              placeholder="Username"
                            />
                          </div>
                          <div className="space-y-2">
                            <label className="text-xs font-medium text-muted-foreground uppercase">
                              New Password
                            </label>
                            <input
                              type="password"
                              value={editForm.password}
                              onChange={(e) =>
                                setEditForm({
                                  ...editForm,
                                  password: e.target.value,
                                })
                              }
                              className="w-full px-3 py-2 rounded-lg bg-background border border-border text-sm focus:ring-2 focus:ring-primary/20 outline-none"
                              placeholder="Leave blank to keep same"
                            />
                          </div>
                        </div>

                        <div className="space-y-2">
                          <label className="text-xs font-medium text-muted-foreground uppercase">
                            Model
                          </label>
                          <select
                            value={editForm.model}
                            onChange={(e) =>
                              setEditForm({
                                ...editForm,
                                model: e.target.value,
                              })
                            }
                            className="w-full h-9 px-3 rounded-lg bg-background border border-border text-xs focus:ring-2 focus:ring-primary/20 outline-none appearance-none"
                          >
                            <option value="gpt-realtime-mini-2025-12-15">
                              GPT Realtime Mini (2025-12-15)
                            </option>
                            <option value="gpt-4o-realtime-preview">
                              GPT-4o Realtime (2024-12-17)
                            </option>
                          </select>
                        </div>
                        <div className="space-y-2">
                          <label className="text-xs font-medium text-muted-foreground uppercase">
                            OpenAI API Key (Optional)
                          </label>
                          <input
                            type="password"
                            value={editForm.openai_key}
                            onChange={(e) =>
                              setEditForm({
                                ...editForm,
                                openai_key: e.target.value,
                              })
                            }
                            className="w-full px-3 py-2 rounded-lg bg-background border border-border text-sm focus:ring-2 focus:ring-primary/20 outline-none font-mono"
                            placeholder="sk-..."
                          />
                          <p className="text-[9px] text-muted-foreground">
                            Leave blank to keep same or use default.
                          </p>
                        </div>
                        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                          <div className="space-y-2">
                            <label className="text-xs font-medium text-muted-foreground uppercase">
                              Brand Color
                            </label>
                            <div className="flex items-center gap-3">
                              <input
                                type="color"
                                value={editForm.primary_color}
                                onChange={(e) =>
                                  setEditForm({
                                    ...editForm,
                                    primary_color: e.target.value,
                                  })
                                }
                                className="h-9 w-16 rounded cursor-pointer border border-border p-0.5 bg-background"
                              />
                              <span className="font-mono text-sm">
                                {editForm.primary_color}
                              </span>
                            </div>
                          </div>
                          <div className="space-y-2">
                            <label className="text-xs font-medium text-muted-foreground uppercase">
                              Voice
                            </label>
                            <select
                              value={editForm.voice}
                              onChange={(e) =>
                                setEditForm({
                                  ...editForm,
                                  voice: e.target.value,
                                })
                              }
                              className="w-full h-9 px-3 rounded-lg bg-background border border-border text-xs focus:ring-2 focus:ring-primary/20 outline-none appearance-none"
                            >
                              <option value="alloy">Alloy</option>
                              <option value="echo">Echo</option>
                              <option value="shimmer">Shimmer</option>
                              <option value="ash">Ash</option>
                              <option value="ballad">Ballad</option>
                              <option value="coral">Coral</option>
                              <option value="sage">Sage</option>
                              <option value="verse">Verse</option>
                               <option value="marin">Marin</option>
                            </select>
                          </div>
                        </div>
                        <div className="space-y-2">
                          <label className="text-xs font-medium text-muted-foreground uppercase">
                            Widget Title
                          </label>
                          <input
                            value={editForm.widget_title}
                            onChange={(e) =>
                              setEditForm({
                                ...editForm,
                                widget_title: e.target.value,
                              })
                            }
                            className="w-full px-3 py-2 rounded-lg bg-background border border-border text-sm focus:ring-2 focus:ring-primary/20 outline-none"
                            placeholder="Widget Title"
                          />
                        </div>

                        <div className="space-y-2">
                          <label className="text-xs font-medium text-muted-foreground uppercase">
                            Widget Icon
                          </label>
                          <div className="flex items-center gap-4 p-2 bg-background/50 rounded-lg border border-border/50">
                            <div className="w-10 h-10 rounded-full bg-background border border-border flex items-center justify-center overflow-hidden">
                              {editForm.widget_icon_url ? (
                                <img
                                  src={editForm.widget_icon_url}
                                  alt="Icon"
                                  className="w-full h-full object-cover"
                                />
                              ) : (
                                <ImageIcon className="w-4 h-4 text-muted-foreground" />
                              )}
                            </div>
                            <div className="flex flex-col gap-1">
                              <label className="flex items-center gap-2 px-2 py-1 bg-background hover:bg-muted rounded-md cursor-pointer transition-colors border border-border text-[10px] font-medium">
                                <Upload className="w-3 h-3 text-muted-foreground" />
                                <span>Change Icon</span>
                                <input
                                  type="file"
                                  className="hidden"
                                  accept="image/*"
                                  onChange={(e) => {
                                    const file = e.target.files?.[0];
                                    if (file) handleIconUpload(file, true);
                                  }}
                                />
                              </label>
                              {editForm.widget_icon_url && (
                                <button
                                  onClick={() =>
                                    setEditForm({
                                      ...editForm,
                                      widget_icon_url: "",
                                    })
                                  }
                                  className="text-[9px] text-red-500 hover:underline text-left px-1"
                                >
                                  Remove
                                </button>
                              )}
                            </div>
                          </div>
                        </div>

                        <div className="space-y-2">
                          <label className="text-xs font-medium text-muted-foreground uppercase">
                            Button Icon
                          </label>
                          <div className="flex gap-3">
                            {(["phone", "robot"] as const).map((icon) => (
                              <button
                                key={icon}
                                type="button"
                                onClick={() => setEditForm({ ...editForm, button_icon: icon })}
                                className={`flex-1 flex flex-col items-center gap-1.5 py-2.5 rounded-lg border transition-all ${
                                  editForm.button_icon === icon
                                    ? "border-primary bg-primary/10 text-primary"
                                    : "border-border bg-background text-muted-foreground hover:border-primary/40"
                                }`}
                              >
                                {icon === "phone" ? (
                                  <Phone className="w-4 h-4" />
                                ) : (
                                  <Bot className="w-4 h-4" />
                                )}
                                <span className="text-[10px] font-medium">{icon === "robot" ? "Robot" : "Phone"}</span>
                              </button>
                            ))}
                          </div>
                        </div>

                        <div className="flex gap-3 justify-end pt-2 border-t border-border/50">
                          <Button
                            size="sm"
                            variant="ghost"
                            onClick={() => setEditingId(null)}
                          >
                            Cancel
                          </Button>
                          <Button
                            size="sm"
                            onClick={() => handleUpdate(customer.id)}
                            className="gap-2"
                          >
                            <Save className="w-4 h-4" /> Save Changes
                          </Button>
                        </div>
                      </div>
                    ) : (
                      <>
                        <div className="space-y-1">
                          <span className="text-xs font-medium text-muted-foreground uppercase tracking-wider">
                            System Prompt
                          </span>
                          <p className="text-sm text-foreground/80 line-clamp-2 leading-relaxed bg-muted/10 p-2 rounded-lg border border-transparent hover:border-border/50 transition-colors">
                            {customer.system_prompt || (
                              <span className="italic text-muted-foreground">
                                No system prompt configured.
                              </span>
                            )}
                          </p>
                        </div>
                        <div className="space-y-1">
                          <span className="text-xs font-medium text-muted-foreground uppercase tracking-wider">
                            Greeting Example
                          </span>
                          <p className="text-sm text-foreground/80 line-clamp-2 leading-relaxed bg-muted/10 p-2 rounded-lg border border-transparent hover:border-border/50 transition-colors">
                            {customer.greeting_prompt || (
                              <span className="italic text-muted-foreground">
                                No greeting example configured.
                              </span>
                            )}
                          </p>
                        </div>
                      </>
                    )}
                  </div>
                </div>
              </div>
            ))
          )}
        </div>
      </main>
    </div>
  );
}

function StatsCard({
  title,
  value,
  icon,
  description,
}: {
  title: string;
  value: string | number;
  icon: React.ReactNode;
  description: string;
}) {
  return (
    <div className="rounded-xl border border-border bg-card p-6 shadow-sm">
      <div className="flex items-center justify-between">
        <h3 className="text-sm font-medium text-muted-foreground">{title}</h3>
        {icon}
      </div>
      <div className="mt-2 flex items-baseline gap-2">
        <span className="text-2xl font-bold text-foreground">{value}</span>
        <span className="text-xs text-muted-foreground">{description}</span>
      </div>
    </div>
  );
}

function UsageAnalytics({ customers }: { customers: Customer[] }) {
  const total = customers.reduce((acc, c) => acc + (c.usage_count || 0), 0);
  const freeUsage = customers
    .filter((c) => c.plan === "free" || !c.plan)
    .reduce((acc, c) => acc + (c.usage_count || 0), 0);
  const proUsage = customers
    .filter((c) => c.plan === "pro")
    .reduce((acc, c) => acc + (c.usage_count || 0), 0);

  const freePercent = total > 0 ? (freeUsage / total) * 100 : 0;
  const proPercent = total > 0 ? (proUsage / total) * 100 : 0;

  const activeUsers = customers.filter((c) => (c.usage_count || 0) > 0).length;
  const inactiveUsers = customers.length - activeUsers;
  const activePercent =
    customers.length > 0 ? (activeUsers / customers.length) * 100 : 0;

  return (
    <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
      {/* Usage by Plan */}
      <div className="rounded-xl border border-border bg-card p-6 shadow-sm">
        <h3 className="text-base font-semibold text-foreground mb-4">
          Usage by Plan
        </h3>
        <div className="space-y-4">
          <div className="space-y-2">
            <div className="flex justify-between text-sm">
              <span className="text-muted-foreground">Free Plan</span>
              <span className="font-medium">
                {freeUsage.toLocaleString()} ({Math.round(freePercent)}%)
              </span>
            </div>
            <div className="h-2 w-full bg-muted rounded-full overflow-hidden">
              <div
                className="h-full bg-blue-500 rounded-full transition-all duration-500"
                style={{ width: `${freePercent}%` }}
              />
            </div>
          </div>

          {/*    <div className="space-y-2">
            <div className="flex justify-between text-sm">
              <span className="text-muted-foreground">Pro Plan</span>
              <span className="font-medium">
                {proUsage.toLocaleString()} ({Math.round(proPercent)}%)
              </span>
            </div>
            <div className="h-2 w-full bg-muted rounded-full overflow-hidden">
              <div
                className="h-full bg-purple-500 rounded-full transition-all duration-500"
                style={{ width: `${proPercent}%` }}
              />
            </div>
          </div> */}
        </div>
      </div>

      {/* User Activity */}
      <div className="rounded-xl border border-border bg-card p-6 shadow-sm">
        <h3 className="text-base font-semibold text-foreground mb-4">
          Key Utilization
        </h3>
        <div className="flex items-center gap-8">
          <div
            className="relative h-20 w-20 rounded-full flex items-center justify-center shrink-0"
            style={{
              background: `conic-gradient(hsl(var(--primary)) ${activePercent}%, transparent 0)`,
            }}
          >
            <div className="absolute inset-0 rounded-full border-4 border-muted/20" />
            <div className="h-14 w-14 bg-card rounded-full flex items-center justify-center z-10 shadow-inner">
              <span className="text-xs font-bold">
                {Math.round(activePercent)}%
              </span>
            </div>
          </div>
          <div className="space-y-3 flex-1">
            <div className="flex justify-between text-sm">
              <span className="flex items-center gap-2 text-muted-foreground">
                <div className="w-2 h-2 rounded-full bg-primary" />
                Active (&gt;0 calls)
              </span>
              <span className="font-medium">{activeUsers}</span>
            </div>
            <div className="flex justify-between text-sm">
              <span className="flex items-center gap-2 text-muted-foreground">
                <div className="w-2 h-2 rounded-full bg-muted-foreground/30" />
                Inactive (No calls)
              </span>
              <span className="font-medium">{inactiveUsers}</span>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
