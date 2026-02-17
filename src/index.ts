#!/usr/bin/env node

import { Server } from '@modelcontextprotocol/sdk/server/index.js';
import { StdioServerTransport } from '@modelcontextprotocol/sdk/server/stdio.js';
import {
  CallToolRequestSchema,
  ListToolsRequestSchema,
  ErrorCode,
  McpError,
} from '@modelcontextprotocol/sdk/types.js';
import { FigmaClient } from './figma-client.js';

// Get Figma access token from environment
const FIGMA_ACCESS_TOKEN = process.env.FIGMA_ACCESS_TOKEN;

if (!FIGMA_ACCESS_TOKEN) {
  console.error('Error: FIGMA_ACCESS_TOKEN environment variable is required');
  console.error('Please set your Figma Personal Access Token:');
  console.error('  export FIGMA_ACCESS_TOKEN="your-token-here"');
  console.error('');
  console.error('Get your token from: https://www.figma.com/developers/api#access-tokens');
  process.exit(1);
}

// Initialize Figma client
const figmaClient = new FigmaClient(FIGMA_ACCESS_TOKEN);

// Create MCP server
const server = new Server(
  {
    name: 'figma-mcp-server',
    version: '1.0.0',
  },
  {
    capabilities: {
      tools: {},
    },
  }
);

// List available tools
server.setRequestHandler(ListToolsRequestSchema, async () => {
  return {
    tools: [
      {
        name: 'get_file_info',
        description: 'Get information about a Figma file including its structure and metadata',
        inputSchema: {
          type: 'object',
          properties: {
            file_key: {
              type: 'string',
              description: 'The Figma file key (from the file URL)',
            },
          },
          required: ['file_key'],
        },
      },
      {
        name: 'list_exportable_nodes',
        description: 'List all exportable nodes (frames, components, etc.) in a Figma file',
        inputSchema: {
          type: 'object',
          properties: {
            file_key: {
              type: 'string',
              description: 'The Figma file key (from the file URL)',
            },
            filter_type: {
              type: 'string',
              description: 'Optional: Filter by node type (e.g., COMPONENT, FRAME)',
            },
          },
          required: ['file_key'],
        },
      },
      {
        name: 'export_as_svg',
        description: 'Export specific nodes from a Figma file as SVG. Returns SVG content.',
        inputSchema: {
          type: 'object',
          properties: {
            file_key: {
              type: 'string',
              description: 'The Figma file key (from the file URL)',
            },
            node_ids: {
              type: 'array',
              items: {
                type: 'string',
              },
              description: 'Array of node IDs to export',
            },
          },
          required: ['file_key', 'node_ids'],
        },
      },
      {
        name: 'export_all_assets_as_svg',
        description: 'Export all assets from a Figma file as SVG. Returns SVG content for all exportable nodes.',
        inputSchema: {
          type: 'object',
          properties: {
            file_key: {
              type: 'string',
              description: 'The Figma file key (from the file URL)',
            },
            filter_type: {
              type: 'string',
              description: 'Optional: Filter by node type (e.g., COMPONENT, FRAME)',
            },
            limit: {
              type: 'number',
              description: 'Optional: Maximum number of assets to export (default: 50)',
            },
          },
          required: ['file_key'],
        },
      },
    ],
  };
});

// Handle tool calls
server.setRequestHandler(CallToolRequestSchema, async (request) => {
  const { name, arguments: args } = request.params;

  try {
    switch (name) {
      case 'get_file_info': {
        const { file_key } = args as { file_key: string };
        const file = await figmaClient.getFile(file_key);
        
        return {
          content: [
            {
              type: 'text',
              text: JSON.stringify({
                name: file.name,
                lastModified: file.lastModified,
                version: file.version,
                documentType: file.document.type,
                documentName: file.document.name,
              }, null, 2),
            },
          ],
        };
      }

      case 'list_exportable_nodes': {
        const { file_key, filter_type } = args as {
          file_key: string;
          filter_type?: string;
        };
        
        let nodes = await figmaClient.getExportableNodes(file_key);
        
        if (filter_type) {
          nodes = nodes.filter(node => node.type === filter_type);
        }
        
        return {
          content: [
            {
              type: 'text',
              text: JSON.stringify({
                total: nodes.length,
                nodes: nodes.map(node => ({
                  id: node.id,
                  name: node.name,
                  type: node.type,
                  path: node.path,
                })),
              }, null, 2),
            },
          ],
        };
      }

      case 'export_as_svg': {
        const { file_key, node_ids } = args as {
          file_key: string;
          node_ids: string[];
        };

        if (!Array.isArray(node_ids) || node_ids.length === 0) {
          throw new McpError(
            ErrorCode.InvalidParams,
            'node_ids must be a non-empty array'
          );
        }

        // Get export URLs
        const exportData = await figmaClient.exportImages(file_key, node_ids, 'svg');
        
        if (exportData.err) {
          throw new McpError(
            ErrorCode.InternalError,
            `Figma export error: ${exportData.err}`
          );
        }

        // Download SVG content
        const svgContents = await Promise.all(
          Object.entries(exportData.images).map(async ([nodeId, url]) => {
            const svg = await figmaClient.downloadSvg(url);
            return { nodeId, svg };
          })
        );

        return {
          content: [
            {
              type: 'text',
              text: JSON.stringify({
                exports: svgContents.map(({ nodeId, svg }) => ({
                  nodeId,
                  svg,
                })),
              }, null, 2),
            },
          ],
        };
      }

      case 'export_all_assets_as_svg': {
        const { file_key, filter_type, limit = 50 } = args as {
          file_key: string;
          filter_type?: string;
          limit?: number;
        };

        // Get all exportable nodes
        let nodes = await figmaClient.getExportableNodes(file_key);
        
        if (filter_type) {
          nodes = nodes.filter(node => node.type === filter_type);
        }

        // Limit the number of exports
        const limitedNodes = nodes.slice(0, limit);
        const nodeIds = limitedNodes.map(node => node.id);

        if (nodeIds.length === 0) {
          return {
            content: [
              {
                type: 'text',
                text: JSON.stringify({
                  message: 'No exportable nodes found',
                  exports: [],
                }, null, 2),
              },
            ],
          };
        }

        // Export in batches to avoid URL length limits
        const batchSize = 20;
        const batches: string[][] = [];
        for (let i = 0; i < nodeIds.length; i += batchSize) {
          batches.push(nodeIds.slice(i, i + batchSize));
        }

        const allSvgContents: Array<{ nodeId: string; name: string; type: string; svg: string }> = [];

        for (const batch of batches) {
          const exportData = await figmaClient.exportImages(file_key, batch, 'svg');
          
          if (exportData.err) {
            console.error(`Export error for batch: ${exportData.err}`);
            continue;
          }

          const svgContents = await Promise.all(
            Object.entries(exportData.images).map(async ([nodeId, url]) => {
              const svg = await figmaClient.downloadSvg(url);
              const node = limitedNodes.find(n => n.id === nodeId);
              return {
                nodeId,
                name: node?.name || 'Unknown',
                type: node?.type || 'Unknown',
                svg,
              };
            })
          );

          allSvgContents.push(...svgContents);
        }

        return {
          content: [
            {
              type: 'text',
              text: JSON.stringify({
                total: allSvgContents.length,
                exports: allSvgContents,
              }, null, 2),
            },
          ],
        };
      }

      default:
        throw new McpError(
          ErrorCode.MethodNotFound,
          `Unknown tool: ${name}`
        );
    }
  } catch (error) {
    if (error instanceof McpError) {
      throw error;
    }
    
    throw new McpError(
      ErrorCode.InternalError,
      `Error executing tool ${name}: ${error instanceof Error ? error.message : String(error)}`
    );
  }
});

// Start server
async function main() {
  const transport = new StdioServerTransport();
  await server.connect(transport);
  
  console.error('Figma MCP Server running on stdio');
  console.error('Connected to Figma API with Personal Access Token');
}

main().catch((error) => {
  console.error('Fatal error:', error);
  process.exit(1);
});
