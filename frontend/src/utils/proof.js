import { useEffect, useState } from 'react';
import client from '../api/client';

/**
 * Fetch a payment proof through the authenticated API and expose it as a
 * blob URL.
 *
 * Proof of payment is no longer served from a public storage URL, so the
 * browser cannot load it with a plain <img src> or <a href> (those requests
 * carry no Authorization header). Every consumer must go through this hook so
 * the Bearer token is attached and the object URL is revoked on unmount.
 */
export function useProofBlobUrl(paymentId, enabled) {
  const [url, setUrl] = useState(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState(false);

  useEffect(() => {
    if (!paymentId || !enabled) {
      setUrl(null);
      setLoading(false);
      setError(false);
      return undefined;
    }

    let cancelled = false;
    let objectUrl = null;

    setLoading(true);
    setError(false);

    client
      .get(`/api/payments/${paymentId}/proof`, { responseType: 'blob' })
      .then((response) => {
        if (cancelled) return;
        objectUrl = URL.createObjectURL(response.data);
        setUrl(objectUrl);
      })
      .catch(() => {
        if (!cancelled) setError(true);
      })
      .finally(() => {
        if (!cancelled) setLoading(false);
      });

    return () => {
      cancelled = true;
      if (objectUrl) URL.revokeObjectURL(objectUrl);
    };
  }, [paymentId, enabled]);

  return { url, loading, error };
}

/**
 * Open a proof in a new tab.
 *
 * The tab is opened synchronously inside the click handler and only then
 * populated with the blob, because browsers block window.open() that happens
 * after an await. If the fetch fails the blank tab is closed again.
 */
export async function openProofInNewTab(paymentId) {
  const win = window.open('', '_blank', 'noopener,noreferrer');

  try {
    const response = await client.get(`/api/payments/${paymentId}/proof`, {
      responseType: 'blob',
    });
    const url = URL.createObjectURL(response.data);

    if (win) {
      win.location.href = url;
    } else {
      // Popup blocked: fall back to a download link click.
      const link = document.createElement('a');
      link.href = url;
      link.target = '_blank';
      link.rel = 'noreferrer';
      link.click();
    }

    // Revoke after the new tab has had time to load the blob.
    window.setTimeout(() => URL.revokeObjectURL(url), 60_000);
    return win;
  } catch (error) {
    if (win) win.close();
    throw error;
  }
}
