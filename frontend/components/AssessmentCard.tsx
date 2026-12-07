'use client';

import React from 'react';
import dynamic from 'next/dynamic';
import { RefreshCw } from 'lucide-react';
import { describeError } from '@/lib/api';
import { useElapsed } from '@/lib/hooks';
import type { QueryResponse } from '@/lib/types';
import { Notice, Skeleton, StatusPill } from './ui';

// Markdown rendering is only needed once an answer arrives; keep it out of the first load.
const AssessmentBody = dynamic(() => import('./AssessmentBody'), {
  loading: () => <Skeleton className="h-40" />,
});

function EngineLabel({ result }: { result: QueryResponse }) {
  const n = result.sources?.length ?? 0;
  if (result.engine === 'gemini') {
    return <StatusPill tone="info" icon={false}>AI-written · based on {n} guideline {n === 1 ? 'rule' : 'rules'}</StatusPill>;
  }
  return <StatusPill tone="wait">Rule-based answer · AI unavailable</StatusPill>;
}

interface AssessmentCardProps {
  title?: string;
  loading: boolean;
  error: unknown;
  result: QueryResponse | null;
  onRetry: () => void;
  loadingText?: string;
}

export function AssessmentCard({ title = 'Assessment', loading, error, result, onRetry, loadingText }: AssessmentCardProps) {
  const elapsed = useElapsed(loading);
  return (
    <section aria-labelledby="assessment-title" aria-busy={loading} className="card overflow-hidden">
      <div className="flex flex-wrap items-center justify-between gap-2 px-4 pt-4">
        <h2 id="assessment-title" className="text-lg font-bold text-ink">{title}</h2>
        {result && !loading && <EngineLabel result={result} />}
      </div>
      <div className="p-4" aria-live="polite">
        {loading && (
          <div>
            <div className="h-1 rounded-full bg-sunken overflow-hidden" aria-hidden>
              <div className="h-full w-2/5 bg-blood-fill rounded-full working-bar" />
            </div>
            <p className="mt-3 text-sm text-ink-2">
              {loadingText ?? 'Checking donation guidelines, nearby banks and donors.'}{' '}
              <span className="text-ink-3 tabular-nums">{elapsed}s · usually 10–30 s</span>
            </p>
            {elapsed >= 20 && (
              <p className="mt-2 text-sm text-ink-3">Still working. If the AI doesn&apos;t answer soon, you&apos;ll get a rule-based answer instead.</p>
            )}
          </div>
        )}
        {!loading && error != null && (
          <Notice
            tone="error"
            title="We couldn't prepare the assessment"
            action={<button type="button" onClick={onRetry} className="btn-secondary"><RefreshCw className="h-4 w-4" aria-hidden />Try again</button>}
          >
            {describeError(error)}
          </Notice>
        )}
        {!loading && !error && result && <AssessmentBody result={result} />}
      </div>
    </section>
  );
}
