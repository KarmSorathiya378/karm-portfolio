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
  assert.doesNotMatch(intro.text, /sorathiya/i)
  const contact = createAssistant().answer('email')
  assert.ok(contact.choices.includes('Email Karm'))
  assert.doesNotMatch(contact.text, /sorathiya/i)
})

test('Pip gives design examples and frames future concepts as ideas', () => {
  const pip = createAssistant()
  assert.equal(createAssistant().answer('Tell me about Karm’s design style').clip, 'design')
  const replies = [
    pip.answer('Meet Karm'),
    pip.answer('Tell me more'),
    pip.answer('Future ideas'),
    pip.answer('Another idea'),
  ]
  assert.deepEqual(
    replies.map(({ clip }) => clip),
    ['intro', 'design', 'future', 'motionidea'],
  )
  assert.match(replies[2].text, /one idea/i)
  assert.match(replies[3].text, /another concept/i)
  for (const reply of replies) clipExists(reply)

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

  const marshell = pip.answer('What could he build next for Marshell?')
  assert.equal(marshell.clip, 'marshellidea')
  assert.match(marshell.text, /one possible/i)
  clipExists(marshell)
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
