import { z } from 'astro/zod';

const text = z.string().trim().min(1);
const httpsUrl = z.url().startsWith('https://');
const references = z.array(z.object({ label: text, href: httpsUrl }));

/**
 * Yeni yayın = `releases` listesine tek satır. Yalnız "yayında" satırı bağlantı taşır.
 * `note` aynı uygulamanın mağazadaki biçimini anlatır (ör. yazdırılabilir set).
 */
const release = z.discriminatedUnion('state', [
  z.strictObject({ platform: text, app: text, state: z.literal('yayında'), note: text.optional(), href: httpsUrl }),
  z.strictObject({ platform: text, app: text, state: z.enum(['incelemede', 'iç denemede']), note: text.optional() }),
]);

const progress = z.strictObject({
  /** Durumun son kontrol edildiği gün (YYYY-AA-GG). */
  checked: z.iso.date(),
  apps: z.array(z.strictObject({ id: text.regex(/^[a-z0-9-]+$/), name: text, web: httpsUrl.optional() })).min(1),
  members: z.array(text),
  releases: z.array(release),
});

export const guideSchema = z.object({
  title: text, lead: text, date: text,
  sections: z.array(z.object({ title: text, items: z.array(text).min(1), links: references })),
  steps: z.array(text).min(1),
  platforms: z.array(z.object({
    name: text, group: text, status: z.enum(['Uygun', 'Koşullu', 'Dağıtım', 'Uygun değil', 'Belirsiz']),
    account: text, payout: text, fee: text, price: text, pack: text, links: references.min(1),
  })).min(40),
  progress,
}).superRefine(({ platforms, progress: { apps, members, releases } }, context) => {
  const fail = (path: PropertyKey[], message: string) =>
    context.addIssue({ code: 'custom', path: ['progress', ...path], message });
  const unique = (values: string[], path: string) => values.forEach((value, index) => {
    if (values.indexOf(value) !== index) fail([path, index], `Yinelenen kayıt: ${value}`);
  });
  const names = new Set(platforms.map(item => item.name));
  const ids = new Set(apps.map(item => item.id));
  unique(apps.map(item => item.id), 'apps');
  unique(members, 'members');
  unique(releases.map(item => `${item.platform} / ${item.app}`), 'releases');
  members.forEach((name, index) => {
    if (!names.has(name)) fail(['members', index], `Bilinmeyen platform: ${name}`);
  });
  releases.forEach((item, index) => {
    if (!ids.has(item.app)) fail(['releases', index, 'app'], `Bilinmeyen uygulama kimliği: ${item.app}`);
    if (!members.includes(item.platform)) fail(['releases', index, 'platform'], `Üye olunmayan platform: ${item.platform}`);
  });
});
