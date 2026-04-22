"use client";

import {
  ReactFlow,
  Background,
  Controls,
  MiniMap,
  type Node,
  type Edge,
  useNodesState,
  useEdgesState,
  Handle,
  Position,
  type NodeProps,
} from "@xyflow/react";
import "@xyflow/react/dist/style.css";
import type { TopologyData } from "@/types";
import { useEffect, useMemo } from "react";

interface TopologyViewerProps {
  data: TopologyData;
  onNodeConfirm?: (nodeId: string, data: Record<string, unknown>) => void;
  editable?: boolean;
}

function CustomNode({ data }: NodeProps) {
  return (
    <div className="px-4 py-2.5 rounded-xl border-2 border-primary/30 bg-card shadow-md min-w-[140px] hover:shadow-lg transition-shadow">
      <Handle type="target" position={Position.Top} className="!bg-primary !w-2 !h-2" />
      <div className="text-sm font-semibold text-primary text-center">{data.label as string}</div>
      {Object.entries(data)
        .filter(([key]) => key !== "label")
        .slice(0, 3)
        .map(([key, value]) => (
          <div key={key} className="text-[10px] text-muted-foreground mt-0.5 text-center">
            {key}: {String(value)}
          </div>
        ))}
      <Handle type="source" position={Position.Bottom} className="!bg-primary !w-2 !h-2" />
    </div>
  );
}

const nodeTypes = { custom: CustomNode };

function topologyToNodes(data: TopologyData): Node[] {
  return data.layers.map((layer, index) => ({
    id: `node-${index}`,
    type: "custom",
    position: { x: 250, y: index * 120 },
    data: { label: layer.name, ...layer.params },
  }));
}

function topologyToEdges(data: TopologyData): Edge[] {
  const edges: Edge[] = [];
  data.layers.forEach((layer, index) => {
    if (index < data.layers.length - 1) {
      edges.push({
        id: `edge-${index}`,
        source: `node-${index}`,
        target: `node-${index + 1}`,
        animated: true,
        style: { stroke: "oklch(0.55 0.2 265)", strokeWidth: 2 },
      });
    }
  });
  return edges;
}

export function TopologyViewer({ data, editable = false }: TopologyViewerProps) {
  const initialNodes = useMemo(() => topologyToNodes(data), [data]);
  const initialEdges = useMemo(() => topologyToEdges(data), [data]);

  const [nodes, setNodes, onNodesChange] = useNodesState(initialNodes);
  const [edges, setEdges, onEdgesChange] = useEdgesState(initialEdges);

  useEffect(() => {
    setNodes(topologyToNodes(data));
    setEdges(topologyToEdges(data));
  }, [data, setNodes, setEdges]);

  return (
    <div className="w-full h-full border rounded-xl overflow-hidden bg-card">
      <ReactFlow
        nodes={nodes}
        edges={edges}
        onNodesChange={editable ? onNodesChange : undefined}
        onEdgesChange={editable ? onEdgesChange : undefined}
        nodeTypes={nodeTypes}
        fitView
        fitViewOptions={{ padding: 0.3 }}
        proOptions={{ hideAttribution: true }}
      >
        <Background color="oklch(0.91 0.01 265)" gap={20} />
        <Controls className="!shadow-md !rounded-lg !border" />
        <MiniMap
          nodeColor="oklch(0.55 0.2 265)"
          maskColor="oklch(0 0 0 / 10%)"
          className="!shadow-md !rounded-lg !border"
        />
      </ReactFlow>
    </div>
  );
}
