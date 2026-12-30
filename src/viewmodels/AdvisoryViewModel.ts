import { AdvisoryRepository } from '../repositories/AdvisoryRepository'
import type { Advisory, Service } from '../models/Advisory'
import type { Profile } from '../models/Profile'

export class AdvisoryViewModel {
  private constructor(private advisory: Advisory, private profile: Profile, readonly service?: Service) {}
  static async load(slug?: string) {
    const {advisory, profile} = await new AdvisoryRepository().load()
    const service = advisory.services.find(item => item.slug === slug)
    if (slug && !service) throw new Error('Bilinmeyen hizmet')
    return new AdvisoryViewModel(advisory, profile, service)
  }
  get data() { return this.advisory.content }
  get services() { return this.advisory.services }
  get title() { return (this.service?.title ?? this.data.headline) + ' | ' + this.data.name }
  get description() { return this.service?.decision ?? this.data.intro + ' ' + this.data.lead }
  get canonical() { return this.profile.siteUrl + (this.service ? '/hizmetler/' + this.service.slug : '/') }
  get image() { return this.profile.siteUrl + '/og.png' }
  get email() { return this.profile.email }
  get mailto() {
    const topic = this.service?.title ?? this.data.headline
    const body = ['Adım ve soyadım: ', 'Şirketim: ', 'Kurumsal e-posta adresim: ', 'Görüşmek istediğim konu: ' + (this.service?.title ?? '')].join('\r\n')
    return 'mailto:' + this.email + '?subject=' + encodeURIComponent('Ön görüşme · ' + topic) + '&body=' + encodeURIComponent(body)
  }
  get jsonLd() {
    const company = {'@type':'Organization', name:this.data.company}
    const person = {'@type':'Person', name:this.data.name, jobTitle:'Stratejik yönetim danışmanı', worksFor:company}
    const page = this.service ? {'@type':'Service', name:this.service.title, provider:company, url:this.canonical} : {...person,url:this.canonical}
    return JSON.stringify({'@context':'https://schema.org',...page}).replaceAll('<','\\u003c')
  }
}
