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

// Popup: asks the service worker for the latest builds and lists them.

const ICONS = {success: '✓', failed: '✗', running: '…'};

async function render() {
  const statusEl = document.getElementById('status');
  const listEl = document.getElementById('builds');

  const result = await chrome.runtime.sendMessage({type: 'getBuilds'});
  if (!result?.ok) {
    statusEl.textContent = 'Could not load builds.';
    statusEl.className = 'error';
    return;
  }

  statusEl.textContent = `${result.builds.length} recent builds`;
  statusEl.className = '';
  listEl.replaceChildren(...result.builds.map(build => {
    const li = document.createElement('li');
    li.className = `build ${build.status}`;
    const icon = document.createElement('span');
    icon.className = 'icon';
    icon.textContent = ICONS[build.status] ?? '?';
    const text = document.createElement('span');
    text.textContent = `#${build.id} ${build.branch}: ${build.commit}`;
    li.append(icon, text);
    return li;
  }));
}

render();
