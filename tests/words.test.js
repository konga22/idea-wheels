import { test } from 'node:test'
import assert from 'node:assert/strict'
import { readFile } from 'node:fs/promises'
import { drawWords } from '../public/js/main/wordDraw.js'

const words = JSON.parse(await readFile(new URL('../public/data/words.json', import.meta.url), 'utf8'))

test('words.json: 카테고리 3개, 각 30개 이상, 겹침 없음, 12자 이하', () => {
  assert.equal(words.version, 1)
  assert.deepEqual(words.categories.map((c) => c.id), ['food', 'program', 'contest'])
  for (const category of words.categories) {
    assert.ok(category.name, `${category.id}: 이름이 비었어요`)
    assert.ok(category.words.length >= 30, `${category.id}: 단어가 ${category.words.length}개예요`)
    assert.equal(new Set(category.words).size, category.words.length, `${category.id}: 겹치는 단어가 있어요`)
    for (const word of category.words) {
      assert.ok(word.trim() === word && word.length > 0 && word.length <= 12, `${category.id}: "${word}"`)
    }
  }
})

test('drawWords: 겹치지 않게 3개를 뽑는다', () => {
  for (const category of words.categories) {
    const picked = drawWords(category.words)
    assert.equal(picked.length, 3)
    assert.equal(new Set(picked).size, 3)
    for (const word of picked) assert.ok(category.words.includes(word))
  }
})

test('drawWords: 다시 뽑기는 방금 나온 단어를 피한다', () => {
  const pool = ['a', 'b', 'c', 'd', 'e', 'f']
  for (let i = 0; i < 50; i++) {
    const picked = drawWords(pool, 3, { avoid: ['a', 'b', 'c'] })
    assert.deepEqual(picked.slice().sort(), ['d', 'e', 'f'])
  }
})

test('drawWords: 피할 단어를 빼면 모자랄 때는 전체에서 뽑는다', () => {
  const picked = drawWords(['a', 'b', 'c', 'd'], 3, { avoid: ['a', 'b', 'c'] })
  assert.equal(new Set(picked).size, 3)
})

test('drawWords: 풀에 같은 단어가 있어도 결과는 겹치지 않는다', () => {
  const picked = drawWords(['a', 'a', 'b', 'c'], 3)
  assert.deepEqual(picked.slice().sort(), ['a', 'b', 'c'])
})

test('drawWords: random을 넣으면 결과가 정해진다', () => {
  assert.deepEqual(drawWords(['a', 'b', 'c', 'd'], 3, { random: () => 0 }), ['a', 'b', 'c'])
})

test('drawWords: 단어가 모자라면 RangeError', () => {
  assert.throws(() => drawWords(['a', 'b', 'b'], 3), RangeError)
})
