import { mkdir, writeFile } from 'node:fs/promises'
import { profile, projects } from '../src/content.js'

const site = 'https://karm-sorathiya.vercel.app'
const name = 'Karm Sorathiya'
const indexPath = '/projects/'
const projectPath = ({ slug }) => `${indexPath}${slug}/`
const author = { '@type': 'Person', '@id': `${site}/#karm`, name, url: `${site}/` }
const website = { '@type': 'WebSite', '@id': `${site}/#website`, url: `${site}/`, name }

function escape(value) {
  return value
    .replaceAll('&', '&amp;')
    .replaceAll('<', '&lt;')
    .replaceAll('>', '&gt;')
    .replaceAll('"', '&quot;')
}

function thumbnail(view, attributes = '') {
  return `<img src="${escape(view.image)}" alt="${escape(view.alt)}" ${attributes} />`
}

function breadcrumbs(project) {
  const links = [
    { name, item: `${site}/` },
    { name: 'Projects', item: site + indexPath },
  ]
  if (project) links.push({ name: project.title, item: site + projectPath(project) })
  return {
    '@type': 'BreadcrumbList',
    itemListElement: links.map((link, i) => ({ '@type': 'ListItem', position: i + 1, ...link })),
  }
}

async function page({ path, title, description, image, imageAlt, body, schema }) {
  const canonical = site + path
  const structuredData = JSON.stringify({ '@context': 'https://schema.org', '@graph': schema }).replaceAll(
    '<',
    '\\u003c',
  )
  const html = `<!doctype html>
<html lang="en">
  <head>
    <meta charset="utf-8" />
    <meta name="viewport" content="width=device-width, initial-scale=1" />
    <title>${escape(title)}</title>
    <meta name="description" content="${escape(description)}" />
    <meta name="robots" content="index, follow, max-image-preview:large" />
    <link rel="canonical" href="${canonical}" />
    <link rel="icon" type="image/svg+xml" href="/ks.svg" />
    <link rel="icon" type="image/png" sizes="96x96" href="/favicon-96.png" />
    <link rel="stylesheet" href="/project-pages.css" />
    <meta property="og:type" content="website" />
    <meta property="og:site_name" content="${name}" />
    <meta property="og:url" content="${canonical}" />
    <meta property="og:title" content="${escape(title)}" />
    <meta property="og:description" content="${escape(description)}" />
    <meta property="og:image" content="${site}${escape(image)}" />
    <meta property="og:image:alt" content="${escape(imageAlt)}" />
    <meta name="twitter:card" content="summary_large_image" />
    <script type="application/ld+json">${structuredData}</script>
  </head>
  <body>
    <header class="page-header">
      <a href="/" class="brand"><img src="/ks.svg" width="38" height="30" alt="" /> ${name}</a>
      <nav aria-label="Portfolio"><a href="${indexPath}">Projects</a><a href="/#contact">Contact</a></nav>
    </header>
    <main>${body}</main>
    <footer>
      <a href="/#work">Explore the interactive portfolio</a>
      <a rel="me" href="${profile.github}">GitHub</a>
      <a rel="me" href="https://www.linkedin.com/in/karm-sorathiya-b66214377">LinkedIn</a>
    </footer>
  </body>
</html>
`
  const directory = new URL(`../dist${path}`, import.meta.url)
  await mkdir(directory, { recursive: true })
  await writeFile(new URL('index.html', directory), html)
}

const projectItems = projects.map((project) => {
  const { title, views, medium, description } = project
  return `<li class="project-row">
    <div>
      <h2><a href="${projectPath(project)}">${escape(title)}</a></h2>
      <p class="medium">${escape(medium)}</p>
      <p>${escape(description)}</p>
    </div>
    ${views?.[0] ? thumbnail(views[0], 'loading="lazy"') : ''}
  </li>`
})

await page({
  path: indexPath,
  title: `Selected Projects | ${name}`,
  description:
    'Explore Marshell, PC Builder Lab, 3DHV, Orbit, and Bloom by UI designer and full-stack developer Karm Sorathiya.',
  image: '/portfolio-preview.jpg',
  imageAlt: 'Karm Sorathiya’s interactive portfolio with a miniature retro computer and keyboard.',
  body: `<h1>Selected projects</h1>
  <p class="intro">Desktop software, interactive hardware labs, and motion studies by Karm Sorathiya.</p>
  <ul class="project-list">${projectItems.join('\n')}</ul>`,
  schema: [
    {
      '@type': 'CollectionPage',
      url: site + indexPath,
      name: `Selected Projects | ${name}`,
      isPartOf: website,
      mainEntity: {
        '@type': 'ItemList',
        itemListElement: projects.map((project, i) => ({
          '@type': 'ListItem',
          position: i + 1,
          name: project.title,
          url: site + projectPath(project),
        })),
      },
    },
    breadcrumbs(),
  ],
})

for (const project of projects) {
  const { title, description, medium, views = [], url, source } = project
  const canonical = site + projectPath(project)
  const images = views
    .map(
      (view, i) => `<figure>
    ${thumbnail(view, i === 0 ? '' : 'loading="lazy"')}
    <figcaption>${escape(view.label)}</figcaption>
  </figure>`,
    )
    .join('\n')
  await page({
    path: projectPath(project),
    title: `${title} | ${name}`,
    description,
    image: views[0]?.image ?? '/portfolio-preview.jpg',
    imageAlt: views[0]?.alt ?? 'Karm Sorathiya’s interactive portfolio.',
    body: `<a class="back" href="${indexPath}">← All projects</a>
    <article>
      <p class="medium">${escape(medium)}</p>
      <h1>${escape(title)}</h1>
      <p class="byline">Presented by <a href="/">${name}</a></p>
      <p class="intro">${escape(description)}</p>
      <div class="project-links">
        ${url ? `<a href="${escape(url)}">Visit ${escape(title)}</a>` : ''}
        ${source ? `<a href="${escape(source)}">View source on GitHub</a>` : ''}
        <a href="/#work">Open the interactive disc shelf</a>
      </div>
      ${images}
    </article>`,
    schema: [
      {
        '@type': 'WebPage',
        '@id': canonical + '#page',
        url: canonical,
        name: `${title} | ${name}`,
        description,
        isPartOf: website,
        author,
        mainEntity: {
          '@type': 'CreativeWork',
          name: title,
          description,
          url: url ?? canonical,
          ...(views.length ? { image: views.map((view) => site + view.image) } : {}),
        },
      },
      breadcrumbs(project),
    ],
  })
}

const paths = ['/', '/studio/', '/studio/workbench/', indexPath, ...projects.map(projectPath)]
await writeFile(
  new URL('../dist/sitemap.xml', import.meta.url),
  `<?xml version="1.0" encoding="UTF-8"?>
<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">
${paths.map((path) => `  <url><loc>${site}${path}</loc></url>`).join('\n')}
</urlset>
`,
)
