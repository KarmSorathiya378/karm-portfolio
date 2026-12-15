export const profile = {
  github: 'https://github.com/KarmSorathiya378',
  email: 'hello@marshell.bond',
  contactNote: 'For Marshell inquiries, reach the team at',
}

export const projects = [
  {
    title: 'Marshell',
    type: 'Desktop app',
    color: '#ff632a',
    medium: 'Desktop app · Next.js, Tauri & Rust',
    description:
      'When several agents are writing code at once, it’s easy to lose track of what changed. Marshell puts terminals, tasks, and changes side by side so you can review the work before merging it.',
    url: 'https://marshell.bond/',
    source: 'https://github.com/Marshell-Workspace/Marshell',

    views: [
      {
        label: 'Desktop app',
        image: '/art/workspace.png',
        alt: 'Four Marshell terminals arranged in a grid beside the chat panel',
      },
      {
        label: 'Website',
        image: '/art/website.webp',
        alt: 'Marshell landing page with a floating island lit by the setting sun',
      },
    ],
  },

  {
    title: 'Orbit',
    type: 'Motion study',
    color: '#9370ff',
    sketch: 1,
    medium: 'Interactive canvas · Particle motion',
    description:
      'A few thousand points of light trace the edge of a dark sphere. The closer they get to the center, the faster they travel. Drag across the scene to turn the orbit.',
  },
  {
    title: 'Bloom',
    type: 'Motion study',
    color: '#ff75af',
    sketch: 2,
    medium: 'Interactive canvas · Generative drawing',
    description:
      'Six petals emerge from hundreds of fine curves. Each line turns a little farther than the last. Drag across the flower to wind the petals tighter or let them unfold.',
  },
]
