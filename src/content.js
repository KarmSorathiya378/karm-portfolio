export const profile = {
  github: 'https://github.com/KarmSorathiya378',
  email: 'karmsorathiya532@gmail.com',
  contactNote: 'Have a project in mind? Write to me at',
}

export const projects = [
  {
    title: 'Marshell',
    type: 'Desktop app',
    color: '#ff632a',
    medium: 'Desktop app · Next.js, Tauri & Rust',
    description:
      'Run a terminal, check the mobile layout and move a task across the board in one window. Marshell pairs a Rust terminal engine with a Next.js interface, offline workspaces and support for 10 languages.',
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

export const stops = [
  {
    title: 'PC Builder Lab',
    tag: 'Assembly',
    copy: 'How do you learn to build a PC without buying the parts? I made a virtual workbench where you can fit a CPU, wire the case and test the build.',
    image: '/art/assembly.png',
    alt: 'A partially assembled PC and a tray of parts in the guided lab',
    link: profile.github + '/PC-Simulator',
  },
  {
    title: '3DHV',
    tag: 'Exploration',
    copy: 'I wanted to see what each part actually does. Rotate a motherboard, tap the numbered pins and try 64 questions across eight topics.',
    image: '/art/hardware.png',
    alt: 'A 3D motherboard with numbered pins for exploring its components',
    link: profile.github + '/3d-hardware-tutorials',
  },
  {
    title: 'Marshell',
    tag: 'Workspace',
    copy: 'From what’s inside a computer to what’s on my screen. Marshell brings my terminals, task board and live website previews into one desktop app.',
    image: '/art/website.webp',
    alt: projects[0].views[1].alt,
    link: projects[0].url,
  },
]
