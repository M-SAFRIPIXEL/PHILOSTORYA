#!/usr/bin/env node
/**
 * Minimal Cloudflare R2 media manager using the S3-compatible API and SigV4.
 * Credentials are read from .env and are never printed.
 *
 * Usage:
 *   node scripts/r2-media.mjs list [prefix]
 *   node scripts/r2-media.mjs head <key>
 *   node scripts/r2-media.mjs upload <localFile> <key> [contentType]
 *   node scripts/r2-media.mjs delete <key>
 *   node scripts/r2-media.mjs url <key>
 */
import 'dotenv/config';
import crypto from 'node:crypto';
import fs from 'node:fs/promises';
import path from 'node:path';

const accountId = process.env.R2_ACCOUNT_ID;
const endpoint = (
  process.env.R2_ENDPOINT || `https://${accountId}.r2.cloudflarestorage.com`
).replace(/\/$/, '');
const bucket = process.env.R2_BUCKET_NAME;
const accessKeyId = process.env.R2_ACCESS_KEY_ID;
const secretAccessKey = process.env.R2_SECRET_ACCESS_KEY;
const publicBaseUrl = (process.env.R2_PUBLIC_BASE_URL || '').replace(/\/$/, '');

if (!accountId || !endpoint || !bucket || !accessKeyId || !secretAccessKey) {
  console.error(
    'Missing R2 configuration. Needed in .env: R2_ACCOUNT_ID, R2_ENDPOINT, R2_BUCKET_NAME, R2_ACCESS_KEY_ID, R2_SECRET_ACCESS_KEY.'
  );
  process.exit(1);
}

const sha256Hex = (data) => crypto.createHash('sha256').update(data).digest('hex');
const hmac = (key, data) => crypto.createHmac('sha256', key).update(data).digest();
const rfc3986 = (value) =>
  encodeURIComponent(String(value)).replace(
    /[!'()*]/g,
    (char) => `%${char.charCodeAt(0).toString(16).toUpperCase()}`
  );
const encodeKey = (key) => key.split('/').map(rfc3986).join('/');

function canonicalQuery(params) {
  return Object.keys(params)
    .sort()
    .map((key) => `${rfc3986(key)}=${rfc3986(params[key])}`)
    .join('&');
}

async function signedRequest(method, key = '', options = {}) {
  const { params = {}, body, headers: extraHeaders = {} } = options;
  const host = new URL(endpoint).host;
  const canonicalUri = `/${rfc3986(bucket)}${key ? `/${encodeKey(key)}` : ''}`;
  const query = canonicalQuery(params);

  const payload = body === undefined ? Buffer.alloc(0) : Buffer.from(body);
  const payloadHash = sha256Hex(payload);

  const now = new Date();
  const amzDate = now.toISOString().replace(/[:-]|\.\d{3}/g, '');
  const dateStamp = amzDate.slice(0, 8);

  const headers = {
    host,
    'x-amz-content-sha256': payloadHash,
    'x-amz-date': amzDate,
    ...Object.fromEntries(
      Object.entries(extraHeaders).map(([name, value]) => [name.toLowerCase(), String(value)])
    ),
  };

  const sortedHeaderNames = Object.keys(headers).sort();
  const canonicalHeaders = sortedHeaderNames
    .map((name) => `${name}:${headers[name].trim().replace(/\s+/g, ' ')}\n`)
    .join('');
  const signedHeaders = sortedHeaderNames.join(';');

  const canonicalRequest = [
    method,
    canonicalUri,
    query,
    canonicalHeaders,
    signedHeaders,
    payloadHash,
  ].join('\n');

  const scope = `${dateStamp}/auto/s3/aws4_request`;
  const stringToSign = [
    'AWS4-HMAC-SHA256',
    amzDate,
    scope,
    sha256Hex(canonicalRequest),
  ].join('\n');

  const kDate = hmac(`AWS4${secretAccessKey}`, dateStamp);
  const kRegion = hmac(kDate, 'auto');
  const kService = hmac(kRegion, 's3');
  const kSigning = hmac(kService, 'aws4_request');
  const signature = hmac(kSigning, stringToSign).toString('hex');

  headers.authorization = `AWS4-HMAC-SHA256 Credential=${accessKeyId}/${scope}, SignedHeaders=${signedHeaders}, Signature=${signature}`;

  const url = `${endpoint}${canonicalUri}${query ? `?${query}` : ''}`;
  return fetch(url, {
    method,
    headers,
    body: method === 'GET' || method === 'HEAD' ? undefined : payload,
  });
}

function decodeXml(value) {
  return value
    .replace(/&amp;/g, '&')
    .replace(/&lt;/g, '<')
    .replace(/&gt;/g, '>')
    .replace(/&quot;/g, '"')
    .replace(/&apos;/g, "'");
}

function contentTypeFor(filePath) {
  const ext = path.extname(filePath).toLowerCase();
  const types = {
    '.jpg': 'image/jpeg',
    '.jpeg': 'image/jpeg',
    '.png': 'image/png',
    '.webp': 'image/webp',
    '.gif': 'image/gif',
    '.avif': 'image/avif',
    '.svg': 'image/svg+xml',
    '.mp4': 'video/mp4',
    '.webm': 'video/webm',
    '.pdf': 'application/pdf',
  };
  return types[ext] || 'application/octet-stream';
}

async function listObjects(prefix = '') {
  let continuationToken;
  let total = 0;
  const maxPreview = 1000;

  do {
    const params = { 'list-type': '2', 'max-keys': '1000' };
    if (prefix) params.prefix = prefix;
    if (continuationToken) params['continuation-token'] = continuationToken;

    const response = await signedRequest('GET', '', { params });
    const text = await response.text();
    if (!response.ok) {
      console.error(`List failed (${response.status}): ${text.slice(0, 500)}`);
      process.exit(1);
    }

    const blocks = [...text.matchAll(/<Contents>([\s\S]*?)<\/Contents>/g)];
    for (const block of blocks) {
      const content = block[1];
      const key = decodeXml(content.match(/<Key>([\s\S]*?)<\/Key>/)?.[1] || '');
      const size = Number(content.match(/<Size>([\s\S]*?)<\/Size>/)?.[1] || 0);
      const lastModified = decodeXml(
        content.match(/<LastModified>([\s\S]*?)<\/LastModified>/)?.[1] || ''
      );
      total += 1;
      if (total <= maxPreview) {
        console.log(`${String(size).padStart(10)}  ${lastModified}  ${key}`);
      }
    }

    const isTruncated = /<IsTruncated>true<\/IsTruncated>/.test(text);
    continuationToken = isTruncated
      ? decodeXml(
          text.match(/<NextContinuationToken>([\s\S]*?)<\/NextContinuationToken>/)?.[1] || ''
        )
      : undefined;
  } while (continuationToken);

  console.log(`\nTotal objects: ${total}`);
}

async function main() {
  const [command, ...args] = process.argv.slice(2);

  if (command === 'list') {
    await listObjects(args[0] || '');
    return;
  }

  if (command === 'head') {
    const key = args[0];
    if (!key) throw new Error('Usage: head <key>');
    const response = await signedRequest('HEAD', key);
    if (!response.ok) {
      console.error(`HEAD failed (${response.status})`);
      process.exit(1);
    }
    console.log(
      JSON.stringify(
        {
          key,
          size: response.headers.get('content-length'),
          contentType: response.headers.get('content-type'),
          etag: response.headers.get('etag'),
          lastModified: response.headers.get('last-modified'),
        },
        null,
        2
      )
    );
    return;
  }

  if (command === 'upload') {
    const [localFile, key, contentType] = args;
    if (!localFile || !key) throw new Error('Usage: upload <localFile> <key> [contentType]');
    const body = await fs.readFile(localFile);
    const response = await signedRequest('PUT', key, {
      body,
      headers: {
        'content-type': contentType || contentTypeFor(localFile),
      },
    });
    const text = await response.text();
    if (!response.ok) {
      console.error(`Upload failed (${response.status}): ${text.slice(0, 500)}`);
      process.exit(1);
    }
    console.log(`Uploaded ${key} (${body.length} bytes)`);
    if (publicBaseUrl) console.log(`Public URL: ${publicBaseUrl}/${encodeKey(key)}`);
    return;
  }

  if (command === 'delete') {
    const key = args[0];
    if (!key) throw new Error('Usage: delete <key>');
    const response = await signedRequest('DELETE', key);
    const text = await response.text();
    if (!response.ok) {
      console.error(`Delete failed (${response.status}): ${text.slice(0, 500)}`);
      process.exit(1);
    }
    console.log(`Deleted ${key}`);
    return;
  }

  if (command === 'url') {
    const key = args[0];
    if (!key) throw new Error('Usage: url <key>');
    if (!publicBaseUrl) {
      console.error('R2_PUBLIC_BASE_URL is not configured.');
      process.exit(1);
    }
    console.log(`${publicBaseUrl}/${encodeKey(key)}`);
    return;
  }

  console.log(
    [
      'Usage:',
      '  node scripts/r2-media.mjs list [prefix]',
      '  node scripts/r2-media.mjs head <key>',
      '  node scripts/r2-media.mjs upload <localFile> <key> [contentType]',
      '  node scripts/r2-media.mjs delete <key>',
      '  node scripts/r2-media.mjs url <key>',
    ].join('\n')
  );
}

main().catch((error) => {
  console.error(error.message || error);
  process.exit(1);
});
