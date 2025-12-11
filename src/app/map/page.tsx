'use client';

import { useState, Suspense, useMemo } from 'react';
import { motion } from 'framer-motion';
import { usePNodes } from '@/hooks/usePNodes';
import type { PNode } from '@/lib/xandeum';
import NodeMapWrapper from '@/components/NodeMapWrapper';
import NodeHealthBadge from '@/components/NodeHealthBadge';
import { Search, RefreshCw, MapPin } from 'lucide-react';
import Link from 'next/link';

type FilterStatus = 'all' | 'healthy' | 'degraded' | 'down';

export default function MapPage() {
  const [searchQuery, setSearchQuery] = useState('');
  const [statusFilter, setStatusFilter] = useState<FilterStatus>('all');
  const [selectedNode, setSelectedNode] = useState<PNode | null>(null);

  // Use React Query hook
  const { data, isLoading, refetch, isRefetching } = usePNodes({
    health: statusFilter !== 'all' ? statusFilter : undefined,
  });

  const nodes = data?.nodes ?? [];

  // Filter nodes based on search query
  const filteredNodes = useMemo(() => {
    let result = nodes;

    if (searchQuery) {
      const query = searchQuery.toLowerCase();
      result = result.filter(n => 
        n.name.toLowerCase().includes(query) ||
        n.id.toLowerCase().includes(query) ||
        (n.location?.city?.toLowerCase().includes(query)) ||
        (n.location?.country?.toLowerCase().includes(query))
      );
    }

    return result;
  }, [nodes, searchQuery]);

  const statusCounts = {
    all: nodes.length,
    healthy: nodes.filter(n => n.health === 'healthy').length,
    degraded: nodes.filter(n => n.health === 'degraded').length,
    down: nodes.filter(n => n.health === 'down').length,
  };

  return (
    <div className="h-[calc(100vh-80px)] flex flex-col">
      {/* Header */}
      <motion.div 
        className="p-4 border-b border-border bg-surface"
        initial={{ opacity: 0, y: -10 }}
        animate={{ opacity: 1, y: 0 }}
      >
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div>
            <h1 className="text-xl font-bold">Network Map</h1>
            <p className="text-sm text-muted-foreground">
              {filteredNodes.length} of {nodes.length} nodes visible
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            {/* Search */}
            <div className="relative flex-1 sm:flex-none">
              <Search size={14} className="absolute left-3 top-1/2 -translate-y-1/2 text-muted-foreground" />
              <input
                type="text"
                placeholder="Search nodes..."
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                className="pl-9 pr-3 py-2 rounded-lg bg-muted/10 border border-border text-sm w-full sm:w-[200px] focus:ring-2 focus:ring-primary/20"
              />
            </div>

            {/* Status Filter */}
            <div className="flex items-center gap-1 bg-muted/10 rounded-lg p-1">
              {(['all', 'healthy', 'degraded', 'down'] as FilterStatus[]).map((status) => (
                <button
                  key={status}
                  onClick={() => setStatusFilter(status)}
                  className={`px-2 py-1.5 rounded-md text-xs font-medium transition-colors ${
                    statusFilter === status 
                      ? 'bg-primary text-primary-foreground' 
                      : 'text-muted-foreground hover:bg-muted/20'
                  }`}
                >
                  {status.charAt(0).toUpperCase() + status.slice(1)} ({status === 'all' ? (data?.total ?? 0) : statusCounts[status]})
                </button>
              ))}
            </div>

            {/* Refresh */}
            <button
              onClick={() => refetch()}
              disabled={isLoading || isRefetching}
              className="p-2 rounded-lg hover:bg-muted/10 transition-colors disabled:opacity-50"
              aria-label="Refresh"
            >
              <RefreshCw size={16} className={isLoading || isRefetching ? 'animate-spin' : ''} />
            </button>
          </div>
        </div>
      </motion.div>

      {/* Map and Sidebar */}
      <div className="flex-1 flex flex-col lg:flex-row overflow-hidden">
        {/* Map */}
        <div className="flex-1 relative">
          {isLoading ? (
            <div className="absolute inset-0 flex items-center justify-center bg-muted/5">
              <div className="animate-pulse text-muted-foreground">Loading map...</div>
            </div>
          ) : (
            <Suspense fallback={<div className="h-full flex items-center justify-center">Loading...</div>}>
              <NodeMapWrapper nodes={filteredNodes} onNodeClick={setSelectedNode} />
            </Suspense>
          )}
        </div>

        {/* Node List Sidebar */}
        <motion.aside 
          className="w-full lg:w-80 border-t lg:border-t-0 lg:border-l border-border bg-surface overflow-auto max-h-[250px] lg:max-h-none"
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
        >
          <div className="p-3 border-b border-border">
            <h2 className="text-sm font-semibold">Nodes ({filteredNodes.length})</h2>
          </div>
          <div className="divide-y divide-border">
            {filteredNodes.map((node) => (
              <Link
                key={node.id}
                href={`/nodes/${node.id}`}
                className={`flex items-center gap-3 p-3 hover:bg-muted/5 transition-colors ${
                  selectedNode?.id === node.id ? 'bg-primary/5' : ''
                }`}
              >
                <div className="p-1.5 rounded-md bg-primary/10">
                  <MapPin size={12} className="text-primary" />
                </div>
                <div className="flex-1 min-w-0">
                  <div className="text-sm font-medium truncate">{node.name}</div>
                  <div className="text-xs text-muted-foreground truncate">
                    {node.location?.city}, {node.location?.country}
                  </div>
                </div>
                <NodeHealthBadge status={node.health} />
              </Link>
            ))}
          </div>
        </motion.aside>
      </div>
    </div>
  );
}
