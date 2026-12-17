export const profile = {
  github: 'https://github.com/KarmSorathiya378',
  email: 'karmsorathiya532@gmail.com',
}

export const projects = [
  {
    slug: 'marshell',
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
    slug: 'pc-builder-lab',
    title: 'PC Builder Lab',
    type: 'Simulator',
    color: '#32c6fb',
    medium: 'Virtual assembly · React & Three.js',
    description:
      'Build a PC without buying the parts. Fit a processor in the right socket, route the power cables and check your work. Switch between a 3D workbench and a wiring diagram as you go.',
    source: profile.github + '/PC-Simulator',
    views: [
      {
        label: 'Guided build',
        image: '/art/assembly.png',
        alt: 'A half-built PC and a component tray in the guided simulator',
      },
    ],
  },
  {
    slug: '3dhv',
    title: '3DHV',
    type: 'Learning lab',
    color: '#ffbd41',
    medium: 'Interactive hardware · 3D learning',
    description:
      'What does each socket on a motherboard do? Rotate a model and follow its numbered pins, then try 64 questions across eight topics. One challenge asks you to find the parts on a real board.',
    source: profile.github + '/3d-hardware-tutorials',
    views: [
      {
        label: 'Motherboard',
        image: '/art/hardware.png',
        alt: 'A 3D motherboard with numbered pins and a guide to each component',
      },
    ],
  },
  {
    slug: 'orbit',
    title: 'Orbit',
    type: 'Motion study',
    color: '#9370ff',
    sketch: 1,
    medium: 'Interactive canvas · Particle motion',
    description:
      'A few thousand points of light trace the edge of a dark sphere. The closer they get to the center, the faster they travel. Drag across the scene to turn the orbit.',
  },
  {
    slug: 'bloom',
    title: 'Bloom',
    type: 'Motion study',
    color: '#ff75af',
    sketch: 2,
    medium: 'Interactive canvas · Generative drawing',
    description:
      'Six petals emerge from hundreds of fine curves. Each line turns a little farther than the last. Drag across the flower to wind the petals tighter or let them unfold.',
  },
]
