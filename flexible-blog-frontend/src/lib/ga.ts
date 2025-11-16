export const GA_ID = process.env.NEXT_PUBLIC_GA_MEASUREMENT_ID || '';

// Returns the inline JS snippet content to initialize GA. Use with a <script> tag.
export function gaInitSnippet(): string {
  if (!GA_ID) return '';
  return `
    window.dataLayer = window.dataLayer || [];
    function gtag(){dataLayer.push(arguments);} 
    gtag('js', new Date());
    gtag('config', '${GA_ID}');
  `;
}
