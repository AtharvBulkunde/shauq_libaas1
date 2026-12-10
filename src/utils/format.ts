export function formatINR(paise: number): string {
  const safe = Number.isFinite(paise) ? Math.round(paise) : 0;
  const rupees = safe / 100;
  return new Intl.NumberFormat('en-IN', {
    style: 'currency',
    currency: 'INR',
    maximumFractionDigits: safe % 100 === 0 ? 0 : 2,
  }).format(rupees);
}

export function formatShortDate(iso: string): string {
  try {
    return new Date(iso).toLocaleDateString('en-IN', {
      day: '2-digit',
      month: 'short',
      year: 'numeric',
    });
  } catch {
    return iso;
  }
}

export function formatDateTime(iso: string): string {
  try {
    return new Date(iso).toLocaleString('en-IN', {
      day: '2-digit',
      month: 'short',
      year: 'numeric',
      hour: '2-digit',
      minute: '2-digit',
    });
  } catch {
    return iso;
  }
}

export type LanguageCode = 'en' | 'hi' | 'ar';

export const TRANSLATIONS: Record<
  LanguageCode,
  {
    dir: 'ltr' | 'rtl';
    navHome: string;
    navCatalog: string;
    navTrack: string;
    navSupport: string;
    navAdmin: string;
    bag: string;
    heroKicker: string;
    heroTitle: string;
    heroSubtitle: string;
    exploreCta: string;
    featuredHeading: string;
    soldOut: string;
    addToBag: string;
  }
> = {
  en: {
    dir: 'ltr',
    navHome: 'Atelier',
    navCatalog: 'Collection',
    navTrack: 'Track Order',
    navSupport: 'Concierge',
    navAdmin: 'Admin',
    bag: 'Bag',
    heroKicker: 'Autumn / Winter Architectural Edition',
    heroTitle: 'Sculptural objects built to gather patina.',
    heroSubtitle:
      'Carved Roman travertine, grade-5 titanium horology, and unlacquered brass foundry pieces crafted in small numbered batches.',
    exploreCta: 'Explore Collection',
    featuredHeading: 'Curated Objects',
    soldOut: 'Sold Out',
    addToBag: 'Add to Bag',
  },
  hi: {
    dir: 'ltr',
    navHome: 'अटेलियर',
    navCatalog: 'संग्रह',
    navTrack: 'ऑर्डर ट्रैक',
    navSupport: 'सहायता',
    navAdmin: 'प्रबंधन',
    bag: 'बैग',
    heroKicker: 'शरद / शीतकालीन वास्तुशिल्प संस्करण',
    heroTitle: 'स्थायी शिल्प और आधुनिक वास्तुशिल्प वस्तुएँ।',
    heroSubtitle:
      'इटालियन ट्रावर्टीन, ग्रेड-5 टाइटेनियम घड़ियाँ और ठोस पीतल से निर्मित सीमित संस्करण संग्रह।',
    exploreCta: 'संग्रह देखें',
    featuredHeading: 'चयनित वस्तुएँ',
    soldOut: 'स्टॉक समाप्त',
    addToBag: 'बैग में जोड़ें',
  },
  ar: {
    dir: 'rtl',
    navHome: 'الأتيليه',
    navCatalog: 'المجموعة',
    navTrack: 'تتبع الطلب',
    navSupport: 'الخدمة',
    navAdmin: 'الإدارة',
    bag: 'الحقيبة',
    heroKicker: 'الإصدار المعماري للخريف والشتاء',
    heroTitle: 'قطع معمارية منحوتة تدوم عبر الزمن.',
    heroSubtitle:
      'حجر الترافرتين المنحوت وساعات التيتانيوم والتحف النحاسية المصنوعة في دفعات محدودة مرقمة.',
    exploreCta: 'استكشف المجموعة',
    featuredHeading: 'قطع مختارة',
    soldOut: 'نفد المخزون',
    addToBag: 'أضف إلى الحقيبة',
  },
};
