/**
 * Xandeum pRPC TypeScript Types
 * Complete type definitions for JSON-RPC and pNode data structures
 */

// ============================================
// JSON-RPC 2.0 Types
// ============================================

export interface JsonRpcRequest<T = unknown> {
  jsonrpc: '2.0';
  id: number | string;
  method: string;
  params?: T;
}

export interface JsonRpcResponse<T = unknown> {
  jsonrpc: '2.0';
  id: number | string;
  result?: T;
  error?: JsonRpcError;
}

export interface JsonRpcError {
  code: number;
  message: string;
  data?: unknown;
}

// ============================================
// pNode Data Types
// ============================================

export interface PNodeLocation {
  lat: number;
  lng: number;
  city?: string;
  country?: string;
  region?: string;
}

export interface PNodeStorage {
  used: number;
  total: number;
  unit: 'GB' | 'TB';
}

export interface PNodeMetrics {
  requestsPerSecond?: number;
  bandwidthMbps?: number;
  cpuUsage?: number;
  memoryUsage?: number;
  diskIOps?: number;
}

export type PNodeHealth = 'healthy' | 'degraded' | 'down';

export interface PNode {
  id: string;
  name: string;
  location: PNodeLocation;
  health: PNodeHealth;
  storage: PNodeStorage;
  latency: number;
  uptime: number;
  lastSeen: string;
  score?: number;
  version?: string;
  metrics?: PNodeMetrics;
  pubkey?: string;
}

// ============================================
// API Response Types
// ============================================

export interface PNodeListResponse {
  nodes: PNode[];
  total: number;
  lastUpdated: string;
}

export interface PNodeDetailResponse {
  node: PNode;
  metrics?: PNodeMetrics;
}

// ============================================
// RPC Method Params
// ============================================

export interface GetAllPNodesParams {
  limit?: number;
  offset?: number;
  health?: PNodeHealth;
}

export interface GetPNodeByIdParams {
  id: string;
}

export interface GetPNodeMetricsParams {
  id: string;
  timeRange?: '1h' | '24h' | '7d' | '30d';
}

// ============================================
// SDK Configuration
// ============================================

export interface XandeumClientConfig {
  primaryEndpoint: string;
  backupEndpoint?: string;
  timeout?: number;
  maxRetries?: number;
  retryDelay?: number;
}

export const DEFAULT_CONFIG: XandeumClientConfig = {
  primaryEndpoint: 'https://api.xandeum.com/prpc',
  backupEndpoint: 'https://backup.xandeum.com/prpc',
  timeout: 30000,
  maxRetries: 3,
  retryDelay: 1000,
};

// ============================================
// Error Types
// ============================================

export class XandeumRPCError extends Error {
  public readonly code: number;
  public readonly data?: unknown;

  constructor(message: string, code: number, data?: unknown) {
    super(message);
    this.name = 'XandeumRPCError';
    this.code = code;
    this.data = data;
  }
}

export class XandeumNetworkError extends Error {
  public readonly endpoint: string;
  public readonly cause?: Error;

  constructor(message: string, endpoint: string, cause?: Error) {
    super(message);
    this.name = 'XandeumNetworkError';
    this.endpoint = endpoint;
    this.cause = cause;
  }
}
