import { useState } from 'react';

import type { ChatTurn, SupportedLocale } from '../shared/types';
import { t } from '../shared/i18n';

interface ChatPanelProps {
  locale: SupportedLocale;
  turns: ChatTurn[];
  isLoading: boolean;
  statusText: string;
  onSend: (message: string) => Promise<void>;
}

const EXAMPLES = {
  'sv-SE': [
    'Skapa en 2-veckors plan för hotellrenovering i Stockholm.',
    'Bryt ner aktivitet "MEP-samordning" till timnivå.',
    'Flytta aktivitet "MEP-samordning" till 2026-03-18 08:00 i America/New_York.',
  ],
  'en-US': [
    'Create a 2-week plan for a hotel refurbishment in London.',
    'Break down activity "MEP coordination" into hourly tasks.',
    'Move activity "MEP coordination" to 2026-03-18 08:00 in America/New_York.',
  ],
} as const;

export function ChatPanel({ locale, turns, isLoading, statusText, onSend }: ChatPanelProps) {
  const [message, setMessage] = useState('');

  async function handleSubmit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!message.trim()) {
      return;
    }

    const nextMessage = message;
    setMessage('');
    await onSend(nextMessage);
  }

  return (
    <section className="panel chat-panel">
      <div className="panel-heading">
        <p className="eyebrow">{t(locale, 'chatTitle')}</p>
        <h2>{statusText}</h2>
      </div>

      <div className="examples">
        <span>{t(locale, 'examples')}</span>
        <div className="example-list">
          {EXAMPLES[locale].map((example) => (
            <button key={example} type="button" onClick={() => setMessage(example)}>
              {example}
            </button>
          ))}
        </div>
      </div>

      <div className="chat-log">
        {turns.map((turn) => (
          <article key={turn.id} className={`chat-bubble ${turn.role}`}>
            <header>
              <strong>{turn.role === 'user' ? 'You' : 'TP Next'}</strong>
              {turn.mode ? <span>{t(locale, 'generatedWith')}: {turn.mode}</span> : null}
            </header>
            <p>{turn.message}</p>
          </article>
        ))}
      </div>

      <form className="chat-form" onSubmit={handleSubmit}>
        <textarea
          placeholder={t(locale, 'chatPlaceholder')}
          value={message}
          onChange={(event) => setMessage(event.target.value)}
          rows={4}
        />
        <button disabled={isLoading} type="submit">
          {isLoading ? t(locale, 'loading') : t(locale, 'send')}
        </button>
      </form>
    </section>
  );
}

