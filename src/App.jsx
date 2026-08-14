import { useState, useRef, useEffect, useMemo } from 'react'

// Generate a jagged "torn paper" edge as a clip-path polygon.
function tornEdgePolygon(teeth = 24, jag = 6) {
  const points = ['0% 0%', '100% 0%']
  for (let i = teeth; i >= 0; i--) {
    const x = (i / teeth) * 100
    const y = i % 2 === 0 ? 100 : 100 - jag
    points.push(`${x}% ${y}%`)
  }
  return `polygon(${points.join(', ')})`
}

const OPS = { '÷': (a, b) => a / b, '×': (a, b) => a * b, '−': (a, b) => a - b, '+': (a, b) => a + b }

function formatNum(n) {
  if (!isFinite(n)) return 'ERROR'
  const s = Number(n.toPrecision(12)).toString()
  return s
}

export default function App() {
  const [display, setDisplay] = useState('0')
  const [pending, setPending] = useState(null) // { value, op }
  const [tape, setTape] = useState([]) // history of printed lines
  const [awaitingNext, setAwaitingNext] = useState(false)
  const tapeEndRef = useRef(null)

  useEffect(() => {
    tapeEndRef.current?.scrollIntoView({ behavior: 'smooth', block: 'end' })
  }, [tape])

  const clipPath = useMemo(() => tornEdgePolygon(28, 7), [])

  function pushTape(line) {
    setTape((t) => [...t.slice(-11), line])
  }

  function inputDigit(d) {
    setDisplay((cur) => {
      if (awaitingNext || cur === '0') {
        setAwaitingNext(false)
        return d
      }
      if (cur.replace('-', '').replace('.', '').length >= 12) return cur
      return cur + d
    })
  }

  function inputDot() {
    setDisplay((cur) => {
      if (awaitingNext) {
        setAwaitingNext(false)
        return '0.'
      }
      return cur.includes('.') ? cur : cur + '.'
    })
  }

  function clearAll() {
    setDisplay('0')
    setPending(null)
    setAwaitingNext(false)
  }

  function toggleSign() {
    setDisplay((cur) => (cur.startsWith('-') ? cur.slice(1) : cur === '0' ? cur : '-' + cur))
  }

  function percent() {
    setDisplay((cur) => formatNum(parseFloat(cur) / 100))
  }

  function chooseOp(op) {
    const current = parseFloat(display)
    if (pending && !awaitingNext) {
      const result = OPS[pending.op](pending.value, current)
      pushTape({ expr: `${formatNum(pending.value)} ${pending.op} ${formatNum(current)}`, result: formatNum(result) })
      setDisplay(formatNum(result))
      setPending({ value: result, op })
    } else {
      setPending({ value: current, op })
    }
    setAwaitingNext(true)
  }

  function equals() {
    if (!pending) return
    const current = parseFloat(display)
    const result = OPS[pending.op](pending.value, current)
    pushTape({ expr: `${formatNum(pending.value)} ${pending.op} ${formatNum(current)} =`, result: formatNum(result) })
    setDisplay(formatNum(result))
    setPending(null)
    setAwaitingNext(true)
  }

  function keyClass(extra = '') {
    return `key-press active:translate-y-[2px] transition-transform duration-100 select-none ${extra}`
  }

  return (
    <div className="min-h-screen w-full flex items-center justify-center p-4 sm:p-8 bg-[#d8d2c2]" style={{
      backgroundImage: 'radial-gradient(circle at 1px 1px, rgba(0,0,0,0.035) 1px, transparent 0)',
      backgroundSize: '14px 14px',
    }}>
      <div className="w-full max-w-[380px]">
        <div className="flex items-baseline justify-between px-2 mb-3">
          <h1 className="font-[var(--font-sans-body)] text-[#3a3530] text-lg font-semibold tracking-tight">Tally</h1>
          <span className="font-[var(--font-mono-tape)] text-[10px] uppercase tracking-[0.2em] text-[#8a8272]">No. 7 adding machine</span>
        </div>

        {/* Housing */}
        <div className="rounded-[22px] bg-[#23262b] shadow-[0_20px_45px_-15px_rgba(0,0,0,0.55)] p-3 pt-4 relative">
          {/* brass screws */}
          {['top-3 left-3', 'top-3 right-3', 'bottom-3 left-3', 'bottom-3 right-3'].map((pos) => (
            <span key={pos} className={`absolute ${pos} w-2 h-2 rounded-full bg-gradient-to-br from-[#c9a75f] to-[#7a6636] shadow-inner`} />
          ))}

          {/* Paper tape window */}
          <div className="mx-1 mb-3 relative">
            <div
              className="bg-[#f3eee0] pt-4 px-4 pb-3 relative overflow-hidden"
              style={{ clipPath }}
            >
              <div className="h-24 overflow-y-auto flex flex-col gap-1 font-[var(--font-mono-tape)] text-[#4a4339] pr-1 [scrollbar-width:thin]">
                {tape.length === 0 && (
                  <p className="text-[11px] text-[#a89e8b] italic pt-6 text-center">tape is empty — start calculating</p>
                )}
                {tape.map((line, i) => (
                  <div key={i} className="tape-line text-[11px] leading-tight flex justify-between gap-2 border-b border-dashed border-[#d8cfba] pb-1">
                    <span className="text-[#8a8272]">{line.expr}</span>
                    <span className="font-semibold text-[#2b2620]">{line.result}</span>
                  </div>
                ))}
                <div ref={tapeEndRef} />
              </div>

              {/* current entry, printed large */}
              <div className="mt-2 pt-2 border-t border-[#d8cfba]">
                <div
                  className="font-[var(--font-mono-tape)] font-semibold text-right text-[#1c1812] overflow-x-auto whitespace-nowrap"
                  style={{ fontSize: display.length > 9 ? '22px' : '32px', letterSpacing: '0.5px' }}
                >
                  {display}
                </div>
                {pending && (
                  <div className="text-right text-[10px] text-[#a04034] font-[var(--font-mono-tape)] tracking-wide">
                    {formatNum(pending.value)} {pending.op}
                  </div>
                )}
              </div>
            </div>
          </div>

          {/* Keypad */}
          <div className="grid grid-cols-4 gap-2 px-1 pb-1">
            <button onClick={clearAll} className={keyClass('col-span-2 h-12 rounded-xl bg-[#3a3f47] text-[#e7e2d4] text-sm font-semibold tracking-wide')}>CLEAR</button>
            <button onClick={toggleSign} className={keyClass('h-12 rounded-xl bg-[#3a3f47] text-[#e7e2d4] text-lg')}>±</button>
            <button onClick={percent} className={keyClass('h-12 rounded-xl bg-[#3a3f47] text-[#e7e2d4] text-lg')}>%</button>

            {['7', '8', '9'].map((d) => (
              <button key={d} onClick={() => inputDigit(d)} className={keyClass('h-14 rounded-xl bg-[#2f333a] text-[#f3eee0] text-xl font-[var(--font-mono-tape)] border border-white/5')}>{d}</button>
            ))}
            <button onClick={() => chooseOp('÷')} className={keyClass('h-14 rounded-xl bg-[#a04034] text-[#f3eee0] text-xl')}>÷</button>

            {['4', '5', '6'].map((d) => (
              <button key={d} onClick={() => inputDigit(d)} className={keyClass('h-14 rounded-xl bg-[#2f333a] text-[#f3eee0] text-xl font-[var(--font-mono-tape)] border border-white/5')}>{d}</button>
            ))}
            <button onClick={() => chooseOp('×')} className={keyClass('h-14 rounded-xl bg-[#a04034] text-[#f3eee0] text-xl')}>×</button>

            {['1', '2', '3'].map((d) => (
              <button key={d} onClick={() => inputDigit(d)} className={keyClass('h-14 rounded-xl bg-[#2f333a] text-[#f3eee0] text-xl font-[var(--font-mono-tape)] border border-white/5')}>{d}</button>
            ))}
            <button onClick={() => chooseOp('−')} className={keyClass('h-14 rounded-xl bg-[#a04034] text-[#f3eee0] text-xl')}>−</button>

            <button onClick={() => inputDigit('0')} className={keyClass('col-span-2 h-14 rounded-xl bg-[#2f333a] text-[#f3eee0] text-xl font-[var(--font-mono-tape)] border border-white/5')}>0</button>
            <button onClick={inputDot} className={keyClass('h-14 rounded-xl bg-[#2f333a] text-[#f3eee0] text-xl font-[var(--font-mono-tape)] border border-white/5')}>.</button>
            <button onClick={() => chooseOp('+')} className={keyClass('h-14 rounded-xl bg-[#a04034] text-[#f3eee0] text-xl')}>+</button>

            <button onClick={equals} className={keyClass('col-span-4 h-12 rounded-xl bg-gradient-to-b from-[#c9a75f] to-[#a9863f] text-[#2b2216] text-sm font-bold tracking-[0.15em] mt-1')}>TOTAL =</button>
          </div>
        </div>
      </div>
    </div>
  )
}
