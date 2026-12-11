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

// Deploy Status service worker: fetches the latest CI builds and reflects the
// newest one on the toolbar badge. The popup asks for builds via messaging.

const API_URL = 'http://localhost:8090/api/builds';

async function fetchBuilds() {
  const response = await fetch(API_URL);
  const data = await response.json();
  if (!response.ok) {
    return {ok: false};
  }
  return {ok: true, builds: data.builds};
}

async function updateBadge(result) {
  if (!result.ok) {
    await chrome.action.setBadgeText({text: '?'});
    await chrome.action.setBadgeBackgroundColor({color: '#64748b'});
    return;
  }
  const latest = result.builds[0];
  const passed = latest?.status === 'success';
  await chrome.action.setBadgeText({text: passed ? '✓' : '✗'});
  await chrome.action.setBadgeBackgroundColor({color: passed ? '#16a34a' : '#dc2626'});
}

async function refresh() {
  const result = await fetchBuilds();
  await updateBadge(result);
  return result;
}

chrome.runtime.onInstalled.addListener(refresh);
chrome.runtime.onStartup.addListener(refresh);

chrome.runtime.onMessage.addListener((message, sender, sendResponse) => {
  if (message?.type === 'getBuilds') {
    refresh().then(sendResponse);
    return true;  // Keep the channel open for the async response.
  }
});
