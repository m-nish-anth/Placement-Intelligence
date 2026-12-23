import { createFileRoute } from "@tanstack/react-router";
import { useState, useEffect, useRef } from "react";
import { motion } from "framer-motion";
import {
  Brain,
  Loader2,
  Radar,
  TrendingUp,
  Lightbulb,
  BarChart3,
  Sparkles,
} from "lucide-react";
import { SemanticSearch } from "@/components/SemanticSearch";
import { ClusterGraph } from "@/components/ClusterGraph";
import {
  fetchClusters,
  type ClusterCompany,
  type ClusterResponse,
} from "@/services/analyticsService";
import {
  BarChart,
  Bar,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  ResponsiveContainer,
  Cell,
} from "recharts";

export const Route = createFileRoute("/_dashboard/intelligence")({
  component: IntelligenceDashboard,
});

const CLUSTER_COLORS = [
  "#6366f1",
  "#10b981",
  "#f59e0b",
  "#ef4444",
  "#8b5cf6",
  "#ec4899",
  "#14b8a6",
  "#f97316",
];

function IntelligenceDashboard() {
  const [clusterData, setClusterData] = useState<ClusterResponse | null>(null);
  const [loading, setLoading] = useState(true);
  const [numClusters, setNumClusters] = useState(5);
  const graphContainerRef = useRef<HTMLDivElement>(null);
  const [graphDims, setGraphDims] = useState({ w: 600, h: 450 });

  useEffect(() => {
    loadClusters();
  }, [numClusters]);

  // Measure graph container for responsive sizing
  useEffect(() => {
    const measure = () => {
      if (graphContainerRef.current) {
        setGraphDims({
          w: graphContainerRef.current.offsetWidth,
          h: Math.max(400, graphContainerRef.current.offsetHeight),
        });
      }
    };
    measure();
    window.addEventListener("resize", measure);
    return () => window.removeEventListener("resize", measure);
  }, []);

  const loadClusters = async () => {
    setLoading(true);
    try {
      const data = await fetchClusters(numClusters, true);
      setClusterData(data);
    } finally {
      setLoading(false);
    }
  };

  // Build chart data for viability distribution
  const viabilityChartData = (clusterData?.clusters || [])
    .map((c) => ({
      name: (c.name || "?").slice(0, 14),
      viability: c.viability_score || 0,
      cluster_id: c.cluster_id,
    }))
    .sort((a, b) => b.viability - a.viability)
    .slice(0, 15);

  // Cluster summary stats
  const clusterSummary: Record<
    number,
    { count: number; avgViability: number }
  > = {};
  (clusterData?.clusters || []).forEach((c) => {
    if (!clusterSummary[c.cluster_id]) {
      clusterSummary[c.cluster_id] = { count: 0, avgViability: 0 };
    }
    clusterSummary[c.cluster_id].count++;
    clusterSummary[c.cluster_id].avgViability += c.viability_score || 0;
  });
  Object.values(clusterSummary).forEach((s) => {
    s.avgViability = Math.round(s.avgViability / s.count);
  });

  return (
    <div className="space-y-8">
      {/* Header */}
      <div className="flex flex-col md:flex-row md:items-end justify-between gap-4">
        <div className="space-y-1">
          <h1 className="text-3xl font-black text-[var(--foreground)] uppercase tracking-tight flex items-center gap-3">
            <Brain className="h-7 w-7 text-[var(--primary)]" />
            Semantic{" "}
            <span className="text-[var(--primary)]">Intelligence</span>
          </h1>
          <p className="text-[10px] text-[var(--muted)] uppercase tracking-[0.4em] font-black">
            Vector Analytics · ML Clustering · Predictive Scoring
          </p>
        </div>
        <div className="flex gap-3 items-center">
          <div className="px-4 py-2 bg-[var(--surface)] border border-[var(--border)] rounded-xl flex items-center gap-3">
            <div className="h-2 w-2 rounded-full bg-emerald-500 animate-pulse" />
            <span className="text-[9px] font-bold text-[var(--foreground)] uppercase tracking-widest">
              {clusterData?.total_companies || 0} Embedded Companies
            </span>
          </div>
        </div>
      </div>

      {/* Semantic Search Bar */}
      <motion.div
        initial={{ opacity: 0, y: 10 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ delay: 0.1 }}
        className="max-w-2xl"
      >
        <SemanticSearch />
      </motion.div>

      {/* Analytics Metrics */}
      <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
        {[
          {
            icon: Radar,
            label: "Total Clusters",
            value: clusterData?.num_clusters || 0,
            color: "#6366f1",
          },
          {
            icon: BarChart3,
            label: "Embedded Companies",
            value: clusterData?.total_companies || 0,
            color: "#10b981",
          },
          {
            icon: TrendingUp,
            label: "Avg Viability",
            value:
              clusterData?.clusters?.length
                ? Math.round(
                    (clusterData.clusters.reduce(
                      (s, c) => s + (c.viability_score || 0),
                      0
                    ) /
                      clusterData.clusters.length) *
                      10
                  ) / 10
                : 0,
            color: "#f59e0b",
          },
          {
            icon: Lightbulb,
            label: "Analytics Level",
            value: "3-Tier",
            color: "#8b5cf6",
          },
        ].map((m, i) => (
          <motion.div
            key={m.label}
            initial={{ opacity: 0, y: 15 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.15 + i * 0.05 }}
            className="p-5 bg-[var(--surface)] border border-[var(--border)] rounded-2xl space-y-2 relative group"
          >
            <m.icon className="h-4 w-4" style={{ color: m.color }} />
            <div className="text-[9px] font-black uppercase tracking-widest text-[var(--muted)] flex items-center gap-1">
              {m.label}
              {m.label === "Avg Viability" && (
                <div className="hidden group-hover:block absolute bottom-full mb-2 left-0 w-48 p-2 bg-[var(--background)] border border-[var(--border)] rounded-lg text-[9px] normal-case tracking-normal shadow-xl z-10 text-[var(--foreground)] text-left">
                  Dynamically computed based on ML cluster density and node proximity to the centroid.
                </div>
              )}
            </div>
            <div className="text-2xl font-black text-[var(--foreground)]">
              {m.value}
              {m.label === "Avg Viability" && <span className="text-sm font-bold text-[var(--muted)] ml-1">%</span>}
            </div>
          </motion.div>
        ))}
      </div>

      {loading ? (
        <div className="flex flex-col items-center justify-center py-20 gap-4">
          <Loader2 className="h-8 w-8 text-[var(--primary)] animate-spin" />
          <p className="text-[10px] font-black uppercase tracking-[0.3em] text-[var(--muted)]">
            Computing Vector Clusters...
          </p>
        </div>
      ) : (
        <>
          {/* Cluster Graph + Cluster Summary */}
          <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
            {/* Force Graph */}
            <motion.div
              ref={graphContainerRef}
              initial={{ opacity: 0, scale: 0.97 }}
              animate={{ opacity: 1, scale: 1 }}
              transition={{ delay: 0.3 }}
              className="lg:col-span-2 bg-[var(--surface)] border border-[var(--border)] rounded-3xl overflow-hidden relative"
              style={{ minHeight: 450 }}
            >
              <div className="absolute top-4 right-4 z-10 flex flex-col gap-1.5 bg-[var(--surface)]/80 backdrop-blur-md p-3 rounded-xl border border-[var(--border)] max-w-sm pointer-events-none text-right">
                <div className="flex items-center justify-end gap-2">
                  <Sparkles className="h-3.5 w-3.5 text-[var(--primary)]" />
                  <span className="text-[9px] font-black uppercase tracking-[0.2em] text-[var(--foreground)]">
                    Innovation Clustering — Force Directed Graph
                  </span>
                </div>
                <p className="text-[10px] text-[var(--muted)] leading-relaxed font-medium">
                  <strong>How to use this (3D):</strong> Companies are grouped by semantic similarity using Machine Learning. The X, Y, and Z coordinates represent multidimensional <strong>semantic proximity</strong>—companies placed closer together in 3D space share highly similar domains and business models. Drag to rotate the 3D constellation, scroll to zoom, and hover over nodes to see their viability.
                </p>
                <div className="mt-2 flex flex-col gap-1.5 text-[9px] font-mono text-[var(--muted)] bg-[var(--background)] p-2 rounded-lg border border-[var(--border)] text-right">
                  <div className="flex items-center justify-end gap-2"><span className="text-[var(--primary)] font-black">X-Axis</span> Semantic Domain Drift</div>
                  <div className="flex items-center justify-end gap-2"><span className="text-[#10b981] font-black">Y-Axis</span> Market Positioning Vector</div>
                  <div className="flex items-center justify-end gap-2"><span className="text-[#f59e0b] font-black">Z-Axis</span> Predictive Innovation Score</div>
                </div>
              </div>
              <ClusterGraph
                data={clusterData?.clusters || []}
                width={graphDims.w}
                height={graphDims.h}
              />
            </motion.div>

            {/* Cluster Summary */}
            <motion.div
              initial={{ opacity: 0, x: 15 }}
              animate={{ opacity: 1, x: 0 }}
              transition={{ delay: 0.4 }}
              className="bg-[var(--surface)] border border-[var(--border)] rounded-3xl p-6 space-y-4"
            >
              <div className="flex items-center gap-2">
                <Radar className="h-4 w-4 text-[var(--primary)]" />
                <h3 className="text-[10px] font-black uppercase tracking-widest text-[var(--foreground)]">
                  Cluster Breakdown
                </h3>
              </div>

              <div className="flex items-center gap-2">
                <label className="text-[9px] font-bold text-[var(--muted)] uppercase tracking-wider">
                  Clusters:
                </label>
                <select
                  value={numClusters}
                  onChange={(e) => setNumClusters(parseInt(e.target.value))}
                  className="bg-[var(--background)] border border-[var(--border)] rounded-lg px-2 py-1 text-xs font-bold text-[var(--foreground)]"
                >
                  {[3, 4, 5, 6, 7, 8].map((n) => (
                    <option key={n} value={n}>
                      {n}
                    </option>
                  ))}
                </select>
              </div>

              <div className="space-y-2 max-h-[350px] overflow-y-auto">
                {Object.entries(clusterSummary).map(([cid, stats]) => (
                  <div
                    key={cid}
                    className="p-3 bg-[var(--background)] border border-[var(--border)] rounded-xl flex items-center justify-between"
                  >
                    <div className="flex items-center gap-3">
                      <div
                        className="w-3 h-3 rounded-full"
                        style={{
                          backgroundColor:
                            CLUSTER_COLORS[parseInt(cid) % CLUSTER_COLORS.length],
                        }}
                      />
                      <span className="text-xs font-bold text-[var(--foreground)]">
                        Cluster {parseInt(cid) + 1}
                      </span>
                    </div>
                    <div className="flex items-center gap-4">
                      <span className="text-[10px] font-mono text-[var(--muted)]">
                        {stats.count} co.
                      </span>
                      <span className="text-[10px] font-mono font-bold text-[var(--primary)]">
                        {stats.avgViability}% avg
                      </span>
                    </div>
                  </div>
                ))}
              </div>
            </motion.div>
          </div>

          {/* Viability Bar Chart */}
          {viabilityChartData.length > 0 && (
            <motion.div
              initial={{ opacity: 0, y: 15 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: 0.5 }}
              className="bg-[var(--surface)] border border-[var(--border)] rounded-3xl p-6 space-y-4"
            >
              <div className="flex items-center gap-2">
                <TrendingUp className="h-4 w-4 text-[var(--primary)]" />
                <h3 className="text-[10px] font-black uppercase tracking-widest text-[var(--foreground)]">
                  Predictive Viability Scores
                </h3>
                <span className="text-[9px] text-[var(--muted)] ml-2">
                  — ML-Powered
                </span>
              </div>
              <ResponsiveContainer width="100%" height={280}>
                <BarChart data={viabilityChartData}>
                  <CartesianGrid
                    strokeDasharray="3 3"
                    stroke="rgba(128,128,128,0.1)"
                  />
                  <XAxis
                    dataKey="name"
                    tick={{ fontSize: 9, fill: "rgba(128,128,128,0.7)" }}
                    tickLine={false}
                    axisLine={false}
                  />
                  <YAxis
                    tick={{ fontSize: 9, fill: "rgba(128,128,128,0.7)" }}
                    tickLine={false}
                    axisLine={false}
                    domain={[0, 100]}
                  />
                  <Tooltip
                    contentStyle={{
                      backgroundColor: "var(--surface)",
                      border: "1px solid var(--border)",
                      borderRadius: 12,
                      fontSize: 11,
                    }}
                  />
                  <Bar
                    dataKey="viability"
                    name="Viability Score"
                    radius={[6, 6, 0, 0]}
                  >
                    {viabilityChartData.map((entry, index) => (
                      <Cell
                        key={`cell-${index}`}
                        fill={
                          CLUSTER_COLORS[
                            entry.cluster_id % CLUSTER_COLORS.length
                          ]
                        }
                        fillOpacity={0.85}
                      />
                    ))}
                  </Bar>
                </BarChart>
              </ResponsiveContainer>
            </motion.div>
          )}

          {/* Empty State */}
          {(!clusterData?.clusters || clusterData.clusters.length === 0) && (
            <div className="text-center py-16 space-y-4">
              <Brain className="h-12 w-12 text-[var(--muted)] mx-auto opacity-30" />
              <h3 className="text-sm font-black uppercase tracking-wider text-[var(--muted)]">
                No Embedded Companies Yet
              </h3>
              <p className="text-[10px] text-[var(--muted)] max-w-md mx-auto leading-relaxed">
                Run the LangGraph pipeline to research companies. Each completed
                run will automatically generate a vector embedding and appear
                here for semantic analysis.
              </p>
            </div>
          )}
        </>
      )}
    </div>
  );
}
