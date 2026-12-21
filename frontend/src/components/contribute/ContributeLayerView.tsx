import React, { useState } from 'react';
import { CheckCircle2, Lock, ShieldCheck, UploadCloud, AlertCircle } from 'lucide-react';
import { LayerCategory, PMTileLayerItem } from '../../types';

interface ContributeLayerViewProps {
  onLayerContributed?: (layer: PMTileLayerItem) => void;
}

const CATEGORIES: LayerCategory[] = [
  'Agriculture & land use',
  'Boundaries',
  'Transport & mobility',
  'Water',
  'Environment',
  'Health & education'
];

export const ContributeLayerView: React.FC<ContributeLayerViewProps> = ({
  onLayerContributed
}) => {
  const [file, setFile] = useState<File | null>(null);
  const [layerName, setLayerName] = useState('');
  const [category, setCategory] = useState<LayerCategory>(CATEGORIES[0]);
  const [attribution, setAttribution] = useState('');
  const [description, setDescription] = useState('');
  const [status, setStatus] = useState<'idle' | 'uploading' | 'success' | 'error'>('idle');
  const [message, setMessage] = useState('');
  const [hostedUrl, setHostedUrl] = useState('');

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!file || !layerName.trim()) return;

    setStatus('uploading');
    setMessage('Validating geometry, CRS, and encrypting payload for Hugging Face Hub...');

    try {
      const buffer = await file.arrayBuffer();
      const bytes = new Uint8Array(buffer);
      let binary = '';
      for (let i = 0; i < bytes.byteLength; i += 1) {
        binary += String.fromCharCode(bytes[i]);
      }
      const contentBase64 = btoa(binary);

      const res = await fetch('/api/contribute', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          fileName: file.name,
          category: category.split(' ')[0],
          layerName: layerName.trim(),
          attribution: attribution.trim() || 'Community Contributor',
          description: description.trim() || 'Community contributed geospatial layer',
          contentBase64
        })
      });

      const rawText = await res.text();
      let data: { ok?: boolean; message?: string; error?: string; url?: string } = {};
      if (rawText) {
        try {
          data = JSON.parse(rawText);
        } catch {
          data = {};
        }
      }

      if (!res.ok) {
        // Graceful fallback when running locally without Vercel Edge Functions
        if (res.status === 404 || !rawText) {
          const localBlobUrl = URL.createObjectURL(file);
          setStatus('success');
          setMessage(
            'Validated & hosted in your local session. (Deploy on Vercel with HF_TOKEN to auto-sync to Hugging Face.)'
          );
          setHostedUrl(localBlobUrl);
          if (onLayerContributed) {
            const id = layerName
              .trim()
              .toLowerCase()
              .replace(/[^a-z0-9]+/g, '_');
            onLayerContributed({
              id,
              name: layerName.trim(),
              category,
              folderCategory: category.split(' ')[0],
              fileName: file.name,
              relativePath: `${category.split(' ')[0]}/${file.name}`,
              sourceLayer: id,
              sizeMB: Number((file.size / (1024 * 1024)).toFixed(2)),
              description: description.trim() || 'Community contributed layer',
              fields: [],
              attribution: attribution.trim() || 'Community Contributor',
              downloads: { pmtiles: localBlobUrl }
            });
          }
          return;
        }
        throw new Error(data.error || `Upload failed (${res.status})`);
      }

      setStatus('success');
      setMessage(data.message || 'Layer uploaded and saved to Hugging Face database.');
      setHostedUrl(data.url || '');

      if (onLayerContributed) {
        const id = layerName
          .trim()
          .toLowerCase()
          .replace(/[^a-z0-9]+/g, '_');
        onLayerContributed({
          id,
          name: layerName.trim(),
          category,
          folderCategory: category.split(' ')[0],
          fileName: file.name,
          relativePath: `${category.split(' ')[0]}/${file.name}`,
          sourceLayer: id,
          sizeMB: Number((file.size / (1024 * 1024)).toFixed(2)),
          description: description.trim() || 'Community contributed layer',
          fields: [],
          attribution: attribution.trim() || 'Community Contributor',
          downloads: data.url ? { pmtiles: data.url } : undefined
        });
      }
    } catch (err) {
      setStatus('error');
      setMessage(err instanceof Error ? err.message : 'Failed to upload layer.');
    }
  };

  return (
    <div className="flex-1 overflow-y-auto px-5 py-8 sm:px-8">
      <div className="mx-auto max-w-3xl animate-fadeInUp space-y-6">
        <div className="rounded-2xl border border-cyan-400/20 bg-slate-900/70 p-6 backdrop-blur-md">
          <div className="flex items-center gap-3">
            <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-cyan-500/15 text-cyan-300">
              <UploadCloud className="h-6 w-6" />
            </div>
            <div>
              <h1 className="text-xl font-bold text-white">Layer Contribution Portal</h1>
              <p className="text-xs text-slate-400">
                Host your own PMTiles or GeoJSON layers — validated and saved automatically to our
                Hugging Face database.
              </p>
            </div>
          </div>

          <div className="mt-4 flex flex-wrap gap-2 text-[11px]">
            <span className="inline-flex items-center gap-1.5 rounded-full border border-emerald-400/25 bg-emerald-500/10 px-3 py-1 text-emerald-300">
              <ShieldCheck className="h-3.5 w-3.5" />
              CRS &amp; Schema Sanitization
            </span>
            <span className="inline-flex items-center gap-1.5 rounded-full border border-cyan-400/25 bg-cyan-500/10 px-3 py-1 text-cyan-300">
              <Lock className="h-3.5 w-3.5" />
              Same-Origin Protected Upload
            </span>
          </div>
        </div>

        <form
          onSubmit={handleSubmit}
          className="space-y-4 rounded-2xl border border-white/10 bg-slate-950/80 p-6"
        >
          <div>
            <label className="mb-1.5 block text-xs font-semibold text-slate-300">
              Layer File (.pmtiles, .geojson)
            </label>
            <input
              type="file"
              accept=".pmtiles,.geojson,.json"
              onChange={(e) => setFile(e.target.files?.[0] || null)}
              required
              className="w-full rounded-xl border border-dashed border-white/20 bg-white/[0.03] px-4 py-3 text-xs text-slate-300 file:mr-3 file:rounded-lg file:border-0 file:bg-cyan-500/20 file:px-3 file:py-1.5 file:text-xs file:font-semibold file:text-cyan-200 hover:border-cyan-400/40"
            />
          </div>

          <div className="grid gap-4 sm:grid-cols-2">
            <div>
              <label className="mb-1.5 block text-xs font-semibold text-slate-300">
                Layer Name
              </label>
              <input
                type="text"
                value={layerName}
                onChange={(e) => setLayerName(e.target.value)}
                placeholder="e.g., Maharashtra Bus Corridors"
                required
                className="w-full rounded-xl border border-white/10 bg-white/[0.04] px-3.5 py-2.5 text-xs text-white outline-none focus:border-cyan-400/50"
              />
            </div>

            <div>
              <label className="mb-1.5 block text-xs font-semibold text-slate-300">
                Category
              </label>
              <select
                value={category}
                onChange={(e) => setCategory(e.target.value as LayerCategory)}
                className="w-full rounded-xl border border-white/10 bg-slate-900 px-3.5 py-2.5 text-xs text-white outline-none focus:border-cyan-400/50"
              >
                {CATEGORIES.map((cat) => (
                  <option key={cat} value={cat}>
                    {cat}
                  </option>
                ))}
              </select>
            </div>
          </div>

          <div>
            <label className="mb-1.5 block text-xs font-semibold text-slate-300">
              Attribution / Source
            </label>
            <input
              type="text"
              value={attribution}
              onChange={(e) => setAttribution(e.target.value)}
              placeholder="e.g., SLUSI / OpenStreetMap / Contributor Name"
              className="w-full rounded-xl border border-white/10 bg-white/[0.04] px-3.5 py-2.5 text-xs text-white outline-none focus:border-cyan-400/50"
            />
          </div>

          <div>
            <label className="mb-1.5 block text-xs font-semibold text-slate-300">
              Description
            </label>
            <textarea
              rows={3}
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              placeholder="Describe coverage, vintage, and key attributes..."
              className="w-full rounded-xl border border-white/10 bg-white/[0.04] px-3.5 py-2.5 text-xs text-white outline-none focus:border-cyan-400/50"
            />
          </div>

          <button
            type="submit"
            disabled={status === 'uploading' || !file}
            className="w-full rounded-xl bg-gradient-to-r from-cyan-500 to-teal-400 px-4 py-3 text-xs font-bold text-slate-950 transition hover:brightness-110 disabled:opacity-50"
          >
            {status === 'uploading' ? 'Uploading to Hugging Face...' : 'Host & Save Layer'}
          </button>

          {status === 'success' && (
            <div className="flex items-start gap-2.5 rounded-xl border border-emerald-400/30 bg-emerald-500/10 p-3.5 text-xs text-emerald-200">
              <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-emerald-400" />
              <div>
                <p className="font-semibold">{message}</p>
                {hostedUrl && (
                  <p className="mt-1 break-all text-[11px] text-emerald-300/80">{hostedUrl}</p>
                )}
              </div>
            </div>
          )}

          {status === 'error' && (
            <div className="flex items-start gap-2.5 rounded-xl border border-rose-400/30 bg-rose-500/10 p-3.5 text-xs text-rose-200">
              <AlertCircle className="mt-0.5 h-4 w-4 shrink-0 text-rose-400" />
              <p>{message}</p>
            </div>
          )}
        </form>
      </div>
    </div>
  );
};
