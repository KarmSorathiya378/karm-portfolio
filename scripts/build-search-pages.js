import { writeFile } from 'node:fs/promises'

const site = 'https://karm-sorathiya.vercel.app'
const paths = ['/', '/studio/', '/studio/workbench/']
await writeFile(
  new URL('../dist/sitemap.xml', import.meta.url),
  `<?xml version="1.0" encoding="UTF-8"?>
<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">
${paths.map((path) => `  <url><loc>${site}${path}</loc></url>`).join('\n')}
</urlset>
`,
)
