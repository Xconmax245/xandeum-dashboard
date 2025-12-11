/**
 * Xandeum pRPC Client
 * Handles JSON-RPC communication with retry logic and failover
 */

import {
  JsonRpcRequest,
  JsonRpcResponse,
  XandeumClientConfig,
  XandeumRPCError,
  XandeumNetworkError,
  DEFAULT_CONFIG,
} from './types';

let requestIdCounter = 1;

function generateRequestId(): number {
  return requestIdCounter++;
}

function sleep(ms: number): Promise<void> {
  return new Promise((resolve) => setTimeout(resolve, ms));
}

function calculateBackoff(attempt: number, baseDelay: number): number {
  // Exponential backoff: delay = baseDelay * 2^attempt, max 10 seconds
  return Math.min(baseDelay * Math.pow(2, attempt), 10000);
}

export class XandeumRPCClient {
  private readonly config: Required<XandeumClientConfig>;

  constructor(config: Partial<XandeumClientConfig> = {}) {
    this.config = {
      primaryEndpoint: config.primaryEndpoint ?? DEFAULT_CONFIG.primaryEndpoint,
      backupEndpoint: config.backupEndpoint ?? DEFAULT_CONFIG.backupEndpoint ?? '',
      timeout: config.timeout ?? DEFAULT_CONFIG.timeout ?? 30000,
      maxRetries: config.maxRetries ?? DEFAULT_CONFIG.maxRetries ?? 3,
      retryDelay: config.retryDelay ?? DEFAULT_CONFIG.retryDelay ?? 1000,
    };
  }

  /**
   * Execute a JSON-RPC call with retry and failover logic
   */
  async call<TParams, TResult>(
    method: string,
    params?: TParams
  ): Promise<TResult> {
    const request: JsonRpcRequest<TParams> = {
      jsonrpc: '2.0',
      id: generateRequestId(),
      method,
      params,
    };

    // Try primary endpoint with retries
    try {
      return await this.executeWithRetry<TResult>(
        this.config.primaryEndpoint,
        request
      );
    } catch (primaryError) {
      // If backup endpoint exists, try failover
      if (this.config.backupEndpoint) {
        console.warn(
          `Primary endpoint failed, attempting failover to backup: ${this.config.backupEndpoint}`
        );
        try {
          return await this.executeWithRetry<TResult>(
            this.config.backupEndpoint,
            request
          );
        } catch (backupError) {
          // Both endpoints failed
          throw new XandeumNetworkError(
            'All RPC endpoints failed',
            this.config.primaryEndpoint,
            backupError instanceof Error ? backupError : undefined
          );
        }
      }
      throw primaryError;
    }
  }

  /**
   * Execute request with retry logic
   */
  private async executeWithRetry<TResult>(
    endpoint: string,
    request: JsonRpcRequest
  ): Promise<TResult> {
    let lastError: Error | null = null;

    for (let attempt = 0; attempt < this.config.maxRetries; attempt++) {
      try {
        return await this.executeRequest<TResult>(endpoint, request);
      } catch (error) {
        lastError = error instanceof Error ? error : new Error(String(error));

        // Don't retry on RPC errors (they're valid responses)
        if (error instanceof XandeumRPCError) {
          throw error;
        }

        // Wait before retrying (except on last attempt)
        if (attempt < this.config.maxRetries - 1) {
          const delay = calculateBackoff(attempt, this.config.retryDelay);
          console.warn(
            `Request failed (attempt ${attempt + 1}/${this.config.maxRetries}), retrying in ${delay}ms...`
          );
          await sleep(delay);
        }
      }
    }

    throw new XandeumNetworkError(
      `Failed after ${this.config.maxRetries} attempts`,
      endpoint,
      lastError ?? undefined
    );
  }

  /**
   * Execute a single request
   */
  private async executeRequest<TResult>(
    endpoint: string,
    request: JsonRpcRequest
  ): Promise<TResult> {
    const controller = new AbortController();
    const timeoutId = setTimeout(() => controller.abort(), this.config.timeout);

    try {
      const response = await fetch(endpoint, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Accept: 'application/json',
        },
        body: JSON.stringify(request),
        signal: controller.signal,
      });

      clearTimeout(timeoutId);

      if (!response.ok) {
        throw new XandeumNetworkError(
          `HTTP ${response.status}: ${response.statusText}`,
          endpoint
        );
      }

      const data: JsonRpcResponse<TResult> = await response.json();

      // Check for JSON-RPC error
      if (data.error) {
        throw new XandeumRPCError(
          data.error.message,
          data.error.code,
          data.error.data
        );
      }

      // Validate result exists
      if (data.result === undefined) {
        throw new XandeumRPCError('No result in response', -32600);
      }

      return data.result;
    } catch (error) {
      clearTimeout(timeoutId);

      if (error instanceof XandeumRPCError || error instanceof XandeumNetworkError) {
        throw error;
      }

      if (error instanceof Error && error.name === 'AbortError') {
        throw new XandeumNetworkError('Request timeout', endpoint);
      }

      throw new XandeumNetworkError(
        error instanceof Error ? error.message : 'Unknown error',
        endpoint,
        error instanceof Error ? error : undefined
      );
    }
  }
}

// Singleton instance for convenience
let defaultClient: XandeumRPCClient | null = null;

export function getDefaultClient(): XandeumRPCClient {
  if (!defaultClient) {
    defaultClient = new XandeumRPCClient();
  }
  return defaultClient;
}

export function createClient(config?: Partial<XandeumClientConfig>): XandeumRPCClient {
  return new XandeumRPCClient(config);
}
