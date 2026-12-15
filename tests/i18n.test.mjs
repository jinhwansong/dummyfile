import { test } from 'node:test';
import assert from 'node:assert/strict';
import {
  detectLocale, setLocale, sampleLabel, categoryLabel, catalogLabel, catalogSize, translateError,
} from '../dist/i18n.mjs';
import { onRequest } from '../functions/_middleware.js';

test('detectLocale serves Korean for KR and English for countries outside Korea', () => {
  assert.equal(detectLocale({ country: 'KR', languages: ['en-US'], timeZone: 'America/New_York' }), 'ko');
  assert.equal(detectLocale({ country: 'US', languages: ['ko-KR'], timeZone: 'Asia/Seoul' }), 'en');
  assert.equal(detectLocale({ country: 'JP' }), 'en');
  assert.equal(detectLocale({ country: 'DE' }), 'en');
  assert.equal(detectLocale({ country: 'GB' }), 'en');
});

test('detectLocale respects explicit query and stored preference over country', () => {
  assert.equal(detectLocale({ search: '?lang=en', stored: 'ko', country: 'KR' }), 'en');
  assert.equal(detectLocale({ search: '?lang=ko', stored: 'en', country: 'US' }), 'ko');
  assert.equal(detectLocale({ stored: 'ko', country: 'US' }), 'ko');
  assert.equal(detectLocale({ stored: 'en', country: 'KR' }), 'en');
});

test('detectLocale falls back to timezone and browser language when country is absent or unknown', () => {
  assert.equal(detectLocale({ country: '', timeZone: 'Asia/Seoul', languages: ['en-US'] }), 'ko');
  assert.equal(detectLocale({ country: 'XX', timeZone: 'UTC', languages: ['ko-KR'] }), 'ko');
  assert.equal(detectLocale({ country: '', timeZone: 'America/Los_Angeles', languages: ['en-US'] }), 'en');
  assert.equal(detectLocale({ country: '', timeZone: 'Europe/Berlin', languages: ['de-DE'] }), 'en');
});

test('English formatters translate sample labels, categories, catalog labels, and core errors', () => {
  setLocale('en', { persist: false });
  assert.equal(sampleLabel({ id: 'real-sea-turtle', label: '하와이 바다의 푸른바다거북' }), 'Sea Turtle');
  assert.equal(sampleLabel({ id: 'basic', label: '기본' }), 'Basic Pattern');
  assert.equal(categoryLabel('실사 사진'), 'Real Photos');
  assert.equal(catalogLabel({ label: '440 Hz 사인파' }), '440 Hz Sine Wave');
  assert.equal(catalogSize('2초'), '2 sec');
  assert.equal(
    translateError('JPG는 최소 12,345바이트가 필요해요. 더 큰 용량을 선택해 주세요.'),
    'JPG requires at least 12,345 bytes. Choose a larger size.',
  );
  setLocale('ko', { persist: false });
  assert.equal(sampleLabel({ id: 'real-sea-turtle', label: '하와이 바다의 푸른바다거북' }), '하와이 바다의 푸른바다거북');
  assert.equal(categoryLabel('실사 사진'), '실사 사진');
});

test('Cloudflare Pages middleware passes non-HTML responses straight through', async () => {
  const original = new Response('body{}', { headers: { 'content-type': 'text/css; charset=utf-8' } });
  const result = await onRequest({
    request: { cf: { country: 'US' } },
    next: async () => original,
  });
  assert.equal(result, original);
});
