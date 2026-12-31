import { AdvisoryViewModel } from '../viewmodels/AdvisoryViewModel'

export async function GET() {
  const vm = await AdvisoryViewModel.load()
  const paths = ['', 'kaynaklar', 'bireysel-yazilim-rehberi/', ...vm.paths.map(p=>p.slice(1)), ...vm.services.map(item => 'hizmetler/' + item.slug)]
  const urls = paths.map(path => '<url><loc>' + vm.canonical + path + '</loc></url>')
  return new Response('<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n' + urls.join('\n') + '\n</urlset>', {headers:{'Content-Type':'application/xml'}})
}
