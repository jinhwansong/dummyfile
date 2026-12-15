import { test } from 'node:test';
import assert from 'node:assert/strict';
import {
  DATA_TYPES, DATA_PRESETS, generateDataset, validateRows, validateColumnOption,
  sanitizeTableName, serializeDataset, formatDownloadPayload,
} from '../dist/data-engine.mjs';

function values(type, opt, rows = 30) {
  return generateDataset({ cols: [{ name: 'value', type, opt }], rows, seed: 42 })
    .records.map(({ value }) => value);
}

test('sequence supports defaults, signed starting numbers, and padded prefixes', () => {
  assert.deepEqual(values('seq', undefined, 3), [1, 2, 3]);
  assert.deepEqual(values('seq', '-1', 3), [-1, 0, 1]);
  assert.deepEqual(values('seq', 'USR-1001', 3), ['USR-1001', 'USR-1002', 'USR-1003']);
  assert.deepEqual(values('seq', 'INV-009', 3), ['INV-009', 'INV-010', 'INV-011']);
});

test('UUIDs have the v4 version and RFC variant bits and vary across rows', () => {
  const ids = values('uuid');
  for (const id of ids) assert.match(id, /^[a-f0-9]{8}-[a-f0-9]{4}-4[a-f0-9]{3}-[89ab][a-f0-9]{3}-[a-f0-9]{12}$/);
  assert.equal(new Set(ids).size, ids.length);
});

test('Korean names use clearly synthetic Hangul dummy names and vary across rows', () => {
  const names = values('kr_name');
  for (const name of names) assert.match(name, /^[가-힣]{2,4}$/);
  assert.ok(names.includes('홍길동') || names.includes('호랑이') || new Set(names).size > 5);
  assert.ok(new Set(names).size > 1);
});

test('English names use title-cased first and last names', () => {
  const names = values('en_name');
  for (const name of names) assert.match(name, /^[A-Z][a-z]+ [A-Z][a-z]+$/);
  assert.ok(new Set(names).size > 1);
});

test('emails use the requested domain or example.com by default', () => {
  assert.match(values('email', '', 1)[0], /^[a-z0-9.]+@example\.com$/);
  const addresses = values('email', 'example.org');
  for (const address of addresses) assert.match(address, /^[a-z0-9.]+@example\.org$/);
  assert.equal(new Set(addresses).size, addresses.length);
});

test('Korean phone numbers use synthetic unassigned blocks with a custom prefix or 010 by default', () => {
  for (const phone of values('phone')) assert.match(phone, /^010-(?:0000|1111)-(\d)\1{3}$/);
  for (const phone of values('phone', '02')) assert.match(phone, /^02-(?:0000|1111)-(\d)\1{3}$/);
});

test('integers use inclusive bounds and default on invalid ranges', () => {
  const integers = values('int', '-2..0', 100);
  assert.deepEqual(new Set(integers), new Set([-2, -1, 0]));
  assert.deepEqual(values('int', '5..5', 2), [5, 5]);
  assert.deepEqual(values('int', '0..-2'), values('int', '1..1000'));
});

test('floats respect inclusive bounds and requested decimal places', () => {
  const floats = values('float', '-1.25..1.25,2');
  for (const value of floats) {
    assert.equal(typeof value, 'number');
    assert.ok(value >= -1.25 && value <= 1.25);
    assert.equal(value, Number(value.toFixed(2)));
  }
  assert.ok(floats.some((value) => !Number.isInteger(value)));
  assert.deepEqual(values('float', '0.29..0.29,2', 2), [0.29, 0.29]);
  assert.ok(values('float', '1..3,0').every(Number.isInteger));
  assert.ok(values('float', '100..101,15').every((value) => value >= 100 && value <= 101));
  assert.deepEqual(values('float', ''), values('float', '0..100,2'));
});

test('enum values trim choices and ignore empty entries', () => {
  assert.deepEqual(new Set(values('enum', ' red, , blue ')), new Set(['red', 'blue']));
  assert.deepEqual(new Set(values('enum')), new Set(['active', 'pending', 'suspended']));
  assert.deepEqual(values('enum', ' , , '), values('enum'));
});

test('dates use inclusive UTC calendar days and validate leap dates', () => {
  assert.deepEqual(new Set(values('date', '2024-02-28..2024-03-01')), new Set([
    '2024-02-28', '2024-02-29', '2024-03-01',
  ]));
  assert.deepEqual(values('date', '2026-12-31..2026-12-31', 1), ['2026-12-31']);
  assert.deepEqual(values('date', '2025-02-29..2025-03-01'), values('date'));
  for (const date of values('date')) assert.ok(date >= '2025-01-01' && date <= '2026-12-31');
});

test('booleans use the true percentage and respect 0 and 100', () => {
  assert.deepEqual(values('bool', 0, 3), [false, false, false]);
  assert.deepEqual(values('bool', 100, 3), [true, true, true]);
  assert.deepEqual(values('bool'), values('bool', 70));
  assert.deepEqual(new Set(values('bool', 50)), new Set([true, false]));
});

test('patterns replace digit, uppercase, and lowercase tokens', () => {
  for (const value of values('pattern')) assert.match(value, /^ITEM-[A-Z]{2}\d{4}$/);
  for (const value of values('pattern', 'X-Aa#.')) assert.match(value, /^X-[A-Z][a-z]\d\.$/);
});

test('seeded generation reproduces data and yields the same prefix for previews', () => {
  const cols = DATA_TYPES.map(({ id }) => ({ name: id, type: id, nullRate: id === 'seq' ? 30 : 0 }));
  for (const seed of [42, 'repeatable']) {
    const input = { cols, rows: 30, seed };
    const full = generateDataset(input);
    assert.deepEqual(generateDataset(input), full);
    assert.notDeepEqual(generateDataset({ ...input, seed: 'different' }).records, full.records);
    assert.deepEqual(generateDataset({ ...input, limit: 5 }), { ...full, records: full.records.slice(0, 5) });
    assert.deepEqual(generateDataset({ ...input, limit: 0 }), { ...full, records: [] });
  }
});

test('null rates support both endpoints and intermediate probabilities', () => {
  const cols = [
    { name: 'never', type: 'seq', nullRate: 0 },
    { name: 'always', type: 'seq', nullRate: '100' },
    { name: 'sometimes', type: 'seq', nullRate: 50 },
  ];
  const { records } = generateDataset({ cols, rows: 100, seed: 42 });
  assert.ok(records.every((record, index) => record.never === index + 1 && record.always === null));
  assert.ok(records.some((record) => record.sometimes === null));
  assert.ok(records.some((record) => record.sometimes !== null));
  for (const [index, record] of records.entries()) {
    if (record.sometimes !== null) assert.equal(record.sometimes, index + 1);
  }
});

test('column names are trimmed, filled, and made unique without overwriting explicit names', () => {
  const cols = ['', ' ', 'col_1', ' id ', 'id', 'id_2', '__proto__'].map((name, index) => ({
    name, type: 'seq', opt: index + 1,
  }));
  const { names, records } = generateDataset({ cols, rows: 1 });
  assert.deepEqual(names, ['col_2', 'col_3', 'col_1', 'id', 'id_3', 'id_2', '__proto__']);
  assert.deepEqual(records, [{ col_2: 1, col_3: 2, col_1: 3, id: 4, id_3: 5, id_2: 6, ['__proto__']: 7 }]);
});

test('row validation clamps counts and rejects missing and non-finite counts', () => {
  const cols = [{ name: 'id', type: 'seq' }];
  assert.equal(validateRows(' 5.9 '), 5);
  assert.equal(generateDataset({ cols, rows: -5 }).records.length, 1);
  const capped = generateDataset({ cols, rows: 9000 });
  assert.equal(capped.total, 5000);
  assert.equal(capped.records.length, 5000);
  assert.deepEqual(capped.records.at(-1), { id: 5000 });
  assert.equal(generateDataset({ cols, rows: 3, limit: 8 }).records.length, 3);
  for (const rows of ['', undefined, null, 'oops', Infinity, NaN]) {
    assert.throws(() => generateDataset({ cols, rows }), TypeError);
  }
});

test('column option validation accepts empty options and every type default', () => {
  for (const { id, def } of DATA_TYPES) {
    for (const opt of [undefined, null, '', '  ', def]) {
      assert.equal(validateColumnOption(id, opt), null, `${id}: ${JSON.stringify(opt)}`);
    }
  }
});

const optionCases = [
  ['int', [' -2 .. +2 ', '0..0'], ['1.5..2', '9..1', '2', '..1', '1..Infinity', `1..${'9'.repeat(309)}`]],
  ['float', ['-1.25..3', '1..1,0', '1e-3..1.5,6'], ['2..1', '1..', '1..2,', '1..2,-1', '1..2,7', '1..2,1.5', '1..2,2,3', 'NaN..1']],
  ['date', ['2024-02-29..2024-03-01', '2026-01-01..2026-01-01'], ['2025-02-29..2025-03-01', '2024-04-31..2024-05-01', '2024-2-09..2024-03-01', '2026-12-31..2026-01-01']],
  ['bool', [0, 100, ' 12.5 '], [-1, '100.1', Infinity, 'NaN', '70%']],
  ['enum', ['red', ', red, , blue,'], [',', ' , , ']],
  ['email', ['example.com', 'mail.my-example.com', '예시.한국'], ['localhost', 'bad domain.com', 'user@example.com', '.com', 'example..com', 'example.com/path']],
  ['phone', ['02', '02-123'], ['0', '02-1234', '+82', '01 0', 'abc']],
  ['seq', [0, '-1', '+2', 'USR-009'], ['USR-', '1.5x', 'ITEM 1 A']],
];

for (const [type, valid, invalid] of optionCases) {
  test(`${type} column option validation accepts valid options and warns in Korean for malformed options`, () => {
    for (const opt of valid) assert.equal(validateColumnOption(type, opt), null, String(opt));
    for (const opt of invalid) assert.match(validateColumnOption(type, opt), /[가-힣]/, String(opt));
  });
}

test('CSV quotes headers and fields with commas, quotes, CR, and LF', () => {
  const names = ['id', 'full,name', 'text', 'empty'];
  const records = [
    { id: 1, 'full,name': 'O\'Brien, Ada', text: 'He said "Hi"\r\nNext line', empty: null },
    { id: 2, 'full,name': 'Lee', text: 'CR\ronly' },
    { id: 3, 'full,name': 'Kim', text: 'LF\nonly', empty: '' },
  ];
  const csv = serializeDataset(records, names, 'CSV');
  assert.equal(csv, 'id,"full,name",text,empty\r\n1,"O\'Brien, Ada","He said ""Hi""\r\nNext line",\r\n2,Lee,"CR\ronly",\r\n3,Kim,"LF\nonly",');
  assert.deepEqual(formatDownloadPayload(csv, 'CSV'), { content: '\uFEFF' + csv, ext: 'csv' });
});

test('JSON is pretty-printed and NDJSON uses one JSON record per line', () => {
  const records = [{ name: '서연\nKim', active: true }, { name: null, active: false }];
  const names = ['name', 'active'];
  const json = serializeDataset(records, names, 'JSON');
  const ndjson = serializeDataset(records, names, 'NDJSON');
  assert.equal(json, '[\n  {\n    "name": "서연\\nKim",\n    "active": true\n  },\n  {\n    "name": null,\n    "active": false\n  }\n]');
  assert.equal(ndjson, '{"name":"서연\\nKim","active":true}\n{"name":null,"active":false}');
  assert.deepEqual(formatDownloadPayload(json, 'JSON'), { content: json, ext: 'json' });
  assert.deepEqual(formatDownloadPayload(ndjson, 'NDJSON'), { content: ndjson, ext: 'ndjson' });
});

test('TSV uses tabs and quotes fields containing tabs and line breaks', () => {
  const tsv = serializeDataset([{ id: 1, note: 'A\tB\nC', blank: null }], ['id', 'note', 'blank'], 'TSV');
  assert.equal(tsv, 'id\tnote\tblank\n1\t"A\tB\nC"\t');
  assert.deepEqual(formatDownloadPayload(tsv, 'tsv'), { content: '\uFEFF' + tsv, ext: 'tsv' });
});

test('SQL escapes identifiers and apostrophes and preserves numeric, boolean and null values', () => {
  const records = [{ 'full"name': "O'Brien", amount: 1.25, active: true, note: null }];
  const names = ['full"name', 'amount', 'active', 'note'];
  const sql = serializeDataset(records, names, 'SQL');
  assert.equal(sql, `INSERT INTO sample_data ("full""name", "amount", "active", "note") VALUES ('O''Brien', 1.25, TRUE, NULL);`);
  assert.deepEqual(formatDownloadPayload(sql, 'SQL'), { content: sql, ext: 'sql' });
});

test('table name sanitization keeps ASCII letters, digits and underscores and provides a fallback', () => {
  assert.equal(sanitizeTableName('  Logs_2026  '), 'Logs_2026');
  assert.equal(sanitizeTableName(' sales."items"-2026 '), 'sales.items2026');
  for (const name of [undefined, null, '', '  ', '한글-!']) {
    assert.equal(sanitizeTableName(name), 'sample_data');
  }
});

test('SQL uses sanitized custom table names and handles leading digits and fallback names', () => {
  assert.equal(
    serializeDataset([{ active: false }, { active: true }], ['active'], 'SQL', ' Custom "table" '),
    'INSERT INTO "Customtable" ("active") VALUES (FALSE);\nINSERT INTO "Customtable" ("active") VALUES (TRUE);',
  );
  assert.equal(serializeDataset([{}], [], 'SQL', '2026 data'), 'INSERT INTO "2026data" DEFAULT VALUES;');
  assert.equal(serializeDataset([{}], [], 'SQL', '한글!'), 'INSERT INTO sample_data DEFAULT VALUES;');
});

test('all five presets reference supported types and generate their declared columns', () => {
  const ids = DATA_TYPES.map(({ id }) => id);
  assert.deepEqual(ids, ['seq', 'uuid', 'kr_name', 'en_name', 'email', 'phone', 'int', 'float', 'enum', 'date', 'datetime', 'bool', 'pattern']);
  for (const type of DATA_TYPES) {
    assert.ok(type.label && type.tag);
    assert.equal(typeof type.def, 'string');
    assert.equal(typeof type.placeholder, 'string');
    assert.equal(type.hasOpt, type.def !== '');
  }
  assert.deepEqual(Object.keys(DATA_PRESETS), ['users', 'orders', 'products', 'logs', 'blank']);
  for (const [id, { label, table, cols }] of Object.entries(DATA_PRESETS)) {
    assert.ok(label);
    assert.match(table, /^[a-z_][a-z0-9_]*$/);
    if (id !== 'blank') assert.ok(cols.length > 0);
    for (const { name, type, opt, nullRate } of cols) {
      assert.ok(name && ids.includes(type));
      assert.equal(typeof opt, 'string');
      assert.ok(Number.isFinite(nullRate) && nullRate >= 0 && nullRate <= 100);
    }
    const { names, records, total } = generateDataset({ cols, rows: 2, seed: 42 });
    assert.deepEqual(names, cols.map(({ name }) => name));
    assert.equal(total, 2);
    assert.equal(records.length, 2);
    for (const record of records) assert.deepEqual(Object.keys(record), names);
  }
});


test('datetime generates ISO-8601 UTC timestamps within the inclusive date bounds', () => {
  const { records } = generateDataset({
    cols: [{ name: 'ts', type: 'datetime', opt: '2026-05-01..2026-05-03', nullRate: 0 }],
    rows: 20,
    seed: 7,
  });
  for (const row of records) {
    assert.match(row.ts, /^2026-05-0[1-3]T\d{2}:\d{2}:\d{2}Z$/);
  }
  assert.equal(validateColumnOption('datetime', '2026-05-01..2026-05-03'), null);
  assert.ok(validateColumnOption('datetime', '2026-05-05..2026-05-01'));
});

test('formatDownloadPayload respects optional bom flag for CSV and TSV', () => {
  const withBom = formatDownloadPayload('a,b\r\n1,2', 'CSV', { bom: true });
  const withoutBom = formatDownloadPayload('a,b\r\n1,2', 'CSV', { bom: false });
  assert.equal(withBom.content.startsWith('\uFEFF'), true);
  assert.equal(withoutBom.content.startsWith('\uFEFF'), false);
  assert.equal(withoutBom.ext, 'csv');
});


test('sanitizeTableName and SQL preserve schema-qualified table names like public.users', () => {
  assert.equal(sanitizeTableName('public.users'), 'public.users');
  assert.equal(
    serializeDataset([{ id: 1 }], ['id'], 'SQL', 'public.users'),
    'INSERT INTO public.users ("id") VALUES (1);',
  );
  assert.equal(
    serializeDataset([{ id: 1 }], ['id'], 'SQL', 'MySchema.OrderItems'),
    'INSERT INTO "MySchema"."OrderItems" ("id") VALUES (1);',
  );
});
