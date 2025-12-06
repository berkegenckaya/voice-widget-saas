'use client';

import { useEffect, useState } from 'react';
import { useRouter } from 'next/navigation';
import { Button } from '@/components/ui/button';
import { Copy, Check, ExternalLink } from 'lucide-react';

export default function DashboardPage() {
  const [apiKey, setApiKey] = useState<string | null>(null);
  const [email, setEmail] = useState<string | null>(null);
  const [copiedKey, setCopiedKey] = useState(false);
  const [copiedCode, setCopiedCode] = useState(false);
  const router = useRouter();

  useEffect(() => {
    const key = localStorage.getItem('voice_widget_apikey');
    const mail = localStorage.getItem('voice_widget_email');
    
    if (!key) {
      router.push('/dashboard/signup');
      return;
    }
    
    setApiKey(key);
    setEmail(mail);
  }, [router]);

  if (!apiKey) return null;

  const embedCode = `<script src="${window.location.origin}/embed.js?key=${apiKey}"></script>`;

  const copyToClipboard = (text: string, setCopied: (v: boolean) => void) => {
    navigator.clipboard.writeText(text);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  return (
    <div className="min-h-screen bg-muted/30 p-8">
      <div className="max-w-4xl mx-auto">
        <header className="mb-12 flex items-center justify-between">
          <div>
            <h1 className="text-3xl font-bold">Dashboard</h1>
            <p className="text-muted-foreground mt-1">Welcome back, {email}</p>
          </div>
          <Button variant="outline" onClick={() => {
            localStorage.clear();
            router.push('/dashboard/signup');
          }}>
            Sign Out
          </Button>
        </header>

        <div className="grid gap-8">
          {/* API Key Section */}
          <div className="bg-background border border-border rounded-xl p-6 shadow-sm">
            <h2 className="text-xl font-semibold mb-4">Your API Key</h2>
            <div className="flex gap-4">
              <code className="flex-1 bg-muted p-4 rounded-lg font-mono text-sm break-all">
                {apiKey}
              </code>
              <Button 
                variant="outline" 
                className="h-auto"
                onClick={() => copyToClipboard(apiKey, setCopiedKey)}
              >
                {copiedKey ? <Check className="w-4 h-4" /> : <Copy className="w-4 h-4" />}
              </Button>
            </div>
          </div>

          {/* Embed Code Section */}
          <div className="bg-background border border-border rounded-xl p-6 shadow-sm">
            <h2 className="text-xl font-semibold mb-4">Embed Code</h2>
            <p className="text-sm text-muted-foreground mb-4">
              Copy and paste this code into your website's <code>&lt;body&gt;</code> tag.
            </p>
            <div className="relative">
              <pre className="bg-slate-950 text-slate-50 p-6 rounded-lg overflow-x-auto">
                <code>{embedCode}</code>
              </pre>
              <Button 
                size="sm"
                variant="secondary"
                className="absolute top-4 right-4"
                onClick={() => copyToClipboard(embedCode, setCopiedCode)}
              >
                {copiedCode ? (
                  <span className="flex items-center gap-2"><Check className="w-3 h-3" /> Copied</span>
                ) : (
                  <span className="flex items-center gap-2"><Copy className="w-3 h-3" /> Copy Code</span>
                )}
              </Button>
            </div>
          </div>

          {/* Preview Section */}
          <div className="bg-background border border-border rounded-xl p-6 shadow-sm">
            <h2 className="text-xl font-semibold mb-4">Test Your Widget</h2>
            <p className="text-muted-foreground mb-6">
              See how your widget looks and behaves on a demo page.
            </p>
            <Button 
              className="gap-2" 
              onClick={() => window.open(`/test.html?key=${apiKey}`, '_blank')}
            >
              <ExternalLink className="w-4 h-4" />
              Open Test Page
            </Button>
          </div>
        </div>
      </div>
    </div>
  );
}
