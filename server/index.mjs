import { createServer } from 'node:http';
import { randomUUID } from 'node:crypto';
import { createReadStream, existsSync, statSync } from 'node:fs';
import { extname, join, normalize, resolve, sep } from 'node:path';
import { dirname } from 'node:path';
import { fileURLToPath } from 'node:url';
import {
  defaultDataDir,
  getAdminExportRows,
  getAdminContextCorrelations,
  getAdminOverview,
  getAdminPrescriptionIntelligence,
  getFacilityOverview,
  getFacilityPatients,
  getFacilityPrescriptionHistory,
  getFacilityRegistry,
  getPrivacyThreshold,
  openDatabases,
  recordBatch,
  recordEncounter,
} from './db.mjs';
import { listIcd11, resolveDiagnosis, searchIcd11 } from './icd11.mjs';
import { listStates } from './locations.mjs';
import { listMedications } from './medications.mjs';
import { clampInt } from './privacy.mjs';
import { seedDatabase } from './seed.mjs';

const root = dirname(dirname(fileURLToPath(import.meta.url)));
const distDir = join(root, 'dist');
const port = Number(process.env.PORT ?? 8787);
const host = process.env.HOST ?? '0.0.0.0';

const ctx = openDatabases(process.env.TOPLAM_DATA_DIR || defaultDataDir);
const seedResult = seedDatabase(ctx);
if (seedResult.seeded) {
  console.log(
    `Seeded synthetic demonstration data: ${seedResult.facilities} facilities, ${seedResult.encounters} encounters.`,
  );
}

const MIME_TYPES = {
  '.html': 'text/html; charset=utf-8',
  '.js': 'text/javascript; charset=utf-8',
  '.mjs': 'text/javascript; charset=utf-8',
  '.css': 'text/css; charset=utf-8',
  '.json': 'application/json; charset=utf-8',
  '.svg': 'image/svg+xml',
  '.png': 'image/png',
  '.jpg': 'image/jpeg',
  '.jpeg': 'image/jpeg',
  '.webp': 'image/webp',
  '.ico': 'image/x-icon',
  '.wasm': 'application/wasm',
  '.woff': 'font/woff',
  '.woff2': 'font/woff2',
  '.gz': 'application/gzip',
  '.txt': 'text/plain; charset=utf-8',
};

function sendJson(res, status, data, extraHeaders = {}) {
  const body = JSON.stringify(data);
  res.writeHead(status, {
    'Content-Type': 'application/json; charset=utf-8',
    'Content-Length': Buffer.byteLength(body),
    'Cache-Control': 'no-store',
    'X-Content-Type-Options': 'nosniff',
    ...extraHeaders,
  });
  res.end(body);
}

function sendError(res, status, message, details = undefined) {
  sendJson(res, status, {
    error: message,
    ...(details ? { details } : {}),
  });
}

function parseJsonText(text) {
  if (!text) return {};
  try {
    return JSON.parse(text);
  } catch {
    const error = new Error('Request body must contain valid JSON.');
    error.status = 400;
    throw error;
  }
}

async function readJson(req, maxBytes = 15 * 1024 * 1024) {
  // Vercel's Node.js runtime may pre-parse the request body before invoking
  // the function. Local node:http requests keep the raw stream.
  if (req.body !== undefined) {
    if (req.body === null || req.body === '') return {};
    if (Buffer.isBuffer(req.body)) {
      if (req.body.length > maxBytes) {
        const error = new Error('Request payload is too large.');
        error.status = 413;
        throw error;
      }
      return parseJsonText(req.body.toString('utf8'));
    }
    if (typeof req.body === 'string') {
      if (Buffer.byteLength(req.body) > maxBytes) {
        const error = new Error('Request payload is too large.');
        error.status = 413;
        throw error;
      }
      return parseJsonText(req.body);
    }
    if (typeof req.body === 'object') return req.body;
  }

  const chunks = [];
  let size = 0;
  for await (const chunk of req) {
    size += chunk.length;
    if (size > maxBytes) {
      const error = new Error('Request payload is too large.');
      error.status = 413;
      throw error;
    }
    chunks.push(chunk);
  }
  return parseJsonText(Buffer.concat(chunks).toString('utf8'));
}

function filtersFromQuery(searchParams) {
  return {
    months: clampInt(searchParams.get('months'), 1, 24, 12),
    stateCode: searchParams.get('stateCode') ?? '',
    lgaCode: searchParams.get('lgaCode') ?? '',
    diseaseCode: searchParams.get('diseaseCode') ?? '',
    sex: searchParams.get('sex') ?? '',
    ageBand: searchParams.get('ageBand') ?? '',
  };
}

function csvEscape(value) {
  const text = String(value ?? '');
  return /[",\r\n]/.test(text) ? `"${text.replaceAll('"', '""')}"` : text;
}

function sendCsv(res, exportResult) {
  const headers = [
    'period_month',
    'state',
    'disease_code',
    'disease_title',
    'cases',
    'privacy_threshold',
  ];
  const lines = [headers.join(',')];
  for (const row of exportResult.rows) {
    lines.push(
      [
        row.periodMonth,
        row.state,
        row.diseaseCode,
        row.diseaseTitle,
        row.cases,
        exportResult.threshold,
      ]
        .map(csvEscape)
        .join(','),
    );
  }
  const body = `\uFEFF${lines.join('\r\n')}\r\n`;
  res.writeHead(200, {
    'Content-Type': 'text/csv; charset=utf-8',
    'Content-Disposition': 'attachment; filename="toplam-deidentified-surveillance.csv"',
    'Content-Length': Buffer.byteLength(body),
    'Cache-Control': 'no-store',
    'X-TOPLAM-Privacy-Threshold': String(exportResult.threshold),
    'X-TOPLAM-Suppressed-Cells': String(exportResult.suppressedCells),
    'X-Content-Type-Options': 'nosniff',
  });
  res.end(body);
}

function logSyncBatch(facilityId, source, total, accepted, rejected, timestamp) {
  ctx.facilityDb
    .prepare(
      `INSERT INTO sync_batches (
        id, facility_id, source, record_count, accepted_count,
        rejected_count, status, received_at
      ) VALUES (?, ?, ?, ?, ?, ?, ?, ?)`,
    )
    .run(
      `sync_${randomUUID()}`,
      facilityId,
      source,
      total,
      accepted,
      rejected,
      rejected ? 'partial' : 'completed',
      timestamp,
    );
}

async function handleApi(req, res, url) {
  res.setHeader('Access-Control-Allow-Origin', '*');
  res.setHeader('Access-Control-Allow-Headers', 'Content-Type');
  res.setHeader('Access-Control-Allow-Methods', 'GET,POST,OPTIONS');

  if (req.method === 'OPTIONS') {
    res.writeHead(204);
    res.end();
    return;
  }

  const path = url.pathname;

  if (req.method === 'GET' && path === '/api/health') {
    sendJson(res, 200, {
      status: 'ok',
      service: 'toplam-health-intelligence',
      time: new Date().toISOString(),
    });
    return;
  }

  if (req.method === 'GET' && path === '/api/meta') {
    sendJson(res, 200, {
      facilities: getFacilityRegistry(ctx),
      states: listStates(),
      icd11: listIcd11(),
      medications: listMedications(),
      privacyThreshold: getPrivacyThreshold(ctx),
      excelSchemaVersion: '1.0',
      supportedImports: {
        tabular: ['xlsx', 'xls', 'csv'],
        images: ['png', 'jpg', 'jpeg', 'webp', 'bmp'],
      },
    });
    return;
  }

  if (req.method === 'GET' && path === '/api/icd11/search') {
    const query = url.searchParams.get('q') ?? '';
    const limit = clampInt(url.searchParams.get('limit'), 1, 50, 12);
    sendJson(res, 200, { results: searchIcd11(query, limit) });
    return;
  }

  if (req.method === 'POST' && path === '/api/icd11/resolve') {
    const body = await readJson(req);
    const text = String(body.text ?? body.diagnosis ?? '').trim();
    if (!text) {
      sendError(res, 400, 'Provide a diagnosis term to resolve.');
      return;
    }
    sendJson(res, 200, resolveDiagnosis(text));
    return;
  }

  if (req.method === 'GET' && path === '/api/admin/overview') {
    const overview = getAdminOverview(ctx, filtersFromQuery(url.searchParams));
    sendJson(res, 200, overview);
    return;
  }

  if (req.method === 'GET' && path === '/api/admin/export') {
    const result = getAdminExportRows(ctx, filtersFromQuery(url.searchParams));
    const format = (url.searchParams.get('format') ?? 'csv').toLowerCase();
    if (format === 'json') {
      sendJson(res, 200, result, {
        'X-TOPLAM-Privacy-Threshold': String(result.threshold),
        'X-TOPLAM-Suppressed-Cells': String(result.suppressedCells),
      });
      return;
    }
    sendCsv(res, result);
    return;
  }

  if (req.method === 'GET' && path === '/api/admin/context-correlations') {
    sendJson(
      res,
      200,
      getAdminContextCorrelations(ctx, {
        months: url.searchParams.get('months'),
        diseaseCode: url.searchParams.get('diseaseCode'),
      }),
    );
    return;
  }

  if (req.method === 'GET' && path === '/api/admin/prescription-intelligence') {
    sendJson(
      res,
      200,
      getAdminPrescriptionIntelligence(ctx, {
        months: url.searchParams.get('months'),
        diseaseCode: url.searchParams.get('diseaseCode'),
        medicationCode: url.searchParams.get('medicationCode'),
      }),
    );
    return;
  }

  if (req.method === 'GET' && path === '/api/facilities') {
    sendJson(res, 200, { facilities: getFacilityRegistry(ctx) });
    return;
  }

  const facilityOverviewMatch = path.match(
    /^\/api\/facilities\/([^/]+)\/overview$/,
  );
  if (req.method === 'GET' && facilityOverviewMatch) {
    const facilityId = decodeURIComponent(facilityOverviewMatch[1]);
    const overview = getFacilityOverview(ctx, facilityId);
    if (!overview) {
      sendError(res, 404, 'Health facility was not found.');
      return;
    }
    sendJson(res, 200, overview);
    return;
  }

  const facilityPatientsMatch = path.match(
    /^\/api\/facilities\/([^/]+)\/patients$/,
  );
  if (req.method === 'GET' && facilityPatientsMatch) {
    const facilityId = decodeURIComponent(facilityPatientsMatch[1]);
    const result = getFacilityPatients(ctx, facilityId, {
      search: url.searchParams.get('search') ?? '',
      limit: url.searchParams.get('limit') ?? 40,
    });
    if (!result) {
      sendError(res, 404, 'Health facility was not found.');
      return;
    }
    sendJson(res, 200, result);
    return;
  }

  const facilityPrescriptionHistoryMatch = path.match(
    /^\/api\/facilities\/([^/]+)\/prescription-history$/,
  );
  if (req.method === 'GET' && facilityPrescriptionHistoryMatch) {
    const facilityId = decodeURIComponent(facilityPrescriptionHistoryMatch[1]);
    const result = getFacilityPrescriptionHistory(ctx, facilityId, {
      search: url.searchParams.get('search') ?? '',
      limit: url.searchParams.get('limit') ?? 80,
    });
    if (!result) {
      sendError(res, 404, 'Health facility was not found.');
      return;
    }
    sendJson(res, 200, result);
    return;
  }

  const facilityEncountersMatch = path.match(
    /^\/api\/facilities\/([^/]+)\/encounters$/,
  );
  if (req.method === 'POST' && facilityEncountersMatch) {
    const facilityId = decodeURIComponent(facilityEncountersMatch[1]);
    const body = await readJson(req);
    const result = recordEncounter(ctx, facilityId, {
      ...body,
      source: body.source ?? 'manual',
      encounter: {
        ...(body.encounter ?? {}),
        source: body.encounter?.source ?? body.source ?? 'manual',
      },
    });
    if (!result.ok) {
      sendError(res, 422, result.error);
      return;
    }
    logSyncBatch(
      facilityId,
      'manual',
      1,
      1,
      0,
      new Date().toISOString(),
    );
    sendJson(res, 201, result);
    return;
  }

  const facilityImportsMatch = path.match(
    /^\/api\/facilities\/([^/]+)\/imports$/,
  );
  if (req.method === 'POST' && facilityImportsMatch) {
    const facilityId = decodeURIComponent(facilityImportsMatch[1]);
    const body = await readJson(req);
    const result = recordBatch(ctx, facilityId, body.rows, {
      source: body.source ?? 'excel',
      fileLabel: body.fileLabel ?? 'Batch upload',
    });
    if (!result.ok) {
      sendError(res, 422, result.error);
      return;
    }
    sendJson(res, 201, result);
    return;
  }

  const facilitySyncMatch = path.match(
    /^\/api\/facilities\/([^/]+)\/sync$/,
  );
  if (req.method === 'POST' && facilitySyncMatch) {
    const facilityId = decodeURIComponent(facilitySyncMatch[1]);
    const body = await readJson(req);
    const items = Array.isArray(body.items) ? body.items : [];
    if (!items.length) {
      sendJson(res, 200, { results: [], accepted: 0, rejected: 0 });
      return;
    }
    const results = [];
    let accepted = 0;
    let rejected = 0;
    for (const item of items) {
      const payload = item.payload ?? item.data ?? item;
      const clientSubmissionId = String(
        item.id ?? item.clientSubmissionId ?? payload.clientSubmissionId ?? '',
      );
      const result = recordEncounter(ctx, facilityId, {
        ...payload,
        clientSubmissionId:
          clientSubmissionId || payload.clientSubmissionId || undefined,
      });
      if (result.ok) {
        accepted += 1;
        results.push({
          id: item.id ?? clientSubmissionId,
          ok: true,
          duplicate: Boolean(result.duplicate),
          encounterId: result.encounterId,
        });
      } else {
        rejected += 1;
        results.push({
          id: item.id ?? clientSubmissionId,
          ok: false,
          error: result.error,
        });
      }
    }
    logSyncBatch(
      facilityId,
      'offline_sync',
      items.length,
      accepted,
      rejected,
      new Date().toISOString(),
    );
    if (body.batch && typeof body.batch === 'object') {
      const batchSource = String(body.batch.source ?? 'excel');
      const batchLabel = String(body.batch.fileLabel ?? 'Synced batch');
      const totalRows = Number(body.batch.totalRows ?? items.length);
      const mappedRows = Number(body.batch.mappedRows ?? accepted);
      ctx.facilityDb
        .prepare(
          `INSERT INTO import_jobs (
            id, facility_id, source, file_label, total_rows, accepted_rows,
            rejected_rows, mapped_rows, created_at
          ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)`,
        )
        .run(
          `imp_${randomUUID()}`,
          facilityId,
          batchSource,
          batchLabel,
          Number.isFinite(totalRows) ? totalRows : items.length,
          accepted,
          rejected,
          Number.isFinite(mappedRows) ? mappedRows : accepted,
          new Date().toISOString(),
        );
    }
    sendJson(res, 200, {
      results,
      accepted,
      rejected,
      syncedAt: new Date().toISOString(),
    });
    return;
  }

  sendError(res, 404, 'API endpoint not found.');
}

function serveStatic(req, res, url) {
  if (req.method !== 'GET' && req.method !== 'HEAD') {
    sendError(res, 405, 'Method not allowed.');
    return;
  }

  let pathname;
  try {
    pathname = decodeURIComponent(url.pathname);
  } catch {
    sendError(res, 400, 'Invalid URL.');
    return;
  }
  const relative = pathname === '/' ? 'index.html' : pathname.replace(/^\/+/, '');
  let filePath = resolve(distDir, normalize(relative));
  if (!filePath.startsWith(`${resolve(distDir)}${sep}`) && filePath !== resolve(distDir)) {
    sendError(res, 403, 'Forbidden.');
    return;
  }

  if (existsSync(filePath) && statSync(filePath).isDirectory()) {
    const directoryIndex = join(filePath, 'index.html');
    if (existsSync(directoryIndex)) filePath = directoryIndex;
  }

  if (!existsSync(filePath) || statSync(filePath).isDirectory()) {
    const fallback = join(distDir, 'index.html');
    if (!existsSync(fallback)) {
      sendJson(res, 503, {
        error: 'Frontend build not found. Run "npm run build" or use "npm run dev".',
      });
      return;
    }
    filePath = fallback;
  }

  const extension = extname(filePath).toLowerCase();
  const stats = statSync(filePath);
  const headers = {
    'Content-Type': MIME_TYPES[extension] ?? 'application/octet-stream',
    'Content-Length': stats.size,
    'X-Content-Type-Options': 'nosniff',
    'Cache-Control':
      extension === '.html'
        ? 'no-cache'
        : filePath.includes('/ocr/')
          ? 'public, max-age=31536000, immutable'
          : 'public, max-age=3600',
  };
  res.writeHead(200, headers);
  if (req.method === 'HEAD') {
    res.end();
    return;
  }
  createReadStream(filePath).pipe(res);
}

export async function handleRequest(req, res) {
  try {
    const url = new URL(req.url ?? '/', `http://${req.headers.host ?? 'localhost'}`);
    if (url.pathname.startsWith('/api/')) {
      await handleApi(req, res, url);
      return;
    }
    if (process.env.VERCEL) {
      sendError(res, 404, 'API endpoint not found.');
      return;
    }
    serveStatic(req, res, url);
  } catch (error) {
    console.error(error);
    if (!res.headersSent) {
      sendError(
        res,
        Number(error.status) || 500,
        error.status ? error.message : 'An unexpected server error occurred.',
      );
    } else {
      res.end();
    }
  }
}

const isDirectEntry =
  Boolean(process.argv[1]) &&
  resolve(process.argv[1]) === fileURLToPath(import.meta.url);

if (isDirectEntry) {
  const server = createServer(handleRequest);
  server.listen(port, host, () => {
    console.log(`Toplam API running at http://127.0.0.1:${port}`);
  });

  function shutdown() {
    server.close(() => {
      ctx.close();
      process.exit(0);
    });
  }

  process.on('SIGINT', shutdown);
  process.on('SIGTERM', shutdown);
}
