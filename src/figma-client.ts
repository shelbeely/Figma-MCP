import { RateLimiter } from './rate-limiter.js';

export interface FigmaNode {
  id: string;
  name: string;
  type: string;
  children?: FigmaNode[];
}

export interface FigmaFile {
  name: string;
  lastModified: string;
  version: string;
  document: FigmaNode;
}

export interface FigmaImageExport {
  err: string | null;
  images: Record<string, string>;
}

export interface ExportableNode {
  id: string;
  name: string;
  type: string;
  path: string;
}

/**
 * Figma API client with PAT authentication and rate limiting
 */
export class FigmaClient {
  private readonly accessToken: string;
  private readonly rateLimiter: RateLimiter;
  private readonly baseUrl = 'https://api.figma.com/v1';

  constructor(accessToken: string) {
    if (!accessToken) {
      throw new Error('Figma access token is required');
    }
    this.accessToken = accessToken;
    // Conservative default: 10 requests per minute
    this.rateLimiter = new RateLimiter(10, 10);
  }

  /**
   * Make an authenticated request to Figma API with rate limiting
   */
  private async request<T>(endpoint: string, options: RequestInit = {}): Promise<T> {
    // Wait for rate limit token
    await this.rateLimiter.waitForToken();

    const url = `${this.baseUrl}${endpoint}`;
    const response = await fetch(url, {
      ...options,
      headers: {
        'X-Figma-Token': this.accessToken,
        ...options.headers,
      },
    });

    // Update rate limiter from response headers
    this.rateLimiter.updateFromHeaders(response.headers);

    // Handle rate limiting
    if (response.status === 429) {
      const retryAfter = response.headers.get('retry-after');
      const seconds = retryAfter ? parseInt(retryAfter) : 60;
      this.rateLimiter.setRetryAfter(seconds);
      throw new Error(`Rate limited. Retry after ${seconds} seconds.`);
    }

    if (!response.ok) {
      const errorText = await response.text();
      throw new Error(`Figma API error (${response.status}): ${errorText}`);
    }

    return response.json() as Promise<T>;
  }

  /**
   * Get file information
   */
  async getFile(fileKey: string): Promise<FigmaFile> {
    return this.request<FigmaFile>(`/files/${fileKey}`);
  }

  /**
   * Export nodes as images
   */
  async exportImages(
    fileKey: string,
    nodeIds: string[],
    format: 'svg' | 'png' | 'jpg' = 'svg',
    scale: number = 1
  ): Promise<FigmaImageExport> {
    const ids = nodeIds.join(',');
    const params = new URLSearchParams({
      ids,
      format,
      scale: scale.toString(),
    });

    // Add SVG-specific options
    if (format === 'svg') {
      params.append('svg_include_id', 'true');
      params.append('svg_simplify_stroke', 'true');
    }

    return this.request<FigmaImageExport>(`/images/${fileKey}?${params.toString()}`);
  }

  /**
   * Recursively find all exportable nodes in a node tree
   */
  private findExportableNodes(
    node: FigmaNode,
    path: string = '',
    nodes: ExportableNode[] = []
  ): ExportableNode[] {
    const currentPath = path ? `${path} > ${node.name}` : node.name;

    // Types that are typically exportable
    const exportableTypes = [
      'COMPONENT',
      'COMPONENT_SET',
      'FRAME',
      'GROUP',
      'VECTOR',
      'BOOLEAN_OPERATION',
      'STAR',
      'LINE',
      'ELLIPSE',
      'REGULAR_POLYGON',
      'RECTANGLE',
      'TEXT',
    ];

    if (exportableTypes.includes(node.type)) {
      nodes.push({
        id: node.id,
        name: node.name,
        type: node.type,
        path: currentPath,
      });
    }

    // Recursively process children
    if (node.children) {
      for (const child of node.children) {
        this.findExportableNodes(child, currentPath, nodes);
      }
    }

    return nodes;
  }

  /**
   * Get all exportable nodes from a file
   */
  async getExportableNodes(fileKey: string): Promise<ExportableNode[]> {
    const file = await this.getFile(fileKey);
    return this.findExportableNodes(file.document);
  }

  /**
   * Download SVG content from a URL
   */
  async downloadSvg(url: string): Promise<string> {
    // Don't use rate limiter for downloading the actual SVG
    // as these are temporary URLs provided by Figma
    const response = await fetch(url);
    if (!response.ok) {
      throw new Error(`Failed to download SVG: ${response.status}`);
    }
    return response.text();
  }
}
