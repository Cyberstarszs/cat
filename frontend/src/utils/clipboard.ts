/**
 * Robust cross-browser clipboard utility
 * Works in Secure Contexts (HTTPS/localhost) and HTTP LAN environments
 */
export async function copyToClipboard(text: string): Promise<boolean> {
  if (!text) return false;

  // Modern asynchronous Clipboard API (supported in Secure Contexts)
  if (typeof navigator !== 'undefined' && navigator.clipboard && typeof navigator.clipboard.writeText === 'function') {
    try {
      await navigator.clipboard.writeText(text);
      return true;
    } catch {
      // Continue to fallback below
    }
  }

  // Fallback for non-secure contexts (e.g. HTTP on local network IP 192.168.x.x)
  try {
    const textArea = document.createElement('textarea');
    textArea.value = text;
    // Ensure element is off-screen and invisible to layout
    textArea.style.position = 'fixed';
    textArea.style.top = '0';
    textArea.style.left = '-999999px';
    textArea.style.opacity = '0';
    textArea.style.pointerEvents = 'none';
    textArea.setAttribute('readonly', '');
    document.body.appendChild(textArea);
    
    // Select text
    textArea.focus({ preventScroll: true });
    textArea.select();
    textArea.setSelectionRange(0, text.length);

    const successful = document.execCommand('copy');
    document.body.removeChild(textArea);
    return successful;
  } catch (err) {
    console.warn('[Clipboard] Gagal menyalin ke papan klip:', err);
    return false;
  }
}
