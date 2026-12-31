import { GuideRepository } from '../repositories/GuideRepository';

export class GuideViewModel {
  static async load() {
    const guide = await new GuideRepository().load();
    const [intro, ...sections] = guide.content.sections;
    return {
      ...guide.content,
      intro,
      sections,
      groups: guide.groups,
      statuses: guide.statuses,
    };
  }
}
