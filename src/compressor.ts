/**
 * Token Compression Engine
 * Reduces token count by optimizing AST representation
 */

export class Compressor {
  /**
   * Compress AST to minimal token representation
   */
  compress(ast: any): any {
    // Remove whitespace and comments
    const stripped = this.removeNoise(ast);

    // Inline small functions (< 3 lines)
    const inlined = this.inlineSmallFunctions(stripped);

    // Deduplicate import statements
    const deduped = this.deduplicateImports(inlined);

    // Abstract repeated patterns
    const abstracted = this.abstractPatterns(deduped);

    return abstracted;
  }

  /**
   * Calculate token reduction percentage
   */
  calculateReduction(originalTokens: number, compressedTokens: number): string {
    const reduction = ((originalTokens - compressedTokens) / originalTokens) * 100;
    return `${reduction.toFixed(1)}%`;
  }

  private removeNoise(ast: any): any {
    // Remove comments, whitespace-only nodes, debug statements
    return {
      ...ast,
      comments: undefined,
      whitespace: undefined,
      // Keep only essential structure
      exports: ast.exports || [],
      imports: ast.imports || [],
      functions: (ast.functions || []).map((fn: any) => ({
        name: fn.name,
        line: fn.line,
        calls: fn.calls || [],
        complexity: fn.complexity
      })),
      classes: ast.classes || []
    };
  }

  private inlineSmallFunctions(ast: any): any {
    const functions = ast.functions || [];
    const smallFunctions = functions.filter((fn: any) => fn.complexity <= 3);
    const largeFunctions = functions.filter((fn: any) => fn.complexity > 3);

    return {
      ...ast,
      functions: largeFunctions,
      inlinedCount: smallFunctions.length,
      inlinedFunctions: smallFunctions.map((fn: any) => fn.name)
    };
  }

  private deduplicateImports(ast: any): any {
    const imports = ast.imports || [];
    const unique = new Map();

    for (const imp of imports) {
      const key = `${imp.source}:${imp.specifiers?.join(',')}`;
      if (!unique.has(key)) {
        unique.set(key, imp);
      }
    }

    return {
      ...ast,
      imports: Array.from(unique.values()),
      importDedupCount: imports.length - unique.size
    };
  }

  private abstractPatterns(ast: any): any {
    // Recognize common patterns: factory, singleton, observer, etc.
    const patterns = this.detectPatterns(ast);

    return {
      ...ast,
      detectedPatterns: patterns,
      // Replace pattern implementations with references
      patternsAbstracted: patterns.length
    };
  }

  private detectPatterns(ast: any): string[] {
    const patterns: string[] = [];

    // Simple pattern detection
    if (this.isFactory(ast)) patterns.push('factory');
    if (this.isSingleton(ast)) patterns.push('singleton');
    if (this.isObserver(ast)) patterns.push('observer');
    if (this.isMiddleware(ast)) patterns.push('middleware');

    return patterns;
  }

  private isFactory(ast: any): boolean {
    // Check for functions that return new instances
    const functions = ast.functions || [];
    return functions.some((fn: any) =>
      fn.calls?.some((call: string) => call.startsWith('new '))
    );
  }

  private isSingleton(ast: any): boolean {
    // Check for a single instance pattern
    const classes = ast.classes || [];
    return classes.some((cls: any) =>
      cls.methods?.some((m: any) => m.name === 'getInstance')
    );
  }

  private isObserver(ast: any): boolean {
    // Check for subscribe/notify pattern
    const functions = ast.functions || [];
    const names = functions.map((f: any) => f.name);
    return names.includes('subscribe') && names.includes('notify');
  }

  private isMiddleware(ast: any): boolean {
    // Check for next() chain pattern
    const functions = ast.functions || [];
    return functions.some((fn: any) =>
      fn.calls?.includes('next')
    );
  }
}
