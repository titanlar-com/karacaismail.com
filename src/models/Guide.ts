import type { CollectionEntry } from 'astro:content';
import { Entity } from './Entity';

type GuideData = CollectionEntry<'guide'>['data'] & { id: string };

export class Guide extends Entity<GuideData> {
  constructor(data: GuideData) {
    super(data);
  }

  get content() { return this.data; }
  get groups() { return [...new Set(this.data.platforms.map(item => item.group))]; }
  get statuses() { return [...new Set(this.data.platforms.map(item => item.status))]; }
}
