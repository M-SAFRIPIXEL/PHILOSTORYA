#!/usr/bin/env node
/**
 * One-off, idempotent live-data alignment for the PHILOSTORYA Firestore rules.
 *
 * Defaults to a read-only dry run. Pass --apply to write changes.
 *
 * Required:
 *   FIREBASE_ACCESS_TOKEN  OAuth access token with Firestore scope
 *
 * Optional:
 *   --project derb-ff5f5
 *   --database ai-studio-derbmoroccanstre-e74214f4-c8ee-42ee-aac7-ab2d0920ef61
 *   --apply
 *
 * The token can be taken from the cached Firebase CLI login without printing it:
 *   $env:FIREBASE_ACCESS_TOKEN = (Get-Content (Join-Path $env:USERPROFILE '.config\configstore\firebase-tools.json') -Raw | ConvertFrom-Json).tokens.access_token
 *
 * What it does:
 *   1. Converts legacy localized order/review dates to ISO-8601 UTC strings.
 *   2. Creates the PII-free order_tracking/{trackingNumber} projection for each order
 *      that does not already have one, preserving its existing tracking code.
 *   3. Marks the pre-existing public reviews as approved (new reviews stay pending).
 */

const args = process.argv.slice(2);
const apply = args.includes('--apply');
const getArg = (name, fallback) => {
  const index = args.indexOf(name);
  return index >= 0 && args[index + 1] ? args[index + 1] : fallback;
};

const projectId = getArg('--project', 'derb-ff5f5');
const databaseId = getArg(
  '--database',
  'ai-studio-derbmoroccanstre-e74214f4-c8ee-42ee-aac7-ab2d0920ef61'
);
const token = process.env.FIREBASE_ACCESS_TOKEN;
if (!token) {
  console.error('Missing FIREBASE_ACCESS_TOKEN environment variable.');
  process.exit(1);
}

const baseUrl = `https://firestore.googleapis.com/v1/projects/${projectId}/databases/${databaseId}/documents`;
const headers = {
  Authorization: `Bearer ${token}`,
  'Content-Type': 'application/json',
};
const ISO_RE = /^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}:\d{2}(?:\.\d{1,6})?Z$/;
const TRACKING_RE = /^[A-Z0-9]{2,8}-[A-Z0-9]{2,8}-[A-Z0-9]{4,12}$/;
const MONTHS = {
  Jan: 0,
  Feb: 1,
  Mar: 2,
  Apr: 3,
  May: 4,
  Jun: 5,
  Jul: 6,
  Aug: 7,
  Sep: 8,
  Oct: 9,
  Nov: 10,
  Dec: 11,
};

function encodeValue(value) {
  if (value === null) return { nullValue: null };
  if (typeof value === 'string') return { stringValue: value };
  if (typeof value === 'boolean') return { booleanValue: value };
  if (typeof value === 'number') {
    if (!Number.isFinite(value)) throw new Error(`Invalid number: ${value}`);
    return Number.isInteger(value)
      ? { integerValue: String(value) }
      : { doubleValue: value };
  }
  if (Array.isArray(value)) {
    return { arrayValue: { values: value.filter((v) => v !== undefined).map(encodeValue) } };
  }
  if (typeof value === 'object') {
    const fields = {};
    for (const [key, child] of Object.entries(value)) {
      if (child !== undefined) fields[key] = encodeValue(child);
    }
    return { mapValue: { fields } };
  }
  throw new Error(`Unsupported Firestore value: ${typeof value}`);
}

function decodeValue(value) {
  if ('stringValue' in value) return value.stringValue;
  if ('integerValue' in value) return Number(value.integerValue);
  if ('doubleValue' in value) return Number(value.doubleValue);
  if ('booleanValue' in value) return Boolean(value.booleanValue);
  if ('nullValue' in value) return null;
  if ('arrayValue' in value) return (value.arrayValue.values || []).map(decodeValue);
  if ('mapValue' in value) {
    const result = {};
    for (const [key, child] of Object.entries(value.mapValue.fields || {})) {
      result[key] = decodeValue(child);
    }
    return result;
  }
  return null;
}

function decodeDoc(doc) {
  const data = {};
  for (const [key, value] of Object.entries(doc.fields || {})) {
    data[key] = decodeValue(value);
  }
  return { id: doc.name.split('/').pop(), data };
}

async function request(url, options = {}) {
  const response = await fetch(url, { ...options, headers: { ...headers, ...(options.headers || {}) } });
  if (response.status === 404) return null;
  const text = await response.text();
  let body = null;
  if (text) {
    try {
      body = JSON.parse(text);
    } catch {
      body = text;
    }
  }
  if (!response.ok) {
    const message = typeof body === 'object' && body?.error?.message ? body.error.message : text;
    throw new Error(`${options.method || 'GET'} ${url} failed (${response.status}): ${message}`);
  }
  return body;
}

async function getDoc(path) {
  const doc = await request(`${baseUrl}/${path}`);
  return doc ? decodeDoc(doc) : null;
}

async function listCollection(collectionId) {
  const docs = [];
  let pageToken;
  do {
    const url = `${baseUrl}/${collectionId}?pageSize=300${
      pageToken ? `&pageToken=${encodeURIComponent(pageToken)}` : ''
    }`;
    const page = await request(url);
    if (!page) break;
    for (const doc of page.documents || []) docs.push(decodeDoc(doc));
    pageToken = page.nextPageToken;
  } while (pageToken);
  return docs;
}

async function patchFields(path, fields, updateMask) {
  let url = `${baseUrl}/${path}`;
  if (updateMask) {
    url += '?' + updateMask.map((f) => `updateMask.fieldPaths=${encodeURIComponent(f)}`).join('&');
  }
  return request(url, {
    method: 'PATCH',
    body: JSON.stringify({ fields: encodeValue(fields).mapValue.fields }),
  });
}

function toIsoTimestamp(value, label) {
  if (typeof value !== 'string' || !value.trim()) {
    throw new Error(`${label}: missing date value`);
  }
  if (ISO_RE.test(value)) return value;
  const match = value.trim().match(
    /^([A-Z][a-z]{2}) (\d{1,2}), (\d{4})(?:, (\d{1,2}):(\d{2}) (AM|PM))?$/
  );
  if (match) {
    const [, monthName, day, year, hourRaw, minuteRaw, meridiem] = match;
    let hour = hourRaw ? Number(hourRaw) : 0;
    if (meridiem === 'PM' && hour !== 12) hour += 12;
    if (meridiem === 'AM' && hour === 12) hour = 0;
    const date = new Date(
      Date.UTC(Number(year), MONTHS[monthName], Number(day), hour, Number(minuteRaw || 0))
    );
    if (!Number.isNaN(date.getTime())) return date.toISOString();
  }
  const parsed = new Date(value);
  if (!Number.isNaN(parsed.getTime())) return parsed.toISOString();
  throw new Error(`${label}: cannot parse date "${value}"`);
}

function maskTracking(code) {
  if (!code) return '(missing)';
  return `***-***-${String(code).slice(-4)}`;
}

function buildTrackingDoc(order) {
  if (order.paymentMethod !== 'cod') {
    throw new Error(`Order ${order.id}: unexpected paymentMethod ${order.paymentMethod}`);
  }
  if (!TRACKING_RE.test(order.trackingNumber || '')) {
    throw new Error(`Order ${order.id}: legacy tracking number does not match rules`);
  }
  const items = Array.isArray(order.items) ? order.items : [];
  if (!items.length) throw new Error(`Order ${order.id}: no items`);
  const trackingItems = items.map((item) => {
    const product = item.product || {};
    const quantity = Number(item.quantity);
    const priceMAD = Number(product.priceMAD);
    if (!Number.isInteger(quantity) || quantity < 1 || !Number.isFinite(priceMAD) || priceMAD < 0) {
      throw new Error(`Order ${order.id}: invalid line item while building tracking projection`);
    }
    return {
      name: product.name || item.name || 'Item',
      ...(product.arabicName ? { arabicName: product.arabicName } : {}),
      quantity,
      priceMAD,
    };
  });
  return {
    id: order.trackingNumber,
    orderId: order.id,
    trackingNumber: order.trackingNumber,
    status: order.status,
    estimatedDelivery: order.estimatedDelivery,
    createdAt: order.createdAt,
    totalMAD: Number(order.totalMAD),
    paymentMethod: 'cod',
    itemCount: trackingItems.reduce((sum, item) => sum + item.quantity, 0),
    items: trackingItems,
  };
}

async function main() {
  const mode = apply ? 'APPLY' : 'DRY RUN (no writes)';
  console.log(`PHILOSTORYA data migration — ${mode}`);
  console.log(`Project: ${projectId}`);
  console.log(`Database: ${databaseId}\n`);

  const orders = await listCollection('orders');
  console.log(`Orders scanned: ${orders.length}`);
  for (const { id, data: order } of orders) {
    const createdAt = toIsoTimestamp(order.createdAt, `orders/${id}.createdAt`);
    const trackingCode = order.trackingNumber;
    if (!TRACKING_RE.test(trackingCode || '')) {
      throw new Error(`Order ${id}: tracking number does not match allowed legacy/new format`);
    }
    const normalizedOrder = { ...order, createdAt };
    const trackingDoc = buildTrackingDoc(normalizedOrder);
    const existingTracking = await getDoc(`order_tracking/${trackingCode}`);

    const orderDateNeedsUpdate = order.createdAt !== createdAt;
    if (orderDateNeedsUpdate) {
      console.log(`  order ${id}: normalize createdAt -> ${createdAt}`);
      if (apply) await patchFields(`orders/${id}`, { createdAt }, ['createdAt']);
    }
    if (!existingTracking) {
      console.log(`  order ${id}: create order_tracking/${maskTracking(trackingCode)}`);
      if (apply) await patchFields(`order_tracking/${trackingCode}`, trackingDoc);
    } else if (existingTracking.data.createdAt !== createdAt) {
      console.log(`  order ${id}: align tracking createdAt for ${maskTracking(trackingCode)}`);
      if (apply) await patchFields(`order_tracking/${trackingCode}`, { createdAt }, ['createdAt']);
    } else {
      console.log(`  order ${id}: tracking ${maskTracking(trackingCode)} already aligned`);
    }
  }

  const reviews = await listCollection('reviews');
  console.log(`\nReviews scanned: ${reviews.length}`);
  for (const { id, data: review } of reviews) {
    const createdAt = toIsoTimestamp(review.createdAt, `reviews/${id}.createdAt`);
    const updates = {};
    if (review.createdAt !== createdAt) updates.createdAt = createdAt;
    // Reviews visible before moderation existed stay visible after the rules deploy.
    if (!review.status) updates.status = 'approved';
    const keys = Object.keys(updates);
    if (!keys.length) {
      console.log(`  review ${id}: already aligned`);
      continue;
    }
    console.log(`  review ${id}: update ${keys.join(', ')}`);
    if (apply) await patchFields(`reviews/${id}`, updates, keys);
  }

  console.log('\nDone.');
  if (!apply) console.log('Re-run with --apply to write these changes.');
}

main().catch((error) => {
  console.error(error.message || error);
  process.exit(1);
});
