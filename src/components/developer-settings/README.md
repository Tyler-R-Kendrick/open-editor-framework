# Developer Settings

This component edits settings supplied by its host and provides a terminal UI
through a host-supplied session adapter. It does not read server environment
variables, save settings, or connect to a terminal by itself.

Pass `initialEnv` only values that are safe to expose to the browser. Supply an
`onSave` callback to validate and persist edits; without it, editing and saving
are disabled. Supply `connectTerminal` to enable the Connect button. It receives
`onOutput`, `onError`, and `onClose` callbacks and returns a session with `send`
and `close` methods. Output is rendered as text and limited to 65,536 UTF-16
code units. The
component connects only when the user requests it and closes the session when
disconnected or unmounted.

The host is responsible for authentication, authorization, transport security,
server-side origin checks, and command handling. Never put secrets into
`initialEnv` or rely on this client component to secure a terminal endpoint.
No terminal service or settings backend is provided by this repository.

```tsx
<DeveloperSettings
  initialEnv={{ DISPLAY_MODE: 'compact' }}
  onSave={savePublicSettings}
  connectTerminal={connectAuthorizedTerminal}
/>
```
