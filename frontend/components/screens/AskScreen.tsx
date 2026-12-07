'use client';

import React, { useEffect, useRef, useState } from 'react';
import Link from 'next/link';
import { ArrowRight, MessageSquareText, Search } from 'lucide-react';
import { api } from '@/lib/api';
import type { QueryResponse } from '@/lib/types';
import { useApp } from '../AppProviders';
import { AssessmentCard } from '../AssessmentCard';
import { Notice, PageHeader } from '../ui';

const SITUATIONS = [
  { label: 'Taking antibiotics', text: 'Is taking antibiotics right now. ' },
  { label: 'Donated recently', text: 'Donated blood about a month ago. ' },
  { label: 'New tattoo or piercing', text: 'Got a tattoo 3 months ago. ' },
  { label: 'Pregnant or breastfeeding', text: 'Is breastfeeding a 6-month-old baby. ' },
  { label: 'Had malaria', text: 'Had malaria last year and was treated. ' },
  { label: 'Drank alcohol', text: 'Had alcohol last night. ' },
];

export function AskScreen() {
  const { prefs, online } = useApp();
  const [text, setText] = useState('');
  const [asked, setAsked] = useState<string | null>(null);
  const [result, setResult] = useState<QueryResponse | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<unknown>(null);
  const [inputError, setInputError] = useState<string | undefined>();
  const abort = useRef<AbortController | null>(null);
  const textarea = useRef<HTMLTextAreaElement>(null);
  const answerRef = useRef<HTMLDivElement>(null);

  useEffect(() => () => abort.current?.abort(), []);

  function run(question: string) {
    abort.current?.abort();
    const c = new AbortController();
    abort.current = c;
    setAsked(question);
    setLoading(true);
    setError(null);
    setResult(null);
    // Prefix makes the agent's parser classify this as an eligibility question.
    api.query({ query: `Can this person donate blood? ${question}`, location: prefs.city, blood_group: null, user_type: 'donor' }, c.signal)
      .then(r => { if (!c.signal.aborted) setResult(r); })
      .catch(e => { if (!c.signal.aborted) setError(e); })
      .finally(() => { if (!c.signal.aborted) setLoading(false); });
    requestAnimationFrame(() => answerRef.current?.scrollIntoView({ block: 'start', behavior: 'smooth' }));
  }

  function onSubmit(e: React.FormEvent) {
    e.preventDefault();
    const q = text.trim();
    if (q.length < 3) { setInputError('Describe the situation in a few words.'); textarea.current?.focus(); return; }
    setInputError(undefined);
    run(q);
  }

  function addSituation(s: string) {
    setText(t => (t && !t.endsWith(' ') ? `${t} ` : t) + s);
    setInputError(undefined);
    textarea.current?.focus();
  }

  return (
    <div className="max-w-3xl">
      <PageHeader
        title="Can they donate?"
        lead="Describe the would-be donor's situation. You'll get a direct answer based on Indian donation guidelines (NBTC, NACO) and WHO guidance, with the rules shown."
      />

      <form onSubmit={onSubmit} noValidate className="card p-4 md:p-6 space-y-4">
        <div>
          <p className="field-label" id="situations-label">Common situations</p>
          <div className="flex flex-wrap gap-2" role="group" aria-labelledby="situations-label">
            {SITUATIONS.map(s => (
              <button key={s.label} type="button" onClick={() => addSituation(s.text)} className="min-h-[44px] px-3 rounded-full border border-line-strong bg-surface text-sm font-bold text-ink hover:bg-sunken">
                + {s.label}
              </button>
            ))}
          </div>
        </div>
        <div>
          <label htmlFor="situation" className="field-label">Their situation</label>
          <textarea
            id="situation"
            ref={textarea}
            value={text}
            onChange={e => { setText(e.target.value); setInputError(undefined); }}
            rows={4}
            maxLength={1200}
            aria-invalid={!!inputError}
            aria-describedby={inputError ? 'situation-err' : 'situation-hint'}
            placeholder="E.g. My brother is 24, weighs 70 kg, finished antibiotics 2 days ago and last donated in June."
            className="field py-3 resize-y"
          />
          {inputError
            ? <p id="situation-err" className="mt-1 text-sm font-bold text-blood">{inputError}</p>
            : <p id="situation-hint" className="mt-1 text-xs text-ink-3">Age, weight, medicines, recent illness and last donation date all help. No names needed.</p>}
        </div>
        <button type="submit" className="btn-primary w-full sm:w-auto min-h-[52px] text-base" disabled={loading || !online}>
          <Search className="h-5 w-5" aria-hidden /> {loading ? 'Checking…' : 'Check eligibility'}
        </button>
      </form>

      <div ref={answerRef} className="mt-8 scroll-mt-20 space-y-4">
        {asked && (
          <div className="flex gap-3 items-start">
            <MessageSquareText className="h-5 w-5 text-ink-3 flex-none mt-0.5" aria-hidden />
            <p className="text-base text-ink-2"><span className="sr-only">Your question: </span>{asked}</p>
          </div>
        )}
        {asked && result?.parsed_request.request_type === 'request_blood' && (
          <Notice tone="info" title="Looking for blood rather than checking a donor?"
            action={<Link href="/" className="btn-secondary">Find blood now <ArrowRight className="h-4 w-4" aria-hidden /></Link>}>
            The Need blood page shows blood bank numbers and matching donors straight away.
          </Notice>
        )}
        {asked && (
          <AssessmentCard
            title="Answer"
            loading={loading}
            error={error}
            result={result}
            onRetry={() => run(asked)}
            loadingText="Checking donation guidelines."
          />
        )}
        {result && !loading && (
          <p className="text-sm text-ink-2">
            Ready to donate? <Link href="/nearby" className="font-bold text-info underline underline-offset-2">Find a blood bank nearby</Link> or{' '}
            <Link href="/donor" className="font-bold text-info underline underline-offset-2">set your donor availability</Link>.
          </p>
        )}
      </div>
    </div>
  );
}
