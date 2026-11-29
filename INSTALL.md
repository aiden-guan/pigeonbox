# Install PigeonBox with an agent

Give this to your agent:

```text
Install PigeonBox on this computer by following https://raw.githubusercontent.com/aiden-guan/pigeonbox/main/INSTALL.md. Use computer control to build it, load it in my Gmail browser, and finish setup. Pause for anything I need to authorize, then continue.
```

For the full self-hosted setup, add: **“Set up my own PigeonBox server with always-on Gmail.”**

## Agent workflow

Use the terminal on the computer where PigeonBox will run. Use browser or desktop control for the visible setup screens, including the browser’s own extension controls and folder picker when your tool supports them. Work in the user’s Gmail browser profile. A build in a remote workspace still needs to reach that computer before the browser can load it.

Keep working after you open a page or start a sign-in process. When you reach a credential entry, MFA, account selection, data-sharing consent, or a browser control your tool cannot access, leave the exact screen open and hand control to the user. Ask them to do just that step. Resume as soon as they return control. Use the browser’s controls as shown. Keep browser profile files, policies, and protections intact.

### 1. Prepare the checkout

- Check Git, Node.js **24.15 or later**, npm, and a Chromium browser (Chrome, Edge, or Brave 116+). Reuse the installed tools, the user’s existing Node version manager and their browser. If a prerequisite is missing, use the machine’s package manager or official installer when authorized.
- Reuse a PigeonBox checkout in the existing extension’s folder when possible. Check its remote, branch, and local changes before updating. Use a fast-forward update on a clean `main`; protect local edits and the existing installation path. When no checkout exists, clone to a stable folder such as `~/pigeonbox`.

```bash
git clone https://github.com/aiden-guan/pigeonbox.git ~/pigeonbox
cd ~/pigeonbox
```

### 2. Build for the requested setup

**Local inbox and AI.** Use this by default. Inbox rules work without an account, AI key, or model download.

```bash
npm run setup -- --open
```

**Local with open and click tracking.** Convex provides the public tracker in the user’s own account. It stores subject, sender, and recipient metadata and tracking events. Explain that setup creates or updates a Convex deployment and may set its production token. Once the user has approved that, run `npm run setup -- --tracking --open --yes`. Keep the terminal open and bring the Convex sign-in page forward when prompted. If the local build is ready and provisioning is interrupted, finish the local install and resume with `npm run setup:tracker -- --open --yes` when the account is available. If the user requests a different provider, follow the [standalone Cloudflare and Supabase tracker guide](docs/tracker-cloudflare.md).

**Full self-hosted server.** The server’s tracker covers tracking. Use the [server steps below](#full-self-hosted-setup) before loading or reloading the extension.

### 3. Load and verify in the browser

1. Use the browser’s **Manage Extensions** page in the Gmail profile. The setup script prints the absolute build folder and opens Chrome or another installed Chromium browser. If a different browser or profile opened, switch to the intended one. [Browser profile settings](docs/local-setup.md#first-run).
2. If PigeonBox was already loaded from this folder, click **Reload** on its existing card. Otherwise turn on **Developer mode**, click **Load unpacked**, and select the printed `apps/extension/dist` folder containing `manifest.json`. Check that the PigeonBox card is enabled and free of installation errors. Pin it through the browser’s Extensions menu.
3. Continue in PigeonBox’s onboarding tab, or open it from the toolbar if needed. For local setup choose **On this computer**. Use the requested settings and keep defaults for ordinary preferences. At AI setup, use **Inbox rules only for now** when the user hasn’t requested a model or provider. If they chose an on-device model, initiate its download, handle the permission prompt with them, and wait for it to finish. Let the user enter remote provider credentials in Settings.
4. Open or refresh Gmail in that profile, then open the PigeonBox workspace. If the inbox needs sign-in, hand the login screen to the user and resume afterwards. Verify the workspace opens. If it doesn’t, use **Settings → Advanced → Run diagnostics** and fix the issue before handing back the install.
5. If you provisioned a standalone tracker, go to **Settings → Email tracking**, enable it, and click **Save** with the prefilled Convex settings. Bring Chrome’s tracker permission prompt forward for the user. After they approve, verify **Tracker healthy** in Settings.

Use the Chrome UI to complete the installation, including the folder selection, whenever your computer control can reach those surfaces. If only the folder picker is blocked, leave it open and give the user the exact path. If the entire browser is inaccessible, give the user the path and the next browser action, then distinguish the completed build from the browser steps still pending. [Chrome’s unpacked extension guide](https://developer.chrome.com/docs/extensions/get-started/tutorial/hello-world#load-unpacked).

## Full self-hosted setup

Start with the user’s existing PigeonBox server if they have one. Use a new deployment when requested. It needs their Cloudflare and Supabase accounts, a Google Cloud OAuth client, and an OpenAI-compatible AI endpoint. Always-on Gmail also needs Pub/Sub. Confirm the target projects, the requested Google permissions, and any paid tier or external usage before committing those changes. [Self-hosting guide](docs/self-hosting.md).

To connect to a running server, set `VITE_PIGEONBOX_CLOUD_API_URL` and `VITE_PIGEONBOX_CLOUD_TRACKER_URL` to its HTTPS addresses in `apps/extension/.env.local`, preserve the extension key, and run `npm run setup -- --open`. Check the extension ID against the server’s allowlist, then continue at step 4. The server operator can add the ID if needed.

1. In the source checkout, run `npm ci` if dependencies are missing or out of date, then `npm run server:deploy -- --init`. It prepares an ignored `server.env` and preserves any existing settings.
2. Use the authorized provider tools or dashboards to do the setup from the guide. Open the project pages, prefill non-secret fields, configure Google OAuth and Supabase Auth, and prepare Pub/Sub if requested. Run `npx wrangler login` from the terminal if needed and bring up Cloudflare’s authorization screen. Let the user enter a database password, service key, OAuth secret, or AI key in the local file or provider UI at the exact moment it is needed. Use an authorized local secret store if available. Keep secrets out of chat, screenshots, logs, and Git. Use the original encryption keys when upgrading a server with existing data.
3. Run `npm run server:deploy -- --open`. It validates the config and bundles the Workers before changing remote resources, applies migrations, deploys, builds the matching extension, checks the deployment, and opens the browser. For a local-only deployment check use `npm run server:deploy -- --dry-run`. When deploy prints manual Supabase Auth URLs, apply them in the authorized project dashboard.
4. Load or reload the extension in the intended browser profile. For an initial setup choose **Server** in onboarding, then **Continue server setup**. On the dashboard, start **Sign in**, let the user complete Google authorization, and continue through **Turn on server mode** after they confirm where their mail data will go. If the dashboard was open while the extension was loaded, refresh it so it can detect PigeonBox.
5. For always-on Gmail, start **Connect your email** on the dashboard and bring the Google permission screen forward. Let the user authorize the Gmail account and specific scopes they asked for. Resume on the dashboard, check that the connection appears, and check the sync status. Verify the Gmail workspace opens in server mode. Report initial sync as in progress if it is still running.
6. Point out the backup location for `.local/server-secrets.json`, which holds the encryption key needed to recover stored data. If setup stopped at a provider, report the last verified state and the one action that will unblock it. Avoid quoting output that might include credentials.

## Updates and recovery

Rebuild from the same directory to preserve the installed extension’s identity and data. After updating a clean checkout, run `npm run setup -- --open` for a local build or `npm run server:deploy -- --open` for the user’s server, click **Reload** on the existing card, and refresh Gmail. For an interrupted setup, preserve `server.env`, `.local/server-secrets.json`, and `apps/extension/.env.local` and continue from the last successful step. [Local troubleshooting](docs/local-setup.md#troubleshooting) · [Server troubleshooting](docs/self-hosting.md#troubleshooting).
