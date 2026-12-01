// Vite's ?raw import: the file's text as a string (used to load db/schema.sql in tests).
declare module '*.sql?raw' {
  const sql: string;
  export default sql;
}

// The same for the Apps Script templates in templates/.
declare module '*.gs?raw' {
  const text: string;
  export default text;
}

// Config files read as text by test/deployConfig.test.ts (wrangler.toml, .dev.vars.example).
declare module '*.toml?raw' {
  const text: string;
  export default text;
}
declare module '*.example?raw' {
  const text: string;
  export default text;
}

// Golden pages (test/__golden__/*.html, test/themeViews.test.ts).
declare module '*.html?raw' {
  const text: string;
  export default text;
}

// public/assets/fonts/LICENSES.md (test/themeFonts.test.ts).
declare module '*.md?raw' {
  const text: string;
  export default text;
}
