async function fetchWithRetry(
  url,
  retries = 3,
  delay = 5000
) {
  for (let i = 0; i < retries; i++) {
    try {
      const res = await fetch(url);

      if (!res.ok) {
        throw new Error(`HTTP ${res.status}`);
      }

      const text = await res.text();
      if (!text) throw new Error("Empty response body");

      try {
        return JSON.parse(text);
      } catch (err) {
        throw new Error(`Invalid JSON: ${text.slice(0, 100)}...`);
      }
    } catch (err) {
      if (i === retries - 1) throw err;
      await new Promise((r) => setTimeout(r, delay * (i + 1)));
    }
  }
}

module.exports = { fetchWithRetry }
