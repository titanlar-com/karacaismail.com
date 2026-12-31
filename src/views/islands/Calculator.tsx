import { useId, useState } from 'react'
import { Button, TextInput } from '@mantine/core'
import { Providers } from './Providers'
import styles from './Calculator.module.css'

type Calculation = NonNullable<import('../../models/Article').Entry['calc']>

const format = new Intl.NumberFormat('tr-TR', { maximumFractionDigits: 4 })
const small = new Intl.NumberFormat('tr-TR', { maximumSignificantDigits: 4 })
const operand = new Intl.NumberFormat('tr-TR', { maximumSignificantDigits: 17 })

function display(value: number) {
  return value !== 0 && Math.abs(value) < 0.0001 ? small.format(value) : format.format(value)
}

// Keep discrete counts exact at decimal boundaries (4.2 / 0.7, 100 × 1.15).
function fraction(value:number) {
  const [digits, exponent='0'] = String(value).split('e')
  const [whole, part=''] = digits.split('.')
  const power = Number(exponent)-part.length
  return [BigInt(whole+part)*10n**BigInt(Math.max(power,0)),10n**BigInt(Math.max(-power,0))]
}

function calculate(op: Calculation['op'], a: number, b: number) {
  if(!Number.isFinite(a)||!Number.isFinite(b)||a<=0||b<=0) return NaN
  switch (op) {
    case 'multiply': return a * b
    case 'minus': return a - b
    case 'ceil':
    case 'floor': {
      const [x,m]=fraction(a)
      const [y,n]=fraction(b)
      const count=op==='ceil' ? (x*n+m*y-1n)/(m*y) : (x*y)/(m*n)
      return count>BigInt(Number.MAX_SAFE_INTEGER)?NaN:Number(count)
    }
    case 'hours': return a * b / 60
    case 'months': return a * 12 / b
    case 'ratio': return a / b
  }
}

function formula(op: Calculation['op'], a: string, b: string) {
  switch (op) {
    case 'multiply': return `${a} × ${b}`
    case 'minus': return `${a} − ${b}`
    case 'ceil': return `${a} ÷ ${b} (yukarı yuvarlanır)`
    case 'floor': return `${a} × ${b} (aşağı yuvarlanır)`
    case 'hours': return `${a} × ${b} ÷ 60`
    case 'months': return `${a} × 12 ÷ ${b}`
    case 'ratio': return `${a} ÷ ${b}`
  }
}

export function Calculator({ calc }: { calc: Calculation }) {
  const id = useId()
  const [values, setValues] = useState([String(calc.a), String(calc.b)])
  const a = Number(values[0])
  const b = Number(values[1])
  const invalid = [a, b].map(value => !Number.isFinite(value) || value <= 0)
  const example = calculate(calc.op, calc.a, calc.b)
  const result = calculate(calc.op, a, b)
  const error = invalid.some(Boolean)
    ? 'Her iki alana da pozitif bir sayı girin.'
    : !Number.isFinite(result) ? 'Daha küçük sayılarla tekrar deneyin.' : ''
  const bottom = Math.min(0, example, result)
  const top = Math.max(0, example, result)
  const range = top - bottom || 1

  return (
    <Providers>
      <div className={styles.calculator}>
        <div className={styles.fields}>
          {[calc.first, calc.second].map((label, index) => (
            <TextInput
              key={index}
              id={`${id}-${index}`}
              label={label}
              type="number"
              step="any"
              inputMode="decimal"
              required
              value={values[index]}
              onChange={event => {
                const next = event.currentTarget.value
                setValues(previous => previous.map((value, i) => i === index ? next : value))
              }}
              error={invalid[index] ? 'Sıfırdan büyük bir sayı girin.' : undefined}
              classNames={{ root: styles.field, input: styles.input, label: styles.label, error: styles.error }}
            />
          ))}
        </div>
        <div className={styles.panel}>
          <output htmlFor={`${id}-0 ${id}-1`} aria-live="polite" aria-atomic="true" className={styles.result}>
            {error || `Sonuç · ${display(result)} ${calc.unit}`}
          </output>
          {!error && (
            <>
              <div>{formula(calc.op, operand.format(a), operand.format(b))}</div>
              {[example, result].map((amount, index) => (
                <div key={index}>
                  <div className={styles.caption}>
                    <span>{index === 0 ? 'Örnek' : 'Sizin hesabınız'}</span>
                    <span>{display(amount)} {calc.unit}</span>
                  </div>
                  <div aria-hidden="true" className={styles.track}>
                    <div className={styles.bar} style={{
                      width: `${Math.abs(amount) / range * 100}%`,
                      marginInlineStart: `${(Math.min(0, amount) - bottom) / range * 100}%`,
                    }} />
                  </div>
                </div>
              ))}
            </>
          )}
        </div>
        <Button
          type="button"
          className={styles.reset}
          onClick={() => setValues([String(calc.a), String(calc.b)])}
        >
          Örneğe dön
        </Button>
      </div>
    </Providers>
  )
}
