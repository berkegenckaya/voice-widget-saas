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
  
  // Create iframe
  const iframe = document.createElement('iframe');
  iframe.src = `${baseUrl}/widget?key=${apiKey}`;
  
  // Set styles
  iframe.style.position = 'fixed';
  iframe.style.bottom = '0';
  iframe.style.right = '0';
  iframe.style.width = '100px';
  iframe.style.height = '100px';
  iframe.style.border = 'none';
  iframe.style.zIndex = '999999';
  iframe.style.backgroundColor = 'transparent';
  
  // Transparency attributes
  iframe.setAttribute('allowTransparency', 'true');
  iframe.setAttribute('allow', 'microphone');
  iframe.setAttribute('title', 'Voice Assistant Widget');
  
  function updateIframeSize(isOpen) {
    if (isOpen) {
      // Popup open
      if (window.innerWidth < 600) {
        // Mobile: 90% width, centered
        iframe.style.width = '90%';
        iframe.style.height = '80px';
        iframe.style.bottom = '20px';
        iframe.style.right = '5%';
        iframe.style.left = '5%';
        iframe.style.borderRadius = '20px';
      } else {
        // Desktop: Fixed 500px
        iframe.style.width = '500px';
        iframe.style.height = '80px';
        iframe.style.bottom = '20px';
        iframe.style.right = '20px';
        iframe.style.left = 'auto';
        iframe.style.borderRadius = '20px';
      }
      iframe.style.overflow = 'hidden';
      iframe.style.backgroundColor = 'transparent';
    } else {
      // Closed (FAB only)
      iframe.style.width = '56px';
      iframe.style.height = '56px';
      iframe.style.bottom = '20px';
      iframe.style.right = '20px';
      iframe.style.left = 'auto';
      iframe.style.borderRadius = '999px';
      iframe.style.overflow = 'hidden';
    }
  }

  // Listen for messages from iframe to resize
  window.addEventListener('message', function(event) {
    if (event.origin !== baseUrl) return;
    
    if (event.data.type === 'widget-resize') {
      iframe.dataset.isOpen = event.data.isOpen; // Store state
      updateIframeSize(event.data.isOpen);
    }
  });

  // Handle window resize
  window.addEventListener('resize', function() {
    const isOpen = iframe.dataset.isOpen === 'true';
    updateIframeSize(isOpen);
  });
  
  // Append to body
  if (document.body) {
    document.body.appendChild(iframe);
  } else {
    document.addEventListener('DOMContentLoaded', function() {
      document.body.appendChild(iframe);
    });
  }
})();
