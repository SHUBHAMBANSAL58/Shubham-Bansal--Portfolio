import test from 'node:test';
import assert from 'node:assert/strict';
import { countWords, calculateReadingTime, calculateProjectReadingTime } from './readingTime';
import { PROJECTS } from '../data/portfolioData';

test('countWords accurately splits text and handles string arrays', () => {
  assert.equal(countWords(''), 0);
  assert.equal(countWords('   '), 0);
  assert.equal(countWords('Hello world'), 2);
  assert.equal(countWords(['First sentence.', 'Second paragraph with more words.']), 7);
  assert.equal(countWords('Multiple   spaces   between\nwords\tand\r\nnewlines'), 6);
});

test('calculateReadingTime returns proper formatting and word count metadata', () => {
  const empty = calculateReadingTime('');
  assert.equal(empty.minutes, 0);
  assert.equal(empty.wordCount, 0);
  assert.equal(empty.formatted, '0 min read');

  const shortText = 'This is a short bio about a software engineer who builds web applications.';
  const shortResult = calculateReadingTime(shortText);
  assert.equal(shortResult.minutes, 1);
  assert.equal(shortResult.formatted, '< 1 min read');
  assert.ok(shortResult.label.includes('~13 words'));

  const longText = Array.from({ length: 400 }, (_, i) => `word${i}`).join(' ');
  const longResult = calculateReadingTime(longText, 200);
  assert.equal(longResult.minutes, 2);
  assert.equal(longResult.formatted, '2 min read');
  assert.equal(longResult.wordCount, 400);
});

test('calculateProjectReadingTime computes consistent metrics across all portfolio projects', () => {
  PROJECTS.forEach((project) => {
    const result = calculateProjectReadingTime(project);
    assert.ok(result.wordCount >= 80, `Expected ${project.id} to have >= 80 descriptive words, got ${result.wordCount}`);
    assert.ok(result.minutes >= 1, `Expected ${project.id} reading time >= 1 minute`);
    assert.ok(result.formatted.includes('min read'));
  });
});
