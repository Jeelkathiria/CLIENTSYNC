/**
 * ClientSync SHA-256 Hash Calculator
 * Uses the native Web Crypto API in the browser
 */
export async function calculateSHA256(content) {
  if (!content || typeof content !== 'string') return '';
  try {
    const encoder = new TextEncoder();
    const data = encoder.encode(content);
    const hashBuffer = await crypto.subtle.digest('SHA-256', data);
    const hashArray = Array.from(new Uint8Array(hashBuffer));
    return hashArray.map(b => b.toString(16).padStart(2, '0')).join('');
  } catch (err) {
    console.error('Failed to calculate SHA-256 hash:', err);
    // Fallback simple DJB2/FNV-like hash string if crypto.subtle is unavailable
    let hash = 0;
    for (let i = 0; i < content.length; i++) {
      hash = ((hash << 5) - hash) + content.charCodeAt(i);
      hash |= 0;
    }
    return `fb_${Math.abs(hash).toString(16)}`;
  }
}
