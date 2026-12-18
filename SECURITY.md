# Security and privacy

Report suspected vulnerabilities privately through [GitHub vulnerability reporting](https://github.com/elreco/opencarmods/security/advisories/new). Do not include real API keys, personal photos or project archives in public issues.

A deployment operator can see API keys and images processed by the relay. Self-host if you cannot trust the operator. OpenRouter requests go directly from the browser to the provider. The optional Windows app runs bundled UI code in a sandboxed renderer. It delegates authentication to the local Codex installation. Keep Codex and the app updated.

The app does not intentionally retain server-side photos, keys or prompts. Infrastructure may keep request metadata. Providers have separate policies. Do not log request bodies, authorization headers or generated content. Browser storage and exported projects contain sensitive material including old versions. A redaction applies to the selected version only.

Browser profiles are a trust boundary. The studio stores API keys in IndexedDB encrypted with non-extractable AES-GCM keys stored in the same profile. This does not prevent same-origin script access, malicious extensions or other users of that profile from using a key. Forget the connection before leaving a shared device. Close other tabs that could still hold an in-memory copy. Forgetting a key does not revoke it at its provider.

The desktop app exposes only status, sign-in, edit and cancellation to its main frame. It uses standard input and output to communicate with Codex. Forget disconnects the studio without signing out of Codex. The desktop app uses a separate storage profile from the public site. Catalog searches send the query to the selected store via a fixed relay. No vehicle image or API credentials are required for browsing.

If a key is exposed, revoke it with the provider and terminate the session. Rotate deployment credentials through the operator's secret store. For security reports include your version, browser, impact, and steps using synthetic data.

Named configurations and saved versions can include inspiration and part photos. A project export may contain those references and the unredacted original. Export a single image when sharing a result. Downloaded community styles include the current thumbnail and optional styling notes. Inspect them before publishing. Protection boxes preserve source pixels and do not anonymize plates.

## Multi-view projects

Original photos in an archive can reveal locations and plates even after a later edit. Review every angle before sharing. Cross-view rendering sends the selected original photos, the build instructions and the displayed references to your provider. Redactions on one photo do not protect other views. Video sampling, slideshow export and the experimental volume study run on your device.
