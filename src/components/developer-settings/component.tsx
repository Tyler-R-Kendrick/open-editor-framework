/* global HTMLFormElement */
import React, { FormEvent, useEffect, useId, useRef, useState } from 'react';

export interface TerminalSession {
  send(command: string): void;
  close(): void;
}

export interface TerminalEvents {
  onOutput(text: string): void;
  onError(): void;
  onClose(): void;
}

export interface DeveloperSettingsProps {
  initialEnv?: Record<string, string>;
  onSave?: (values: Record<string, string>) => void | Promise<void>;
  connectTerminal?: (events: TerminalEvents) => TerminalSession;
}

const OUTPUT_LIMIT = 64 * 1024;

const DeveloperSettings: React.FC<DeveloperSettingsProps> = ({
  initialEnv = {},
  onSave,
  connectTerminal
}) => {
  const [envVars, setEnvVars] = useState(() => ({ ...initialEnv }));
  const [saveState, setSaveState] = useState<
    'idle' | 'saving' | 'saved' | 'error'
  >('idle');
  const [terminalState, setTerminalState] = useState<
    'disconnected' | 'connected' | 'error'
  >('disconnected');
  const [command, setCommand] = useState('');
  const [output, setOutput] = useState('');
  const sessionRef = useRef<TerminalSession | null>(null);
  const generationRef = useRef(0);
  const settingsHeadingId = useId();
  const terminalHeadingId = useId();

  useEffect(
    () => () => {
      generationRef.current += 1;
      const session = sessionRef.current;
      sessionRef.current = null;
      try {
        session?.close();
      } catch {
        // The host owns the connection; cleanup must still complete.
      }
    },
    []
  );

  const save = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (!onSave || saveState === 'saving') return;
    setSaveState('saving');
    try {
      await onSave({ ...envVars });
      setSaveState('saved');
    } catch {
      setSaveState('error');
    }
  };

  const disconnect = () => {
    generationRef.current += 1;
    const session = sessionRef.current;
    sessionRef.current = null;
    try {
      session?.close();
    } catch {
      // The UI is disconnected even if the host could not close cleanly.
    }
    setTerminalState('disconnected');
  };

  const connect = () => {
    if (!connectTerminal || sessionRef.current) return;
    const generation = ++generationRef.current;
    let closed = false;
    let failed = false;
    const current = () => generationRef.current === generation;
    try {
      const session = connectTerminal({
        onOutput: (text) => {
          if (current())
            setOutput((previous) => (previous + text).slice(-OUTPUT_LIMIT));
        },
        onError: () => {
          failed = true;
          if (current()) setTerminalState('error');
        },
        onClose: () => {
          closed = true;
          if (current()) {
            sessionRef.current = null;
            setTerminalState(failed ? 'error' : 'disconnected');
          }
        }
      });
      if (!closed && !failed && current()) {
        sessionRef.current = session;
        setTerminalState('connected');
      } else {
        generationRef.current += 1;
        session.close();
      }
    } catch {
      if (current()) setTerminalState('error');
    }
  };

  const send = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (!sessionRef.current || terminalState !== 'connected' || !command.trim())
      return;
    try {
      sessionRef.current.send(command);
      setCommand('');
    } catch {
      setTerminalState('error');
    }
  };

  return (
    <div className="space-y-6 p-4">
      <section aria-labelledby={settingsHeadingId}>
        <h2 id={settingsHeadingId} className="text-lg font-bold mb-2">
          Environment Variables
        </h2>
        {!onSave && <p>No settings provider configured.</p>}
        <form className="flex flex-col gap-2" onSubmit={save}>
          {Object.entries(envVars).map(([key, value]) => (
            <label key={key} className="flex items-center gap-2">
              <span className="w-32">{key}</span>
              <input
                className="flex-1 border p-1 rounded"
                value={value}
                disabled={!onSave || saveState === 'saving'}
                onChange={(event) => {
                  setSaveState('idle');
                  setEnvVars((previous) => ({
                    ...previous,
                    [key]: event.target.value
                  }));
                }}
              />
            </label>
          ))}
          <button type="submit" disabled={!onSave || saveState === 'saving'}>
            Save settings
          </button>
          {saveState === 'saved' && <p role="status">Settings saved.</p>}
          {saveState === 'error' && (
            <p role="alert">Settings could not be saved.</p>
          )}
        </form>
      </section>
      <section aria-labelledby={terminalHeadingId}>
        <h2 id={terminalHeadingId} className="text-lg font-bold mb-2">
          Terminal
        </h2>
        {!connectTerminal && <p>No terminal provider configured.</p>}
        {terminalState === 'error' && (
          <p role="alert">Terminal connection failed.</p>
        )}
        <button
          type="button"
          disabled={!connectTerminal}
          onClick={sessionRef.current ? disconnect : connect}
        >
          {sessionRef.current ? 'Disconnect' : 'Connect'}
        </button>
        <pre
          aria-label="terminal-output"
          className="h-48 overflow-auto bg-black text-green-300 p-2 rounded"
        >
          {output}
        </pre>
        <form onSubmit={send}>
          <label>
            Command
            <input
              className="w-full border p-1 mt-2 rounded"
              value={command}
              disabled={terminalState !== 'connected'}
              onChange={(event) => setCommand(event.target.value)}
            />
          </label>
          <button type="submit" disabled={terminalState !== 'connected'}>
            Send
          </button>
        </form>
      </section>
    </div>
  );
};

export default DeveloperSettings;
