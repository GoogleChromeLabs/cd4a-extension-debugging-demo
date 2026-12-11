/**
 * Copyright 2026 Google LLC
 *
 * Licensed under the Apache License, Version 2.0 (the "License");
 * you may not use this file except in compliance with the License.
 * You may obtain a copy of the License at
 *
 *     https://www.apache.org/licenses/LICENSE-2.0
 *
 * Unless required by applicable law or agreed to in writing, software
 * distributed under the License is distributed on an "AS IS" BASIS,
 * WITHOUT WARRANTIES OR CONDITIONS OF ANY KIND, either express or implied.
 * See the License for the specific language governing permissions and
 * limitations under the License.
 */

// Mock CI API for the Deploy Status demo extension. No dependencies.
//
//   npm start                          # listens on http://localhost:8090
//   API_KEY=secret npm start           # use a different API key
//
// API v2 change: GET /api/builds now requires `Authorization: Bearer <key>`.
// v1 was public, which is what the extension was written against.
// Like many auth gateways, 401 responses are plain text, not JSON.
//
// The port is fixed because the extension's manifest and service worker
// hardcode http://localhost:8090.

const http = require('node:http');

const PORT = 8090;
const API_KEY = process.env.API_KEY || 'demo-key-123';

const builds = [
  {id: 1287, branch: 'main', status: 'success', commit: 'Fix checkout rounding', finishedAt: '2026-11-30T15:42:10Z'},
  {id: 1286, branch: 'main', status: 'failed', commit: 'Bump payment SDK to 4.2', finishedAt: '2026-11-30T14:05:51Z'},
  {id: 1285, branch: 'release/3.4', status: 'success', commit: 'Release 3.4.0', finishedAt: '2026-11-29T17:20:03Z'},
  {id: 1284, branch: 'main', status: 'success', commit: 'Add order export endpoint', finishedAt: '2026-11-29T11:12:44Z'},
];

function send(res, status, body, extraHeaders = {}) {
  res.writeHead(status, {
    'Content-Type': 'application/json; charset=utf-8',
    'Cache-Control': 'no-store',
    ...extraHeaders,
  });
  res.end(JSON.stringify(body));
}

function sendUnauthorized(res, message, wwwAuthenticate) {
  res.writeHead(401, {
    'Content-Type': 'text/plain; charset=utf-8',
    'Cache-Control': 'no-store',
    'WWW-Authenticate': wwwAuthenticate,
  });
  res.end(message);
}

const server = http.createServer((req, res) => {
  const url = new URL(req.url, `http://${req.headers.host}`);
  const auth = req.headers.authorization;
  let status;

  if (req.method === 'GET' && url.pathname === '/api/builds') {
    if (!auth) {
      status = 401;
      sendUnauthorized(res,
          'Unauthorized: API v2 requires "Authorization: Bearer <key>".',
          'Bearer realm="deploy-status"');
    } else if (auth !== `Bearer ${API_KEY}`) {
      status = 401;
      sendUnauthorized(res, 'Unauthorized: invalid API key.',
          'Bearer realm="deploy-status", error="invalid_token"');
    } else {
      status = 200;
      send(res, status, {builds});
    }
  } else {
    status = 404;
    send(res, status, {error: 'Not found'});
  }

  console.log(`${new Date().toISOString()} ${req.method} ${url.pathname} ` +
      `auth=${auth ? JSON.stringify(auth) : '-'} -> ${status}`);
});

server.listen(PORT, () => {
  console.log(`Mock CI API on http://localhost:${PORT} (API key: ${API_KEY})`);
});
