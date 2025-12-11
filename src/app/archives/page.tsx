'use client';

import { useState } from 'react';
import { motion } from 'framer-motion';
import { Archive, Calendar, Server, Download, ChevronDown, AlertCircle, CheckCircle, Check } from 'lucide-react';
import NodeHealthBadge from '@/components/NodeHealthBadge';

type ArchiveEvent = {
  id: string;
  nodeId: string;
  nodeName: string;
  type: 'status_change' | 'maintenance' | 'alert' | 'recovery';
  oldStatus?: string;
  newStatus?: string;
  message: string;
  timestamp: string;
};

const mockArchiveEvents: ArchiveEvent[] = [
  { id: 'evt-001', nodeId: 'node-eta-07', nodeName: 'Eta Backup', type: 'status_change', oldStatus: 'healthy', newStatus: 'down', message: 'Node went offline due to network connectivity issues', timestamp: '2024-12-10T08:30:00Z' },
  { id: 'evt-002', nodeId: 'node-delta-04', nodeName: 'Delta Relay', type: 'status_change', oldStatus: 'healthy', newStatus: 'degraded', message: 'High latency detected, investigating root cause', timestamp: '2024-12-10T06:15:00Z' },
  { id: 'evt-003', nodeId: 'node-alpha-01', nodeName: 'Alpha Primary', type: 'maintenance', message: 'Scheduled maintenance completed successfully', timestamp: '2024-12-09T22:00:00Z' },
  { id: 'evt-004', nodeId: 'node-beta-02', nodeName: 'Beta Edge', type: 'recovery', oldStatus: 'degraded', newStatus: 'healthy', message: 'Node recovered after storage optimization', timestamp: '2024-12-09T14:30:00Z' },
  { id: 'evt-005', nodeId: 'node-gamma-03', nodeName: 'Gamma Core', type: 'alert', message: 'Storage usage exceeded 80% threshold', timestamp: '2024-12-09T10:45:00Z' },
  { id: 'evt-006', nodeId: 'node-epsilon-05', nodeName: 'Epsilon Hub', type: 'maintenance', message: 'Firmware update applied', timestamp: '2024-12-08T18:00:00Z' },
  { id: 'evt-007', nodeId: 'node-zeta-06', nodeName: 'Zeta Gateway', type: 'status_change', oldStatus: 'down', newStatus: 'healthy', message: 'Node successfully restarted after power outage', timestamp: '2024-12-08T12:00:00Z' },
  { id: 'evt-008', nodeId: 'node-theta-08', nodeName: 'Theta Archive', type: 'alert', message: 'Unusual network traffic pattern detected', timestamp: '2024-12-07T09:30:00Z' },
];

type FilterType = 'all' | 'status_change' | 'maintenance' | 'alert' | 'recovery';
type ExportFormat = 'csv' | 'json';

export default function ArchivesPage() {
  const [events] = useState<ArchiveEvent[]>(mockArchiveEvents);
  const [filterType, setFilterType] = useState<FilterType>('all');
  const [expandedEvent, setExpandedEvent] = useState<string | null>(null);
  const [showExportMenu, setShowExportMenu] = useState(false);
  const [exportSuccess, setExportSuccess] = useState(false);

  const filteredEvents = filterType === 'all' 
    ? events 
    : events.filter(e => e.type === filterType);

  const getEventIcon = (type: string) => {
    switch (type) {
      case 'status_change': return <Server size={16} />;
      case 'maintenance': return <Calendar size={16} />;
      case 'alert': return <AlertCircle size={16} />;
      case 'recovery': return <CheckCircle size={16} />;
      default: return <Archive size={16} />;
    }
  };

  const getEventColor = (type: string) => {
    switch (type) {
      case 'status_change': return 'text-blue-500 bg-blue-500/10';
      case 'maintenance': return 'text-purple-500 bg-purple-500/10';
      case 'alert': return 'text-amber-500 bg-amber-500/10';
      case 'recovery': return 'text-emerald-500 bg-emerald-500/10';
      default: return 'text-gray-500 bg-gray-500/10';
    }
  };

  const formatDate = (timestamp: string) => {
    const date = new Date(timestamp);
    return date.toLocaleDateString('en-US', { 
      month: 'short', 
      day: 'numeric', 
      hour: '2-digit', 
      minute: '2-digit' 
    });
  };

  const typeCounts = {
    all: events.length,
    status_change: events.filter(e => e.type === 'status_change').length,
    maintenance: events.filter(e => e.type === 'maintenance').length,
    alert: events.filter(e => e.type === 'alert').length,
    recovery: events.filter(e => e.type === 'recovery').length,
  };

  const exportData = (format: ExportFormat) => {
    const dataToExport = filteredEvents;
    let content: string;
    let filename: string;
    let mimeType: string;

    if (format === 'json') {
      content = JSON.stringify(dataToExport, null, 2);
      filename = `archive-events-${new Date().toISOString().split('T')[0]}.json`;
      mimeType = 'application/json';
    } else {
      // CSV format
      const headers = ['ID', 'Node ID', 'Node Name', 'Type', 'Old Status', 'New Status', 'Message', 'Timestamp'];
      const rows = dataToExport.map(e => [
        e.id,
        e.nodeId,
        e.nodeName,
        e.type,
        e.oldStatus || '',
        e.newStatus || '',
        `"${e.message.replace(/"/g, '""')}"`,
        e.timestamp
      ]);
      content = [headers.join(','), ...rows.map(r => r.join(','))].join('\n');
      filename = `archive-events-${new Date().toISOString().split('T')[0]}.csv`;
      mimeType = 'text/csv';
    }

    // Create and trigger download
    const blob = new Blob([content], { type: mimeType });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = filename;
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    URL.revokeObjectURL(url);

    // Show success feedback
    setShowExportMenu(false);
    setExportSuccess(true);
    setTimeout(() => setExportSuccess(false), 2000);
  };

  return (
    <div className="space-y-6">
      {/* Header */}
      <motion.div 
        className="flex flex-col sm:flex-row sm:items-center justify-between gap-4"
        initial={{ opacity: 0, y: -10 }}
        animate={{ opacity: 1, y: 0 }}
      >
        <div>
          <h1 className="text-2xl font-bold flex items-center gap-2">
            <Archive size={24} />
            Archives
          </h1>
          <p className="text-sm text-muted-foreground mt-1">
            Historical node events and status changes
          </p>
        </div>

        {/* Export Button */}
        <div className="relative">
          <button 
            onClick={() => setShowExportMenu(!showExportMenu)}
            className={`inline-flex items-center gap-2 px-4 py-2 rounded-lg text-sm font-medium transition-colors ${
              exportSuccess 
                ? 'bg-emerald-500 text-white' 
                : 'bg-primary text-primary-foreground hover:bg-primary/90'
            }`}
          >
            {exportSuccess ? (
              <>
                <Check size={16} />
                Exported!
              </>
            ) : (
              <>
                <Download size={16} />
                Export
                <ChevronDown size={14} className={`transition-transform ${showExportMenu ? 'rotate-180' : ''}`} />
              </>
            )}
          </button>

          {showExportMenu && (
            <motion.div
              initial={{ opacity: 0, y: -10 }}
              animate={{ opacity: 1, y: 0 }}
              className="absolute right-0 top-full mt-2 bg-surface border border-border rounded-lg shadow-lg z-10 min-w-[160px] overflow-hidden"
            >
              <button
                onClick={() => exportData('csv')}
                className="flex items-center gap-2 w-full px-4 py-3 text-sm hover:bg-muted/10 transition-colors text-left"
              >
                <Download size={14} />
                Export as CSV
              </button>
              <button
                onClick={() => exportData('json')}
                className="flex items-center gap-2 w-full px-4 py-3 text-sm hover:bg-muted/10 transition-colors text-left border-t border-border"
              >
                <Download size={14} />
                Export as JSON
              </button>
              <div className="px-4 py-2 text-[10px] text-muted-foreground border-t border-border bg-muted/5">
                Exporting {filteredEvents.length} events
              </div>
            </motion.div>
          )}
        </div>
      </motion.div>

      {/* Filters */}
      <motion.div 
        className="flex flex-wrap gap-2"
        initial={{ opacity: 0 }}
        animate={{ opacity: 1 }}
        transition={{ delay: 0.1 }}
      >
        {(['all', 'status_change', 'maintenance', 'alert', 'recovery'] as FilterType[]).map((type) => (
          <button
            key={type}
            onClick={() => setFilterType(type)}
            className={`px-3 py-2 rounded-lg text-sm font-medium transition-colors ${
              filterType === type 
                ? 'bg-primary text-primary-foreground' 
                : 'bg-muted/10 text-muted-foreground hover:bg-muted/20'
            }`}
          >
            {type === 'all' ? 'All Events' : type.replace('_', ' ').replace(/\b\w/g, l => l.toUpperCase())} ({typeCounts[type]})
          </button>
        ))}
      </motion.div>

      {/* Events List */}
      <motion.div 
        className="card-surface p-0 divide-y divide-border"
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ delay: 0.2 }}
      >
        {filteredEvents.length === 0 ? (
          <div className="p-8 text-center text-muted-foreground">
            No events found for the selected filter.
          </div>
        ) : (
          filteredEvents.map((event, i) => (
            <motion.div
              key={event.id}
              initial={{ opacity: 0, x: -10 }}
              animate={{ opacity: 1, x: 0 }}
              transition={{ delay: i * 0.05 }}
              className="p-4 hover:bg-muted/5 transition-colors"
            >
              <div 
                className="flex items-start gap-4 cursor-pointer"
                onClick={() => setExpandedEvent(expandedEvent === event.id ? null : event.id)}
              >
                <div className={`p-2 rounded-lg ${getEventColor(event.type)}`}>
                  {getEventIcon(event.type)}
                </div>

                <div className="flex-1 min-w-0">
                  <div className="flex items-center gap-2 flex-wrap">
                    <span className="font-medium text-sm">{event.nodeName}</span>
                    <span className="text-xs text-muted-foreground font-mono">{event.nodeId}</span>
                    {event.newStatus && (
                      <NodeHealthBadge status={event.newStatus} />
                    )}
                  </div>
                  <p className="text-sm text-muted-foreground mt-1 line-clamp-1">
                    {event.message}
                  </p>
                </div>

                <div className="flex items-center gap-2 shrink-0">
                  <span className="text-xs text-muted-foreground whitespace-nowrap">
                    {formatDate(event.timestamp)}
                  </span>
                  <ChevronDown 
                    size={16} 
                    className={`text-muted-foreground transition-transform ${
                      expandedEvent === event.id ? 'rotate-180' : ''
                    }`} 
                  />
                </div>
              </div>

              {expandedEvent === event.id && (
                <motion.div
                  initial={{ opacity: 0, height: 0 }}
                  animate={{ opacity: 1, height: 'auto' }}
                  exit={{ opacity: 0, height: 0 }}
                  className="mt-3 ml-12 p-3 bg-muted/5 rounded-lg"
                >
                  <p className="text-sm">{event.message}</p>
                  {event.oldStatus && event.newStatus && (
                    <div className="flex items-center gap-2 mt-2 text-sm">
                      <span className="text-muted-foreground">Status changed from</span>
                      <NodeHealthBadge status={event.oldStatus} />
                      <span className="text-muted-foreground">to</span>
                      <NodeHealthBadge status={event.newStatus} />
                    </div>
                  )}
                  <div className="mt-2 text-xs text-muted-foreground">
                    Event ID: {event.id} • {new Date(event.timestamp).toLocaleString()}
                  </div>
                </motion.div>
              )}
            </motion.div>
          ))
        )}
      </motion.div>
    </div>
  );
}
