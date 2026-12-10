import {
  ArrowRight,
  Award,
  CheckCircle2,
  Facebook,
  Instagram,
  Linkedin,
  Twitter,
  Youtube,
} from 'lucide-react';
import { SLAboutContent, SLPage } from '../../types/slStore';

interface SLAboutPageProps {
  about: SLAboutContent;
  onNavigate: (page: SLPage) => void;
}

function safeHref(url?: string): string {
  if (!url) return '';
  const trimmed = url.trim();
  if (trimmed.startsWith('https://') || trimmed.startsWith('http://')) return trimmed;
  return '';
}

export function SLAboutPage({ about, onNavigate }: SLAboutPageProps) {
  const socialItems = [
    { label: 'Instagram', url: safeHref(about.social.links.instagram), icon: Instagram },
    { label: 'Facebook', url: safeHref(about.social.links.facebook), icon: Facebook },
    { label: 'X / Twitter', url: safeHref(about.social.links.twitter), icon: Twitter },
    { label: 'YouTube', url: safeHref(about.social.links.youtube), icon: Youtube },
    { label: 'LinkedIn', url: safeHref(about.social.links.linkedin), icon: Linkedin },
  ].filter((s) => Boolean(s.url));

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-10 space-y-10">
      {/* 1. Company Introduction */}
      {about.companyIntro.published && (
        <section className="glass-panel rounded-3xl p-8 sm:p-12 grid lg:grid-cols-12 gap-10 items-center">
          <div className="lg:col-span-7 space-y-5">
            <div className="text-xs uppercase tracking-[0.2em] text-stone-500">
              {about.companyIntro.subtitle}
            </div>
            <h1 className="font-display text-4xl sm:text-5xl font-semibold tracking-tight text-stone-950 dark:text-stone-50">
              {about.companyIntro.heading}
            </h1>
            <p className="text-sm sm:text-base text-stone-600 dark:text-stone-300 leading-relaxed max-w-2xl">
              {about.companyIntro.description}
            </p>
            <div className="flex flex-wrap gap-3 pt-2">
              <button
                type="button"
                onClick={() => onNavigate('shop')}
                className="inline-flex items-center gap-2 px-5 py-2.5 bg-stone-950/90 dark:bg-white/90 text-white dark:text-stone-950 text-xs font-medium rounded-xl cursor-pointer shadow-sm"
              >
                Explore Collections
                <ArrowRight className="w-3.5 h-3.5" />
              </button>
              <button
                type="button"
                onClick={() => onNavigate('contact')}
                className="px-5 py-2.5 glass-subtle text-xs font-medium rounded-xl hover:bg-white/75 dark:hover:bg-white/10 cursor-pointer"
              >
                Contact Concierge
              </button>
            </div>
          </div>

          <div className="lg:col-span-5">
            {about.companyIntro.imageUrl ? (
              <img
                src={about.companyIntro.imageUrl}
                alt={about.companyIntro.heading}
                className="w-full aspect-[4/3] object-cover rounded-2xl border border-white/50 dark:border-white/15"
              />
            ) : (
              <div className="w-full aspect-[4/3] rounded-2xl glass-subtle flex flex-col items-center justify-center p-8 text-center">
                <div className="font-display text-4xl font-semibold tracking-tight">SL ENTERPRISES</div>
                <div className="text-xs uppercase tracking-[0.25em] text-stone-500 mt-2">
                  Shauq Libaas Atelier
                </div>
              </div>
            )}
          </div>
        </section>
      )}

      {/* 2. Business Achievements */}
      {about.achievements.published && about.achievements.items.length > 0 && (
        <section className="space-y-4">
          <div className="text-xs uppercase tracking-[0.18em] text-stone-500">
            {about.achievements.heading}
          </div>
          <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
            {about.achievements.items.map((a) => (
              <div key={a.id} className="p-5 glass-panel rounded-2xl">
                <div className="font-display text-3xl sm:text-4xl font-semibold font-mono-tabular">
                  {a.metric}
                </div>
                <div className="text-xs text-stone-500 mt-1">{a.label}</div>
              </div>
            ))}
          </div>
        </section>
      )}

      {/* 3. Our Story, Mission & Vision */}
      {(about.ourStory.published || about.mission.published || about.vision.published) && (
        <section className="glass-panel rounded-3xl p-8 sm:p-10 space-y-10">
          {about.ourStory.published && (
            <div className="max-w-3xl space-y-3">
              <div className="text-xs uppercase tracking-[0.18em] text-stone-500">Heritage</div>
              <h2 className="font-display text-3xl font-semibold">{about.ourStory.heading}</h2>
              <p className="text-sm sm:text-base text-stone-600 dark:text-stone-300 leading-relaxed">
                {about.ourStory.body}
              </p>
            </div>
          )}

          {(about.mission.published || about.vision.published) && (
            <div className="grid md:grid-cols-2 gap-6">
              {about.mission.published && (
                <div className="p-6 glass-subtle rounded-2xl space-y-2">
                  <div className="text-[11px] uppercase tracking-widest text-stone-500">Purpose</div>
                  <h3 className="font-display text-2xl font-semibold">{about.mission.heading}</h3>
                  <p className="text-sm text-stone-600 dark:text-stone-400 leading-relaxed">
                    {about.mission.body}
                  </p>
                </div>
              )}
              {about.vision.published && (
                <div className="p-6 glass-subtle rounded-2xl space-y-2">
                  <div className="text-[11px] uppercase tracking-widest text-stone-500">Horizon</div>
                  <h3 className="font-display text-2xl font-semibold">{about.vision.heading}</h3>
                  <p className="text-sm text-stone-600 dark:text-stone-400 leading-relaxed">
                    {about.vision.body}
                  </p>
                </div>
              )}
            </div>
          )}
        </section>
      )}

      {/* 4. Our Values & Why Choose Us */}
      {(about.values.published || about.whyChooseUs.published) && (
        <section className="space-y-10">
          {about.values.published && about.values.items.length > 0 && (
            <div className="space-y-5">
              <h2 className="font-display text-3xl font-semibold">{about.values.heading}</h2>
              <div className="grid md:grid-cols-3 gap-6">
                {about.values.items.map((v) => (
                  <div key={v.id} className="p-5 glass-panel rounded-2xl space-y-2">
                    <Award className="w-4 h-4 text-stone-800 dark:text-stone-200" />
                    <h3 className="font-semibold text-sm">{v.title}</h3>
                    <p className="text-xs text-stone-600 dark:text-stone-400 leading-relaxed">
                      {v.description}
                    </p>
                  </div>
                ))}
              </div>
            </div>
          )}

          {about.whyChooseUs.published && about.whyChooseUs.items.length > 0 && (
            <div className="space-y-5">
              <h2 className="font-display text-3xl font-semibold">{about.whyChooseUs.heading}</h2>
              <div className="grid md:grid-cols-3 gap-6">
                {about.whyChooseUs.items.map((w) => (
                  <div key={w.id} className="p-5 glass-panel rounded-2xl space-y-2">
                    <CheckCircle2 className="w-4 h-4 text-stone-800 dark:text-stone-200" />
                    <h3 className="font-semibold text-sm">{w.title}</h3>
                    <p className="text-xs text-stone-600 dark:text-stone-400 leading-relaxed">
                      {w.description}
                    </p>
                  </div>
                ))}
              </div>
            </div>
          )}
        </section>
      )}

      {/* 5. Our Products & Services */}
      {about.productsServices.published && (
        <section className="glass-panel rounded-3xl p-8 sm:p-10 space-y-8">
          <div className="max-w-3xl space-y-2">
            <div className="text-xs uppercase tracking-[0.18em] text-stone-500">Craft &amp; Offerings</div>
            <h2 className="font-display text-3xl font-semibold">{about.productsServices.heading}</h2>
            <p className="text-sm text-stone-600 dark:text-stone-400 leading-relaxed">
              {about.productsServices.body}
            </p>
          </div>
          <div className="grid md:grid-cols-3 gap-6">
            {about.productsServices.items.map((item) => (
              <div key={item.id} className="p-5 glass-subtle rounded-2xl space-y-1.5">
                <div className="font-semibold text-sm">{item.title}</div>
                <p className="text-xs text-stone-500 leading-relaxed">{item.description}</p>
              </div>
            ))}
          </div>
        </section>
      )}

      {/* 6. Team Introduction */}
      {about.team.published && about.team.members.length > 0 && (
        <section className="space-y-6">
          <div>
            <div className="text-xs uppercase tracking-[0.18em] text-stone-500">People Behind The House</div>
            <h2 className="font-display text-3xl font-semibold mt-1">{about.team.heading}</h2>
          </div>
          <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-6">
            {about.team.members.map((m) => (
              <div key={m.id} className="p-5 glass-panel rounded-2xl space-y-3">
                {m.imageUrl ? (
                  <img
                    src={m.imageUrl}
                    alt={m.name}
                    className="w-16 h-16 rounded-full object-cover border border-white/50 dark:border-white/15"
                  />
                ) : (
                  <div className="w-14 h-14 rounded-full bg-stone-950/90 dark:bg-white/90 text-white dark:text-stone-950 flex items-center justify-center font-display text-xl font-semibold">
                    {m.name
                      .split(' ')
                      .map((n) => n[0])
                      .slice(0, 2)
                      .join('')}
                  </div>
                )}
                <div>
                  <div className="font-semibold text-sm">{m.name}</div>
                  <div className="text-xs text-stone-500">{m.role}</div>
                </div>
                <p className="text-xs text-stone-600 dark:text-stone-400 leading-relaxed">{m.bio}</p>
              </div>
            ))}
          </div>
        </section>
      )}

      {/* 7. Business Images & Gallery */}
      {about.gallery.published && about.gallery.items.length > 0 && (
        <section className="space-y-6">
          <div>
            <div className="text-xs uppercase tracking-[0.18em] text-stone-500">Inside The Studio</div>
            <h2 className="font-display text-3xl font-semibold mt-1">{about.gallery.heading}</h2>
          </div>
          <div className="grid md:grid-cols-3 gap-6">
            {about.gallery.items.map((g) => (
              <figure key={g.id} className="glass-panel rounded-2xl overflow-hidden">
                {g.imageUrl ? (
                  <img src={g.imageUrl} alt={g.title} className="w-full aspect-[4/3] object-cover" />
                ) : (
                  <div className="w-full aspect-[4/3] bg-stone-200/40 dark:bg-white/[0.04] flex items-center justify-center p-6 text-center">
                    <span className="font-display text-2xl text-stone-700 dark:text-stone-300">{g.title}</span>
                  </div>
                )}
                <figcaption className="p-4 space-y-1">
                  <div className="font-semibold text-sm">{g.title}</div>
                  <p className="text-xs text-stone-500">{g.caption}</p>
                </figcaption>
              </figure>
            ))}
          </div>
        </section>
      )}

      {/* 8. Social Media Links */}
      {about.social.published && socialItems.length > 0 && (
        <section className="glass-panel rounded-2xl p-6 flex flex-wrap items-center justify-between gap-4">
          <div>
            <h2 className="font-display text-2xl font-semibold">{about.social.heading}</h2>
            <p className="text-xs text-stone-500">Follow SL Enterprises &amp; Shauq Libaas drops and lookbooks.</p>
          </div>
          <div className="flex flex-wrap gap-2">
            {socialItems.map((s) => {
              const Icon = s.icon;
              return (
                <a
                  key={s.label}
                  href={s.url}
                  target="_blank"
                  rel="noreferrer"
                  className="inline-flex items-center gap-1.5 px-4 py-2 text-xs font-medium glass-subtle rounded-xl hover:bg-white/80 dark:hover:bg-white/10"
                >
                  <Icon className="w-3.5 h-3.5" />
                  {s.label}
                </a>
              );
            })}
          </div>
        </section>
      )}
    </div>
  );
}
