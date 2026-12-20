export async function downloadArtifactFile(
  url: string,
  fileName: string
): Promise<{ ok: true } | { ok: false; error: string }> {
  try {
    const res = await fetch(url, {
      method: 'GET',
      credentials: 'same-origin',
      cache: 'no-store',
    });

    const contentType = (res.headers.get('content-type') || '').toLowerCase();

    if (!res.ok) {
      if (contentType.includes('application/json')) {
        const data = await res.json().catch(() => null);
        return { ok: false, error: data?.error || `Download failed (${res.status}).` };
      }
      return { ok: false, error: `Download failed (${res.status}). Please rebuild and try again.` };
    }

    // Prevent saving an HTML error/redirect page as a broken .apk or .zip
    if (contentType.includes('text/html')) {
      return {
        ok: false,
        error: 'Server returned an HTML page instead of the build file. Please rebuild and try again.',
      };
    }

    const blob = await res.blob();
    if (blob.size === 0) {
      return { ok: false, error: 'Downloaded file was empty. Please rebuild.' };
    }

    const objectUrl = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = objectUrl;
    link.download = fileName;
    document.body.appendChild(link);
    link.click();
    link.remove();
    window.setTimeout(() => URL.revokeObjectURL(objectUrl), 10000);
    return { ok: true };
  } catch {
    return {
      ok: false,
      error: 'Network error while downloading. Please check your connection and try again.',
    };
  }
}
