import { ImagePlus, Trash2, X } from 'lucide-react';
import { ChangeEvent, FormEvent, useEffect, useRef, useState } from 'react';
import { uploadImageFromFile } from '../services/storeApi';
import { AppBadge, AppCategory, AppFormInput, AppItem } from '../types/store';
import { AppIcon } from './AppIcon';

interface AppFormModalProps {
  isOpen: boolean;
  authToken: string;
  editingApp: AppItem | null;
  onClose: () => void;
  onSave: (data: AppFormInput, existingId?: string) => Promise<void>;
}

const BADGE_OPTIONS: AppBadge[] = ['', 'Featured', "Editor's Choice", 'Popular', 'New'];

export function AppFormModal({
  isOpen,
  authToken,
  editingApp,
  onClose,
  onSave,
}: AppFormModalProps) {
  const [name, setName] = useState('');
  const [category, setCategory] = useState<AppCategory>('Tools');
  const [installUrl, setInstallUrl] = useState('');
  const [iconUrl, setIconUrl] = useState('');
  const [description, setDescription] = useState('');
  const [badge, setBadge] = useState<AppBadge>('');
  const [version, setVersion] = useState('');
  const [developer, setDeveloper] = useState('');
  const [uploadingIcon, setUploadingIcon] = useState(false);
  const [saving, setSaving] = useState(false);
  const [errorMsg, setErrorMsg] = useState('');

  const fileInputRef = useRef<HTMLInputElement | null>(null);

  useEffect(() => {
    if (!isOpen) return;
    setErrorMsg('');
    if (editingApp) {
      setName(editingApp.name);
      setCategory(editingApp.category);
      setInstallUrl(editingApp.installUrl);
      setIconUrl(editingApp.iconUrl);
      setDescription(editingApp.description);
      setBadge(editingApp.badge);
      setVersion(editingApp.version || '');
      setDeveloper(editingApp.developer || '');
    } else {
      setName('');
      setCategory('Tools');
      setInstallUrl('');
      setIconUrl('');
      setDescription('');
      setBadge('');
      setVersion('1.0.0');
      setDeveloper('');
    }
  }, [isOpen, editingApp]);

  useEffect(() => {
    if (!isOpen) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [isOpen, onClose]);

  if (!isOpen) return null;

  async function handleIconFilePicked(e: ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;

    setUploadingIcon(true);
    setErrorMsg('');
    try {
      const uploadedUrl = await uploadImageFromFile(authToken, file);
      setIconUrl(uploadedUrl);
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : 'Failed to upload icon image.');
    } finally {
      setUploadingIcon(false);
    }
  }

  async function handleSubmit(e: FormEvent) {
    e.preventDefault();
    setErrorMsg('');

    const trimmedName = name.trim();
    const rawUrl = installUrl.trim();
    const normalizedUrl = /^https?:\/\//i.test(rawUrl) ? rawUrl : `https://${rawUrl}`;

    if (!trimmedName) {
      setErrorMsg('App Name is required.');
      return;
    }
    if (!rawUrl || !/^https?:\/\/.+\..+/i.test(normalizedUrl)) {
      setErrorMsg('Please enter a valid Install Link / URL (e.g., https://example.com/app).');
      return;
    }

    setSaving(true);
    try {
      await onSave(
        {
          name: trimmedName,
          category,
          installUrl: normalizedUrl,
          iconUrl: iconUrl.trim(),
          description: description.trim(),
          badge,
          version: version.trim(),
          developer: developer.trim(),
        },
        editingApp?.id
      );
      onClose();
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : 'Unable to save app.');
    } finally {
      setSaving(false);
    }
  }

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/80 backdrop-blur-sm"
      role="dialog"
      aria-modal="true"
      aria-labelledby="app-form-title"
      onClick={onClose}
    >
      <div
        className="w-full max-w-xl max-h-[90vh] overflow-y-auto border border-white/12 rounded-2xl p-6 sm:p-7 shadow-2xl text-zinc-100"
        style={{ backgroundColor: 'var(--store-card)' }}
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-center justify-between gap-4 pb-4 border-b border-white/10">
          <h2 id="app-form-title" className="font-display text-lg font-bold text-white">
            {editingApp ? `Edit ${editingApp.name}` : 'Add New App'}
          </h2>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close form"
            className="p-2 rounded-lg text-zinc-400 hover:text-white hover:bg-white/10 transition-colors cursor-pointer"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="mt-5 space-y-4">
          {errorMsg && (
            <div className="p-3 rounded-lg bg-red-500/15 border border-red-500/30 text-xs text-red-300">
              {errorMsg}
            </div>
          )}

          {/* App Icon Gallery Picker + Live Preview */}
          <div className="p-4 rounded-xl bg-black/30 border border-white/10 flex flex-col sm:flex-row sm:items-center gap-4">
            <AppIcon name={name || 'App'} iconUrl={iconUrl} category={category} size="md" />
            <div className="flex-1 min-w-0 space-y-2">
              <p className="text-xs font-semibold text-zinc-200">App Icon (From Device Gallery)</p>
              <div className="flex flex-wrap items-center gap-2">
                <input
                  ref={fileInputRef}
                  type="file"
                  accept="image/png,image/jpeg,image/webp,image/gif"
                  onChange={handleIconFilePicked}
                  className="hidden"
                />
                <button
                  type="button"
                  onClick={() => fileInputRef.current?.click()}
                  disabled={uploadingIcon}
                  className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-semibold rounded-lg border border-white/15 bg-white/[0.06] text-white hover:bg-white/[0.12] transition-colors cursor-pointer disabled:opacity-60"
                >
                  <ImagePlus className="w-3.5 h-3.5" />
                  <span>{uploadingIcon ? 'Uploading...' : 'Select from Gallery'}</span>
                </button>
                {iconUrl && (
                  <button
                    type="button"
                    onClick={() => setIconUrl('')}
                    className="inline-flex items-center gap-1 px-2.5 py-2 text-xs font-medium rounded-lg text-zinc-400 hover:text-red-300 hover:bg-red-500/10 transition-colors cursor-pointer"
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                    <span>Clear</span>
                  </button>
                )}
              </div>
              <p className="text-[11px] text-zinc-500">
                PNG, JPG, WEBP, or GIF up to 3 MB. Uses a clean fallback emblem if left empty.
              </p>
            </div>
          </div>

          {/* App Name */}
          <div>
            <label htmlFor="app-name" className="block text-xs font-semibold text-zinc-300 mb-1.5">
              App Name <span className="text-red-400">*</span>
            </label>
            <input
              id="app-name"
              type="text"
              required
              maxLength={80}
              value={name}
              onChange={(e) => setName(e.target.value)}
              placeholder="e.g. Chronos Focus"
              className="w-full h-10 px-3 rounded-lg border border-white/12 bg-black/40 text-sm text-white placeholder:text-zinc-500 focus:outline-none focus:ring-2 focus:ring-[var(--accent-primary)]"
            />
          </div>

          {/* Category + Badge */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <span className="block text-xs font-semibold text-zinc-300 mb-1.5">
                Category <span className="text-red-400">*</span>
              </span>
              <div className="grid grid-cols-2 gap-1 p-1 bg-black/40 border border-white/10 rounded-lg">
                {(['Games', 'Tools'] as const).map((cat) => (
                  <button
                    key={cat}
                    type="button"
                    onClick={() => setCategory(cat)}
                    className={`py-2 text-xs font-semibold rounded-md transition-colors cursor-pointer ${
                      category === cat
                        ? 'bg-white/15 text-white'
                        : 'text-zinc-400 hover:text-white'
                    }`}
                  >
                    {cat}
                  </button>
                ))}
              </div>
            </div>

            <div>
              <label
                htmlFor="app-badge"
                className="block text-xs font-semibold text-zinc-300 mb-1.5"
              >
                Highlight Badge (Optional)
              </label>
              <select
                id="app-badge"
                value={badge}
                onChange={(e) => setBadge(e.target.value as AppBadge)}
                className="w-full h-10 px-3 rounded-lg border border-white/12 bg-black/40 text-sm text-white focus:outline-none focus:ring-2 focus:ring-[var(--accent-primary)]"
              >
                {BADGE_OPTIONS.map((opt) => (
                  <option key={opt || 'none'} value={opt} className="bg-zinc-900">
                    {opt || 'None'}
                  </option>
                ))}
              </select>
            </div>
          </div>

          {/* Install Link */}
          <div>
            <label
              htmlFor="app-install-url"
              className="block text-xs font-semibold text-zinc-300 mb-1.5"
            >
              Install Link / URL <span className="text-red-400">*</span>
            </label>
            <input
              id="app-install-url"
              type="text"
              required
              maxLength={500}
              value={installUrl}
              onChange={(e) => setInstallUrl(e.target.value)}
              placeholder="https://example.com/download/app.apk"
              className="w-full h-10 px-3 rounded-lg border border-white/12 bg-black/40 text-sm text-white placeholder:text-zinc-500 focus:outline-none focus:ring-2 focus:ring-[var(--accent-primary)]"
            />
          </div>

          {/* Optional Description */}
          <div>
            <div className="flex items-center justify-between mb-1.5">
              <label
                htmlFor="app-description"
                className="text-xs font-semibold text-zinc-300"
              >
                Description (Optional)
              </label>
              <span className="text-[11px] text-zinc-500">
                Leave empty for a streamlined card
              </span>
            </div>
            <textarea
              id="app-description"
              rows={3}
              maxLength={2000}
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              placeholder="Optional overview, features, or install notes..."
              className="w-full p-3 rounded-lg border border-white/12 bg-black/40 text-sm text-white placeholder:text-zinc-500 focus:outline-none focus:ring-2 focus:ring-[var(--accent-primary)] resize-y"
            />
          </div>

          {/* Developer + Version */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label
                htmlFor="app-developer"
                className="block text-xs font-semibold text-zinc-300 mb-1.5"
              >
                Developer (Optional)
              </label>
              <input
                id="app-developer"
                type="text"
                maxLength={60}
                value={developer}
                onChange={(e) => setDeveloper(e.target.value)}
                placeholder="Studio name"
                className="w-full h-10 px-3 rounded-lg border border-white/12 bg-black/40 text-sm text-white placeholder:text-zinc-500 focus:outline-none focus:ring-2 focus:ring-[var(--accent-primary)]"
              />
            </div>

            <div>
              <label
                htmlFor="app-version"
                className="block text-xs font-semibold text-zinc-300 mb-1.5"
              >
                Version (Optional)
              </label>
              <input
                id="app-version"
                type="text"
                maxLength={24}
                value={version}
                onChange={(e) => setVersion(e.target.value)}
                placeholder="1.0.0"
                className="w-full h-10 px-3 rounded-lg border border-white/12 bg-black/40 text-sm font-mono-num text-white placeholder:text-zinc-500 focus:outline-none focus:ring-2 focus:ring-[var(--accent-primary)]"
              />
            </div>
          </div>

          <div className="pt-4 border-t border-white/10 flex items-center justify-end gap-3">
            <button
              type="button"
              onClick={onClose}
              className="px-4 py-2.5 text-sm font-medium rounded-lg border border-white/12 text-zinc-300 hover:bg-white/10 transition-colors cursor-pointer"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={saving || uploadingIcon}
              style={{ backgroundColor: 'var(--accent-primary)' }}
              className="px-5 py-2.5 text-sm font-semibold rounded-lg text-white hover:brightness-110 disabled:opacity-60 transition-all cursor-pointer"
            >
              {saving ? 'Saving...' : editingApp ? 'Save Changes' : 'Publish App'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
