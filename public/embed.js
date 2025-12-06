(function() {
  // Get the current script element
  const script = document.currentScript;
  
  // Extract API key from script src
  const scriptSrc = script.src;
  const urlParams = new URLSearchParams(scriptSrc.split('?')[1] || '');
  const apiKey = urlParams.get('key');
  
  if (!apiKey) {
    console.error('[Voice Widget] API key is required. Usage: <script src="https://yourapp.com/embed.js?key=YOUR_API_KEY"></script>');
    return;
  }
  
  // Get the base URL from script src
  const scriptUrl = new URL(scriptSrc);
  const baseUrl = `${scriptUrl.protocol}//${scriptUrl.host}`;
  
  console.log('[Voice Widget] Loading widget from:', baseUrl);
  
  // Create iframe
  const iframe = document.createElement('iframe');
  iframe.src = `${baseUrl}/widget?key=${apiKey}`;
  iframe.style.cssText = `
    position: fixed;
    bottom: 0;
    right: 0;
    width: 100px;
    height: 100px;
    border: none;
    pointer-events: auto;
    z-index: 999999;
  `;
  iframe.setAttribute('allow', 'microphone');
  iframe.setAttribute('title', 'Voice Assistant Widget');
  
  // Listen for messages from iframe to resize
  window.addEventListener('message', function(event) {
    if (event.origin !== baseUrl) return;
    
    if (event.data.type === 'widget-resize') {
      if (event.data.isOpen) {
        // Popup açık - tam ekran
        iframe.style.width = '100%';
        iframe.style.height = '100%';
      } else {
        // Popup kapalı - küçük
        iframe.style.width = '100px';
        iframe.style.height = '100px';
      }
    }
  });
  
  console.log('[Voice Widget] Iframe created with src:', iframe.src);
  
  // Append to body when DOM is ready
  if (document.body) {
    document.body.appendChild(iframe);
    console.log('[Voice Widget] Widget loaded successfully');
  } else {
    document.addEventListener('DOMContentLoaded', function() {
      document.body.appendChild(iframe);
      console.log('[Voice Widget] Widget loaded successfully');
    });
  }
})();
