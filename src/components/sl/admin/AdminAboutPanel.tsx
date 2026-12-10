import { Plus, Save, Trash2, Upload } from 'lucide-react';
import { useState } from 'react';
import { SLAboutContent } from '../../../types/slStore';

interface AdminAboutPanelProps {
  initialAbout: SLAboutContent;
  onSaveAbout: (next: SLAboutContent) => Promise<void>;
  onNotify: (msg: string, type?: 'success' | 'error') => void;
}

export function AdminAboutPanel({ initialAbout, onSaveAbout, onNotify }: AdminAboutPanelProps) {
  const [about, setAbout] = useState<SLAboutContent>(initialAbout);
  const [saving, setSaving] = useState(false);

  const readImageFile = (file: File | undefined, onResult: (dataUrl: string) => void) => {
    if (!file) return;
    if (file.size > 1_200_000) {
      onNotify('Image must be under 1.2 MB.', 'error');
      return;
    }
    const reader = new FileReader();
    reader.onload = () => {
      if (typeof reader.result === 'string') onResult(reader.result);
    };
    reader.readAsDataURL(file);
  };

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    try {
      await onSaveAbout(about);
    } finally {
      setSaving(false);
    }
  };

  const PublishToggle = ({
    checked,
    onChange,
  }: {
    checked: boolean;
    onChange: (val: boolean) => void;
  }) => (
    <label className="inline-flex items-center gap-2 text-xs cursor-pointer select-none">
      <input
        type="checkbox"
        checked={checked}
        onChange={(e) => onChange(e.target.checked)}
        className="accent-stone-950"
      />
      <span>{checked ? 'Published' : 'Unpublished'}</span>
    </label>
  );

  return (
    <form onSubmit={handleSave} className="space-y-6 text-xs">
      <div className="flex flex-wrap items-center justify-between gap-4 p-4 glass-panel rounded-2xl">
        <div>
          <h2 className="font-display text-2xl font-semibold">22. About Us Management</h2>
          <p className="text-stone-500">
            Edit company intro, story, mission, vision, values, achievements, team, gallery images, social links, and publish visibility.
          </p>
        </div>
        <button
          type="submit"
          disabled={saving}
          className="inline-flex items-center gap-1.5 px-5 py-2.5 bg-stone-950 dark:bg-stone-50 text-white dark:text-stone-950 rounded-md font-medium cursor-pointer"
        >
          <Save className="w-3.5 h-3.5" />
          {saving ? 'Saving...' : 'Publish About Us Changes'}
        </button>
      </div>

      {/* Company Introduction */}
      <div className="p-5 glass-panel rounded-2xl space-y-3">
        <div className="flex items-center justify-between">
          <h3 className="font-display text-xl font-semibold">Company Introduction</h3>
          <PublishToggle
            checked={about.companyIntro.published}
            onChange={(published) => setAbout({ ...about, companyIntro: { ...about.companyIntro, published } })}
          />
        </div>
        <div className="grid sm:grid-cols-2 gap-3">
          <input
            value={about.companyIntro.heading}
            onChange={(e) => setAbout({ ...about, companyIntro: { ...about.companyIntro, heading: e.target.value } })}
            placeholder="Heading"
            className="px-3 py-2 glass-input rounded-lg"
          />
          <input
            value={about.companyIntro.subtitle}
            onChange={(e) => setAbout({ ...about, companyIntro: { ...about.companyIntro, subtitle: e.target.value } })}
            placeholder="Subtitle"
            className="px-3 py-2 glass-input rounded-lg"
          />
        </div>
        <textarea
          rows={3}
          value={about.companyIntro.description}
          onChange={(e) => setAbout({ ...about, companyIntro: { ...about.companyIntro, description: e.target.value } })}
          placeholder="Company introduction"
          className="w-full px-3 py-2 glass-input rounded-lg"
        />
        <div className="flex flex-wrap items-center gap-3">
          <input
            value={about.companyIntro.imageUrl}
            onChange={(e) => setAbout({ ...about, companyIntro: { ...about.companyIntro, imageUrl: e.target.value } })}
            placeholder="Hero Image URL (optional)"
            className="flex-1 min-w-[200px] px-3 py-2 glass-input rounded-lg"
          />
          <label className="inline-flex items-center gap-1.5 px-3 py-2 border border-stone-300 dark:border-stone-700 rounded cursor-pointer">
            <Upload className="w-3.5 h-3.5" /> Upload Banner
            <input
              type="file"
              accept="image/*"
              className="hidden"
              onChange={(e) =>
                readImageFile(e.target.files?.[0], (imageUrl) =>
                  setAbout({ ...about, companyIntro: { ...about.companyIntro, imageUrl } })
                )
              }
            />
          </label>
        </div>
      </div>

      {/* Our Story, Mission & Vision */}
      <div className="grid lg:grid-cols-3 gap-4">
        <div className="p-5 glass-panel rounded-2xl space-y-3">
          <div className="flex items-center justify-between">
            <h3 className="font-display text-xl font-semibold">Our Story</h3>
            <PublishToggle
              checked={about.ourStory.published}
              onChange={(published) => setAbout({ ...about, ourStory: { ...about.ourStory, published } })}
            />
          </div>
          <input
            value={about.ourStory.heading}
            onChange={(e) => setAbout({ ...about, ourStory: { ...about.ourStory, heading: e.target.value } })}
            className="w-full px-3 py-2 glass-input rounded-lg"
          />
          <textarea
            rows={4}
            value={about.ourStory.body}
            onChange={(e) => setAbout({ ...about, ourStory: { ...about.ourStory, body: e.target.value } })}
            className="w-full px-3 py-2 glass-input rounded-lg"
          />
        </div>

        <div className="p-5 glass-panel rounded-2xl space-y-3">
          <div className="flex items-center justify-between">
            <h3 className="font-display text-xl font-semibold">Mission</h3>
            <PublishToggle
              checked={about.mission.published}
              onChange={(published) => setAbout({ ...about, mission: { ...about.mission, published } })}
            />
          </div>
          <input
            value={about.mission.heading}
            onChange={(e) => setAbout({ ...about, mission: { ...about.mission, heading: e.target.value } })}
            className="w-full px-3 py-2 glass-input rounded-lg"
          />
          <textarea
            rows={4}
            value={about.mission.body}
            onChange={(e) => setAbout({ ...about, mission: { ...about.mission, body: e.target.value } })}
            className="w-full px-3 py-2 glass-input rounded-lg"
          />
        </div>

        <div className="p-5 glass-panel rounded-2xl space-y-3">
          <div className="flex items-center justify-between">
            <h3 className="font-display text-xl font-semibold">Vision</h3>
            <PublishToggle
              checked={about.vision.published}
              onChange={(published) => setAbout({ ...about, vision: { ...about.vision, published } })}
            />
          </div>
          <input
            value={about.vision.heading}
            onChange={(e) => setAbout({ ...about, vision: { ...about.vision, heading: e.target.value } })}
            className="w-full px-3 py-2 glass-input rounded-lg"
          />
          <textarea
            rows={4}
            value={about.vision.body}
            onChange={(e) => setAbout({ ...about, vision: { ...about.vision, body: e.target.value } })}
            className="w-full px-3 py-2 glass-input rounded-lg"
          />
        </div>
      </div>

      {/* Achievements */}
      <div className="p-5 glass-panel rounded-2xl space-y-3">
        <div className="flex items-center justify-between">
          <h3 className="font-display text-xl font-semibold">Business Achievements</h3>
          <div className="flex items-center gap-3">
            <PublishToggle
              checked={about.achievements.published}
              onChange={(published) => setAbout({ ...about, achievements: { ...about.achievements, published } })}
            />
            <button
              type="button"
              onClick={() =>
                setAbout({
                  ...about,
                  achievements: {
                    ...about.achievements,
                    items: [...about.achievements.items, { id: `ach-${Date.now()}`, metric: '100%', label: 'New Milestone' }],
                  },
                })
              }
              className="inline-flex items-center gap-1 px-2.5 py-1 border border-stone-300 dark:border-stone-700 rounded cursor-pointer"
            >
              <Plus className="w-3 h-3" /> Add Milestone
            </button>
          </div>
        </div>
        <div className="grid sm:grid-cols-2 gap-3">
          {about.achievements.items.map((a, idx) => (
            <div key={a.id} className="flex gap-2">
              <input
                value={a.metric}
                onChange={(e) => {
                  const items = [...about.achievements.items];
                  items[idx] = { ...a, metric: e.target.value };
                  setAbout({ ...about, achievements: { ...about.achievements, items } });
                }}
                placeholder="Metric (e.g. 12,500+)"
                className="w-28 px-2.5 py-1.5 font-mono-tabular glass-input rounded-lg"
              />
              <input
                value={a.label}
                onChange={(e) => {
                  const items = [...about.achievements.items];
                  items[idx] = { ...a, label: e.target.value };
                  setAbout({ ...about, achievements: { ...about.achievements, items } });
                }}
                placeholder="Label"
                className="flex-1 px-2.5 py-1.5 glass-input rounded-lg"
              />
              <button
                type="button"
                onClick={() =>
                  setAbout({
                    ...about,
                    achievements: {
                      ...about.achievements,
                      items: about.achievements.items.filter((x) => x.id !== a.id),
                    },
                  })
                }
                className="p-1.5 text-stone-400 hover:text-red-600 cursor-pointer"
              >
                <Trash2 className="w-3.5 h-3.5" />
              </button>
            </div>
          ))}
        </div>
      </div>

      {/* Values, Why Choose Us & Products/Services Visibility */}
      <div className="grid lg:grid-cols-3 gap-4">
        <div className="p-5 glass-panel rounded-2xl space-y-2">
          <div className="flex items-center justify-between">
            <h3 className="font-semibold">Our Values</h3>
            <PublishToggle
              checked={about.values.published}
              onChange={(published) => setAbout({ ...about, values: { ...about.values, published } })}
            />
          </div>
          {about.values.items.map((v, idx) => (
            <div key={v.id} className="space-y-1 pt-2 border-t border-stone-100 dark:border-stone-800">
              <input
                value={v.title}
                onChange={(e) => {
                  const items = [...about.values.items];
                  items[idx] = { ...v, title: e.target.value };
                  setAbout({ ...about, values: { ...about.values, items } });
                }}
                className="w-full px-2.5 py-1.5 glass-input rounded-lg"
              />
              <input
                value={v.description}
                onChange={(e) => {
                  const items = [...about.values.items];
                  items[idx] = { ...v, description: e.target.value };
                  setAbout({ ...about, values: { ...about.values, items } });
                }}
                className="w-full px-2.5 py-1.5 glass-input rounded-lg"
              />
            </div>
          ))}
        </div>

        <div className="p-5 glass-panel rounded-2xl space-y-2">
          <div className="flex items-center justify-between">
            <h3 className="font-semibold">Why Choose Us</h3>
            <PublishToggle
              checked={about.whyChooseUs.published}
              onChange={(published) => setAbout({ ...about, whyChooseUs: { ...about.whyChooseUs, published } })}
            />
          </div>
          {about.whyChooseUs.items.map((w, idx) => (
            <div key={w.id} className="space-y-1 pt-2 border-t border-stone-100 dark:border-stone-800">
              <input
                value={w.title}
                onChange={(e) => {
                  const items = [...about.whyChooseUs.items];
                  items[idx] = { ...w, title: e.target.value };
                  setAbout({ ...about, whyChooseUs: { ...about.whyChooseUs, items } });
                }}
                className="w-full px-2.5 py-1.5 glass-input rounded-lg"
              />
              <input
                value={w.description}
                onChange={(e) => {
                  const items = [...about.whyChooseUs.items];
                  items[idx] = { ...w, description: e.target.value };
                  setAbout({ ...about, whyChooseUs: { ...about.whyChooseUs, items } });
                }}
                className="w-full px-2.5 py-1.5 glass-input rounded-lg"
              />
            </div>
          ))}
        </div>

        <div className="p-5 glass-panel rounded-2xl space-y-2">
          <div className="flex items-center justify-between">
            <h3 className="font-semibold">Products &amp; Services</h3>
            <PublishToggle
              checked={about.productsServices.published}
              onChange={(published) =>
                setAbout({ ...about, productsServices: { ...about.productsServices, published } })
              }
            />
          </div>
          <input
            value={about.productsServices.heading}
            onChange={(e) =>
              setAbout({ ...about, productsServices: { ...about.productsServices, heading: e.target.value } })
            }
            className="w-full px-2.5 py-1.5 glass-input rounded-lg"
          />
          <textarea
            rows={4}
            value={about.productsServices.body}
            onChange={(e) =>
              setAbout({ ...about, productsServices: { ...about.productsServices, body: e.target.value } })
            }
            className="w-full px-2.5 py-1.5 glass-input rounded-lg"
          />
        </div>
      </div>

      {/* Team Members */}
      <div className="p-5 glass-panel rounded-2xl space-y-4">
        <div className="flex items-center justify-between">
          <h3 className="font-display text-xl font-semibold">Team Members</h3>
          <div className="flex items-center gap-3">
            <PublishToggle
              checked={about.team.published}
              onChange={(published) => setAbout({ ...about, team: { ...about.team, published } })}
            />
            <button
              type="button"
              onClick={() =>
                setAbout({
                  ...about,
                  team: {
                    ...about.team,
                    members: [
                      ...about.team.members,
                      { id: `tm-${Date.now()}`, name: 'New Team Member', role: 'Stylist', bio: '', imageUrl: '' },
                    ],
                  },
                })
              }
              className="inline-flex items-center gap-1 px-2.5 py-1 border border-stone-300 dark:border-stone-700 rounded cursor-pointer"
            >
              <Plus className="w-3 h-3" /> Add Member
            </button>
          </div>
        </div>

        <div className="grid md:grid-cols-3 gap-4">
          {about.team.members.map((m, idx) => (
            <div key={m.id} className="p-3 border border-stone-200 dark:border-stone-800 rounded space-y-2">
              <div className="flex justify-between items-center">
                <span className="font-semibold">Member #{idx + 1}</span>
                <button
                  type="button"
                  onClick={() =>
                    setAbout({
                      ...about,
                      team: { ...about.team, members: about.team.members.filter((x) => x.id !== m.id) },
                    })
                  }
                  className="text-stone-400 hover:text-red-600 cursor-pointer"
                >
                  <Trash2 className="w-3.5 h-3.5" />
                </button>
              </div>
              <input
                value={m.name}
                onChange={(e) => {
                  const members = [...about.team.members];
                  members[idx] = { ...m, name: e.target.value };
                  setAbout({ ...about, team: { ...about.team, members } });
                }}
                placeholder="Name"
                className="w-full px-2.5 py-1.5 glass-input rounded-lg"
              />
              <input
                value={m.role}
                onChange={(e) => {
                  const members = [...about.team.members];
                  members[idx] = { ...m, role: e.target.value };
                  setAbout({ ...about, team: { ...about.team, members } });
                }}
                placeholder="Role"
                className="w-full px-2.5 py-1.5 glass-input rounded-lg"
              />
              <textarea
                rows={2}
                value={m.bio}
                onChange={(e) => {
                  const members = [...about.team.members];
                  members[idx] = { ...m, bio: e.target.value };
                  setAbout({ ...about, team: { ...about.team, members } });
                }}
                placeholder="Short Bio"
                className="w-full px-2.5 py-1.5 glass-input rounded-lg"
              />
              <label className="inline-flex items-center gap-1.5 px-2.5 py-1 border border-stone-300 dark:border-stone-700 rounded cursor-pointer">
                <Upload className="w-3 h-3" /> {m.imageUrl ? 'Change Photo' : 'Upload Photo'}
                <input
                  type="file"
                  accept="image/*"
                  className="hidden"
                  onChange={(e) =>
                    readImageFile(e.target.files?.[0], (imageUrl) => {
                      const members = [...about.team.members];
                      members[idx] = { ...m, imageUrl };
                      setAbout({ ...about, team: { ...about.team, members } });
                    })
                  }
                />
              </label>
            </div>
          ))}
        </div>
      </div>

      {/* Business Images & Gallery + Social Media Links */}
      <div className="grid lg:grid-cols-12 gap-6">
        <div className="lg:col-span-7 p-5 glass-panel rounded-2xl space-y-3">
          <div className="flex items-center justify-between">
            <h3 className="font-display text-xl font-semibold">Business Images &amp; Gallery</h3>
            <div className="flex items-center gap-3">
              <PublishToggle
                checked={about.gallery.published}
                onChange={(published) => setAbout({ ...about, gallery: { ...about.gallery, published } })}
              />
              <button
                type="button"
                onClick={() =>
                  setAbout({
                    ...about,
                    gallery: {
                      ...about.gallery,
                      items: [...about.gallery.items, { id: `gal-${Date.now()}`, title: 'Studio Moment', caption: '', imageUrl: '' }],
                    },
                  })
                }
                className="inline-flex items-center gap-1 px-2.5 py-1 border border-stone-300 dark:border-stone-700 rounded cursor-pointer"
              >
                <Plus className="w-3 h-3" /> Add Photo
              </button>
            </div>
          </div>
          <div className="space-y-3">
            {about.gallery.items.map((g, idx) => (
              <div key={g.id} className="p-3 border border-stone-200 dark:border-stone-800 rounded grid sm:grid-cols-12 gap-2 items-center">
                <input
                  value={g.title}
                  onChange={(e) => {
                    const items = [...about.gallery.items];
                    items[idx] = { ...g, title: e.target.value };
                    setAbout({ ...about, gallery: { ...about.gallery, items } });
                  }}
                  placeholder="Title"
                  className="sm:col-span-4 px-2.5 py-1.5 glass-input rounded-lg"
                />
                <input
                  value={g.caption}
                  onChange={(e) => {
                    const items = [...about.gallery.items];
                    items[idx] = { ...g, caption: e.target.value };
                    setAbout({ ...about, gallery: { ...about.gallery, items } });
                  }}
                  placeholder="Caption"
                  className="sm:col-span-5 px-2.5 py-1.5 glass-input rounded-lg"
                />
                <label className="sm:col-span-2 inline-flex items-center justify-center gap-1 px-2 py-1.5 border border-stone-300 dark:border-stone-700 rounded cursor-pointer">
                  <Upload className="w-3 h-3" /> {g.imageUrl ? 'Replace' : 'Upload'}
                  <input
                    type="file"
                    accept="image/*"
                    className="hidden"
                    onChange={(e) =>
                      readImageFile(e.target.files?.[0], (imageUrl) => {
                        const items = [...about.gallery.items];
                        items[idx] = { ...g, imageUrl };
                        setAbout({ ...about, gallery: { ...about.gallery, items } });
                      })
                    }
                  />
                </label>
                <button
                  type="button"
                  onClick={() =>
                    setAbout({
                      ...about,
                      gallery: { ...about.gallery, items: about.gallery.items.filter((x) => x.id !== g.id) },
                    })
                  }
                  className="sm:col-span-1 text-stone-400 hover:text-red-600 cursor-pointer flex justify-center"
                >
                  <Trash2 className="w-3.5 h-3.5" />
                </button>
              </div>
            ))}
          </div>
        </div>

        <div className="lg:col-span-5 p-5 glass-panel rounded-2xl space-y-3">
          <div className="flex items-center justify-between">
            <h3 className="font-display text-xl font-semibold">About Us Social Links</h3>
            <PublishToggle
              checked={about.social.published}
              onChange={(published) => setAbout({ ...about, social: { ...about.social, published } })}
            />
          </div>
          {(['instagram', 'facebook', 'twitter', 'youtube', 'linkedin'] as const).map((key) => (
            <label key={key} className="block space-y-1">
              <span className="capitalize text-stone-500">{key}</span>
              <input
                value={about.social.links[key]}
                onChange={(e) =>
                  setAbout({
                    ...about,
                    social: { ...about.social, links: { ...about.social.links, [key]: e.target.value } },
                  })
                }
                className="w-full px-3 py-1.5 glass-input rounded-lg"
              />
            </label>
          ))}
        </div>
      </div>
    </form>
  );
}
