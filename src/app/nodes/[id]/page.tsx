'use client';

import { useState } from 'react';
import { useParams } from 'next/navigation';
import { motion } from 'framer-motion';
import StorageChart from '@/components/StorageChart';
import LatencyChart from '@/components/LatencyChart';
import NodeMapWrapper from '@/components/NodeMapWrapper';
import NodeHealthBadge from '@/components/NodeHealthBadge';
import { usePNode } from '@/hooks/usePNode';
import { ArrowLeft, Server, MapPin, Clock, Copy, Check, HardDrive, Activity } from 'lucide-react';
import Link from 'next/link';

export default function NodeDetail() {
  const params = useParams();
  const id = params.id as string;
  
  const { data: node, isLoading } = usePNode(id);
  const [copied, setCopied] = useState(false);

  const copyId = async () => {
    if (node) {
      await navigator.clipboard.writeText(node.id);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    }
  };

  if (isLoading) {
    return (
      <div className="flex items-center justify-center h-64">
        <div className="text-muted-foreground animate-pulse">Loading node details...</div>
      </div>
    );
  }

  if (!node) {
    return (
      <div className="flex flex-col items-center justify-center h-64 text-center">
        <Server size={48} className="text-muted-foreground/50 mb-4" />
        <h3 className="text-lg font-medium mb-1">Node not found</h3>
        <p className="text-sm text-muted-foreground mb-4">The requested node could not be found</p>
        <Link href="/nodes" className="text-primary hover:text-primary/80">
          ← Back to nodes
        </Link>
      </div>
    );
  }

  const locationStr = node.location 
    ? `${node.location.city || ''}, ${node.location.country || ''}`.replace(/^, |, $/g, '') 
    : 'Unknown';

  const formatDate = (dateStr: string) => {
    try {
      return new Date(dateStr).toLocaleString();
    } catch {
      return dateStr;
    }
  };

  return (
    <div className="space-y-4 sm:space-y-6 overflow-x-hidden">
      {/* Header */}
      <motion.div 
        className="flex flex-col sm:flex-row sm:items-center justify-between gap-4"
        initial={{ opacity: 0, y: -10 }}
        animate={{ opacity: 1, y: 0 }}
      >
        <div className="flex items-center gap-3 min-w-0">
          <Link 
            href="/nodes" 
            className="p-2 rounded-lg border border-border bg-surface hover:bg-muted/10 transition-colors shrink-0"
          >
            <ArrowLeft size={16} />
          </Link>
          <div className="min-w-0">
            <h1 className="text-xl sm:text-2xl font-bold truncate">{node.name}</h1>
            <div className="flex items-center gap-2 text-sm text-muted-foreground">
              <MapPin size={12} />
              <span className="truncate">{locationStr}</span>
            </div>
          </div>
        </div>
        <NodeHealthBadge status={node.health} />
      </motion.div>

      {/* Info Cards */}
      <motion.section 
        className="grid grid-cols-2 sm:grid-cols-4 gap-3"
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ delay: 0.1 }}
      >
        <div className="card-surface p-3">
          <div className="flex items-center gap-2 text-muted-foreground mb-2">
            <Activity size={14} />
            <span className="text-[10px] sm:text-xs uppercase tracking-wide">Latency</span>
          </div>
          <div className={`text-xl sm:text-2xl font-bold ${
            node.latency < 50 ? 'text-emerald-500' : node.latency < 100 ? 'text-amber-500' : 'text-red-500'
          }`}>
            {node.latency}<span className="text-sm font-normal text-muted-foreground ml-1">ms</span>
          </div>
        </div>
        
        <div className="card-surface p-3">
          <div className="flex items-center gap-2 text-muted-foreground mb-2">
            <HardDrive size={14} />
            <span className="text-[10px] sm:text-xs uppercase tracking-wide">Storage</span>
          </div>
          <div className="text-xl sm:text-2xl font-bold">
            {node.storage?.used || 0}<span className="text-sm font-normal text-muted-foreground ml-1">%</span>
          </div>
          <div className="w-full h-1.5 bg-muted/20 rounded-full mt-2 overflow-hidden">
            <div 
              className={`h-full rounded-full ${
                (node.storage?.used || 0) < 60 ? 'bg-emerald-500' 
                : (node.storage?.used || 0) < 80 ? 'bg-amber-500' 
                : 'bg-red-500'
              }`}
              style={{ width: `${node.storage?.used || 0}%` }}
            />
          </div>
        </div>
        
        <div className="card-surface p-3">
          <div className="flex items-center gap-2 text-muted-foreground mb-2">
            <Clock size={14} />
            <span className="text-[10px] sm:text-xs uppercase tracking-wide">Uptime</span>
          </div>
          <div className={`text-xl sm:text-2xl font-bold ${
            node.uptime > 99 ? 'text-emerald-500' : node.uptime > 95 ? 'text-amber-500' : 'text-red-500'
          }`}>
            {node.uptime}<span className="text-sm font-normal text-muted-foreground ml-1">%</span>
          </div>
        </div>
        
        <div className="card-surface p-3">
          <div className="flex items-center gap-2 text-muted-foreground mb-2">
            <Server size={14} />
            <span className="text-[10px] sm:text-xs uppercase tracking-wide">ID</span>
          </div>
          <button 
            onClick={copyId}
            className="flex items-center gap-2 text-sm font-mono truncate hover:text-primary transition-colors"
          >
            {copied ? <Check size={12} className="text-emerald-500 shrink-0" /> : <Copy size={12} className="shrink-0" />}
            <span className="truncate">{node.id}</span>
          </button>
        </div>
      </motion.section>

      {/* Charts */}
      <motion.section 
        className="grid grid-cols-1 md:grid-cols-2 gap-4"
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ delay: 0.2 }}
      >
        <div className="card-surface p-3 sm:p-4">
          <h4 className="text-xs sm:text-sm font-semibold mb-4">Storage Usage</h4>
          <StorageChart nodeId={node.id} />
        </div>
        <div className="card-surface p-3 sm:p-4">
          <h4 className="text-xs sm:text-sm font-semibold mb-4">Latency History</h4>
          <LatencyChart nodeId={node.id} />
        </div>
      </motion.section>

      {/* Map & Details */}
      <motion.section 
        className="grid grid-cols-1 lg:grid-cols-3 gap-4"
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ delay: 0.3 }}
      >
        <div className="lg:col-span-2 card-surface p-3 sm:p-4">
          <h4 className="text-xs sm:text-sm font-semibold mb-4">Node Location</h4>
          <div className="h-[200px] sm:h-[280px] rounded-lg overflow-hidden border border-border">
            <NodeMapWrapper node={node} />
          </div>
        </div>
        
        <div className="card-surface p-3 sm:p-4">
          <h4 className="text-xs sm:text-sm font-semibold mb-4">Details</h4>
          <div className="space-y-4">
            <div>
              <div className="text-[10px] sm:text-xs text-muted-foreground uppercase tracking-wide mb-1">Last Seen</div>
              <div className="text-sm font-medium">{formatDate(node.lastSeen)}</div>
            </div>
            <div>
              <div className="text-[10px] sm:text-xs text-muted-foreground uppercase tracking-wide mb-1">Total Storage</div>
              <div className="text-sm font-medium">{node.storage?.total || 0} {node.storage?.unit || 'TB'}</div>
            </div>
            <div>
              <div className="text-[10px] sm:text-xs text-muted-foreground uppercase tracking-wide mb-1">Coordinates</div>
              <div className="text-sm font-medium font-mono">
                {node.location?.lat?.toFixed(4)}, {node.location?.lng?.toFixed(4)}
              </div>
            </div>
            <div>
              <div className="text-[10px] sm:text-xs text-muted-foreground uppercase tracking-wide mb-1">Version</div>
              <div className="text-sm font-medium">{node.version || 'Unknown'}</div>
            </div>
            {node.pubkey && (
              <div>
                <div className="text-[10px] sm:text-xs text-muted-foreground uppercase tracking-wide mb-1">Pubkey</div>
                <div className="text-xs font-mono break-all text-muted-foreground">{node.pubkey}</div>
              </div>
            )}
          </div>
        </div>
      </motion.section>
    </div>
  );
}
