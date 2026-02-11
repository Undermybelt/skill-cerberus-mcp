/**
 * Tree-sitter language loaders
 * These would import actual tree-sitter grammars in production
 */

const loadedLanguages = new Map<string, any>();

export async function getLanguage(lang: string): Promise<any> {
  if (loadedLanguages.has(lang)) {
    return loadedLanguages.get(lang);
  }

  // In production, would import actual grammar
  // For now, return a mock parser object
  const mockGrammar = {
    name: lang,
    parse: (source: string) => ({
      type: 'File',
      language: lang,
      rootNode: {
        type: 'program',
        children: []
      }
    })
  };

  loadedLanguages.set(lang, mockGrammar);
  return mockGrammar;
}

export async function loadAll(languages: string[]): Promise<void> {
  await Promise.all(languages.map(lang => getLanguage(lang)));
}
