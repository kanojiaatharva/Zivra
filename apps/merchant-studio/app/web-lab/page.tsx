import { Suspense } from 'react';
import { WebLabClient } from './_components/WebLabClient';

export default function WebLabPage() {
  return (
    <Suspense fallback={<div className="p-6 font-bold">Loading Testing…</div>}>
      <WebLabClient />
    </Suspense>
  );
}

