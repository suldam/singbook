import { jsonResponse, type PagesContext } from '../../shared/cfSession';
import { searchKoreanAndJapaneseMusic } from '../../shared/musicSearchProxy';

export const onRequestGet = async ({ request }: PagesContext): Promise<Response> => {
  const url = new URL(request.url);
  const query = (url.searchParams.get('q') ?? '').trim();
  const limitRaw = Number(url.searchParams.get('limit') ?? '8');
  const limit = Number.isFinite(limitRaw) ? Math.min(12, Math.max(1, Math.floor(limitRaw))) : 8;

  if (!query) {
    return jsonResponse({ results: [] });
  }

  try {
    const results = await searchKoreanAndJapaneseMusic(query, limit);
    return jsonResponse({ results });
  } catch {
    return jsonResponse({ results: [] }, { status: 502 });
  }
};
