// js/unsplash.js — Unsplash API Integration with localStorage caching

const UNSPLASH_ACCESS_KEY = import.meta.env.VITE_UNSPLASH_KEY;

/**
 * Fetches a relevant image from Unsplash for a given search query.
 * Caches the result in localStorage so the image is STATIC across refreshes.
 *
 * @param {string} query - Search term (e.g. "indian farmer harvesting")
 * @param {string} fallbackUrl - Default image URL if API fails
 * @returns {Promise<string>} - Resolved image URL
 */
export async function fetchImageForKeyword(query, fallbackUrl) {
  const cacheKey = `ks_img_${query.replace(/\s+/g, '_').substring(0, 60)}`;

  // 1. Return cached URL instantly (keeps images static on refresh)
  const cached = localStorage.getItem(cacheKey);
  if (cached) return cached;

  // 2. Fetch from Unsplash API
  try {
    const res = await fetch(
      `https://api.unsplash.com/search/photos?query=${encodeURIComponent(query)}&per_page=1&orientation=landscape`,
      { headers: { Authorization: `Client-ID ${UNSPLASH_ACCESS_KEY}` } }
    );

    if (res.ok) {
      const data = await res.json();
      if (data.results && data.results.length > 0) {
        const imgUrl = data.results[0].urls.regular;
        localStorage.setItem(cacheKey, imgUrl);
        return imgUrl;
      }
    } else {
      console.warn(`Unsplash API returned ${res.status}. Using fallback.`);
    }
  } catch (err) {
    console.error('Unsplash fetch error:', err);
  }

  // 3. Fallback — cache it too so we don't retry on every render
  localStorage.setItem(cacheKey, fallbackUrl);
  return fallbackUrl;
}

/**
 * Pre-fetches and caches images for an array of items.
 * Each item needs a `searchQuery` and `fallbackImage` property.
 * Returns the items with an added `resolvedImage` property.
 */
export async function resolveImages(items) {
  const promises = items.map(async (item) => {
    const url = await fetchImageForKeyword(item.searchQuery, item.fallbackImage);
    return { ...item, resolvedImage: url };
  });
  return Promise.all(promises);
}
