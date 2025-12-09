/**
 * NodeMapWrapper Component
 * Wrapper to dynamically import NodeMap to avoid SSR issues with Leaflet
 */

'use client';

import dynamic from 'next/dynamic';
import { PNode } from '@/lib/api';

const NodeMap = dynamic(
  () => import('./NodeMap').then((mod) => ({ default: mod.NodeMap })),
  {
    ssr: false,
    loading: () => (
      <div className="h-[500px] w-full rounded-lg border flex items-center justify-center bg-muted/50">
        <p className="text-muted-foreground">Loading map...</p>
      </div>
    ),
  }
);

interface NodeMapWrapperProps {
  nodes: PNode[];
  center?: [number, number];
  zoom?: number;
}

export function NodeMapWrapper(props: NodeMapWrapperProps) {
  return <NodeMap {...props} />;
}

