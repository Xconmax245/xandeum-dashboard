'use client';

import { useState, useMemo } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import NodeTable from '@/components/NodeTable';
import NodeCard from '@/components/NodeCard';
import { usePNodes } from '@/hooks/usePNodes';
import type { PNode } from '@/lib/xandeum';
import { Grid, List, Search, X, RefreshCw, Server } from 'lucide-react';

type ViewMode = 'table' | 'grid';
type HealthFilter = 'all' | 'healthy' | 'degraded' | 'down';

export default function NodesPage() {
  const [view, setView] = useState<ViewMode>('table');
  const [searchQuery, setSearchQuery] = useState('');
  const [healthFilter, setHealthFilter] = useState<HealthFilter>('all');
  
  // Use React Query hook
  const { data, isLoading, refetch, isRefetching } = usePNodes({
    health: healthFilter !== 'all' ? healthFilter : undefined,
  });

  const nodes = data?.nodes ?? [];

  const filteredNodes = useMemo(() => {
    let result = nodes;

    if (searchQuery.trim()) {
      const query = searchQuery.toLowerCase();
      result = result.filter(n =>
        n.name.toLowerCase().includes(query) ||
        n.id.toLowerCase().includes(query) ||
        n.location?.city?.toLowerCase().includes(query) ||
        n.location?.country?.toLowerCase().includes(query)
      );
    }

    return result;
  }, [nodes, searchQuery]);

  const healthCounts = {
    all: nodes.length,
    healthy: nodes.filter(n => n.health === 'healthy').length,
    degraded: nodes.filter(n => n.health === 'degraded').length,
    down: nodes.filter(n => n.health === 'down').length,
  };

  const hasActiveFilters = searchQuery.trim() || healthFilter !== 'all';

  const clearFilters = () => {
    setSearchQuery('');
    setHealthFilter('all');
  };

  return (
    <div className="space-y-4 sm:space-y-6 overflow-x-hidden">
      {/* Header */}
      <motion.div 
        className="flex flex-col gap-4"
        initial={{ opacity: 0, y: -10 }}
        animate={{ opacity: 1, y: 0 }}
      >
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <h1 className="text-xl sm:text-2xl font-bold flex items-center gap-2">
              <Server size={24} className="text-primary" />
              Nodes
            </h1>
            <p className="text-xs sm:text-sm text-muted-foreground mt-1">
              {filteredNodes.length} of {nodes.length} nodes
            </p>
          </div>
          
          <div className="flex items-center gap-2">
            {/* Refresh */}
            <button
              onClick={() => refetch()}
              disabled={isLoading || isRefetching}
              className="p-2 rounded-lg border border-border bg-surface hover:bg-muted/10 transition-colors disabled:opacity-50"
              aria-label="Refresh nodes"
            >
              <RefreshCw size={16} className={isLoading || isRefetching ? 'animate-spin' : ''} />
            </button>

            {/* Export */}
            <button
              onClick={() => {
                const headers = ['ID', 'Name', 'City', 'Country', 'Status', 'Latency (ms)', 'Uptime (%)', 'Storage Used (%)', 'Version', 'Pubkey'];
                const csvContent = [
                  headers.join(','),
                  ...filteredNodes.map(n => [
                    n.id,
                    `"${n.name}"`,
                    `"${n.location?.city || ''}"`,
                    `"${n.location?.country || ''}"`,
                    n.health,
                    n.latency,
                    n.uptime,
                    n.storage?.used || 0,
                    n.version || '',
                    n.pubkey || ''
                  ].join(','))
                ].join('\n');

                const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
                const link = document.createElement('a');
                if (link.download !== undefined) {
                  const url = URL.createObjectURL(blob);
                  link.setAttribute('href', url);
                  link.setAttribute('download', `pnodes_export_${new Date().toISOString().split('T')[0]}.csv`);
                  link.style.visibility = 'hidden';
                  document.body.appendChild(link);
                  link.click();
                  document.body.removeChild(link);
                }
              }}
              disabled={filteredNodes.length === 0}
              className="p-2 rounded-lg border border-border bg-surface hover:bg-muted/10 transition-colors disabled:opacity-50"
              aria-label="Export CSV"
              title="Export to CSV"
            >
              <svg xmlns="http://www.w3.org/2000/svg" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4"/><polyline points="7 10 12 15 17 10"/><line x1="12" x2="12" y1="15" y2="3"/></svg>
            </button>

            {/* View Toggle */}
            <div className="flex items-center bg-surface border border-border rounded-lg p-1">
              <button 
                onClick={() => setView('table')} 
                aria-pressed={view === 'table'} 
                className={`p-2 rounded-md transition-colors ${
                  view === 'table' 
                    ? 'bg-primary text-primary-foreground' 
                    : 'text-muted-foreground hover:text-foreground hover:bg-muted/10'
                }`}
              >
                <List size={16} />
              </button>
              <button 
                onClick={() => setView('grid')} 
                aria-pressed={view === 'grid'} 
                className={`p-2 rounded-md transition-colors ${
                  view === 'grid' 
                    ? 'bg-primary text-primary-foreground' 
                    : 'text-muted-foreground hover:text-foreground hover:bg-muted/10'
                }`}
              >
                <Grid size={16} />
              </button>
            </div>
          </div>
        </div>

        {/* Search & Filters */}
        <div className="flex flex-col sm:flex-row gap-3">
          {/* Search */}
          <div className="relative flex-1">
            <Search size={14} className="absolute left-3 top-1/2 -translate-y-1/2 text-muted-foreground" />
            <input
              type="text"
              placeholder="Search by name, ID, or location..."
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              className="w-full pl-9 pr-8 py-2.5 rounded-lg bg-surface border border-border text-sm placeholder:text-muted-foreground focus:ring-2 focus:ring-primary/20 focus:border-primary transition-all"
            />
            {searchQuery && (
              <button
                onClick={() => setSearchQuery('')}
                className="absolute right-3 top-1/2 -translate-y-1/2 text-muted-foreground hover:text-foreground"
              >
                <X size={14} />
              </button>
            )}
          </div>

          {/* Health Filters */}
          <div className="flex flex-wrap gap-2">
            {(['all', 'healthy', 'degraded', 'down'] as HealthFilter[]).map((status) => (
              <button
                key={status}
                onClick={() => setHealthFilter(status)}
                className={`px-3 py-2 rounded-lg text-xs sm:text-sm font-medium transition-colors whitespace-nowrap ${
                  healthFilter === status
                    ? status === 'healthy' ? 'bg-emerald-500 text-white'
                    : status === 'degraded' ? 'bg-amber-500 text-white'
                    : status === 'down' ? 'bg-red-500 text-white'
                    : 'bg-primary text-primary-foreground'
                    : 'bg-surface border border-border text-muted-foreground hover:bg-muted/10'
                }`}
              >
                {status === 'all' ? 'All' : status.charAt(0).toUpperCase() + status.slice(1)}
                <span className="ml-1 opacity-75">({status === 'all' ? (data?.total ?? 0) : healthCounts[status]})</span>
              </button>
            ))}

            {hasActiveFilters && (
              <button
                onClick={clearFilters}
                className="px-3 py-2 rounded-lg text-xs sm:text-sm font-medium bg-surface border border-border text-muted-foreground hover:bg-muted/10 transition-colors"
              >
                <X size={14} className="inline mr-1" />
                Clear
              </button>
            )}
          </div>
        </div>
      </motion.div>

      {/* Content */}
      <AnimatePresence mode="wait">
        {isLoading ? (
          <motion.div
            key="loading"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="flex items-center justify-center h-64"
          >
            <div className="text-muted-foreground animate-pulse">Loading nodes...</div>
          </motion.div>
        ) : filteredNodes.length === 0 ? (
          <motion.div
            key="empty"
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0 }}
            className="flex flex-col items-center justify-center h-64 text-center"
          >
            <Server size={48} className="text-muted-foreground/50 mb-4" />
            <h3 className="text-lg font-medium mb-1">No nodes found</h3>
            <p className="text-sm text-muted-foreground mb-4">
              {hasActiveFilters 
                ? 'Try adjusting your search or filters'
                : 'No nodes available in the network'}
            </p>
            {hasActiveFilters && (
              <button
                onClick={clearFilters}
                className="px-4 py-2 rounded-lg bg-primary text-primary-foreground text-sm font-medium hover:bg-primary/90 transition-colors"
              >
                Clear Filters
              </button>
            )}
          </motion.div>
        ) : view === 'table' ? (
          <motion.div
            key="table"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
          >
            <NodeTable nodes={filteredNodes} />
          </motion.div>
        ) : (
          <motion.div
            key="grid"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-3 sm:gap-4"
          >
            {filteredNodes.map((node, i) => (
              <motion.div
                key={node.id}
                initial={{ opacity: 0, y: 20 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ delay: i * 0.05 }}
              >
                <NodeCard node={node} />
              </motion.div>
            ))}
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}
