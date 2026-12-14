import { useEffect, useState } from 'react';
import { ExternalLink, FileImage } from 'lucide-react';
import { API_BASE_URL } from '../../services/apiClient';

/**
 * Loads private complaint attachments through the authenticated download endpoint
 * using credentials rather than exposing public static file URLs.
 */
export function AuthenticatedAttachment({ complaintId, attachment }) {
  const [blobUrl, setBlobUrl] = useState(null);
  const [error, setError] = useState(false);

  useEffect(() => {
    let active = true;
    let objectUrl = null;
    const url = `${API_BASE_URL}/complaints/${complaintId}/attachments/${attachment._id}`;

    fetch(url, { credentials: 'include' })
      .then((res) => {
        if (!res.ok) throw new Error('Unable to load attachment');
        return res.blob();
      })
      .then((blob) => {
        if (!active) return;
        objectUrl = URL.createObjectURL(blob);
        setBlobUrl(objectUrl);
      })
      .catch(() => {
        if (active) setError(true);
      });

    return () => {
      active = false;
      if (objectUrl) URL.revokeObjectURL(objectUrl);
    };
  }, [complaintId, attachment._id]);

  return (
    <div className="overflow-hidden rounded-lg border border-slate-200 bg-slate-50">
      <div className="flex h-36 items-center justify-center bg-slate-100">
        {blobUrl ? (
          <img
            src={blobUrl}
            alt={attachment.originalName}
            className="h-full w-full object-cover"
          />
        ) : (
          <div className="flex flex-col items-center gap-1 text-xs text-slate-500">
            <FileImage className="h-6 w-6" aria-hidden="true" />
            <span>{error ? 'Preview unavailable' : 'Loading preview...'}</span>
          </div>
        )}
      </div>
      <div className="flex items-center justify-between gap-2 px-3 py-2 text-xs">
        <span className="truncate font-medium text-slate-700">
          {attachment.originalName}
        </span>
        {blobUrl && (
          <a
            href={blobUrl}
            target="_blank"
            rel="noreferrer"
            className="inline-flex shrink-0 items-center gap-1 font-medium text-blue-700 hover:underline"
          >
            Open <ExternalLink className="h-3 w-3" aria-hidden="true" />
          </a>
        )}
      </div>
    </div>
  );
}
