import type { Article, Desk } from '../models/Article'
import { AdvisoryRepository } from '../repositories/AdvisoryRepository'
import type { Advisory, Service } from '../models/Advisory'
import type { Profile } from '../models/Profile'

export class AdvisoryViewModel {
  private constructor(private advisory: Advisory, private profile: Profile, readonly articles:Article[], readonly desks:Desk[], readonly service?: Service, readonly desk?:Desk, readonly article?:Article) {}
  static async load(slug?: string, section?:string, key?:string) {
    const {advisory, profile,articles,desks} = await new AdvisoryRepository().load()
    const service = advisory.services.find(item => item.slug === slug)
    if (slug && !service) throw new Error('Bilinmeyen hizmet')
    const desk=desks.find(d=>d.id===section)
    const article=articles.find(a=>a.row.category===section&&a.row.slug===key)
    if((section&&!desk)||(key&&!article))throw Error('Sayfa bulunamadı')
    return new AdvisoryViewModel(advisory,profile,articles,desks,service,desk,article)
  }
  get data() { return this.advisory.content }
  get headline(){
    const [opening, end]=this.data.headline.split(' ve ')
    const last=end.lastIndexOf(' ')
    return [opening,'ve '+end.slice(0,last),end.slice(last+1)]
  }
  get jobTitle() { return this.profile.jobTitle }
  /** Üç iş grubu. Başlık kimlik kaydındaki unvanla aynı kaynaktan gelir. */
  get identity() { return {title:this.jobTitle+'.', ...this.data.identity} }
  get services() { return this.advisory.services }
  get subject(){return this.article?.row.title??this.desk?.title??this.service?.title}
  get home(){return !this.desk&&!this.service}
  get category(){return this.desk?.id}
  get isProfile(){return this.article?.id==='profil-ismail-karaca'}
  get isExperience(){return this.category==='deneyim'}
  get experience(){
    return this.isProfile||this.service ? this.list('deneyim',this.service?.slug) : []
  }
  get serviceKey(){return this.service?.slug??this.article?.row.service}
  get parent(){return this.services.find(s=>s.slug===this.serviceKey)}
  list(category:string,service?:string){return this.articles.filter(a=>a.row.category===category&&(!service||a.row.service===service))}
  get featured(){return [0,10,14].map(i=>this.list('perspektifler')[i])}
  get more(){
    const a=this.article
    if(!a)return []
    return this.articles.filter(b=>b.row.category===a.row.category&&b.id!==a.id).sort((x,y)=>Number(y.row.service===a.row.service)-Number(x.row.service===a.row.service)).slice(0,3)
  }
  get paths(){return [...this.desks.map(d=>'/'+d.id),...this.articles.map(a=>a.path)]}
  get title() { return (this.subject ?? 'Stratejik yönetim danışmanlığı') + ' | ' + this.data.name }
  get description() { return this.article?.row.lead??this.desk?.intro??this.service?.decision??this.data.intro }
  get canonical() { return this.profile.siteUrl + (this.article?.path??(this.desk?'/'+this.desk.id:this.service ? '/hizmetler/' + this.service.slug : '/')) }
  get image() { return this.profile.siteUrl + '/og.png' }
  get email() { return this.profile.email }
  get mailto() {
    const topic = this.service?.title ?? this.data.headline
    const body = ['Adım ve soyadım: ', 'Şirketim: ', 'Kurumsal e-posta adresim: ', 'Görüşmek istediğim konu: ' + (this.service?.title ?? '')].join('\r\n')
    return 'mailto:' + this.email + '?subject=' + encodeURIComponent('Ön görüşme · ' + topic) + '&body=' + encodeURIComponent(body)
  }
  get jsonLd() {
    const company = {'@type':'Organization', name:this.data.company}
    const person = {'@type':'Person', name:this.data.name, jobTitle:this.jobTitle, worksFor:company, sameAs:this.profile.sameAs}
    const page = this.desk ? {'@type':this.article?'Article':'CollectionPage',name:this.subject,url:this.canonical,publisher:company} : this.service ? {'@type':'Service', name:this.service.title, provider:company, url:this.canonical} : {...person,url:this.canonical}
    return JSON.stringify({'@context':'https://schema.org',...page}).replaceAll('<','\\u003c')
  }
}
