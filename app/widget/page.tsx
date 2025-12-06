'use client';

import { useSearchParams } from 'next/navigation';
import VoicePopup from '@/components/VoicePopup';
import { Phone } from 'lucide-react';
import { useState, useEffect } from 'react';

export default function WidgetPage() {
  const params = useSearchParams();
  const apiKey = params.get('key');
  const [isOpen, setIsOpen] = useState(false);
  const [primaryColor, setPrimaryColor] = useState('#000000');

  // Parent window'a boyut bilgisini gönder
  useEffect(() => {
    window.parent.postMessage(
      { type: 'widget-resize', isOpen },
      '*'
    );
  }, [isOpen]);

  // iframe içindeki html/body arka planını transparan yap
  useEffect(() => {
    document.documentElement.style.setProperty(
      'background',
      'transparent',
      'important'
    );
    document.body.style.setProperty(
      'background',
      'transparent',
      'important'
    );
    document.body.style.margin = '0';
    document.body.classList.remove('bg-background');

    return () => {
      document.documentElement.style.removeProperty('background');
      document.body.style.removeProperty('background');
      document.body.style.margin = '';
      document.body.classList.add('bg-background');
    };
  }, []);

  useEffect(() => {
    if (!apiKey) return;

    async function fetchConfig() {
      try {
        const res = await fetch(`/api/validate?key=${apiKey}`);
        const data = await res.json();
        if (data.valid && data.primaryColor) {
          setPrimaryColor(data.primaryColor);
        }
      } catch (e) {
        console.error("Config fetch error", e);
      }
    }

    fetchConfig();
  }, [apiKey]);

  return (
    <>
      <style jsx global>{`
        html,
        body {
          background: transparent !important;
          background-color: transparent !important;
        }
      `}</style>

      {/* Container covering the iframe area */}
      <div
        style={{
          width: '100vw',
          height: '100vh',
          background: 'transparent',
          pointerEvents: 'none',
          position: 'relative',
        }}
      >
        {/* Interactive area */}
        <div style={{ pointerEvents: 'auto' }}>
          <VoicePopup
            isOpen={isOpen}
            onClose={() => setIsOpen(false)}
            apiKey={apiKey}
          />

         {!isOpen && (
  <div className="w-full h-full flex items-center justify-center">
    <button
      onClick={() => setIsOpen(true)}
      className="w-14 h-14 border border-black rounded-full shadow-lg hover:shadow-xl transition-all duration-300 flex items-center justify-center group"
      style={{ backgroundColor: primaryColor }}
      aria-label="Open voice assistant"
    >
      <Phone className="h-6 w-6 text-white group-hover:scale-110 transition-transform" />
    </button>
  </div>
)}
        </div>
      </div>
    </>
  );
}
