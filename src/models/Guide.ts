import type { CollectionEntry } from 'astro:content';
import { Entity } from './Entity';

type GuideData = CollectionEntry<'guide'>['data'] & { id: string };
type ReleaseState = GuideData['progress']['releases'][number]['state'];

export class Guide extends Entity<GuideData> {
  constructor(data: GuideData) {
    super(data);
  }

  get content() { return this.data; }
  get groups() { return [...new Set(this.data.platforms.map(item => item.group))]; }
  get statuses() { return [...new Set(this.data.platforms.map(item => item.status))]; }

  /** Her platforma üyelik ve yayın durumunu ekler. */
  get platforms() {
    return this.data.platforms.map(item => ({
      ...item,
      member: this.data.progress.members.includes(item.name),
      live: this.releases('yayında', item.name),
      review: this.releases('incelemede', item.name),
      trial: this.releases('iç denemede', item.name),
    }));
  }

  /** Sayfanın üstündeki toplamlar. Hiçbiri elle yazılmaz. */
  get totals() {
    const { apps, members, checked } = this.data.progress;
    return {
      apps: apps.length,
      platforms: this.data.platforms.length,
      members: members.length,
      web: apps.flatMap(app => app.web ? [{ label: app.name, href: app.web }] : []),
      live: this.releases('yayında').length,
      review: this.releases('incelemede').length,
      checked,
      checkedLabel: new Intl.DateTimeFormat('tr-TR', { dateStyle: 'full', timeZone: 'UTC' }).format(new Date(checked)) + ' günü',
    };
  }

  private releases(state: ReleaseState, platform?: string) {
    const { apps, releases } = this.data.progress;
    return releases
      .filter(item => item.state === state && (!platform || item.platform === platform))
      .map(item => {
        const name = apps.find(app => app.id === item.app)!.name;
        return { label: item.note ? `${name} (${item.note})` : name, href: item.state === 'yayında' ? item.href : undefined };
      });
  }
}
