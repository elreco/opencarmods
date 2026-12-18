# Security and privacy

Report suspected vulnerabilities privately through [GitHub vulnerability reporting](https://github.com/elreco/opencarmods/security/advisories/new). Do not include real API keys, personal photos or project archives in public issues.

A deployment operator can see API keys and images processed by the relay. Self-host if you cannot trust the operator. OpenRouter requests go directly from the browser to the provider. The optional connector pairs with one explicit origin and delegates authentication to the local Codex installation. Pair only with a trusted site. Stop the companion when done and keep the CLI updated.

The app does not intentionally retain server-side photos, keys or prompts. Infrastructure may keep request metadata. Providers have separate policies. Do not log request bodies, authorization headers or generated content. Browser storage and exported projects contain sensitive material including old versions. A redaction applies to the selected version only.

Browser profiles are a trust boundary. The studio stores API keys in IndexedDB encrypted with non-extractable AES-GCM keys stored in the same profile. This does not prevent same-origin script access, malicious extensions or other users of that profile from using a key. Forget the connection before leaving a shared device. Close other tabs that could still hold an in-memory copy. Forgetting a key does not revoke it at its provider.

The local connector uses a one-time pairing secret in the fragment, a browser signing key for challenge responses, and an in-memory bearer token. Do not share launcher URLs, terminal output or pairing codes. Closing the connector revokes that process's sessions. Keep the trusted studio origin and the browser under your control.

If a key is exposed, revoke it with the provider and terminate the session. Rotate deployment credentials through the operator's secret store. For security reports include your version, browser, impact, and steps using synthetic data.
