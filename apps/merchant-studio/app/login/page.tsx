'use client';

import React, { useState } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { ArrowLeft } from 'lucide-react';
import { Button, Card, CardBody, CardHeader, Input, Page } from '../components/ui';
import { switchToTestSession } from '../lib/authSession';

export default function LoginPage() {
  const router = useRouter();
  const [displayName, setDisplayName] = useState('Test Merchant');

  const continueToApp = () => {
    switchToTestSession();
    router.push('/');
  };

  return (
    <Page>
      <div className="max-w-md mx-auto space-y-4 md:space-y-5">
        {/* Header */}
        <div className="flex items-end justify-between gap-4">
          <div className="space-y-1">
            <h1 className="text-3xl font-black text-black">Login</h1>
            <p className="text-gray-700 font-medium text-sm">
              Continue as a test merchant to explore the studio.
            </p>
          </div>
          <Link href="/">
            <Button variant="secondary">
              <ArrowLeft size={16} /> Back
            </Button>
          </Link>
        </div>

        <Card>
          <CardHeader title="Test Account" subtitle="Uses sponsored payments - no wallet needed." />
          <CardBody className="space-y-4">
            <div>
              <label className="text-xs font-black tracking-widest uppercase text-black/60">Display name</label>
              <Input 
                value={displayName} 
                onChange={(e) => setDisplayName(e.target.value)} 
                className="mt-2" 
                placeholder="e.g. Zara Official" 
              />
            </div>

            <Button onClick={continueToApp} className="w-full">
              Continue to Merchant Studio
            </Button>

            <div className="text-xs text-gray-500 font-medium pt-2 border-t border-gray-200">
              Test accounts use sponsored payments powered by Circle. No real funds are used.
            </div>
          </CardBody>
        </Card>
      </div>
    </Page>
  );
}
