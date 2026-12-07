import Link from 'next/link';

export default function NotFound() {
  return (
    <div className="max-w-xl py-10">
      <h1 className="text-xl font-bold">This page doesn&apos;t exist</h1>
      <p className="mt-2 text-ink-2">If you&apos;re looking for blood, start here.</p>
      <Link href="/" className="btn-primary mt-6">Find blood now</Link>
    </div>
  );
}
