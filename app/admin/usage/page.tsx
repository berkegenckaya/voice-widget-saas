"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import {
  Activity,
  ArrowLeft,
  BarChart3,
  Search,
  Users,
  TrendingUp,
  TrendingDown,
  Filter,
  Download,
  ChevronUp,
  ChevronDown,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";

interface Customer {
  id: string;
  email: string;
  api_key: string;
  usage_count: number;
  plan: string;
  total_duration: number;
  session_count: number;
  created_at: string;
}

export default function UsageDetailedPage() {
  const [customers, setCustomers] = useState<Customer[]>([]);
  const [loading, setLoading] = useState(true);
  const [searchQuery, setSearchQuery] = useState("");
  const [filterPlan, setFilterPlan] = useState<string>("all");
  const [sortConfig, setSortConfig] = useState<{
    key: keyof Customer;
    direction: "asc" | "desc";
  }>({ key: "usage_count", direction: "desc" });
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

  const handleSort = (key: keyof Customer) => {
    setSortConfig((prev) => ({
      key,
      direction: prev.key === key && prev.direction === "asc" ? "desc" : "asc",
    }));
  };

  const filteredCustomers = customers
    .filter((c) => {
      const matchesSearch = c.email
        .toLowerCase()
        .includes(searchQuery.toLowerCase());
      const matchesPlan =
        filterPlan === "all" || (c.plan || "free") === filterPlan;
      return matchesSearch && matchesPlan;
    })
    .sort((a, b) => {
      const aValue = a[sortConfig.key];
      const bValue = b[sortConfig.key];

      if (aValue === bValue) return 0;

      const reverse = sortConfig.direction === "asc" ? 1 : -1;

      if (typeof aValue === "string" && typeof bValue === "string") {
        return aValue.localeCompare(bValue) * reverse;
      }

      return ((aValue as number) - (bValue as number)) * reverse;
    });

  const totalUsage = customers.reduce(
    (acc, c) => acc + (c.usage_count || 0),
    0
  );
  const maxUsage = Math.max(...customers.map((c) => c.usage_count || 0), 1);
  const avgUsage =
    customers.length > 0 ? Math.round(totalUsage / customers.length) : 0;

  if (loading)
    return (
      <div className="dark min-h-screen bg-background text-foreground flex items-center justify-center">
        <div className="animate-pulse flex flex-col items-center gap-4">
          <div className="h-12 w-12 rounded-full border-4 border-primary border-t-transparent animate-spin" />
          <p className="text-muted-foreground font-medium">
            Loading Statistics...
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
            <Link href="/admin" className="hover:opacity-80 transition-opacity">
              <div className="bg-primary/10 p-2 rounded-lg">
                <Activity className="w-5 h-5 text-primary" />
              </div>
            </Link>
            <span className="font-bold text-lg tracking-tight">
              Usage Analytics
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
                Back to Dashboard
              </Button>
            </Link>
          </div>
        </div>
      </nav>

      <main className="max-w-7xl mx-auto px-6 py-8">
        {/* Header Section */}
        <div className="flex flex-col md:flex-row justify-between items-start md:items-center gap-4 mb-8">
          <div>
            <h1 className="text-3xl font-bold tracking-tight mb-1">
              Detailed Usage
            </h1>
            <p className="text-muted-foreground">
              Comprehensive breakdown of API key consumption.
            </p>
          </div>
          <div className="flex gap-2">
            <Button variant="outline" size="sm">
              <Download className="w-4 h-4 mr-2" /> Export CSV
            </Button>
          </div>
        </div>

        {/* Top Insights */}
        <div className="grid grid-cols-1 md:grid-cols-4 gap-4 mb-8">
          <InsightCard
            title="Total Handshakes"
            value={totalUsage.toLocaleString()}
            subValue="+12% from last week"
            trend="up"
          />
          <InsightCard
            title="Total Talk Time"
            value={`${Math.floor(
              customers.reduce((acc, c) => acc + (c.total_duration || 0), 0) /
                60
            ).toLocaleString()}m`}
            subValue="Across all sessions"
            trend="up"
          />
          <InsightCard
            title="Avg. Duration"
            value={`${Math.round(
              customers.reduce((acc, c) => acc + (c.total_duration || 0), 0) /
                (customers.reduce(
                  (acc, c) => acc + (c.session_count || 0),
                  0
                ) || 1)
            )}s`}
            subValue="Per handshake"
            trend="neutral"
          />
          <InsightCard
            title="Active Keys"
            value={customers
              .filter((c) => (c.usage_count || 0) > 0)
              .length.toLocaleString()}
            subValue={`${Math.round(
              (customers.filter((c) => (c.usage_count || 0) > 0).length /
                customers.length) *
                100
            )}% utilization`}
            trend="up"
          />
        </div>

        {/* Filters and Controls */}
        <div className="bg-card/50 border border-border rounded-xl p-4 mb-6 flex flex-col md:flex-row gap-4 items-center">
          <div className="relative flex-1 w-full">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-muted-foreground" />
            <input
              type="text"
              placeholder="Search by email..."
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              className="w-full pl-10 pr-4 py-2 bg-background border border-border rounded-lg focus:outline-none focus:ring-2 focus:ring-primary/20 transition-all"
            />
          </div>
          <div className="flex gap-2 w-full md:w-auto">
            <select
              value={filterPlan}
              onChange={(e) => setFilterPlan(e.target.value)}
              className="bg-background border border-border rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-primary/20 transition-all font-medium"
            >
              <option value="all">All Plans</option>
              <option value="free">Free Plan</option>
              <option value="pro">Pro Plan</option>
            </select>
            <Button variant="outline" size="icon">
              <Filter className="w-4 h-4" />
            </Button>
          </div>
        </div>

        {/* Detailed Table */}
        <div className="bg-card border border-border rounded-2xl overflow-hidden shadow-sm">
          <div className="overflow-x-auto">
            <table className="w-full border-collapse">
              <thead>
                <tr className="bg-muted/30 border-b border-border text-left">
                  <th
                    className="px-6 py-4 text-xs font-semibold text-muted-foreground uppercase tracking-wider cursor-pointer hover:text-foreground transition-colors group/th"
                    onClick={() => handleSort("email")}
                  >
                    <div className="flex items-center gap-2">
                      Customer
                      <SortIcon
                        active={sortConfig.key === "email"}
                        direction={sortConfig.direction}
                      />
                    </div>
                  </th>
                  <th
                    className="px-6 py-4 text-xs font-semibold text-muted-foreground uppercase tracking-wider cursor-pointer hover:text-foreground transition-colors group/th"
                    onClick={() => handleSort("plan")}
                  >
                    <div className="flex items-center gap-2">
                      Plan
                      <SortIcon
                        active={sortConfig.key === "plan"}
                        direction={sortConfig.direction}
                      />
                    </div>
                  </th>
                  <th className="px-6 py-4 text-xs font-semibold text-muted-foreground uppercase tracking-wider min-w-[150px]">
                    Progress
                  </th>
                  <th
                    className="px-6 py-4 text-xs font-semibold text-muted-foreground uppercase tracking-wider cursor-pointer hover:text-foreground transition-colors group/th"
                    onClick={() => handleSort("session_count")}
                  >
                    <div className="flex items-center gap-2">
                      Sessions
                      <SortIcon
                        active={sortConfig.key === "session_count"}
                        direction={sortConfig.direction}
                      />
                    </div>
                  </th>
                  <th
                    className="px-6 py-4 text-xs font-semibold text-muted-foreground uppercase tracking-wider text-right cursor-pointer hover:text-foreground transition-colors group/th"
                    onClick={() => handleSort("total_duration")}
                  >
                    <div className="flex items-center justify-end gap-2">
                      Time
                      <SortIcon
                        active={sortConfig.key === "total_duration"}
                        direction={sortConfig.direction}
                      />
                    </div>
                  </th>
                  <th className="px-6 py-4 text-xs font-semibold text-muted-foreground uppercase tracking-wider text-right">
                    Status
                  </th>
                </tr>
              </thead>
              <tbody className="divide-y divide-border/50">
                {filteredCustomers.map((customer) => {
                  const plan = customer.plan || "free";
                  const limit = plan === "pro" ? 5000 : 100;
                  const percentage = Math.min(
                    ((customer.usage_count || 0) / limit) * 100,
                    100
                  );

                  return (
                    <tr
                      key={customer.id}
                      className="hover:bg-muted/20 transition-colors group"
                    >
                      <td className="px-6 py-4">
                        <div className="flex items-center gap-3">
                          <div className="w-8 h-8 rounded-full bg-primary/10 flex items-center justify-center text-primary font-bold text-xs">
                            {customer.email.charAt(0).toUpperCase()}
                          </div>
                          <div>
                            <div className="font-medium text-sm">
                              {customer.email}
                            </div>
                            <div className="text-[10px] text-muted-foreground font-mono truncate max-w-[120px]">
                              {customer.api_key.slice(0, 12)}...
                            </div>
                          </div>
                        </div>
                      </td>
                      <td className="px-6 py-4">
                        <span
                          className={cn(
                            "px-2 py-0.5 rounded text-[10px] font-bold uppercase",
                            plan === "pro"
                              ? "bg-purple-500/10 text-purple-500 border border-purple-500/20"
                              : "bg-blue-500/10 text-blue-500 border border-blue-500/20"
                          )}
                        >
                          {plan}
                        </span>
                      </td>
                      <td className="px-6 py-4">
                        <div className="space-y-1.5">
                          <div className="h-1.5 w-full bg-muted rounded-full overflow-hidden">
                            <div
                              className={cn(
                                "h-full rounded-full transition-all duration-700",
                                percentage > 90
                                  ? "bg-red-500"
                                  : percentage > 70
                                  ? "bg-orange-500"
                                  : "bg-primary"
                              )}
                              style={{ width: `${percentage}%` }}
                            />
                          </div>
                        </div>
                      </td>
                      <td className="px-6 py-4">
                        <span className="text-sm font-medium">
                          {customer.session_count || 0}
                        </span>
                      </td>
                      <td className="px-6 py-4 text-right">
                        <div className="font-semibold text-sm">
                          {Math.floor((customer.total_duration || 0) / 60)}m{" "}
                          {(customer.total_duration || 0) % 60}s
                        </div>
                        <div className="text-[10px] text-muted-foreground">
                          {customer.usage_count || 0} hits
                        </div>
                      </td>
                      <td className="px-6 py-4 text-right">
                        <div className="flex items-center justify-end gap-1.5">
                          <div
                            className={cn(
                              "w-1.5 h-1.5 rounded-full",
                              (customer.usage_count || 0) > 0
                                ? "bg-emerald-500 shadow-[0_0_8px_rgba(16,185,129,0.5)]"
                                : "bg-muted-foreground/30"
                            )}
                          />
                          <span className="text-xs text-muted-foreground">
                            {(customer.usage_count || 0) > 0
                              ? "Active"
                              : "Inactive"}
                          </span>
                        </div>
                      </td>
                    </tr>
                  );
                })}
                {filteredCustomers.length === 0 && (
                  <tr>
                    <td colSpan={6} className="px-6 py-12 text-center">
                      <div className="flex flex-col items-center gap-2">
                        <BarChart3 className="w-8 h-8 text-muted-foreground/30" />
                        <p className="text-muted-foreground">
                          No usage data found for the current filters.
                        </p>
                      </div>
                    </td>
                  </tr>
                )}
              </tbody>
            </table>
          </div>
        </div>
      </main>
    </div>
  );
}

function SortIcon({
  active,
  direction,
}: {
  active: boolean;
  direction: "asc" | "desc";
}) {
  if (!active)
    return (
      <div className="flex flex-col -space-y-1 opacity-0 group-hover/th:opacity-50 transition-opacity">
        <ChevronUp className="w-3 h-3" />
        <ChevronDown className="w-3 h-3" />
      </div>
    );
  return (
    <div className="text-primary">
      {direction === "asc" ? (
        <ChevronUp className="w-3 h-3" />
      ) : (
        <ChevronDown className="w-3 h-3" />
      )}
    </div>
  );
}

function InsightCard({
  title,
  value,
  subValue,
  trend,
}: {
  title: string;
  value: string;
  subValue: string;
  trend: "up" | "down" | "neutral";
}) {
  return (
    <div className="bg-card border border-border rounded-xl p-5 shadow-sm">
      <p className="text-xs font-medium text-muted-foreground mb-1 uppercase tracking-wider">
        {title}
      </p>
      <div className="flex items-baseline gap-2 mb-1">
        <h3 className="text-2xl font-bold">{value}</h3>
        {trend !== "neutral" && (
          <span
            className={cn(
              "text-[10px] flex items-center font-bold",
              trend === "up" ? "text-emerald-500" : "text-red-500"
            )}
          >
            {trend === "up" ? (
              <TrendingUp className="w-2.5 h-2.5 mr-0.5" />
            ) : (
              <TrendingDown className="w-2.5 h-2.5 mr-0.5" />
            )}
          </span>
        )}
      </div>
      <p className="text-[10px] text-muted-foreground">{subValue}</p>
    </div>
  );
}
