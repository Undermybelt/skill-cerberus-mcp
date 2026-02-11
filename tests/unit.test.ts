import { Analyzer } from '../src/analyzer.js';
import { Compressor } from '../src/compressor.js';
import { CallGraphBuilder } from '../src/callgraph.js';

// Configure Jest for ESM
const mockConfig = {
  mcp: { server: { port: 8080, transport: 'stdio' } },
  analysis: {
    languages: ['typescript'],
    max_files: 1000,
    cache: { enabled: true, ttl: '1h', path: '/tmp/cerberus' }
  },
  reduction: { ast_compression: true, deduplicate_imports: true, inline_small_functions: true, threshold_lines: 3 },
  output: { format: 'mcp', include_comments: false, max_depth: 10 }
};

let builder: CallGraphBuilder;
const sampleAST = {
  path: 'src/index.ts',
  functions: [
    { name: 'main', line: 10, calls: ['helper', 'validate'] },
    { name: 'helper', line: 20, calls: ['log'] },
    { name: 'validate', line: 30, calls: [] }
  ]
};

beforeEach(() => {
  builder = new CallGraphBuilder();
  builder.build(sampleAST);
});

describe('Cerberus MCP', () => {
  describe('Analyzer', () => {
    const analyzer = new Analyzer(mockConfig);

    test('build creates graph nodes', () => {
      const graph = builder.build(sampleAST);

      expect(graph).toContain('main');
      expect(graph).toContain('helper');
      expect(graph).toContain('validate');
    });

    test('build creates edges', () => {
      const graph = builder.build(sampleAST);

      expect(graph['main']).toContain('helper');
      expect(graph['main']).toContain('validate');
      expect(graph['helper']).toContain('log');
    });

    test('buildDepthLimited restricts depth', () => {
      const subgraph = builder.buildDepthLimited('main', 1);

      expect(Object.keys(subgraph).length).toBeLessThanOrEqual(2);
    });

    test('topologicalSort returns valid order', () => {
      const order = builder.topologicalSort();

      // If main -> helper, then main should come before helper if helper depends on something else
      // In our case: main -> helper -> log
      // So log should come first, then helper, then main
      const mainIdx = order.indexOf('main');
      const helperIdx = order.indexOf('helper');

      if (helperIdx !== -1 && mainIdx !== -1) {
        expect(helperIdx).toBeLessThan(mainIdx);
      }
    });

    test('findCycles detects circular dependencies', () => {
      const cyclicAST = {
        functions: [
          { name: 'a', calls: ['b'], line: 10 },
          { name: 'b', calls: ['a'], line: 20 }
        ]
      };
      builder.build(cyclicAST);
      const cycles = builder.findCycles();

      expect(cycles.length).toBeGreaterThan(0);
    });

    test('toMermaid generates valid mermaid syntax', () => {
      const mermaid = builder.toMermaid();

      expect(mermaid).toMatch(/^graph TD/);
      expect(mermaid).toContain('-->');
    });

    test('toDOT generates valid DOT format', () => {
      const dot = builder.toDOT();

      expect(dot).toMatch(/^digraph/);
      expect(dot).toContain('->');
      expect(dot).toContain('};');
    });
  });
});
