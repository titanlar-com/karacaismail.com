import { Entity } from './Entity'
import type { CollectionEntry } from 'astro:content'

type Data = CollectionEntry<'advisory'>['data']
export type Service = Data['groups'][number]['services'][number]

export class Advisory extends Entity<Data & {id: string}> {
  constructor(row: Data & {id: string}) { super(row) }
  get content() { return this.data }
  get services() { return this.data.groups.flatMap(group => group.services) }
}
