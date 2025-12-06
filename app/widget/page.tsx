'use client';

import { useSearchParams } from 'next/navigation';
import VoicePopup from '@/components/VoicePopup';
import { Phone } from 'lucide-react';
import { useState, useEffect } from 'react';

export default function WidgetPage() {
  const params = useSearchParams();
  const apiKey = params.get('key');
  const [isOpen, setIsOpen] = useState(false);

  // Notify parent window when popup state changes
  useEffect(() => {
    window.parent.postMessage({ 
      type: 'widget-resize', 
      isOpen 
    }, '*');
  }, [isOpen]);

  return (
    <div style={{ 
      width: '100vw', 
      height: '100vh',
      background: 'transparent',
      pointerEvents: 'none'
    }}>
      <div style={{ pointerEvents: 'auto' }}>
        <VoicePopup isOpen={isOpen} onClose={() => setIsOpen(false)} />
        
        {!isOpen && (
          <button
            onClick={() => setIsOpen(true)}
            className="fixed bottom-6 right-6 w-14 h-14 bg-primary/50 hover:bg-primary/70 border border-border rounded-full shadow-lg hover:shadow-xl transition-all duration-300 flex items-center justify-center group z-30"
            aria-label="Open voice assistant"
          >
            <Phone className="h-6 w-6 text-foreground group-hover:scale-110 transition-transform" />
          </button>
        )}
      </div>
    </div>
  );
}