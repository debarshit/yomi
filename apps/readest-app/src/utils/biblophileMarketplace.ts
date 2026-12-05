import { getAccessToken } from '@/utils/access';
import { isWebAppPlatform } from '@/services/environment';

export const getBibloMarketplaceApiBase = () => {
  if (isWebAppPlatform()) {
    const basePath = process.env['NEXT_PUBLIC_BASE_PATH'] || '';
    const envBase = process.env['NEXT_PUBLIC_BIBLO_API_URL'];
    if (envBase) return `${envBase}/marketplace`;
    return `${basePath}/api/marketplace`;
  }
  const base =
    process.env['NEXT_PUBLIC_BIBLO_API_URL'] ||
    (process.env.NODE_ENV === 'development'
      ? 'http://localhost:3000/api/v0'
      : 'https://api.biblophile.com/api/v0');
  return `${base}/marketplace`;
};

export interface OwnedMarketplaceEbook {
  purchaseId: number;
  ebookId: number;
  slug: string;
  bookId: number;
  workId: number;
  title: string;
  authorName: string;
  language: string;
  fileSizeBytes: number;
  coverUrl: string;
  purchasedAt: string;
}

export function getMarketplaceReadUrl(ebookId: number, token: string): string {
  const baseUrl = getBibloMarketplaceApiBase();
  return `${baseUrl}/library/${ebookId}/download?token=${encodeURIComponent(token)}`;
}

export async function fetchOwnedMarketplaceEbooks(): Promise<OwnedMarketplaceEbook[]> {
  const token = await getAccessToken();
  if (!token) return [];

  try {
    const baseUrl = getBibloMarketplaceApiBase();
    const res = await fetch(`${baseUrl}/library`, {
      headers: { Authorization: `Bearer ${token}` },
    });
    if (!res.ok) return [];
    const json = await res.json();
    return Array.isArray(json?.data) ? json.data : [];
  } catch (err) {
    console.error('[Marketplace] Error fetching owned ebooks:', err);
    return [];
  }
}

export async function downloadMarketplaceEbookFile(
  ebookId: number,
  filenameHint?: string,
): Promise<File> {
  const token = await getAccessToken();
  if (!token) {
    throw new Error('Please sign in with your Biblophile account to open purchased ebooks.');
  }

  const baseUrl = getBibloMarketplaceApiBase();
  const res = await fetch(`${baseUrl}/library/${ebookId}/download`, {
    headers: { Authorization: `Bearer ${token}` },
  });

  if (!res.ok) {
    const errText = await res.text().catch(() => '');
    throw new Error(errText || `Failed to download ebook (${res.status})`);
  }

  const blob = await res.blob();
  const safeName = filenameHint
    ? `${filenameHint.replace(/[^a-zA-Z0-9._-]/g, '_')}.epub`
    : `biblophile-ebook-${ebookId}.epub`;

  return new File([blob], safeName, { type: 'application/epub+zip' });
}
