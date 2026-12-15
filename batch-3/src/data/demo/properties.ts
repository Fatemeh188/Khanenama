import type { DemoProperty } from "./types";

const B = 1_000_000_000;
const M = 1_000_000;
const desc = "آگهی نمایشی برای نمایش طراحی صفحه. اطلاعات این ملک واقعی نیست و فقط برای آزمایش رابط کاربری استفاده می‌شود.";

// ⚠️ داده‌ی نمایشی — هیچ‌کدام از این املاک واقعی نیستند.
export const DEMO_PROPERTIES: DemoProperty[] = [
  { id: "p-saadat-140", title: "آپارتمان مدرن در سعادت‌آباد", kind: "apartment", transaction: "SALE", city: "تهران", neighborhood: "سعادت‌آباد", district: 2,
    area: 140, bedrooms: 3, floor: 4, totalFloors: 5, age: 3, price: 14 * B, amenities: ["parking", "elevator", "storage", "balcony"],
    images: ["/demo/properties/p1.jpg", "/demo/properties/p4.jpg"], featured: true, rating: 4.8, reviewCount: 28, agentId: "amir-hosseini", description: desc, publishedOrder: 12 },
  { id: "p-niavaran-350", title: "ویلا لوکس در نیاوران", kind: "villa", transaction: "SALE", city: "تهران", neighborhood: "نیاوران", district: 1,
    area: 350, bedrooms: 4, floor: null, totalFloors: 2, age: 6, price: 45 * B, amenities: ["parking", "storage", "balcony"],
    images: ["/demo/properties/p3.jpg"], featured: true, rating: 4.7, reviewCount: 15, agentId: "reza-amini", description: desc, publishedOrder: 11 },
  { id: "p-jordan-70", title: "آپارتمان نقلی در جردن", kind: "apartment", transaction: "SALE", city: "تهران", neighborhood: "جردن", district: 3,
    area: 70, bedrooms: 1, floor: 3, totalFloors: 6, age: 8, price: 6.2 * B, amenities: ["elevator", "parking"],
    images: ["/demo/properties/p9.jpg"], featured: false, rating: 4.6, reviewCount: 9, agentId: "ali-rezaei", description: desc, publishedOrder: 10 },
  { id: "p-nosaz-130", title: "آپارتمان ۱۳۰ متری نوساز، سعادت‌آباد", kind: "apartment", transaction: "SALE", city: "تهران", neighborhood: "سعادت‌آباد", district: 2,
    area: 130, bedrooms: 2, floor: 6, totalFloors: 8, age: 1, price: 15 * B, amenities: ["parking", "elevator", "storage"],
    images: ["/demo/properties/p8.jpg"], featured: true, rating: 4.7, reviewCount: 12, agentId: "negin-ahmadi", description: desc, publishedOrder: 9 },
  { id: "p-shahrak-250", title: "ویلا ۲۵۰ متری باغچه‌دار، شهرک غرب", kind: "villa", transaction: "SALE", city: "تهران", neighborhood: "شهرک غرب", district: 2,
    area: 250, bedrooms: 3, floor: null, totalFloors: 2, age: 10, price: 25 * B, amenities: ["parking", "storage"],
    images: ["/demo/properties/p3.jpg"], featured: true, rating: 4.5, reviewCount: 7, agentId: "parisa-naderi", description: desc, publishedOrder: 8 },
  { id: "p-janatabad-90", title: "آپارتمان ۹۰ متری خوش‌نقشه، جنت‌آباد", kind: "apartment", transaction: "SALE", city: "تهران", neighborhood: "جنت‌آباد", district: 5,
    area: 90, bedrooms: 1, floor: 2, totalFloors: 5, age: 12, price: 4.8 * B, amenities: ["parking"],
    images: ["/demo/properties/p7.jpg"], featured: false, rating: 4.4, reviewCount: 5, agentId: "parisa-naderi", description: desc, publishedOrder: 7 },
  { id: "p-ghaitarieh-120", title: "آپارتمان ۱۲۰ متری در قیطریه", kind: "apartment", transaction: "RENT", city: "تهران", neighborhood: "قیطریه", district: 1,
    area: 120, bedrooms: 3, floor: 3, totalFloors: 5, age: 5, deposit: 800 * M, monthlyRent: 35 * M, amenities: ["parking", "elevator"],
    images: ["/demo/properties/p4.jpg"], featured: false, rating: 4.7, reviewCount: 28, agentId: "mehdi-karimi", description: desc, publishedOrder: 6 },
  { id: "p-vanak-90", title: "آپارتمان ۹۰ متری در ونک", kind: "apartment", transaction: "RENT", city: "تهران", neighborhood: "ونک", district: 3,
    area: 90, bedrooms: 2, floor: 5, totalFloors: 9, age: 4, deposit: 500 * M, monthlyRent: 24 * M, amenities: ["parking", "elevator", "balcony"],
    images: ["/demo/properties/p2.jpg"], featured: true, rating: 4.8, reviewCount: 51, agentId: "ali-rezaei", description: desc, publishedOrder: 13 },
  { id: "p-zafaraniyeh-140", title: "آپارتمان ۱۴۰ متری در زعفرانیه", kind: "apartment", transaction: "RENT", city: "تهران", neighborhood: "زعفرانیه", district: 1,
    area: 140, bedrooms: 3, floor: 7, totalFloors: 10, age: 2, deposit: 2 * B, monthlyRent: 60 * M, amenities: ["parking", "elevator", "storage", "balcony"],
    images: ["/demo/properties/p1.jpg"], featured: true, rating: 4.9, reviewCount: 37, agentId: "negin-ahmadi", description: desc, publishedOrder: 5 },
  { id: "p-shahrak-75", title: "آپارتمان ۷۵ متری در شهرک غرب", kind: "apartment", transaction: "RENT", city: "تهران", neighborhood: "شهرک غرب", district: 2,
    area: 75, bedrooms: 1, floor: 2, totalFloors: 6, age: 7, deposit: 400 * M, monthlyRent: 20 * M, amenities: ["parking", "elevator"],
    images: ["/demo/properties/p5.jpg"], featured: false, rating: 4.5, reviewCount: 14, agentId: "amir-hosseini", description: desc, publishedOrder: 4 },
  { id: "p-pasdaran-110", title: "آپارتمان ۱۱۰ متری در پاسداران", kind: "apartment", transaction: "RENT", city: "تهران", neighborhood: "پاسداران", district: 3,
    area: 110, bedrooms: 2, floor: 4, totalFloors: 7, age: 6, deposit: 600 * M, monthlyRent: 28 * M, amenities: ["parking", "elevator", "balcony"],
    images: ["/demo/properties/p6.jpg"], featured: false, rating: 4.6, reviewCount: 19, agentId: "sara-mohammadi", description: desc, publishedOrder: 3 },
  { id: "p-niavaran-130", title: "آپارتمان ۱۳۰ متری در نیاوران", kind: "apartment", transaction: "FULL_DEPOSIT", city: "تهران", neighborhood: "نیاوران", district: 1,
    area: 130, bedrooms: 3, floor: 3, totalFloors: 4, age: 9, deposit: 6 * B, amenities: ["parking", "storage"],
    images: ["/demo/properties/p2.jpg"], featured: false, rating: 4.6, reviewCount: 11, agentId: "sara-mohammadi", description: desc, publishedOrder: 2 },
  { id: "p-tajrish-95", title: "آپارتمان ۹۵ متری در تجریش", kind: "apartment", transaction: "FULL_DEPOSIT", city: "تهران", neighborhood: "تجریش", district: 1,
    area: 95, bedrooms: 2, floor: 2, totalFloors: 5, age: 11, deposit: 4.2 * B, amenities: ["parking", "elevator"],
    images: ["/demo/properties/p9.jpg"], featured: false, rating: 4.4, reviewCount: 6, agentId: "reza-amini", description: desc, publishedOrder: 1 },
];

export { NEIGHBORHOOD_NAMES as NEIGHBORHOODS } from "../neighborhoods";

export const getProperty = (id: string) => DEMO_PROPERTIES.find((p) => p.id === id);
