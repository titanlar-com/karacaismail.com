import type { CollectionEntry } from 'astro:content'
import { Entity } from './Entity'
export type Entry = CollectionEntry<'journal'>['data'] & {id:string}
export type Desk = CollectionEntry<'desks'>['data'] & {id:string}
export class Article extends Entity<Entry> {
  constructor(row: Entry) { super(row) }
  get row(){return this.data}
  get path(){return '/'+this.data.category+'/'+this.data.slug}
  get art(){return this.data.order%3}
}
