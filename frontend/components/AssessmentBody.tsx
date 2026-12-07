'use client';

import React from 'react';
import ReactMarkdown from 'react-markdown';
import { BookOpen, ChevronDown } from 'lucide-react';
import { STEP_LABELS } from '@/lib/format';
import type { QueryResponse } from '@/lib/types';

const markdownComponents = {
  a: ({ href, children }: { href?: string; children?: React.ReactNode }) => (
    <a href={href} target="_blank" rel="noopener noreferrer">{children}</a>
  ),
};

export default function AssessmentBody({ result }: { result: QueryResponse }) {
  const sources = result.sources ?? [];
  return (
    <>
      <div className="answer">
        <ReactMarkdown components={markdownComponents} disallowedElements={['img']} unwrapDisallowed>
          {result.recommendation}
        </ReactMarkdown>
      </div>

      <p className="mt-4 text-sm text-ink-3 border-t border-line pt-3">
        Decision support, not a diagnosis. The blood bank&apos;s doctor makes the final decision at screening.
      </p>

      {sources.length > 0 && (
        <details className="group mt-3 rounded-control border border-line">
          <summary className="flex items-center gap-2 cursor-pointer list-none px-3 min-h-[44px] font-bold text-sm text-ink">
            <BookOpen className="h-4 w-4 text-info" aria-hidden />
            Guidelines this is based on ({sources.length})
            <ChevronDown className="ml-auto h-4 w-4 text-ink-3 transition-transform group-open:rotate-180" aria-hidden />
          </summary>
          <ol className="px-3 pb-3 space-y-3">
            {sources.map((s, i) => (
              <li key={s.rule_id || i} className="rounded-control bg-sunken p-3">
                <p className="text-xs font-bold text-info">{s.source}</p>
                {s.category && <p className="text-xs text-ink-3">{s.category}</p>}
                <p className="text-sm text-ink mt-1">{s.text}</p>
                {typeof s.relevance === 'number' && (
                  <p className="text-xs text-ink-3 mt-1 font-mono">match score {s.relevance.toFixed(2)}</p>
                )}
              </li>
            ))}
          </ol>
        </details>
      )}

      {result.reasoning_trail?.length > 0 && (
        <details className="group mt-2 rounded-control border border-line">
          <summary className="flex items-center gap-2 cursor-pointer list-none px-3 min-h-[44px] font-bold text-sm text-ink">
            How we worked this out ({result.reasoning_trail.length} steps)
            <ChevronDown className="ml-auto h-4 w-4 text-ink-3 transition-transform group-open:rotate-180" aria-hidden />
          </summary>
          <ol className="px-3 pb-3 space-y-3">
            {result.reasoning_trail.map((step, i) => (
              <li key={i} className="flex gap-3">
                <span className="flex-none h-6 w-6 rounded-full bg-sunken text-xs font-bold text-ink-2 flex items-center justify-center">{i + 1}</span>
                <div className="min-w-0">
                  <p className="text-sm font-bold text-ink">{STEP_LABELS[step.step] ?? step.step}</p>
                  <ul className="mt-0.5 space-y-0.5">
                    {step.reasoning.map((line, j) => (
                      <li key={j} className="text-xs text-ink-2 break-words">{line.trim()}</li>
                    ))}
                  </ul>
                </div>
              </li>
            ))}
          </ol>
        </details>
      )}
    </>
  );
}
