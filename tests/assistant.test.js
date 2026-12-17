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
  assert.match(intro.text, /\bKarm\b/)
  assert.doesNotMatch(intro.text, /sorathiya/i)
  const contact = createAssistant().answer('email')
  assert.ok(contact.choices.includes('Email Karm'))
  assert.doesNotMatch(contact.text, /sorathiya/i)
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
