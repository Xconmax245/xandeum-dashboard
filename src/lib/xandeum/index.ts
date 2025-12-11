/**
 * Xandeum pRPC SDK
 * Main entrypoint - exports all types, classes, and utilities
 */

// Re-export all types
export type {
  JsonRpcRequest,
  JsonRpcResponse,
  JsonRpcError,
  PNode,
  PNodeLocation,
  PNodeStorage,
  PNodeMetrics,
  PNodeHealth,
  PNodeListResponse,
  PNodeDetailResponse,
  GetAllPNodesParams,
  GetPNodeByIdParams,
  GetPNodeMetricsParams,
  XandeumClientConfig,
} from './types';

// Re-export error classes
export {
  XandeumRPCError,
  XandeumNetworkError,
  DEFAULT_CONFIG,
} from './types';

// Re-export client
export {
  XandeumRPCClient,
  getDefaultClient,
  createClient,
} from './client';

// Re-export SDK
export {
  XandeumPRPC,
  getXandeumSDK,
  createXandeumSDK,
} from './endpoints';

// Default export is the SDK class
export { XandeumPRPC as default } from './endpoints';
