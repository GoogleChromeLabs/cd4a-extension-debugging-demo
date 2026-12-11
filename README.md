# Extension debugging demo: Deploy Status

A small Manifest V3 extension with an intentional bug, for practicing extension
debugging in Chrome DevTools: inspecting the service worker, reading its
network traffic, and tracing an error across the popup and the service worker.

This project is intended for demonstration purposes only. It is not
intended for use in a production environment.

**Deploy Status** shows the result of the latest CI build on its toolbar badge
and lists recent builds in its popup. It was written against a public v1 API.
The API has since moved to v2, which requires an API key. Now the badge stays
empty and the popup is stuck on "Loading…".

## Structure

| Path | Description |
| --- | --- |
| `extension/manifest.json` | Manifest V3 config. Grants host access to `http://localhost:8090`. |
| `extension/background.js` | Service worker. Fetches builds, updates the badge, answers popup messages. **Contains the bug.** |
| `extension/popup.html`, `popup.js`, `popup.css` | Popup UI. Asks the service worker for builds via `chrome.runtime.sendMessage`. |
| `mock-api/server.js` | Dependency-free mock CI API (v2) on port 8090. Logs every request with its `Authorization` header. |

## Run the demo

Requires Node.js 18 or later. No `npm install` needed.

1. Start the mock API:

   ```sh
   npm start
   ```

   The API key is `demo-key-123`. Override it with `API_KEY=... npm start`.

2. Open `chrome://extensions`, turn on **Developer mode**, click
   **Load unpacked**, and select the `extension/` directory.
3. Pin **Deploy Status** to the toolbar and open its popup.

## What to look for

- **`chrome://extensions`**: the extension card shows an **Errors** button.
  It lists an uncaught `SyntaxError` from `background.js`.
- **Popup DevTools** (right-click the popup > **Inspect**): the popup never
  gets an answer from the service worker. Once the channel closes, the Console
  shows an uncaught error saying the message channel closed before a response
  was received.
- **Service worker DevTools** (click **service worker** on the extension card):
  - **Network** panel: `GET /api/builds` returns `401` with
    `Content-Type: text/plain`, and the request has no `Authorization` header.
  - **Sources** panel: set a breakpoint in `fetchBuilds()`, or enable
    **Pause on uncaught exceptions**, and reload the popup. Execution stops at
    `response.json()`, which is called before `response.ok` is checked.
- **Mock API terminal**: each request is logged as `auth=- -> 401`.

## Root cause

Two bugs combine:

1. The extension doesn't send the `Authorization: Bearer <key>` header that
   API v2 requires, so the server responds with `401`.
2. `fetchBuilds()` parses the body as JSON before checking `response.ok`. The
   `401` body is plain text, so `response.json()` throws. The rejection
   propagates out of the `onMessage` listener, `sendResponse` is never called,
   and the popup's `sendMessage` fails.

<details>
<summary>Solution</summary>

In `extension/background.js`, send the API key and check the status before
parsing:

```js
const API_KEY = 'demo-key-123';

async function fetchBuilds() {
  try {
    const response = await fetch(API_URL, {
      headers: {Authorization: `Bearer ${API_KEY}`},
    });
    if (!response.ok) {
      console.warn(`Build API returned ${response.status}:`, await response.text());
      return {ok: false};
    }
    const data = await response.json();
    return {ok: true, builds: data.builds};
  } catch (error) {
    console.error('Could not reach the build API:', error);
    return {ok: false};
  }
}
```

Reload the extension on `chrome://extensions`. The badge shows `✓` and the
popup lists four builds.

A real extension shouldn't hardcode the key. Store it with
`chrome.storage` and let users enter it on an options page.

</details>

## Disclaimer

Eligibility for the [Google Open Source Software Vulnerability Rewards
Program](https://bughunters.google.com/open-source-security) is determined by the [Google Open Source Software Vulnerability Reward Program Rules](https://bughunters.google.com/about/rules/open-source/google-open-source-software-vulnerability-reward-program-rules).
