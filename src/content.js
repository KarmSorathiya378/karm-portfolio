export const profile = {
  firstName: 'Karm',
  name: 'Karm Sorathiya',
  role: 'UI design & full-stack development',
  intro: 'I design the screens you see and build the systems behind them.',
  email: 'hello@marshell.bond',
  contactNote: 'For Marshell inquiries, reach the team at',
  storyTitle: 'Look out the window.',
  story: 'The trees rush by. The hills barely move. A tiny difference in speed makes you feel the distance. I love finding details like that and bringing them to the screen.',
  about: {
    title: 'Karm Sorathiya.',
    description: 'From my first sketch of a button to the API behind it, I keep coming back to one question. What should it feel like to press it?',
  },
  objects: {
    window: {
      title: 'Window seat.',
      description: 'The view out this window is the same coast you crossed on the train. I kept the last light of the day for this corner of the room.',
    },
    screen: {
      title: 'Sketches in code.',
      description: 'A wave, an eclipse, a flower. These are little experiments in drawing with math. Tap the screen again to change the sketch.',
    },
    records: {
      title: 'On repeat.',
      description: 'I wanted this place to sound as calm as the view outside. Turn on the sound and you’ll hear a few soft chords, played right in your browser.',
    },
    cat: {
      title: 'Meet Miso.',
      description: 'This room needed a cat. Miso has a knack for finding the warmest patch of light on the rug.',
    },
  },
}

export const projects = [{
  title: 'Marshell',
  teaser: 'An open-source desktop workspace for coding agents, terminals, and live previews.',
  medium: 'Desktop app · Next.js, Tauri & Rust',
  description: 'When several agents are writing code at once, it’s easy to lose track of what changed. Marshell puts terminals, tasks, and changes side by side so you can review the work before merging it.',
  url: 'https://marshell.bond/',
  source: 'https://github.com/Marshell-Workspace/Marshell',
  cover: '/art/island.webp',
  views: [
    {label: 'Desktop app', image: '/art/workspace.png', alt: 'Four Marshell terminals arranged in a grid beside the chat panel'},
    {label: 'Website', image: '/art/website.webp', alt: 'Marshell landing page with a floating island lit by the setting sun'},
  ],
}]
