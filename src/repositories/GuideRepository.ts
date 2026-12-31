import type { CollectionEntry } from 'astro:content';
import { ContentRepository } from './ContentRepository';
import { Guide } from '../models/Guide';

export class GuideRepository extends ContentRepository {
  async load(): Promise<Guide> {
    return new Guide(await this.first<CollectionEntry<'guide'>['data']>('guide'));
  }
}
