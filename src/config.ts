/**
 * Configuration loader
 */

import { readFileSync, existsSync } from 'fs';
import { join } from 'path';
import yaml from 'yaml';

export interface CerberusConfig {
  mcp: {
    server: {
      port: number;
      transport: 'stdio' | 'sse';
    }
  };
  analysis: {
    languages: string[];
    max_files: number;
    cache: {
      enabled: boolean;
      ttl: string;
      path: string;
    };
  };
  reduction: {
    ast_compression: boolean;
    deduplicate_imports: boolean;
    inline_small_functions: boolean;
    threshold_lines: number;
  };
  output: {
    format: 'mcp' | 'json' | 'dot';
    include_comments: boolean;
    max_depth: number;
  };
}

const defaultConfig: CerberusConfig = {
  mcp: {
    server: {
      port: 8080,
      transport: 'stdio'
    }
  },
  analysis: {
    languages: ['python', 'typescript', 'javascript', 'go', 'rust'],
    max_files: 10000,
    cache: {
      enabled: true,
      ttl: '1h',
      path: join(process.env.HOME || process.env.USERPROFILE || '', '.cache', 'cerberus')
    }
  },
  reduction: {
    ast_compression: true,
    deduplicate_imports: true,
    inline_small_functions: true,
    threshold_lines: 3
  },
  output: {
    format: 'mcp',
    include_comments: false,
    max_depth: 10
  }
};

export async function configure(options: {
  repoPath: string;
  languages?: string[];
  port?: number;
  transport?: 'stdio' | 'sse';
}): Promise<CerberusConfig> {
  const configPath = join(options.repoPath, 'cerberus-mcp.yaml');

  if (existsSync(configPath)) {
    const fileContent = readFileSync(configPath, 'utf-8');
    const fileConfig = yaml.parse(fileContent) as Partial<CerberusConfig>;
    return deepMerge(defaultConfig, fileConfig);
  }

  // Override with options
  return {
    ...defaultConfig,
    mcp: {
      ...defaultConfig.mcp,
      server: {
        ...defaultConfig.mcp.server,
        port: options.port || defaultConfig.mcp.server.port,
        transport: options.transport || defaultConfig.mcp.server.transport
      }
    },
    analysis: {
      ...defaultConfig.analysis,
      languages: options.languages || defaultConfig.analysis.languages
    }
  };
}

function deepMerge<T extends object>(target: T, source: Partial<T>): T {
  const output = { ...target };
  for (const key in source) {
    if (source[key] !== undefined) {
      if (
        typeof source[key] === 'object' &&
        source[key] !== null &&
        !Array.isArray(source[key]) &&
        typeof target[key] === 'object' &&
        target[key] !== null
      ) {
        output[key] = deepMerge(
          target[key] as object,
          source[key] as object
        ) as T[Extract<keyof T, string>];
      } else {
        output[key] = source[key] as T[Extract<keyof T, string>];
      }
    }
  }
  return output;
}
