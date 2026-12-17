import { test } from 'node:test'
import assert from 'node:assert/strict'
import { statSync } from 'node:fs'
import { createAssistant } from '../src/pip.js'
import { projects } from '../src/content.js'

function clipExists(reply) {
  const url = new URL('../public/voice/' + reply.clip + '.mp3', import.meta.url)
  assert.ok(statSync(url).size > 5000, reply.clip)
}

test('Pip answers portfolio questions and declines missing facts', () => {
  const examples = {
    intro: 'Who is Karm Sorathiya?',
    hello: 'hi',
    helper: 'who are you?',
    work: 'show me projects',
    tools: 'Which programming languages does he use?',
    design: 'design process',
    hobbies: 'what does he do for fun?',
    contact: 'How can I hire Karm?',
    social: 'github',
    hardware: 'hardware',
    site: 'this website',
    thanks: 'thank you',
    unknown: 'Where does he live?',
    multiple: 'orbit and bloom',
  }
  clipExists(createAssistant().greeting)
  for (const [topic, question] of Object.entries(examples)) {
    const reply = createAssistant().answer(question)
    assert.equal(reply.clip, topic, question)
    clipExists(reply)
  }
  assert.equal(createAssistant().answer('How old is Karm?').clip, 'unknown')
  assert.equal(createAssistant().answer('What is the capital of France?').clip, 'unknown')
  const intro = createAssistant().answer('Who is Karm Sorathiya?')
  assert.match(intro.text, /^Karm is a UI designer\b/)
  assert.match(intro.text, /full-stack developer/)
  assert.doesNotMatch(intro.text, /sorathiya/i)
  const contact = createAssistant().answer('email')
  assert.ok(contact.choices.includes('Email Karm'))
  assert.doesNotMatch(contact.text, /sorathiya/i)
})

test('Pip describes Karm’s style, experiments and next project in his own terms', () => {
  const pip = createAssistant()
  const replies = [
    pip.answer('Meet Karm'),
    pip.answer('Tell me more'),
    pip.answer('What do you mean by typography?'),
    pip.answer('What is Karm building next?'),
    pip.answer('Tell me more'),
  ]
  assert.deepEqual(
    replies.map(({ clip }) => clip),
    ['intro', 'style', 'style', 'future', 'networkdetails'],
  )
  assert.match(replies[1].text, /colors.*typography/i)
  assert.match(replies[3].text, /alternative to LinkedIn/i)
  assert.match(replies[3].text, /share what they know/i)
  assert.ok(replies[4].choices.includes('Email Karm'))
  for (const reply of replies) clipExists(reply)

  assert.equal(pip.answer('When will it launch?').clip, 'networkdetails')
  assert.equal(pip.answer('LinkedIn').clip, 'social')
  assert.equal(pip.answer('Is Karm making a LinkedIn alternative?').clip, 'future')
  assert.equal(pip.answer('Experiments').clip, 'hobbies')
  assert.match(createAssistant().answer('What got Karm into design?').text, /testing unusual designs/i)

  const marshell = pip.answer('What could he build next for Marshell?')
  assert.equal(marshell.clip, 'projectplans')
  clipExists(marshell)
})

test('Project follow-ups cover details, design and technology', () => {
  const pip = createAssistant()
  for (const [i, project] of projects.entries()) {
    const start = pip.answer(project.title)
    assert.ok(start.choices.includes('Design choice'))
    const details = pip.answer('Tell me more')
    const design = pip.answer('Tell me more')
    assert.equal(details.clip, 'disc' + i + 'more')
    assert.equal(design.clip, 'disc' + i + 'design')
    assert.equal(design.project, i)
    assert.ok(design.choices.includes('Load ' + project.title))
    assert.equal(pip.answer('Tell me more').clip, 'disc' + i + 'stack')
    clipExists(design)
  }
  const final = pip.answer('Tell me more')
  assert.equal(final.clip, 'projectend')
  clipExists(final)
})

test('Every suggested project leads to the right disc with its own context and voice', () => {
  const pip = createAssistant()
  const titles = projects.map((p) => p.title)
  assert.deepEqual(pip.answer('Projects').choices, titles)
  for (const [i, title] of titles.entries()) {
    for (const query of [title, 'tell me more', 'what is its stack?']) {
      const reply = pip.answer(query)
      assert.equal(reply.project, i)
      assert.ok(reply.choices.includes('Load ' + title))
      clipExists(reply)
    }
    assert.equal(pip.answer('Contact').clip, 'contact')
    assert.equal(pip.answer('more').project, undefined)
  }
})
