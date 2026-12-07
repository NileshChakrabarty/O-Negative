'use client';

export default function Error({ reset }: { error: Error; reset: () => void }) {
  return (
    <div role="alert" className="max-w-xl py-10">
      <h1 className="text-xl font-bold">Something went wrong on this screen</h1>
      <p className="mt-2 text-ink-2">
        Try again. If someone&apos;s life is at risk, call <a className="font-bold underline" href="tel:112">112</a> or an ambulance on{' '}
        <a className="font-bold underline" href="tel:108">108</a>.
      </p>
      <button type="button" onClick={reset} className="btn-primary mt-6">Try again</button>
    </div>
  );
}
