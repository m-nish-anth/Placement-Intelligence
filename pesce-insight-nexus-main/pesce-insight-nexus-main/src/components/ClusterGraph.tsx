import { useRef, useCallback, useEffect, useState, lazy, Suspense } from "react";
import type { ClusterCompany } from "@/services/analyticsService";

// Lazy load ForceGraph3D because it relies on window/WebGL and crashes during SSR
const ForceGraph3D = lazy(() => import("react-force-graph-3d"));

const CLUSTER_COLORS = [
  "#6366f1", // indigo
  "#10b981", // emerald
  "#f59e0b", // amber
  "#ef4444", // red
  "#8b5cf6", // violet
  "#ec4899", // pink
  "#14b8a6", // teal
  "#f97316", // orange
];

interface Props {
  data: ClusterCompany[];
  width?: number;
  height?: number;
}

export function ClusterGraph({ data, width, height }: Props) {
  const graphRef = useRef<any>(null);

  // Build nodes and links from cluster data
  const graphData = useCallback(() => {
    if (!data || data.length === 0) return { nodes: [], links: [] };

    const nodes: any[] = data.map((c) => ({
      id: c.company_id.toString(),
      name: c.name || "Unknown",
      cluster_id: c.cluster_id,
      viability: c.viability_score || 0,
      val: Math.max(3, (c.viability_score || 50) / 10),
      isCenter: false,
    }));

    // Create links between companies in the same cluster using a Star Topology
    const links: { source: string; target: string }[] = [];
    const clusterGroups: Record<number, string[]> = {};
    
    data.forEach((c) => {
      const cid = c.cluster_id;
      if (!clusterGroups[cid]) clusterGroups[cid] = [];
      clusterGroups[cid].push(c.company_id.toString());
    });

    Object.entries(clusterGroups).forEach(([cidStr, members]) => {
      const cid = parseInt(cidStr);
      if (members.length > 0) {
        // Create an invisible center node for the cluster
        const centerId = `center-${cid}`;
        nodes.push({
          id: centerId,
          name: `Cluster ${cid + 1} Center`,
          cluster_id: cid,
          viability: 0,
          val: 0.1, // tiny size
          isCenter: true,
        });

        // Connect all members of this cluster to the center
        members.forEach((memberId) => {
          links.push({ source: memberId, target: centerId });
        });
      }
    });

    // Connect all cluster centers together to form a cohesive constellation
    // This prevents disjoint clusters from repelling each other into the void (wasting space)
    const clusterIds = Object.keys(clusterGroups).map(id => parseInt(id));
    for (let i = 0; i < clusterIds.length; i++) {
      for (let j = i + 1; j < clusterIds.length; j++) {
        if (clusterGroups[clusterIds[i]].length > 0 && clusterGroups[clusterIds[j]].length > 0) {
          links.push({
            source: `center-${clusterIds[i]}`,
            target: `center-${clusterIds[j]}`
          });
        }
      }
    }

    return { nodes, links };
  }, [data]);

  const [mounted, setMounted] = useState(false);

  useEffect(() => {
    setMounted(true);
  }, []);

  // Zoom to fit on mount
  useEffect(() => {
    const timer = setTimeout(() => {
      if (graphRef.current) {
        // ForceGraph3D doesn't have a direct zoomToFit, but we can set camera position
        graphRef.current.cameraPosition({ z: 600 });
      }
    }, 500);
    return () => clearTimeout(timer);
  }, [data]);

  const gd = graphData();
  
  if (!mounted) {
    return <div className="h-full w-full flex items-center justify-center animate-pulse" style={{ height: height || 450 }} />;
  }

  if (gd.nodes.length === 0) {
    return (
      <div className="h-full w-full flex items-center justify-center" style={{ height: height || 450 }}>
        <p className="text-[10px] text-[var(--muted)] font-mono uppercase tracking-widest">
          No Cluster Data Available
        </p>
      </div>
    );
  }

  return (
    <div style={{ position: 'relative', height: height || 450 }}>
      <Suspense fallback={<div className="h-full w-full flex items-center justify-center animate-pulse" style={{ height: height || 450 }}>Loading 3D Engine...</div>}>
        <ForceGraph3D
          ref={graphRef}
          graphData={gd}
          width={width}
          height={height || 450}
          nodeLabel={(node: any) =>
            `${node.name} — Viability: ${node.viability?.toFixed(1)}%`
          }
          nodeVisibility={(node: any) => !node.isCenter}
          nodeColor={(node: any) =>
            CLUSTER_COLORS[node.cluster_id % CLUSTER_COLORS.length]
          }
          nodeVal={(node: any) => node.val}
          nodeOpacity={0.9}
          nodeResolution={16}
          linkVisibility={(link: any) => !(link.source.isCenter && link.target.isCenter)}
          linkColor={() => "#6366f1"}
          linkOpacity={0.15}
          linkWidth={1}
          d3VelocityDecay={0.3}
          cooldownTicks={150}
          backgroundColor="rgba(0,0,0,0)"
          onEngineTick={() => {
            if (graphRef.current) {
              graphRef.current.d3Force('charge').strength(-400);
              graphRef.current.d3Force('link').distance((link: any) => 
                link.source.isCenter && link.target.isCenter ? 200 : 50
              );
            }
          }}
          onEngineStop={() => {
            if (graphRef.current) {
              graphRef.current.zoomToFit(600, 50);
            }
          }}
        />
      </Suspense>
    </div>
  );
}
