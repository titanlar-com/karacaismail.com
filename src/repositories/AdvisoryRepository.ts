import { Article, type Entry, type Desk } from '../models/Article'
import type { CollectionEntry } from 'astro:content'
import { Advisory } from '../models/Advisory'
import { Profile, type ProfileData } from '../models/Profile'
import { ContentRepository } from './ContentRepository'

export class AdvisoryRepository extends ContentRepository {
  async load() {
    const advisory = new Advisory(await this.first<CollectionEntry<'advisory'>['data']>('advisory'))
    const profile = Profile.from(await this.first<ProfileData>('profile'))
    const desks=await this.rows<Desk>('desks')
    const articles=(await this.rows<Entry>('journal')).sort((a,b)=>a.order-b.order).map(r=>new Article(r))
    for (const {row} of articles) {
      if (!desks.some(d=>d.id===row.category) || (row.service && !advisory.services.some(s=>s.slug===row.service))) throw Error('İçerik bağlantısı eksik '+row.id)
    }
    return { advisory, profile, desks, articles }
  }
}
