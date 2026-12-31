import { defineCollection } from 'astro:content'
import { file } from 'astro/loaders'
import { z } from 'astro/zod'

/**
 * İçerik önce JSON'da yaşar; burada doğrulanır (derleme sırasında), Model sınıflarına buradan akar.
 * Yeni içerik = yalnızca JSON değişikliği. Şema ihlali derlemeyi durdurur.
 */
const ordered = { order: z.number().int().positive() }
const link = z.object({ label: z.string(), href: z.string() })

const json = (name: string) => file(`src/content/${name}.json`)

const text = z.string().trim().min(1)
const identityGroup = z.object({
  title: text, lead: text, link: z.object({ label: text, href: text.regex(/^\//) }),
  items: z.array(z.object({ name: text, detail: text.optional() })).min(1),
})
const service = z.object({
  slug: text.regex(/^[a-z0-9-]+$/), title: text, symptom: text,
  decision: text, scope:text, work: text, owner: text, measure: text,
})

const references = z.array(z.object({ label: text, href: z.url().startsWith('https://') }))
export const collections = {
  guide: defineCollection({
    loader: json('guide'),
    schema: z.object({
      title: text, lead: text, date: text,
      sections: z.array(z.object({ title: text, items: z.array(text).min(1), links: references })),
      steps: z.array(text).min(1),
      platforms: z.array(z.object({
        name: text, group: text, status: z.enum(['Uygun', 'Koşullu', 'Dağıtım', 'Uygun değil', 'Belirsiz']),
        account: text, payout: text, fee: text, price: text, pack: text, links: references.min(1),
      })).min(40),
    }),
  }),
  desks: defineCollection({ loader:json('desks'),schema:z.object({ title:text, intro:text,labels:z.array(text).length(3) }) }),
  journal: defineCollection({ loader:json('journal'),schema:z.object({
    ...ordered, category:text, service:z.string(), slug:text.regex(/^[a-z0-9-]+$/), title:text, lead:text,parts:z.array(text).length(3),
    calc:z.object({ first:text, second:text,a:z.number().positive(),b:z.number().positive(),unit:text,op:z.enum(['ratio','multiply','minus','ceil','floor','hours','months']) }).optional()
  }) }),
  advisory: defineCollection({
    loader: json('advisory'),
    schema: z.object({
      name: text, company: text, headline: text, intro: text, lead: text,
      teamTitle: text, team: text, processTitle: text, contactTitle: text, contact: text,
      /**
       * Yöneticilik, danışmanlık ve ürünler eşit ağırlıkta üç grup. Unvan profile.jobTitle alanından gelir.
       * Ana sayfada kapak unvanı ve `text` cümlesini taşır, bölüm `heading` başlığını kullanır.
       * Profil sayfasında bölüm unvanı ve `text` cümlesini taşır. `description` ana sayfanın arama açıklamasıdır.
       */
      identity: z.object({ heading: text, description: text.max(170), text, groups: z.array(identityGroup).length(3) }),
      example: z.object({title:text, decision:text, options:z.array(text).length(2), measure:text}),
      steps: z.array(z.object({title:text, text})).min(1),
      groups: z.array(z.object({title:text, services:z.array(service).min(1)})).min(1),
    }).refine(data => {
      const slugs = data.groups.flatMap(group => group.services.map(item => item.slug))
      return new Set(slugs).size === slugs.length
    }, 'Hizmet adresleri benzersiz olmalı'),
  }),
  profile: defineCollection({
    loader: json('profile'),
    schema: z.object({
      name: z.string(), jobTitle: z.string(), org: z.string(), orgUrl: z.url(), city: z.string(),
      github: z.url(), githubOrg: z.url(), email: z.email(), siteUrl: z.url(),
      /** Yalnız kişisel profiller. Kuruluş hesabı buraya girmez. */
      sameAs: z.array(z.url()).min(1),
      seo: z.object({ title: z.string().max(70), description: z.string().max(170) }),
    }),
  }),
  sections: defineCollection({
    loader: json('sections'),
    schema: z.object({
      eyebrow: z.string(), title: z.string(), lead: z.string().optional(), hint: z.string().optional(),
      seoTitle: z.string().optional(), seoDescription: z.string().optional(),
    }),
  }),
  nav: defineCollection({ loader: json('nav'), schema: z.object({ ...ordered, label: z.string(), href: z.string() }) }),
  hero: defineCollection({
    loader: json('hero'),
    schema: z.object({ kicker: z.string(), lines: z.array(z.string()).length(3), lead: z.string(), primary: link, secondary: link }),
  }),
  manifesto: defineCollection({ loader: json('manifesto'), schema: z.object({ text: z.string(), sub: z.string() }) }),
  acts: defineCollection({
    loader: json('acts'),
    schema: z.object({
      ...ordered, kicker: z.string(), title: z.string(), text: z.string(), note: z.string(), alt: z.string(),
      /** Kod sahnesi: gösterilecek gerçek kaynak dosyası ve satır aralığı (derleme sırasında okunur). */
      source: z.object({ file: z.string(), from: z.number().int().positive(), to: z.number().int().positive(), lang: z.enum(['ts', 'tsx', 'js', 'json', 'css', 'html']) }).optional(),
      /** Ajan sahnesi: istek, plan, araç çağrıları ve sonuç. */
      flow: z.array(z.object({ kind: z.enum(['prompt', 'plan', 'tool', 'result']), text: z.string(), meta: z.string().optional() })).optional(),
      checks: z.array(z.string()).optional(),
    }),
  }),
  stages: defineCollection({
    loader: json('stages'),
    schema: z.object({ ...ordered, word: z.string(), title: z.string(), text: z.string() }),
  }),
  services: defineCollection({
    loader: json('services'),
    schema: z.object({ ...ordered, title: z.string(), text: z.string(), tags: z.array(z.string()).min(1) }),
  }),
  process: defineCollection({
    loader: json('process'),
    schema: z.object({ ...ordered, title: z.string(), text: z.string() }),
  }),
  works: defineCollection({
    loader: json('works'),
    schema: z.object({
      ...ordered, title: z.string(), text: z.string(), meta: z.string(), tags: z.array(z.string()),
      href: z.url(), wide: z.boolean().default(false),
    }),
  }),
  stats: defineCollection({
    loader: json('stats'),
    schema: z.object({ ...ordered, value: z.number(), suffix: z.string(), label: z.string() }),
  }),
  principles: defineCollection({
    loader: json('principles'),
    schema: z.object({ ...ordered, title: z.string(), text: z.string() }),
  }),
  faq: defineCollection({ loader: json('faq'), schema: z.object({ ...ordered, q: z.string(), a: z.string() }) }),
  ticker: defineCollection({ loader: json('ticker'), schema: z.object({ items: z.array(z.string()).min(4) }) }),
  sources: defineCollection({
    loader: json('sources'),
    schema: z.object({
      name: z.string(),
      category: z.string(),
      subcategory: z.string().nullable(),
      group: z.enum(['ana', 'ayrica']),
      description: z.string(),
      snippets: z.array(z.object({ lang: z.string(), code: z.string() })),
      scenario: z.string().nullable(),
    }),
  }),
}
