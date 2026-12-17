import { NeuralNetwork } from '@nlpjs/neural'
import { projects } from './content.js'

// Short examples train the intent classifier entirely on the visitor's device.
// The answer bank uses the public portfolio and details Karm has shared for visitors.
const corpus = {
  intro:
    'who is karm|karm sorathiya|about karm|tell me about him|what does he do|who made this|introduce yourself|who built this portfolio|his background|meet karm|what is his role|what is his profession|what do you do|is he a designer|developer|biography|name|about you',
  hello: 'hello|hey pip|hi|how are you|good morning|namaste|hiya|sup|yo|hey there',
  helper:
    'who are you|what can i ask|help|what is pip|what are you|are you ai|how do you work|what can you do|how are you built',
  work: 'projects|what has he built|show his best projects|what did he make|his work|what has he made|portfolio|examples|show me projects|project list|apps|what are the discs|products|project|what do you recommend',
  tools:
    'skills|tech stack|languages|technologies|frameworks|what does he code in|which tools|tools|frontend|backend|react|python|javascript|full stack|what programming languages does he know|what can he do|what does he use',
  design:
    'design process|process|wireframe|user experience|how does he work|workflow|how does he design|approach|ux|ui design|how does he build things',
  style:
    'design style|design philosophy|visual style|typography|colors|colour palette|why those colors|what makes his designs stand out|what does his work look like',
  future:
    'future ideas|future work|upcoming projects|what is next|next project|next design|what might he build next|professional network|linkedin alternative|knowledge sharing',
  hobbies:
    'hobbies|hobby|what does he like|outside work|after hours|interests|passions|for fun|what inspires him|free time|what does he love|fun fact|interested in|experiments|personal|creative coding|sketches|unusual designs|why does he design|what got him into design',
  contact:
    'email|contact|reach out|how can i get in touch|hire|can i hire him|available|availability|opportunities|collaborate|work together|freelance|write to him|mail|connect|rates|project inquiry|job|how to contact karm',
  social:
    'github|linkedin|social links|socials|profile links|find online|social media|source code|repositories|repo',
  hardware:
    'hardware|computer parts|computers|pc projects|hardware labs|teach|education|learning|difference between the labs|both labs|motherboards',
  site: 'how was this site made|this website|how did he make this portfolio|three js portfolio|this desk|this tv|how is this built|website stack|keyboard|3d portfolio',
  more: 'tell me more|more|go on|how does it work|what is it|more details|explain it|details|what does it do|why|next|what else|another one',
  thanks: 'thanks|thank you|cool|nice|great|bye|goodbye|awesome|amazing|love it',
}
const common = new Set(
  'a an as at and by can did do does for from he him his i in is it me of please say show some tell that the to want was we with about on'.split(
    ' ',
  ),
)
function features(text) {
  const words =
    text
      .toLowerCase()
      .replace(/[’']s\b/g, '')
      .match(/[a-z0-9]+/g) || []
  const entries = words.flatMap((word, i) => {
    const pair = words[i + 1]
    const list = common.has(word) ? [] : [['word_' + word, 1]]
    if (pair) list.push(['pair_' + word + '_' + pair, 0.55])
    return list
  })
  return Object.fromEntries(entries)
}
const vocabulary = new Set()
let classifier
function train() {
  classifier = new NeuralNetwork({ iterations: 95, learningRate: 0.35 })
  const data = Object.entries(corpus).flatMap(([intent, samples]) =>
    samples.split('|').map((sentence) => ({ input: features(sentence), output: { [intent]: 1 } })),
  )
  for (const sample of data) for (const word of Object.keys(sample.input)) vocabulary.add(word)
  classifier.train(data)
}
const recs = ['Projects', 'Skills', 'Contact']
const albums = projects.map((p) => p.title)
const topics = {
  intro: [
    'Karm is a UI designer and full-stack developer. He likes making things and testing different ways to use them. Here, you pick a project by putting a disc in a TV.',
    ['Design style', 'Design process', 'Future ideas'],
  ],
  hello: ['Hey! I’m Pip. I live in Karm’s keyboard. Want a tour of his work, or a way to reach him?', recs],
  helper: [
    'I’m Pip, Karm’s desk assistant. I match questions to his public work on this device. I can even load a disc for you.',
    ['Meet Karm', 'Projects', 'Hobbies'],
  ],
  work: [
    'Start with Marshell for desktop software, PC Builder Lab and 3DHV for hardware, or Orbit and Bloom for motion.',
    albums,
  ],
  tools: [
    'Karm builds across the full stack. He works with React, Next.js, Tailwind CSS, JavaScript, Node.js and Python. His hardware labs also use 3D in the browser.',
    ['Process', 'Hardware', 'Marshell'],
  ],
  design: [
    'Watch what happens when you insert a disc. The TV shows that it’s reading, then tells you when it’s ready. An arrow points to the power button. The feedback gives you a next step at the moment you need it.',
    ['Marshell', 'Future ideas', 'This website'],
  ],
  style: [
    'Karm likes colors that catch your eye and typography that gives a screen personality. Look at the oversized lettering, lavender backdrop, and orange accents on the home screen.',
    ['Design process', 'Experiments', 'Projects'],
  ],
  future: [
    'Karm’s next idea is an alternative to LinkedIn. He wants to make a place where people can meet, reach out to each other, and share what they know.',
    ['Tell me more', 'Contact', 'Projects'],
  ],
  networkdetails: [
    'Sharing knowledge is part of how people would find and connect with each other. If you’re curious about timing or want to talk about the idea, reach out to Karm.',
    ['Email Karm', 'Design style', 'Projects'],
  ],
  projectplans: [
    'For updates about that project, ask Karm directly. You can also load its disc to see how the current version works.',
    ['Email Karm', 'Projects'],
  ],
  hobbies: [
    'Karm enjoys making things and testing unusual designs. Orbit and Bloom are two of those experiments. One draws with moving points of light. The other builds a flower from curves.',
    ['Orbit', 'Bloom', 'Design style'],
  ],
  contact: [
    'Use the Email Karm button to get in touch. If you have a project in mind, send a short note about your idea and timing.',
    ['Email Karm', 'LinkedIn', 'GitHub'],
  ],
  social: [
    'You’ll find Karm’s public projects on GitHub. You can also reach him on LinkedIn or by email.',
    ['GitHub', 'LinkedIn', 'Email Karm'],
  ],
  hardware: [
    'PC Builder Lab lets you assemble a computer. 3DHV takes you inside the parts and quizzes you on how they work.',
    ['PC Builder Lab', '3DHV'],
  ],
  site: [
    'The desk is modeled in Three.js. Canvas draws the stars and the monitor. A Web Audio synthesizer makes each key strike and its softer release.',
    ['Process', 'Skills', 'Who are you?'],
  ],
  thanks: [
    'Glad you stopped by. Want to put a disc in the TV or get in touch with Karm?',
    ['Projects', 'Contact'],
  ],
  unknown: [
    'I don’t have that detail in Karm’s public portfolio. I can help with his projects, skills and interests, or put you in touch.',
    recs,
  ],
}
const aliases = [
  /\bmars+h?ell\b|\bmarshall\b|\bterminal(s)?\b|desktop app/i,
  /pc builder|pc simulator|assembly|build a pc|cable|socket/i,
  /3d\s*hv|hardware tutorial|quiz|numbered pin/i,
  /\borbit\b|particles/i,
  /\bbloom\b|flower/i,
]
const summaries = [
  'Marshell puts terminals, live previews and a task board in one desktop app. It runs a Rust terminal engine behind a Next.js interface.',
  'In PC Builder Lab you pick compatible parts, install them in a virtual PC and connect the cables. You can switch between a 3D build and a schematic.',
  '3DHV is a hardware learning lab. Spin a motherboard, explore numbered pins and test yourself with 64 questions across eight topics.',
  'Orbit is a motion study. Thousands of points trace a sphere of light. Drag the preview to spin it or slow it down with the speed slider.',
  'Bloom draws a six-petaled flower from hundreds of curves. Drag across the preview to wind up the petals, then freeze the drawing.',
]
const designChoices = [
  'Marshell keeps terminals, the mobile preview, and the task board in one workspace. You can run a command, see what changed, and update the task without losing your place.',
  'PC Builder Lab gives you two ways to understand the same build. The 3D view shows where the parts actually sit. The wiring diagram helps you follow a connection when the case gets crowded.',
  'In 3DHV, each pin links the physical part you’re looking at to its explanation. Rotate the board to find a socket, then open its pin to learn what it does.',
  'Orbit makes speed part of the drawing. The points move faster as they pass closer to the center. Drag to change the view, then slow it down to see how depth affects the motion.',
  'Bloom uses one repeated curve and a tiny change in angle to build an entire flower. Dragging lets you feel how the same rule makes a tight spiral or an open shape.',
]
const technology = [
  'Marshell runs a Next.js interface in Tauri. A Rust engine handles the terminal sessions and keeps workspaces available offline.',
  'PC Builder Lab uses React and Three.js for a virtual workbench you can switch between 2D and 3D.',
  '3DHV links interactive 3D hardware models with numbered explanations and six different question formats.',
  'Orbit uses JavaScript and Canvas to move thousands of points along curved paths.',
  'Bloom builds up a flower with hundreds of Canvas curves. A small turn between strokes creates the petals.',
]
const projectFollowup = { summary: 'more', more: 'design', design: 'stack', stack: 'end', end: 'end' }
const topicFollowup = {
  greeting: 'intro',
  intro: 'style',
  tools: 'design',
  style: 'design',
  design: 'future',
  future: 'networkdetails',
  networkdetails: 'contact',
  hardware: 'work',
  work: 'hardware',
  hobbies: 'hardware',
}

export function createAssistant() {
  let previous = 'greeting',
    disc = -1,
    projectDetail
  const greeting = {
    clip: 'greeting',
    text: 'Hi, I’m Pip. Ask me anything about Karm or pick a project to load into the TV.',
    choices: ['Meet Karm', 'Projects', 'Future ideas', 'Contact'],
  }
  function answer(query) {
    if (!classifier) train()
    const input = features(query)
    const scores = Object.entries(classifier.run(input)).sort((a, b) => b[1] - a[1])
    let intent = scores[0][1] > 0.28 ? scores[0][0] : 'unknown'
    const tokens = Object.keys(input).filter((x) => x.startsWith('word_'))
    const known = tokens.filter((t) => vocabulary.has(t))
    if (
      known.length < tokens.length * 0.48 ||
      (tokens.length > 1 &&
        known.every((t) => ['word_what', 'word_how', 'word_who', 'word_karm', 'word_you'].includes(t)) &&
        !/who (is karm|are you)|what does (he|karm) do|about karm/i.test(query))
    )
      intent = 'unknown'
    if (/built|builds?|makes?|made/i.test(query) && !/this|site|portfolio|how/i.test(query)) intent = 'work'
    if (/how.*(make|design|build)/i.test(query) && !/this|site|portfolio/i.test(query)) intent = 'design'
    if (/\bdesign (process|approach)\b/i.test(query)) intent = 'design'
    if (/\b(design (style|philosophy)|visual style|typography|colou?rs?|palettes?)\b/i.test(query))
      intent = 'style'
    if (/work(ing)? on/i.test(query)) intent = 'work'
    if (
      /\b(passions?|leisure|experiments?|unusual (?:designs?|things)|what does (?:he|karm) enjoy|(?:got|did) (?:him|he|karm) (?:get )?into (?:ui )?design)\b/i.test(
        query,
      )
    )
      intent = 'hobbies'
    const ids = aliases.flatMap((re, i) => (re.test(query) ? [i] : []))
    const follow = /\b(it|that|this one|more|details|its|again|else|another)\b/i.test(query)
    if (
      /\b(age|old|birthday|born|address|salary|location|phone|university|college|girlfriend|school|years|where|country|city|resides|live|lives|speak|speaks)\b/i.test(
        query,
      ) &&
      !ids.length
    )
      intent = 'unknown'
    if (/\b(contact|email|reach|hire|mail|collaborate|work with|work together|in touch)\b/i.test(query))
      intent = 'contact'
    if (/\b(stack|languages|tools|skills|frameworks)\b/i.test(query) && !/speak/i.test(query))
      intent = 'tools'
    if (/\b(links|git ?hub|linked ?in|socials)\b/i.test(query)) intent = 'social'
    if (/\b(projects|discs|cds)\b/i.test(query) && !ids.length && !['hardware', 'contact'].includes(intent))
      intent = 'work'
    if (/^about$|^him$|^about him$/i.test(query)) intent = 'intro'
    if (/your name|what are you called/i.test(query)) intent = 'helper'
    const asksFuture =
      /\b(future|upcoming|roadmap|what(?:['’]s| is| comes) next|next (?:idea|project|design|for|year|month)|new (?:thing|idea|project)|(?:build(?:ing)?|design(?:ing)?|work(?:ing)? on) next|plans? to (?:build|design|make)|planning to (?:build|design|make))\b/i.test(
        query,
      )
    const asksAboutNetwork =
      /\b(professional network(?:ing)?|(?:networking|knowledge[- ]sharing) (?:app|site|platform|project)|(?:alternative to|like|replace|instead of) linked ?in|linked ?in (?:alternative|replacement)|share knowledge)\b/i.test(
        query,
      )
    const asksRelease = /\b(launch(?:es|ing)?|release date|release timing)\b/i.test(query)
    const asksTiming = asksRelease || /^(when\b|what is it called\b)/i.test(query)
    const talkingAboutNetwork = previous === 'future' || previous === 'networkdetails'
    if (asksAboutNetwork || (talkingAboutNetwork && asksTiming && !ids.length)) {
      intent = asksTiming ? 'networkdetails' : 'future'
    } else if (asksFuture || (ids.length && asksRelease)) {
      intent = ids.length && !/\bafter\b/i.test(query) ? 'projectplans' : 'future'
    } else if (ids.length > 1) {
      const both = ids.includes(1) && ids.includes(2) && ids.length === 2
      previous = both ? 'hardware' : 'work'
      disc = -1
      return {
        clip: both ? 'hardware' : 'multiple',
        text: both ? topics.hardware[0] : 'Choose a disc and I’ll tell you more about that project.',
        choices: ids.map((i) => albums[i]),
      }
    } else if (
      ids.length ||
      (disc >= 0 &&
        (follow || intent === 'more' || /open|load|play|source|stack|^design choice$/i.test(query)))
    ) {
      const id = ids[0] ?? disc
      const project = projects[id]
      const technical = /stack|tools|technolog|built with|made with|language/i.test(query)
      const design = /\b(design|ui|ux|layout|interface)\b/i.test(query)
      const detail = technical
        ? 'stack'
        : design
          ? 'design'
          : disc === id
            ? projectFollowup[projectDetail]
            : 'summary'
      disc = id
      projectDetail = detail
      previous = 'disc'
      const text = {
        summary: summaries[id],
        more: project.description,
        design: designChoices[id],
        stack: technology[id],
        end: 'You can load this disc to explore the interaction for yourself, or choose another project.',
      }[detail]
      const option = detail === 'summary' || detail === 'more' ? 'Design choice' : 'Future ideas'
      return {
        clip: detail === 'end' ? 'projectend' : 'disc' + id + (detail === 'summary' ? '' : detail),
        text,
        choices: ['Load ' + project.title, ...(project.source ? ['Source'] : []), option, 'Projects'],
        project: id,
      }
    }
    if (intent === 'more') intent = topicFollowup[previous] || 'work'
    else if (intent === 'intro' && previous === 'intro') intent = 'style'
    previous = intent
    disc = -1
    const [text, choices] = topics[intent] || topics.unknown
    return { clip: intent, text, choices }
  }
  return { greeting, answer }
}
