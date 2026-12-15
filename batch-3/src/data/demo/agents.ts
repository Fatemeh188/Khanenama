import type { DemoAgent } from "./types";

// ⚠️ داده‌ی نمایشی — افراد و آژانس‌ها واقعی نیستند.
export const DEMO_AGENTS: DemoAgent[] = [
  { id: "amir-hosseini", name: "امیر حسینی", agency: "بنگاه املاک پارسیان", photo: "/demo/agents/a1.jpg", rating: 4.9, reviewCount: 289, experienceYears: 12, activeListings: 35,
    neighborhoods: ["سعادت‌آباد", "شهرک غرب"], services: ["sale", "invest"], verified: true, topOfMonth: false,
    bio: "مشاور املاک با تمرکز بر خرید و فروش آپارتمان در غرب تهران و مشاوره‌ی سرمایه‌گذاری." },
  { id: "sara-mohammadi", name: "سارا محمدی", agency: "مشاوران املاک آریانا", photo: "/demo/agents/a2.jpg", rating: 4.8, reviewCount: 197, experienceYears: 8, activeListings: 24,
    neighborhoods: ["نیاوران", "پاسداران"], services: ["sale", "rent"], verified: true,
    bio: "همراه خریداران و مستأجران در شمال شرق تهران؛ تمرکز بر شفافیت قیمت و مذاکره‌ی منصفانه." },
  { id: "ali-rezaei", name: "علی رضایی", agency: "املاک رویال", photo: "/demo/agents/a3.jpg", rating: 4.7, reviewCount: 154, experienceYears: 10, activeListings: 27,
    neighborhoods: ["ونک", "جردن"], services: ["sale", "rent"], verified: true,
    bio: "ده سال تجربه در بازار مسکن مرکز و شمال تهران، ویژه‌ی خانواده‌ها." },
  { id: "mehdi-karimi", name: "مهدی کریمی", agency: "مشاور املاک شهرزاد", photo: "/demo/agents/a4.jpg", rating: 4.7, reviewCount: 126, experienceYears: 7, activeListings: 18,
    neighborhoods: ["قیطریه", "زعفرانیه"], services: ["rent", "invest"], verified: true,
    bio: "متخصص اجاره و رهن در قیطریه و زعفرانیه." },
  { id: "parisa-naderi", name: "پریسا نادری", agency: "املاک باران", photo: "/demo/agents/a5.jpg", rating: 4.8, reviewCount: 143, experienceYears: 9, activeListings: 21,
    neighborhoods: ["جنت‌آباد", "شهرک غرب"], services: ["sale", "rent"], verified: false,
    bio: "مشاور املاک در غرب تهران. (در انتظار تأیید ناظر)" },
  { id: "reza-amini", name: "رضا امینی", agency: "مشاوران املاک سپهر", photo: "/demo/agents/a6.jpg", rating: 4.9, reviewCount: 207, experienceYears: 11, activeListings: 30,
    neighborhoods: ["تجریش", "نیاوران", "زعفرانیه"], services: ["sale", "invest"], verified: true,
    bio: "تخصص در ویلا و ملک لوکس شمال تهران." },
  { id: "negin-ahmadi", name: "نگین احمدی", agency: "بنگاه املاک نگین", photo: "/demo/agents/top.jpg", rating: 5.0, reviewCount: 352, experienceYears: 14, activeListings: 41,
    neighborhoods: ["سعادت‌آباد", "جردن", "زعفرانیه"], services: ["sale", "rent", "invest"], verified: true, topOfMonth: true,
    bio: "مشاور برتر ماه با بیشترین امتیاز کاربران." },
];

export const getAgent = (id: string) => DEMO_AGENTS.find((a) => a.id === id);
export const TOP_AGENT = DEMO_AGENTS.find((a) => a.topOfMonth) as DemoAgent;
