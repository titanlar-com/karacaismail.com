import { Button, Textarea, TextInput } from '@mantine/core'
import { useId, useRef, useState, type FormEvent } from 'react'
import { Providers } from './Providers'
import styles from './Meeting.module.css'

interface MeetingProps {
  email: string
  topic: string
}

const labels = {
  name: 'Ad soyad',
  email: 'Kurumsal e-posta',
  company: 'Şirket',
  topic: 'Konu',
}

type Field = keyof typeof labels
const fields = Object.keys(labels) as Field[]

export function Meeting({ email, topic }: MeetingProps) {
  const id = useId()
  const output = useRef<HTMLTextAreaElement>(null)
  const [values, setValues] = useState({ name: '', email: '', company: '', topic })
  const [errors, setErrors] = useState<Partial<Record<Field, string>>>({})
  const [draft, setDraft] = useState('')
  const [notice, setNotice] = useState('')

  function prepare(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    const issues: Partial<Record<Field, string>> = {}
    for (const field of fields) {
      if (!values[field].trim()) issues[field] = 'Bu alanı doldurun.'
    }
    const address = event.currentTarget.elements.namedItem('email') as HTMLInputElement
    if (address.validity.typeMismatch) issues.email = 'ornek@sirket.com biçiminde bir adres yazın.'
    setErrors(issues)
    const first = fields.find(field => issues[field])
    if (first) {
      const input = event.currentTarget.elements.namedItem(first) as HTMLInputElement
      input.focus()
      return
    }
    setDraft([
      'Merhaba,',
      '',
      'Ön görüşme yapmak istiyorum.',
      ...fields.map(field => labels[field] + ': ' + values[field].trim()),
    ].join('\n'))
    setNotice('Taslak hazır. Henüz e-posta gönderilmedi.')
  }

  async function copyDraft() {
    try {
      await navigator.clipboard.writeText(draft)
      setNotice('Taslağı kopyaladınız. Posta uygulamanıza yapıştırabilirsiniz.')
    } catch {
      output.current?.select()
      setNotice('Tarayıcı kopyalayamadı. Seçili metni elle kopyalayın.')
    }
  }

  return (
    <Providers>
      <form className={styles.form} noValidate onSubmit={prepare}
        aria-label="Ön görüşme taslağı" aria-describedby={id}>
        <p id={id}>Tüm alanları doldurun. Gizli bilgi yazmayın. Taslak yalnızca tarayıcınızda hazırlanır.</p>
        {fields.map(field => (
          <TextInput
            key={field}
            name={field}
            unstyled
            required
            label={labels[field]}
            value={values[field]}
            type={field === 'email' ? 'email' : 'text'}
            autoComplete={field === 'topic' ? 'off' : field === 'company' ? 'organization' : field}
            maxLength={field === 'topic' ? 200 : 120}
            error={errors[field]}
            classNames={{ error: styles.error }}
            onChange={event => {
              setValues({ ...values, [field]: event.currentTarget.value })
              setErrors({ ...errors, [field]: undefined })
              setDraft('')
              setNotice('')
            }}
          />
        ))}
        <Button unstyled type="submit">Taslağı hazırla</Button>
        <p role="status">{notice}</p>
        {draft && (
          <>
            <Textarea unstyled ref={output} readOnly label="E-posta taslağı" value={draft} rows={9} />
            <p>Alıcı adresi {email}. Posta uygulamanız açılmazsa taslağı kopyalayın.</p>
            <div className={styles.actions}>
              <a href={`mailto:${email}?subject=${encodeURIComponent('Ön görüşme talebi')}&body=${encodeURIComponent(draft)}`}>E-postayı aç</a>
              <Button unstyled type="button" onClick={copyDraft}>Taslağı kopyala</Button>
            </div>
          </>
        )}
      </form>
    </Providers>
  )
}
