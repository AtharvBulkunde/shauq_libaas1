import { Save, Upload } from 'lucide-react';
import { useState } from 'react';
import { SLFooterContent } from '../../../types/slStore';

interface AdminFooterPanelProps {
  initialFooter: SLFooterContent;
  onSaveFooter: (next: SLFooterContent) => Promise<void>;
  onNotify: (msg: string, type?: 'success' | 'error') => void;
}

export function AdminFooterPanel({ initialFooter, onSaveFooter, onNotify }: AdminFooterPanelProps) {
  const [footer, setFooter] = useState<SLFooterContent>(initialFooter);
  const [saving, setSaving] = useState(false);

  const handleLogoUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    if (file.size > 1_000_000) {
      onNotify('Logo image must be under 1 MB.', 'error');
      return;
    }
    const reader = new FileReader();
    reader.onload = () => {
      if (typeof reader.result === 'string') setFooter({ ...footer, logoUrl: reader.result });
    };
    reader.readAsDataURL(file);
  };

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    try {
      await onSaveFooter(footer);
    } finally {
      setSaving(false);
    }
  };

  return (
    <form onSubmit={handleSave} className="space-y-6 text-xs">
      <div className="flex flex-wrap items-center justify-between gap-4 p-4 glass-panel rounded-2xl">
        <div>
          <h2 className="font-display text-2xl font-semibold">24. Footer Management</h2>
          <p className="text-stone-500">
            Customize company logo, description, copyright, visible policy links, Shipping Policy, and social media URLs.
          </p>
        </div>
        <button
          type="submit"
          disabled={saving}
          className="inline-flex items-center gap-1.5 px-5 py-2.5 bg-stone-950 dark:bg-stone-50 text-white dark:text-stone-950 rounded-md font-medium cursor-pointer"
        >
          <Save className="w-3.5 h-3.5" />
          {saving ? 'Saving...' : 'Save Footer Settings'}
        </button>
      </div>

      <div className="grid lg:grid-cols-12 gap-6">
        <div className="lg:col-span-6 p-5 glass-panel rounded-2xl space-y-4">
          <h3 className="font-display text-xl font-semibold">Brand &amp; Copyright</h3>

          <div className="flex flex-wrap items-center gap-3">
            <input
              value={footer.logoText}
              onChange={(e) => setFooter({ ...footer, logoText: e.target.value })}
              placeholder="Brand Wordmark"
              className="flex-1 px-3 py-2 glass-input rounded-lg"
            />
            <label className="inline-flex items-center gap-1.5 px-3 py-2 border border-stone-300 dark:border-stone-700 rounded cursor-pointer">
              <Upload className="w-3.5 h-3.5" /> {footer.logoUrl ? 'Change Logo' : 'Upload Logo'}
              <input type="file" accept="image/*" onChange={handleLogoUpload} className="hidden" />
            </label>
            {footer.logoUrl && (
              <button
                type="button"
                onClick={() => setFooter({ ...footer, logoUrl: '' })}
                className="underline text-stone-500 cursor-pointer"
              >
                Clear
              </button>
            )}
          </div>

          <label className="block space-y-1">
            <span className="text-stone-500">Footer Description</span>
            <textarea
              rows={3}
              value={footer.description}
              onChange={(e) => setFooter({ ...footer, description: e.target.value })}
              className="w-full px-3 py-2 glass-input rounded-lg"
            />
          </label>

          <label className="block space-y-1">
            <span className="text-stone-500">Copyright Text</span>
            <input
              value={footer.copyrightText}
              onChange={(e) => setFooter({ ...footer, copyrightText: e.target.value })}
              className="w-full px-3 py-2 glass-input rounded-lg"
            />
          </label>

          <div className="pt-2 border-t border-stone-200 dark:border-stone-800">
            <div className="font-semibold mb-2">Visible Policy &amp; Info Links</div>
            <div className="grid grid-cols-2 sm:grid-cols-3 gap-2">
              {[
                { key: 'showAbout' as const, label: 'About Us' },
                { key: 'showContact' as const, label: 'Contact Us' },
                { key: 'showShipping' as const, label: 'Shipping Policy' },
                { key: 'showReturns' as const, label: 'Return & Refund' },
                { key: 'showPrivacy' as const, label: 'Privacy Policy' },
                { key: 'showTerms' as const, label: 'Terms & Conditions' },
              ].map((item) => (
                <label key={item.key} className="inline-flex items-center gap-2 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={footer[item.key]}
                    onChange={(e) => setFooter({ ...footer, [item.key]: e.target.checked })}
                    className="accent-stone-950"
                  />
                  <span>{item.label}</span>
                </label>
              ))}
            </div>
          </div>
        </div>

        <div className="lg:col-span-6 p-5 glass-panel rounded-2xl space-y-4">
          <h3 className="font-display text-xl font-semibold">Social Media Links &amp; Shipping Policy</h3>

          <div className="grid sm:grid-cols-2 gap-3">
            {(['instagram', 'facebook', 'twitter', 'youtube', 'linkedin'] as const).map((k) => (
              <label key={k} className="space-y-1">
                <span className="capitalize text-stone-500">{k} URL</span>
                <input
                  value={footer.socialLinks[k]}
                  onChange={(e) =>
                    setFooter({
                      ...footer,
                      socialLinks: { ...footer.socialLinks, [k]: e.target.value },
                    })
                  }
                  className="w-full px-3 py-1.5 glass-input rounded-lg"
                />
              </label>
            ))}
          </div>

          <label className="block space-y-1 pt-2 border-t border-stone-200 dark:border-stone-800">
            <span className="text-stone-500">Shipping Policy Heading</span>
            <input
              value={footer.shippingPolicyHeading}
              onChange={(e) => setFooter({ ...footer, shippingPolicyHeading: e.target.value })}
              className="w-full px-3 py-2 glass-input rounded-lg"
            />
          </label>

          <label className="block space-y-1">
            <span className="text-stone-500">Shipping Policy Text</span>
            <textarea
              rows={4}
              value={footer.shippingPolicyBody}
              onChange={(e) => setFooter({ ...footer, shippingPolicyBody: e.target.value })}
              className="w-full px-3 py-2 glass-input rounded-lg"
            />
          </label>
        </div>
      </div>
    </form>
  );
}
