import type { CollectionEntry } from 'astro:content'
import { Advisory } from '../models/Advisory'
import { Profile, type ProfileData } from '../models/Profile'
import { ContentRepository } from './ContentRepository'

export class AdvisoryRepository extends ContentRepository {
  async load() {
    const advisory = new Advisory(await this.first<CollectionEntry<'advisory'>['data']>('advisory'))
    const profile = Profile.from(await this.first<ProfileData>('profile'))
    return { advisory, profile }
  }
}
