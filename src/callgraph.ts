/**
 * Call Graph Builder
 * Creates dependency graphs from AST analysis
 */

export class CallGraphBuilder {
  private graph: Map<string, Set<string>> = new Map();
  private nodeMetadata: Map<string, any> = new Map();

  /**
   * Build call graph from AST
   */
  build(ast: any): any {
    this.graph.clear();
    this.nodeMetadata.clear();

    // Add all functions as nodes
    const functions = ast.functions || [];
    for (const fn of functions) {
      this.addNode(fn.name, {
        type: 'function',
        location: fn.location || `${ast.path}:${fn.line}`,
        complexity: fn.complexity,
        line: fn.line
      });
    }

    // Add edges based on calls
    for (const fn of functions) {
      const caller = fn.name;
      const callees = fn.calls || [];

      for (const callee of callees) {
        this.addEdge(caller, callee);

        // Ensure callee exists as node even if not in functions list
        if (!this.graph.has(callee)) {
          this.addNode(callee, {
            type: 'external',
            location: 'unknown'
          });
        }
      }
    }

    return this.toDOT();
  }

  /**
   * Build subgraph up to certain depth
   */
  buildDepthLimited(functionName: string, maxDepth: number): any {
    const visited = new Set<string>();
    const queue: { name: string; depth: number }[] = [{ name: functionName, depth: 0 }];
    const subgraph: Map<string, Set<string>> = new Map();

    while (queue.length > 0) {
      const { name, depth } = queue.shift()!;

      if (visited.has(name) || depth > maxDepth) continue;
      visited.add(name);

      const callees = this.graph.get(name) || new Set();
      subgraph.set(name, callees);

      for (const callee of callees) {
        if (!visited.has(callee)) {
          queue.push({ name: callee, depth: depth + 1 });
        }
      }
    }

    return this.toDOT(subgraph);
  }

  /**
   * Topological sort of the graph
   */
  topologicalSort(): string[] {
    const indegree = new Map<string, number>();
    const nodes = Array.from(this.graph.keys());

    for (const node of nodes) {
      indegree.set(node, 0);
    }

    for (const [, callees] of this.graph) {
      for (const callee of callees) {
        indegree.set(callee, (indegree.get(callee) || 0) + 1);
      }
    }

    const queue: string[] = [];
    for (const [node, deg] of indegree) {
      if (deg === 0) queue.push(node);
    }

    const result: string[] = [];
    while (queue.length > 0) {
      const node = queue.shift()!;
      result.push(node);

      for (const callee of this.graph.get(node) || []) {
        indegree.set(callee, indegree.get(callee)! - 1);
        if (indegree.get(callee) === 0) {
          queue.push(callee);
        }
      }
    }

    return result;
  }

  /**
   * Find circular dependencies
   */
  findCycles(): string[][] {
    const cycles: string[][] = [];
    const visited = new Set<string>();
    const stack: string[] = [];
    const recStack = new Set<string>();

    const dfs = (node: string, path: string[]): void => {
      visited.add(node);
      stack.push(node);
      recStack.add(node);

      const callees = this.graph.get(node) || new Set();
      for (const callee of callees) {
        if (!visited.has(callee)) {
          dfs(callee, [...path, callee]);
        } else if (recStack.has(callee)) {
          const cycleStart = path.indexOf(callee);
          const cycle = path.slice(cycleStart).concat(callee);
          cycles.push(cycle);
        }
      }

      recStack.delete(node);
      stack.pop();
    };

    for (const node of this.graph.keys()) {
      if (!visited.has(node)) {
        dfs(node, [node]);
      }
    }

    return cycles;
  }

  /**
   * Convert graph to DOT format for visualization
   */
  private toDOT(graph?: Map<string, Set<string>>): string {
    const g = graph || this.graph;
    let output = 'digraph CallGraph {\n  node [shape=box];\n';

    for (const [caller, callees] of g) {
      const meta = this.nodeMetadata.get(caller) || {};
      const label = `${caller}\\n${meta.location || ''}`;
      output += `  "${caller}" [label="${label}"];\n`;

      for (const callee of callees) {
        output += `  "${caller}" -> "${callee}";\n`;
      }
    }

    output += '}\n';
    return output;
  }

  /**
   * Convert to Mermaid flowchart format
   */
  toMermaid(): string {
    let output = 'graph TD\n';

    for (const [caller, callees] of this.graph) {
      for (const callee of callees) {
        output += `  ${caller} --> ${callee}\n`;
      }
    }

    return output;
  }

  private addNode(name: string, metadata: any): void {
    if (!this.graph.has(name)) {
      this.graph.set(name, new Set());
      this.nodeMetadata.set(name, metadata);
    }
  }

  private addEdge(from: string, to: string): void {
    this.graph.get(from)?.add(to);
  }
}
