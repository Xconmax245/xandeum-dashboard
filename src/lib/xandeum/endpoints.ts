/**
 * Xandeum pRPC Endpoints
 * Type-safe SDK methods for pNode operations
 */

import { XandeumRPCClient, getDefaultClient } from './client';
import {
  PNode,
  PNodeListResponse,
  PNodeDetailResponse,
  PNodeMetrics,
  PNodeHealth,
  GetAllPNodesParams,
  GetPNodeByIdParams,
  GetPNodeMetricsParams,
} from './types';

/**
 * XandeumPRPC SDK Class
 * Provides type-safe methods for interacting with the Xandeum pRPC API
 */
export class XandeumPRPC {
  private readonly client: XandeumRPCClient;

  constructor(client?: XandeumRPCClient) {
    this.client = client ?? getDefaultClient();
  }

  /**
   * Fetch all pNodes from the network
   */
  async getAllPNodes(params?: GetAllPNodesParams): Promise<PNodeListResponse> {
    const result = await this.client.call<GetAllPNodesParams, PNodeListResponse>(
      'pnodes.getAll',
      params
    );

    return {
      nodes: result.nodes ?? [],
      total: result.total ?? result.nodes?.length ?? 0,
      lastUpdated: result.lastUpdated ?? new Date().toISOString(),
    };
  }

  /**
   * Fetch a single pNode by ID
   */
  async getNodeById(id: string): Promise<PNode> {
    const result = await this.client.call<GetPNodeByIdParams, PNode | PNodeDetailResponse>(
      'pnodes.get',
      { id }
    );

    // Handle both direct PNode response and wrapped response
    if ('node' in result) {
      return result.node;
    }
    return result as PNode;
  }

  /**
   * Fetch pNodes filtered by health status
   */
  async getNodesByHealth(health: PNodeHealth): Promise<PNodeListResponse> {
    return this.getAllPNodes({ health });
  }

  /**
   * Fetch metrics for a specific pNode
   */
  async getNodeMetrics(id: string, timeRange?: '1h' | '24h' | '7d' | '30d'): Promise<PNodeMetrics> {
    return this.client.call<GetPNodeMetricsParams, PNodeMetrics>(
      'pnodes.getMetrics',
      { id, timeRange }
    );
  }

  /**
   * Get count of nodes by health status
   */
  async getHealthSummary(): Promise<Record<PNodeHealth, number>> {
    const { nodes } = await this.getAllPNodes();
    
    return {
      healthy: nodes.filter(n => n.health === 'healthy').length,
      degraded: nodes.filter(n => n.health === 'degraded').length,
      down: nodes.filter(n => n.health === 'down').length,
    };
  }

  /**
   * Get network statistics
   */
  async getNetworkStats(): Promise<{
    totalNodes: number;
    avgLatency: number;
    avgUptime: number;
    avgStorageUsed: number;
  }> {
    const { nodes, total } = await this.getAllPNodes();

    if (nodes.length === 0) {
      return {
        totalNodes: 0,
        avgLatency: 0,
        avgUptime: 0,
        avgStorageUsed: 0,
      };
    }

    const avgLatency = Math.round(
      nodes.reduce((sum, n) => sum + n.latency, 0) / nodes.length
    );

    const avgUptime = Number(
      (nodes.reduce((sum, n) => sum + n.uptime, 0) / nodes.length).toFixed(2)
    );

    const avgStorageUsed = Math.round(
      nodes.reduce((sum, n) => sum + (n.storage?.used ?? 0), 0) / nodes.length
    );

    return {
      totalNodes: total,
      avgLatency,
      avgUptime,
      avgStorageUsed,
    };
  }
}

// Export singleton instance
let defaultSDK: XandeumPRPC | null = null;

export function getXandeumSDK(): XandeumPRPC {
  if (!defaultSDK) {
    defaultSDK = new XandeumPRPC();
  }
  return defaultSDK;
}

export function createXandeumSDK(client?: XandeumRPCClient): XandeumPRPC {
  return new XandeumPRPC(client);
}
