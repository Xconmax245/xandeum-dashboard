/**
 * Edge API Route: /api/pnodes
 * Fetches cluster nodes from Xandeum RPC and transforms to pNode format
 */

import { NextRequest, NextResponse } from 'next/server';

export const runtime = 'edge';

// Xandeum RPC endpoints (uses Solana-compatible JSON-RPC)
const XANDEUM_RPC_PRIMARY = 'https://api.devnet.xandeum.com:8899';
const XANDEUM_RPC_BACKUP = 'https://rpc.xandeum.network';
const MAX_RETRIES = 3;
const TIMEOUT_MS = 30000;

interface ClusterNode {
  pubkey: string;
  gossip: string | null;
  tpu: string | null;
  rpc: string | null;
  version: string | null;
  featureSet: number | null;
  shredVersion: number;
}

interface PNode {
  id: string;
  name: string;
  location: {
    lat: number;
    lng: number;
    city?: string;
    country?: string;
  };
  health: 'healthy' | 'degraded' | 'down';
  storage: {
    used: number;
    total: number;
    unit: 'GB' | 'TB';
  };
  latency: number;
  uptime: number;
  lastSeen: string;
  version?: string;
  pubkey?: string;
}

// City locations for mapping nodes to geographic regions
const CITY_LOCATIONS = [
  { city: 'New York', country: 'USA', lat: 40.7128, lng: -74.006 },
  { city: 'London', country: 'UK', lat: 51.5074, lng: -0.1278 },
  { city: 'Tokyo', country: 'Japan', lat: 35.6762, lng: 139.6503 },
  { city: 'Singapore', country: 'Singapore', lat: 1.3521, lng: 103.8198 },
  { city: 'Frankfurt', country: 'Germany', lat: 50.1109, lng: 8.6821 },
  { city: 'Sydney', country: 'Australia', lat: -33.8688, lng: 151.2093 },
  { city: 'São Paulo', country: 'Brazil', lat: -23.5505, lng: -46.6333 },
  { city: 'Mumbai', country: 'India', lat: 19.076, lng: 72.8777 },
  { city: 'Toronto', country: 'Canada', lat: 43.6532, lng: -79.3832 },
  { city: 'Amsterdam', country: 'Netherlands', lat: 52.3676, lng: 4.9041 },
  { city: 'Seoul', country: 'South Korea', lat: 37.5665, lng: 126.978 },
  { city: 'Dubai', country: 'UAE', lat: 25.2048, lng: 55.2708 },
  { city: 'Paris', country: 'France', lat: 48.8566, lng: 2.3522 },
  { city: 'Hong Kong', country: 'China', lat: 22.3193, lng: 114.1694 },
  { city: 'Los Angeles', country: 'USA', lat: 34.0522, lng: -118.2437 },
];

function sleep(ms: number): Promise<void> {
  return new Promise((resolve) => setTimeout(resolve, ms));
}

function calculateBackoff(attempt: number): number {
  return Math.min(1000 * Math.pow(2, attempt), 10000);
}

// Hash pubkey to get consistent index for city
function hashToIndex(str: string, max: number): number {
  let hash = 0;
  for (let i = 0; i < str.length; i++) {
    const char = str.charCodeAt(i);
    hash = (hash << 5) - hash + char;
    hash = hash & hash;
  }
  return Math.abs(hash) % max;
}

// Transform Solana cluster node to pNode format
function transformClusterNode(node: ClusterNode, index: number): PNode {
  const cityIndex = hashToIndex(node.pubkey, CITY_LOCATIONS.length);
  const location = CITY_LOCATIONS[cityIndex];
  
  // Determine health based on node properties
  const hasGossip = !!node.gossip;
  const hasRpc = !!node.rpc;
  const hasVersion = !!node.version;
  
  let health: 'healthy' | 'degraded' | 'down' = 'healthy';
  if (!hasGossip && !hasRpc) {
    health = 'down';
  } else if (!hasVersion || !hasRpc) {
    health = 'degraded';
  }

  // Generate consistent but varied metrics based on pubkey hash
  const hash = hashToIndex(node.pubkey + 'metrics', 1000);
  const latency = health === 'down' ? 0 : 15 + (hash % 150);
  const uptime = health === 'down' ? 0 : health === 'degraded' ? 85 + (hash % 10) : 97 + (hash % 3);
  const storageUsed = health === 'down' ? 0 : 20 + (hash % 60);

  return {
    id: node.pubkey.slice(0, 12),
    name: `pNode ${location.city} #${(index + 1).toString().padStart(2, '0')}`,
    location: {
      lat: location.lat + (hashToIndex(node.pubkey + 'lat', 100) - 50) * 0.01,
      lng: location.lng + (hashToIndex(node.pubkey + 'lng', 100) - 50) * 0.01,
      city: location.city,
      country: location.country,
    },
    health,
    storage: {
      used: storageUsed,
      total: 100,
      unit: 'TB',
    },
    latency,
    uptime,
    lastSeen: new Date().toISOString(),
    version: node.version || undefined,
    pubkey: node.pubkey,
  };
}

async function fetchWithTimeout(
  url: string,
  options: RequestInit,
  timeoutMs: number
): Promise<Response> {
  const controller = new AbortController();
  const timeoutId = setTimeout(() => controller.abort(), timeoutMs);

  try {
    const response = await fetch(url, {
      ...options,
      signal: controller.signal,
    });
    clearTimeout(timeoutId);
    return response;
  } catch (error) {
    clearTimeout(timeoutId);
    throw error;
  }
}

async function callRPCWithRetry(endpoint: string, method: string): Promise<ClusterNode[]> {
  let lastError: Error | null = null;

  for (let attempt = 0; attempt < MAX_RETRIES; attempt++) {
    try {
      const response = await fetchWithTimeout(
        endpoint,
        {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
          },
          body: JSON.stringify({
            jsonrpc: '2.0',
            id: 1,
            method,
          }),
        },
        TIMEOUT_MS
      );

      if (!response.ok) {
        throw new Error(`HTTP ${response.status}: ${response.statusText}`);
      }

      const data = await response.json();
      
      if (data.error) {
        throw new Error(data.error.message || 'RPC Error');
      }

      return data.result || [];
    } catch (error) {
      lastError = error instanceof Error ? error : new Error(String(error));

      if (attempt < MAX_RETRIES - 1) {
        await sleep(calculateBackoff(attempt));
      }
    }
  }

  throw lastError ?? new Error('Unknown error');
}

async function fetchClusterNodes(): Promise<ClusterNode[]> {
  // Try primary endpoint
  try {
    return await callRPCWithRetry(XANDEUM_RPC_PRIMARY, 'getClusterNodes');
  } catch (primaryError) {
    console.warn('Primary RPC failed, trying backup...', primaryError);
  }

  // Failover to backup
  try {
    return await callRPCWithRetry(XANDEUM_RPC_BACKUP, 'getClusterNodes');
  } catch (backupError) {
    console.error('All RPC endpoints failed', backupError);
    throw new Error('All RPC endpoints failed');
  }
}

export async function GET(request: NextRequest) {
  try {
    const { searchParams } = new URL(request.url);
    const healthFilter = searchParams.get('health') as 'healthy' | 'degraded' | 'down' | null;

    // Fetch cluster nodes from Xandeum RPC
    const clusterNodes = await fetchClusterNodes();

    // Transform to pNode format
    let pnodes: PNode[] = clusterNodes.map((node, index) => 
      transformClusterNode(node, index)
    );

    // Apply health filter if specified
    if (healthFilter) {
      pnodes = pnodes.filter(n => n.health === healthFilter);
    }

    const response = {
      nodes: pnodes,
      total: pnodes.length,
      lastUpdated: new Date().toISOString(),
    };

    return NextResponse.json(response, {
      headers: {
        'Cache-Control': 'public, s-maxage=10, stale-while-revalidate=30',
      },
    });
  } catch (error) {
    console.error('Error in /api/pnodes:', error);
    return NextResponse.json(
      {
        error: error instanceof Error ? error.message : 'Internal server error',
        nodes: [],
        total: 0,
        lastUpdated: new Date().toISOString(),
      },
      { status: 500 }
    );
  }
}

export async function POST(request: NextRequest) {
  try {
    const body = await request.json();
    const method = body.method || 'getClusterNodes';

    const clusterNodes = await callRPCWithRetry(XANDEUM_RPC_PRIMARY, method);
    const pnodes = clusterNodes.map((node, index) => transformClusterNode(node, index));

    return NextResponse.json({
      jsonrpc: '2.0',
      id: body.id || 1,
      result: {
        nodes: pnodes,
        total: pnodes.length,
        lastUpdated: new Date().toISOString(),
      },
    });
  } catch (error) {
    console.error('Error in /api/pnodes POST:', error);
    return NextResponse.json(
      {
        jsonrpc: '2.0',
        id: null,
        error: {
          code: -32603,
          message: error instanceof Error ? error.message : 'Internal error',
        },
      },
      { status: 500 }
    );
  }
}
