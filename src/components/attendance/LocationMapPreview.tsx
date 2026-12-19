'use client';

import { MapPin, ExternalLink, Navigation, RefreshCw, AlertCircle } from 'lucide-react';
import { Button } from '@/components/ui/button';

export interface LocationMapPreviewProps {
  title?: string;
  latitude?: number | null;
  longitude?: number | null;
  address?: string | null;
  loading?: boolean;
  error?: string | null;
  height?: number;
  onRefresh?: () => void;
  compact?: boolean;
  badgeText?: string;
}

const hasValidCoords = (lat?: number | null, lng?: number | null): boolean =>
  typeof lat === 'number' &&
  typeof lng === 'number' &&
  Number.isFinite(lat) &&
  Number.isFinite(lng) &&
  (lat !== 0 || lng !== 0);

const buildOsmEmbedUrl = (lat: number, lng: number, delta = 0.004): string => {
  const minLng = lng - delta;
  const minLat = lat - delta;
  const maxLng = lng + delta;
  const maxLat = lat + delta;
  return `https://www.openstreetmap.org/export/embed.html?bbox=${minLng}%2C${minLat}%2C${maxLng}%2C${maxLat}&layer=mapnik&marker=${lat}%2C${lng}`;
};

export default function LocationMapPreview({
  title = 'Live GPS Location',
  latitude,
  longitude,
  address,
  loading = false,
  error = null,
  height = 200,
  onRefresh,
  compact = false,
  badgeText,
}: LocationMapPreviewProps) {
  const valid = hasValidCoords(latitude, longitude);
  const latNum = valid ? Number(latitude) : null;
  const lngNum = valid ? Number(longitude) : null;
  const googleMapsUrl =
    valid && latNum !== null && lngNum !== null
      ? `https://www.google.com/maps?q=${latNum},${lngNum}`
      : null;

  return (
    <div className="rounded-sm border border-zinc-200 dark:border-zinc-800 bg-zinc-50/70 dark:bg-zinc-950/70 overflow-hidden">
      {/* Header */}
      <div className="flex flex-wrap items-center justify-between gap-2 px-3.5 py-2.5 border-b border-zinc-200 dark:border-zinc-800 bg-white dark:bg-zinc-900">
        <div className="flex items-center gap-2 min-w-0">
          <MapPin className="h-4 w-4 text-[#94cb3d] shrink-0" />
          <span className="text-xs font-medium text-zinc-900 dark:text-zinc-100 truncate">
            {title}
          </span>
          {badgeText && (
            <span className="text-[10px] px-1.5 py-0.5 rounded-sm bg-[#94cb3d]/15 text-[#94cb3d] font-medium shrink-0">
              {badgeText}
            </span>
          )}
        </div>

        <div className="flex items-center gap-2">
          {onRefresh && (
            <Button
              type="button"
              variant="outline"
              size="sm"
              onClick={onRefresh}
              disabled={loading}
              className="h-7 px-2.5 text-[11px]"
            >
              <RefreshCw className={`h-3 w-3 mr-1 ${loading ? 'animate-spin' : ''}`} />
              {loading ? 'Locating...' : 'Refresh GPS'}
            </Button>
          )}
          {googleMapsUrl && (
            <a
              href={googleMapsUrl}
              target="_blank"
              rel="noreferrer"
              className="inline-flex items-center gap-1 text-[11px] font-medium text-[#94cb3d] hover:underline"
            >
              <span>Google Maps</span>
              <ExternalLink className="h-3 w-3" />
            </a>
          )}
        </div>
      </div>

      {/* Embedded Map */}
      <div className="relative w-full bg-zinc-100 dark:bg-zinc-900" style={{ height }}>
        {valid && latNum !== null && lngNum !== null ? (
          <iframe
            title={`${title} Map`}
            src={buildOsmEmbedUrl(latNum, lngNum)}
            className="w-full h-full border-0"
            loading="lazy"
            referrerPolicy="no-referrer-when-downgrade"
          />
        ) : (
          <div className="w-full h-full flex flex-col items-center justify-center p-4 text-center gap-2">
            {loading ? (
              <>
                <Navigation className="h-6 w-6 text-[#94cb3d] animate-pulse" />
                <p className="text-xs text-zinc-600 dark:text-zinc-400">
                  Fetching live GPS coordinates &amp; address...
                </p>
              </>
            ) : (
              <>
                <AlertCircle className="h-6 w-6 text-zinc-400" />
                <p className="text-xs text-zinc-500 dark:text-zinc-400 max-w-xs">
                  {error || 'Location coordinates not available yet. Allow browser GPS access to view map.'}
                </p>
              </>
            )}
          </div>
        )}
      </div>

      {/* Lat / Lng + Text Address Details */}
      <div className={`p-3.5 space-y-2.5 bg-white dark:bg-zinc-900 border-t border-zinc-200 dark:border-zinc-800 ${compact ? 'text-[11px]' : 'text-xs'}`}>
        <div className="grid grid-cols-2 gap-2.5">
          <div className="px-2.5 py-1.5 rounded-sm bg-zinc-50 dark:bg-zinc-950 border border-zinc-200/80 dark:border-zinc-800">
            <p className="text-[10px] uppercase tracking-wide text-zinc-500">Latitude</p>
            <p className="font-mono text-zinc-900 dark:text-zinc-100 mt-0.5">
              {latNum !== null ? latNum.toFixed(6) : '—'}
            </p>
          </div>
          <div className="px-2.5 py-1.5 rounded-sm bg-zinc-50 dark:bg-zinc-950 border border-zinc-200/80 dark:border-zinc-800">
            <p className="text-[10px] uppercase tracking-wide text-zinc-500">Longitude</p>
            <p className="font-mono text-zinc-900 dark:text-zinc-100 mt-0.5">
              {lngNum !== null ? lngNum.toFixed(6) : '—'}
            </p>
          </div>
        </div>

        <div className="px-2.5 py-2 rounded-sm bg-zinc-50 dark:bg-zinc-950 border border-zinc-200/80 dark:border-zinc-800">
          <p className="text-[10px] uppercase tracking-wide text-zinc-500">Address</p>
          <p className="text-zinc-800 dark:text-zinc-200 mt-0.5 leading-relaxed break-words">
            {loading
              ? 'Resolving address from GPS coordinates...'
              : address && address.trim()
              ? address
              : error
              ? error
              : 'Address not available'}
          </p>
        </div>
      </div>
    </div>
  );
}
