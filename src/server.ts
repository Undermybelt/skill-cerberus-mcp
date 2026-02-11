/**
 * MCP Server initialization and configuration
 */

import { Server } from '@modelcontextprotocol/sdk/server/index.js';
import { StdioServerTransport } from '@modelcontextprotocol/sdk/server/stdio.js';
import { configure } from './config.js';
import { Analyzer } from './analyzer.js';

export async function startServer(options: {
  repoPath: string;
  languages: string[];
  port?: number;
  transport?: 'stdio' | 'sse';
}) {
  const config = await configure(options);
  const analyzer = new Analyzer(config);

  const server = new Server(
    {
      name: 'cerberus-mcp',
      version: '1.0.0'
    },
    {
      capabilities: {
        tools: {}
      }
    }
  );

  // Initialize analyzer with repository
  await analyzer.initialize(options.repoPath);

  return { server, analyzer };
}
