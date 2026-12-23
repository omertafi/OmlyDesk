/* ============================================================
   Mock fixtures — believable OmlyDesk data for demos before the
   real license server exists. Mutated in-memory by the mock client.
   ============================================================ */
import type { Device, License, Plan, User } from './types';

export const plans: Plan[] = [
  {
    id: 'pln_free',
    name: 'المجانية',
    priceMonthly: 0,
    currency: 'AED',
    maxDevices: 2,
    maxConcurrent: 1,
    features: ['جهازان كحد أقصى', 'جلسة واحدة متزامنة', 'نقل ملفات أساسي'],
    activeUsers: 184,
    isPublic: true,
  },
  {
    id: 'pln_pro',
    name: 'الاحترافية',
    priceMonthly: 49,
    currency: 'AED',
    maxDevices: 10,
    maxConcurrent: 3,
    features: ['10 أجهزة', '3 جلسات متزامنة', 'نقل ملفات غير محدود', 'دفتر عناوين', 'دعم ذو أولوية'],
    activeUsers: 96,
    isPublic: true,
  },
  {
    id: 'pln_business',
    name: 'الأعمال',
    priceMonthly: 149,
    currency: 'AED',
    maxDevices: 50,
    maxConcurrent: 10,
    features: ['50 جهازًا', '10 جلسات متزامنة', 'إدارة فريق', 'سجل تدقيق', 'نطاق مخصّص', 'دعم على مدار الساعة'],
    activeUsers: 23,
    isPublic: true,
  },
  {
    id: 'pln_enterprise',
    name: 'المؤسسات',
    priceMonthly: 399,
    currency: 'AED',
    maxDevices: 250,
    maxConcurrent: 40,
    features: ['250 جهازًا', '40 جلسة متزامنة', 'خادم اتصال خاص', 'تكامل SSO', 'مدير حساب مخصّص'],
    activeUsers: 5,
    isPublic: false,
  },
];

export const users: User[] = [
  { id: 'usr_01', name: 'محمد الألفي', email: 'mohamed.elalfi@omly.finance', planId: 'pln_business', planName: 'الأعمال', status: 'active', devicesCount: 6, createdAt: '2026-01-03T08:12:00Z', lastSeenAt: '2026-12-24T06:40:00Z' },
  { id: 'usr_02', name: 'سارة النعيمي', email: 'sara.alnuaimi@skinova.ae', planId: 'pln_pro', planName: 'الاحترافية', status: 'active', devicesCount: 3, createdAt: '2026-02-18T10:30:00Z', lastSeenAt: '2026-12-24T05:10:00Z' },
  { id: 'usr_03', name: 'خالد المرزوقي', email: 'khaled@space-re.ae', planId: 'pln_pro', planName: 'الاحترافية', status: 'active', devicesCount: 4, createdAt: '2026-03-02T09:00:00Z', lastSeenAt: '2026-12-23T19:22:00Z' },
  { id: 'usr_04', name: 'ليلى حسن', email: 'laila.h@dibo-auto.ae', planId: 'pln_free', planName: 'المجانية', status: 'active', devicesCount: 2, createdAt: '2026-04-11T14:45:00Z', lastSeenAt: '2026-12-22T11:05:00Z' },
  { id: 'usr_05', name: 'عبدالعزيز خلفاني', email: 'aziz@akts.ae', planId: 'pln_free', planName: 'المجانية', status: 'suspended', devicesCount: 1, createdAt: '2026-05-20T07:20:00Z', lastSeenAt: '2026-11-30T08:00:00Z' },
  { id: 'usr_06', name: 'نورة الشامسي', email: 'noura@almubarak-tex.ae', planId: 'pln_business', planName: 'الأعمال', status: 'active', devicesCount: 9, createdAt: '2026-06-01T12:00:00Z', lastSeenAt: '2026-12-24T07:02:00Z' },
  { id: 'usr_07', name: 'يوسف إبراهيم', email: 'yousef@altareeq.ae', planId: 'pln_pro', planName: 'الاحترافية', status: 'active', devicesCount: 3, createdAt: '2026-06-14T16:10:00Z', lastSeenAt: '2026-12-21T13:40:00Z' },
  { id: 'usr_08', name: 'مريم القاسمي', email: 'maryam@neva-salon.ae', planId: 'pln_free', planName: 'المجانية', status: 'pending', devicesCount: 0, createdAt: '2026-12-20T09:15:00Z', lastSeenAt: null },
  { id: 'usr_09', name: 'أحمد السويدي', email: 'ahmed@manasota.ae', planId: 'pln_pro', planName: 'الاحترافية', status: 'active', devicesCount: 5, createdAt: '2026-07-22T11:30:00Z', lastSeenAt: '2026-12-24T04:55:00Z' },
  { id: 'usr_10', name: 'فاطمة الزرعوني', email: 'fatima@alwahdadebt.ae', planId: 'pln_business', planName: 'الأعمال', status: 'active', devicesCount: 7, createdAt: '2026-08-09T08:40:00Z', lastSeenAt: '2026-12-23T22:18:00Z' },
  { id: 'usr_11', name: 'راشد بن سالم', email: 'rashed@faris249.ae', planId: 'pln_free', planName: 'المجانية', status: 'active', devicesCount: 1, createdAt: '2026-09-15T15:00:00Z', lastSeenAt: '2026-12-19T10:00:00Z' },
  { id: 'usr_12', name: 'هند العتيبة', email: 'hind@gpec-club.ae', planId: 'pln_enterprise', planName: 'المؤسسات', status: 'active', devicesCount: 18, createdAt: '2026-02-01T06:00:00Z', lastSeenAt: '2026-12-24T06:58:00Z' },
];

export const devices: Device[] = [
  { id: 'dev_01', deviceId: '583 912 004', alias: 'مكتب المحاسبة — الرئيسي', platform: 'windows', owner: 'mohamed.elalfi@omly.finance', status: 'online', version: '1.3.2', lastConnectAt: '2026-12-24T06:40:00Z', ip: '94.56.102.11' },
  { id: 'dev_02', deviceId: '771 204 889', alias: 'لابتوب سارة', platform: 'macos', owner: 'sara.alnuaimi@skinova.ae', status: 'online', version: '1.3.2', lastConnectAt: '2026-12-24T05:10:00Z', ip: '188.9.44.70' },
  { id: 'dev_03', deviceId: '410 663 275', alias: 'جهاز الاستقبال', platform: 'windows', owner: 'khaled@space-re.ae', status: 'offline', version: '1.2.9', lastConnectAt: '2026-12-23T19:22:00Z', ip: '91.74.20.3' },
  { id: 'dev_04', deviceId: '902 118 540', alias: 'كمبيوتر المعرض', platform: 'windows', owner: 'laila.h@dibo-auto.ae', status: 'offline', version: '1.3.0', lastConnectAt: '2026-12-22T11:05:00Z', ip: '217.165.8.19' },
  { id: 'dev_05', deviceId: '336 890 712', alias: 'هاتف نورة', platform: 'android', owner: 'noura@almubarak-tex.ae', status: 'online', version: '1.3.2', lastConnectAt: '2026-12-24T07:02:00Z', ip: '185.3.147.22' },
  { id: 'dev_06', deviceId: '128 475 063', alias: 'سيرفر الطريق السهل', platform: 'linux', owner: 'yousef@altareeq.ae', status: 'online', version: '1.3.1', lastConnectAt: '2026-12-24T03:30:00Z', ip: '45.86.200.9' },
  { id: 'dev_07', deviceId: '659 034 281', alias: 'جهاز غير معروف', platform: 'windows', owner: 'aziz@akts.ae', status: 'blocked', version: '1.1.8', lastConnectAt: '2026-11-30T08:00:00Z', ip: '103.22.11.4', blockedReason: 'محاولات دخول مشبوهة متكررة', blockedAt: '2026-12-01T09:00:00Z' },
  { id: 'dev_08', deviceId: '774 500 193', alias: 'آيباد مريم', platform: 'ios', owner: 'maryam@neva-salon.ae', status: 'offline', version: '1.3.2', lastConnectAt: null, ip: null },
  { id: 'dev_09', deviceId: '201 889 346', alias: 'محطة عمل ٢', platform: 'windows', owner: 'ahmed@manasota.ae', status: 'online', version: '1.3.2', lastConnectAt: '2026-12-24T04:55:00Z', ip: '94.200.15.88' },
  { id: 'dev_10', deviceId: '845 627 019', alias: 'جهاز الإدارة', platform: 'macos', owner: 'fatima@alwahdadebt.ae', status: 'online', version: '1.3.2', lastConnectAt: '2026-12-23T22:18:00Z', ip: '62.149.3.40' },
  { id: 'dev_11', deviceId: '390 712 558', alias: 'جهاز مُنتحل', platform: 'windows', owner: 'unknown@—', status: 'blocked', version: '0.9.4', lastConnectAt: '2026-12-10T02:14:00Z', ip: '45.155.205.233', blockedReason: 'إصدار عميل غير مدعوم / مشبوه', blockedAt: '2026-12-10T02:20:00Z' },
  { id: 'dev_12', deviceId: '506 234 877', alias: 'سيرفر النادي', platform: 'linux', owner: 'hind@gpec-club.ae', status: 'online', version: '1.3.2', lastConnectAt: '2026-12-24T06:58:00Z', ip: '51.75.33.12' },
];

export const licenses: License[] = [
  { id: 'lic_01', code: 'OMLY-7F3A-9K2D-QX01', planId: 'pln_business', planName: 'الأعمال', status: 'active', seats: 50, usedSeats: 31, assignedTo: 'mohamed.elalfi@omly.finance', createdAt: '2026-01-02T08:00:00Z', expiresAt: '2027-01-02T08:00:00Z' },
  { id: 'lic_02', code: 'OMLY-3B88-LM41-77PA', planId: 'pln_pro', planName: 'الاحترافية', status: 'active', seats: 10, usedSeats: 4, assignedTo: 'sara.alnuaimi@skinova.ae', createdAt: '2026-02-18T10:00:00Z', expiresAt: '2027-02-18T10:00:00Z' },
  { id: 'lic_03', code: 'OMLY-9QZ2-44TK-10BB', planId: 'pln_enterprise', planName: 'المؤسسات', status: 'active', seats: 250, usedSeats: 118, assignedTo: 'hind@gpec-club.ae', createdAt: '2026-02-01T06:00:00Z', expiresAt: '2027-02-01T06:00:00Z' },
  { id: 'lic_04', code: 'OMLY-55HG-8KD0-ZP29', planId: 'pln_pro', planName: 'الاحترافية', status: 'unused', seats: 10, usedSeats: 0, assignedTo: null, createdAt: '2026-12-15T09:00:00Z', expiresAt: null },
  { id: 'lic_05', code: 'OMLY-1XW7-66RN-QA40', planId: 'pln_pro', planName: 'الاحترافية', status: 'unused', seats: 10, usedSeats: 0, assignedTo: null, createdAt: '2026-12-15T09:00:00Z', expiresAt: null },
  { id: 'lic_06', code: 'OMLY-02MP-7781-KD55', planId: 'pln_business', planName: 'الأعمال', status: 'expired', seats: 50, usedSeats: 0, assignedTo: 'khaled@space-re.ae', createdAt: '2025-11-01T06:00:00Z', expiresAt: '2026-11-01T06:00:00Z' },
  { id: 'lic_07', code: 'OMLY-8TR3-90LA-55CX', planId: 'pln_free', planName: 'المجانية', status: 'revoked', seats: 2, usedSeats: 0, assignedTo: 'aziz@akts.ae', createdAt: '2026-05-20T07:00:00Z', expiresAt: null },
  { id: 'lic_08', code: 'OMLY-6N4K-22QW-PL08', planId: 'pln_business', planName: 'الأعمال', status: 'active', seats: 50, usedSeats: 12, assignedTo: 'fatima@alwahdadebt.ae', createdAt: '2026-08-09T08:00:00Z', expiresAt: '2027-08-09T08:00:00Z' },
];
