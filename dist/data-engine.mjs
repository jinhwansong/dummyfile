export const DATA_TYPES = [
  { id: 'seq', label: '일련번호', tag: 'SEQ', placeholder: '1 또는 USR-1001', def: '1', hasOpt: true },
  { id: 'uuid', label: 'UUID v4', tag: 'UUID', placeholder: '', def: '', hasOpt: false },
  { id: 'kr_name', label: '한국어 이름', tag: 'KR', placeholder: '', def: '', hasOpt: false },
  { id: 'en_name', label: '영문 이름', tag: 'EN', placeholder: '', def: '', hasOpt: false },
  { id: 'email', label: '이메일', tag: 'EMAIL', placeholder: 'example.com', def: 'example.com', hasOpt: true },
  { id: 'phone', label: '전화번호', tag: 'TEL', placeholder: '010', def: '010', hasOpt: true },
  { id: 'int', label: '정수 범위', tag: 'INT', placeholder: '1..1000', def: '1..1000', hasOpt: true },
  { id: 'float', label: '소수 범위', tag: 'FLOAT', placeholder: '0..100,2', def: '0..100,2', hasOpt: true },
  { id: 'enum', label: '선택지', tag: 'ENUM', placeholder: 'active, pending, suspended', def: 'active, pending, suspended', hasOpt: true },
  { id: 'date', label: '날짜', tag: 'DATE', placeholder: '2025-01-01..2026-12-31', def: '2025-01-01..2026-12-31', hasOpt: true },
  { id: 'datetime', label: '날짜+시간 (ISO)', tag: 'TIME', placeholder: '2025-01-01..2026-12-31', def: '2025-01-01..2026-12-31', hasOpt: true },
  { id: 'bool', label: '불리언', tag: 'BOOL', placeholder: '70', def: '70', hasOpt: true },
  { id: 'pattern', label: '패턴 문자열', tag: 'PATTERN', placeholder: 'ITEM-AA####', def: 'ITEM-AA####', hasOpt: true },
];

const typesById = new Map(DATA_TYPES.map((type) => [type.id, type]));
const column = (name, type, opt = typesById.get(type).def, nullRate = 0) => ({ name, type, opt, nullRate });

export const DATA_PRESETS = {
  users: {
    label: '사용자', table: 'users', cols: [
      column('id', 'seq'), column('name', 'kr_name'), column('email', 'email'),
      column('phone', 'phone', '010', 10), column('status', 'enum'), column('created_at', 'date'),
    ],
  },
  orders: {
    label: '주문', table: 'orders', cols: [
      column('order_id', 'seq', 'ORD-1001'), column('user_id', 'int', '1..100'), column('amount', 'float', '1..500,2'),
      column('status', 'enum', 'pending, paid, shipped, canceled'), column('ordered_at', 'date'),
    ],
  },
  products: {
    label: '상품', table: 'products', cols: [
      column('id', 'seq'), column('sku', 'pattern', 'SKU-AA####'), column('price', 'float', '0.99..250,2'),
      column('stock', 'int', '0..500'), column('active', 'bool'),
    ],
  },
  logs: {
    label: '로그', table: 'logs', cols: [
      column('id', 'uuid'), column('date', 'date'), column('level', 'enum', 'info, warn, error'),
      column('service', 'enum', 'web, api, worker'), column('duration_ms', 'int', '0..5000'),
    ],
  },
  blank: { label: '빈 데이터', table: 'sample_data', cols: [] },
};

const koreanDummyNames = [
  '흥부', '까치', '김철수', '이영희', '심청이', '임꺽정', '전우치', '춘향이', '이몽룡', '홍길동',
  '놀부', '아무개', '토끼', '거북이', '여우', '다람쥐', '고양이', '강아지', '곰돌이', '부엉이',
  '너구리', '돌고래', '독수리', '코알라', '햄스터', '펭귄', '판다', '호랑이', '수달', '고래',
];
const dummyPhoneMid = ['0000', '1111'];
const dummyPhoneLast = ['0000', '1111', '2222', '3333', '4444', '5555', '6666', '7777', '8888', '9999'];
const englishFirstNames = ['Avery', 'Chris', 'Dana', 'Emma', 'Jamie', 'Jordan', 'Lee', 'Morgan', 'Noah', 'Taylor'];
const englishLastNames = ['Brooks', 'Chen', 'Davis', 'Evans', 'Garcia', 'Jones', 'Kim', 'Patel', 'Reed', 'Wilson'];
const millisecondsPerDay = 86_400_000;

function mulberry32(seed) {
  let state = seed >>> 0;
  return () => {
    state = (state + 0x6d2b79f5) >>> 0;
    let mixed = Math.imul(state ^ (state >>> 15), state | 1);
    mixed ^= mixed + Math.imul(mixed ^ (mixed >>> 7), mixed | 61);
    return ((mixed ^ (mixed >>> 14)) >>> 0) / 4294967296;
  };
}

function seedNumber(seed) {
  if (typeof seed === 'number' && Number.isFinite(seed)) return seed;
  let hash = 2166136261;
  for (const char of String(seed)) hash = Math.imul(hash ^ char.codePointAt(0), 16777619);
  return hash;
}

const clamp = (value, min, max) => Math.min(max, Math.max(min, value));
const randomInt = (random, min, max) => Math.min(max, min + Math.floor(random() * (max - min + 1)));
const pick = (random, items) => items[randomInt(random, 0, items.length - 1)];

function numericInput(value, label) {
  if ((typeof value !== 'number' && typeof value !== 'string') || String(value).trim() === '') {
    throw new TypeError(`${label}에는 숫자를 입력하세요.`);
  }
  const number = Number(value);
  if (!Number.isFinite(number)) throw new TypeError(`${label}에는 유한한 숫자를 입력하세요.`);
  return number;
}

export function validateRows(n) {
  return clamp(Math.trunc(numericInput(n, '행 수')), 1, 5000);
}

function columnNames(cols) {
  const requested = cols.map(({ name }) => String(name ?? '').trim());
  const reserved = new Set(requested);
  const used = new Set();
  let nextUnnamed = 1;
  return requested.map((name) => {
    let unique = name;
    if (!name) {
      do unique = `col_${nextUnnamed++}`;
      while (reserved.has(unique) || used.has(unique));
    } else if (used.has(name)) {
      let suffix = 2;
      do unique = `${name}_${suffix++}`;
      while (reserved.has(unique) || used.has(unique));
    }
    used.add(unique);
    return unique;
  });
}

function parseRange(text, parse) {
  const parts = text.split('..').map((part) => part.trim());
  if (parts.length !== 2 || parts.some((part) => part === '')) return;
  const [min, max] = parts.map(parse);
  if (Number.isFinite(min) && Number.isFinite(max) && min <= max) return [min, max];
}

function isoDay(value) {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(value)) return NaN;
  const time = Date.parse(`${value}T00:00:00Z`);
  if (!Number.isFinite(time) || new Date(time).toISOString().slice(0, 10) !== value) return NaN;
  return time / millisecondsPerDay;
}

function parseInteger(text) {
  return /^[+-]?\d+$/.test(text) ? Number(text) : NaN;
}

function parseFloatOption(text, maxDecimals) {
  const [range, precision = '2', extra] = text.split(',');
  const bounds = parseRange(range, Number);
  const decimals = Number(precision);
  if (extra === undefined && bounds && /^\d+$/.test(precision.trim()) && decimals <= maxDecimals) {
    return [...bounds, decimals];
  }
}

export function validateColumnOption(type, opt) {
  const text = String(opt ?? '').trim();
  if (!text) return null;

  switch (type) {
    case 'int':
      return parseRange(text, parseInteger) ? null : '정수 범위를 작은 값..큰 값으로 입력하세요.';
    case 'float':
      return parseFloatOption(text, 6) ? null : '최소..최대 또는 최소..최대,자릿수(0~6)로 입력하세요.';
    case 'date':
    case 'datetime':
      return parseRange(text, isoDay) ? null : '시작일과 종료일을 YYYY-MM-DD..YYYY-MM-DD 형식으로 입력하세요.';
    case 'bool': {
      const percent = Number(text);
      return percent >= 0 && percent <= 100 ? null : '참 비율은 0~100 사이의 숫자로 입력하세요.';
    }
    case 'enum':
      return text.split(',').some((choice) => choice.trim()) ? null : '선택지를 하나 이상 입력하고 쉼표로 구분하세요.';
    case 'email': {
      const labels = text.split('.');
      const validLabel = /^[\p{L}\p{N}](?:[\p{L}\p{M}\p{N}-]*[\p{L}\p{M}\p{N}])?$/u;
      return labels.length > 1 && labels.every((label) => validLabel.test(label))
        ? null : 'example.com 형식으로 도메인을 입력하세요.';
    }
    case 'phone':
      return /^[\d-]{2,6}$/.test(text) ? null : '전화번호 앞자리는 숫자와 하이픈으로 2~6자 입력하세요.';
    case 'seq':
      return /\d$/.test(text) ? null : '일련번호는 정수 또는 숫자로 끝나는 값으로 입력하세요.';
    default:
      return null;
  }
}

function sequence(opt) {
  if (/^[+-]?\d+$/.test(opt)) {
    const start = Number(opt);
    if (Number.isSafeInteger(start) && Number.isSafeInteger(start + 4999)) return (index) => start + index;
    return (index) => index + 1;
  }
  const match = /^(.+?)(\d+)$/.exec(opt);
  const start = Number(match?.[2]);
  if (!match || !Number.isSafeInteger(start + 4999)) return (index) => index + 1;
  const [, prefix, digits] = match;
  return (index) => `${prefix}${String(start + index).padStart(digits.length, '0')}`;
}

function uuid(random) {
  const bytes = Array.from({ length: 16 }, () => randomInt(random, 0, 255));
  bytes[6] = (bytes[6] & 0x0f) | 0x40;
  bytes[8] = (bytes[8] & 0x3f) | 0x80;
  const hex = bytes.map((byte) => byte.toString(16).padStart(2, '0')).join('');
  return `${hex.slice(0, 8)}-${hex.slice(8, 12)}-${hex.slice(12, 16)}-${hex.slice(16, 20)}-${hex.slice(20)}`;
}

function floatGenerator(opt, random) {
  const option = parseFloatOption(opt, 100);
  const fallback = () => randomInt(random, 0, 10000) / 100;
  if (!option) return fallback;
  const [min, max, decimals] = option;
  const scale = 10 ** decimals;
  const lower = Math.floor(min * scale);
  const upper = Math.ceil(max * scale);
  const first = lower / scale === min ? lower : Math.ceil(min * scale);
  const last = upper / scale === max ? upper : Math.floor(max * scale);
  if (first > last) return fallback;
  if (Number.isSafeInteger(first) && Number.isSafeInteger(last)) {
    return () => randomInt(random, first, last) / scale;
  }
  return () => {
    const fraction = random();
    const value = min * (1 - fraction) + max * fraction;
    return clamp(Number(value.toFixed(decimals)), min, max);
  };
}

function valueGenerator(type, opt, random) {
  switch (type.id) {
    case 'seq': return sequence(opt);
    case 'uuid': return () => uuid(random);
    case 'kr_name': return () => pick(random, koreanDummyNames);
    case 'en_name': return () => `${pick(random, englishFirstNames)} ${pick(random, englishLastNames)}`;
    case 'email': return (index) => `${pick(random, englishFirstNames).toLowerCase()}.${pick(random, englishLastNames).toLowerCase()}${index + 1}@${opt}`;
    case 'phone': return () => `${opt}-${pick(random, dummyPhoneMid)}-${pick(random, dummyPhoneLast)}`;
    case 'int': {
      const bounds = parseRange(opt, parseInteger);
      const [min, max] = bounds?.every(Number.isSafeInteger) ? bounds : parseRange(type.def, Number);
      return () => randomInt(random, min, max);
    }
    case 'float': return floatGenerator(opt, random);
    case 'enum': {
      const split = (value) => value.split(',').map((item) => item.trim()).filter(Boolean);
      const options = split(opt);
      const choices = options.length ? options : split(type.def);
      return () => pick(random, choices);
    }
    case 'date': {
      const [min, max] = parseRange(opt, isoDay) ?? parseRange(type.def, isoDay);
      return () => new Date(randomInt(random, min, max) * millisecondsPerDay).toISOString().slice(0, 10);
    }
    case 'datetime': {
      const [min, max] = parseRange(opt, isoDay) ?? parseRange(type.def, isoDay);
      return () => {
        const dayMs = randomInt(random, min, max) * millisecondsPerDay;
        const secMs = randomInt(random, 0, 86_399) * 1000;
        return new Date(dayMs + secMs).toISOString().replace('.000Z', 'Z');
      };
    }
    case 'bool': {
      const percent = Number(opt);
      const rate = Number.isFinite(percent) ? clamp(percent, 0, 100) : Number(type.def);
      return () => random() * 100 < rate;
    }
    case 'pattern': {
      const alphabets = { '#': '0123456789', A: 'ABCDEFGHIJKLMNOPQRSTUVWXYZ', a: 'abcdefghijklmnopqrstuvwxyz' };
      return () => opt.replace(/[#Aa]/g, (token) => pick(random, alphabets[token]));
    }
  }
}

export function generateDataset({ cols, rows, seed = 0, limit }) {
  const total = validateRows(rows);
  const count = limit === undefined ? total : clamp(Math.trunc(numericInput(limit, '미리보기 행 수')), 0, total);
  const names = columnNames(cols);
  const random = mulberry32(seedNumber(seed));
  const generators = cols.map(({ type, opt, nullRate }) => {
    const definition = typesById.get(type);
    if (!definition) throw new TypeError(`지원하지 않는 데이터 유형: ${type}`);
    const generate = valueGenerator(definition, String(opt ?? '').trim() || definition.def, random);
    const rate = clamp(Number(nullRate) || 0, 0, 100);
    if (rate === 0) return generate;
    if (rate === 100) return () => null;
    return (index) => random() * 100 < rate ? null : generate(index);
  });
  const records = Array.from({ length: count }, (_, index) =>
    Object.fromEntries(names.map((name, col) => [name, generators[col](index)])),
  );
  return { records, names, total };
}

function delimitedText(records, names, separator, newline) {
  const quote = (value) => {
    const field = String(value ?? '');
    return field.includes(separator) || /["\r\n]/.test(field) ? `"${field.replaceAll('"', '""')}"` : field;
  };
  const lines = records.map((row) => names.map((name) => quote(row[name])).join(separator));
  return [names.map(quote).join(separator), ...lines].join(newline);
}

const sqlIdentifier = (name) => `"${name.replaceAll('"', '""')}"`;

export function sanitizeTableName(name) {
  const parts = String(name ?? '')
    .trim()
    .split('.')
    .map((part) => part.replace(/[^a-zA-Z0-9_]/g, ''))
    .filter(Boolean);
  return parts.length ? parts.join('.') : 'sample_data';
}

function sqlValue(value) {
  if (value == null) return 'NULL';
  if (typeof value === 'number' && Number.isFinite(value)) return String(value);
  if (typeof value === 'boolean') return value ? 'TRUE' : 'FALSE';
  return `'${String(value).replaceAll("'", "''")}'`;
}

export function serializeDataset(records, names, format, tableName = 'sample_data') {
  switch (String(format).toLowerCase()) {
    case 'csv': return delimitedText(records, names, ',', '\r\n');
    case 'tsv': return delimitedText(records, names, '\t', '\n');
    case 'json': return JSON.stringify(records, null, 2);
    case 'ndjson': return records.map((row) => JSON.stringify(row)).join('\n');
    case 'sql': {
      const sanitizedName = sanitizeTableName(tableName);
      const table = sanitizedName
        .split('.')
        .map((part) => (/^[a-z_][a-z0-9_]*$/.test(part) ? part : sqlIdentifier(part)))
        .join('.');
      const columns = names.map(sqlIdentifier).join(', ');
      return records.map((row) => {
        if (!names.length) return `INSERT INTO ${table} DEFAULT VALUES;`;
        const values = names.map((name) => sqlValue(row[name])).join(', ');
        return `INSERT INTO ${table} (${columns}) VALUES (${values});`;
      }).join('\n');
    }
    default: throw new TypeError(`지원하지 않는 데이터 형식: ${format}`);
  }
}

export function formatDownloadPayload(text, format, { bom = true } = {}) {
  const ext = String(format).toLowerCase();
  const needsBom = bom && (ext === 'csv' || ext === 'tsv');
  return { content: needsBom ? `\uFEFF${text}` : text, ext };
}
