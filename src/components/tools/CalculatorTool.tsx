import { useCallback, useEffect, useState } from 'react';
import { Delete, Trash2 } from 'lucide-react';

interface CalculatorToolProps {
  accentColor: string;
}

interface CalcHistoryEntry {
  expr: string;
  result: string;
}

function compute(a: number, b: number, op: string): number {
  switch (op) {
    case '+':
      return a + b;
    case '-':
      return a - b;
    case '×':
      return a * b;
    case '÷':
      return b === 0 ? NaN : a / b;
    default:
      return b;
  }
}

function formatResult(num: number): string {
  if (!Number.isFinite(num)) return 'Error';
  const rounded = Math.round(num * 1e10) / 1e10;
  return String(rounded);
}

export function CalculatorTool({ accentColor }: CalculatorToolProps) {
  const [display, setDisplay] = useState('0');
  const [prev, setPrev] = useState<number | null>(null);
  const [op, setOp] = useState('');
  const [resetNext, setResetNext] = useState(false);
  const [history, setHistory] = useState<CalcHistoryEntry[]>([]);

  const handleDigit = useCallback(
    (d: string) => {
      if (resetNext || display === '0' || display === 'Error') {
        setDisplay(d === '.' ? '0.' : d);
        setResetNext(false);
      } else {
        if (d === '.' && display.includes('.')) return;
        setDisplay(`${display}${d}`);
      }
    },
    [display, resetNext]
  );

  const handleOperator = useCallback(
    (nextOp: string) => {
      const cur = parseFloat(display);
      if (Number.isNaN(cur)) return;
      if (prev !== null && op && !resetNext) {
        const res = compute(prev, cur, op);
        const resStr = formatResult(res);
        setDisplay(resStr);
        setPrev(Number.isFinite(res) ? res : null);
      } else {
        setPrev(cur);
      }
      setOp(nextOp);
      setResetNext(true);
    },
    [display, op, prev, resetNext]
  );

  const handleEquals = useCallback(() => {
    if (prev === null || !op) return;
    const cur = parseFloat(display);
    if (Number.isNaN(cur)) return;
    const res = compute(prev, cur, op);
    const resStr = formatResult(res);
    setHistory((h) => [{ expr: `${prev} ${op} ${cur}`, result: resStr }, ...h].slice(0, 15));
    setDisplay(resStr);
    setPrev(null);
    setOp('');
    setResetNext(true);
  }, [display, op, prev]);

  const handleClear = useCallback(() => {
    setDisplay('0');
    setPrev(null);
    setOp('');
    setResetNext(false);
  }, []);

  const handleBackspace = useCallback(() => {
    if (resetNext || display === 'Error') return;
    setDisplay((d) => (d.length <= 1 ? '0' : d.slice(0, -1)));
  }, [display, resetNext]);

  const handlePercent = useCallback(() => {
    const cur = parseFloat(display);
    if (Number.isNaN(cur)) return;
    setDisplay(formatResult(cur / 100));
  }, [display]);

  const handleNegate = useCallback(() => {
    const cur = parseFloat(display);
    if (Number.isNaN(cur) || cur === 0) return;
    setDisplay(formatResult(-cur));
  }, [display]);

  // Full PC keyboard support
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      const tag = (e.target as HTMLElement)?.tagName;
      if (tag === 'INPUT' || tag === 'TEXTAREA' || tag === 'SELECT') return;
      if (/^[0-9.]$/.test(e.key)) handleDigit(e.key);
      else if (e.key === '+') handleOperator('+');
      else if (e.key === '-') handleOperator('-');
      else if (e.key === '*') handleOperator('×');
      else if (e.key === '/') {
        e.preventDefault();
        handleOperator('÷');
      } else if (e.key === 'Enter' || e.key === '=') {
        e.preventDefault();
        handleEquals();
      } else if (e.key === 'Backspace') handleBackspace();
      else if (e.key === 'Escape') handleClear();
      else if (e.key === '%') handlePercent();
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [handleDigit, handleOperator, handleEquals, handleBackspace, handleClear, handlePercent]);

  const keys = [
    { label: 'C', type: 'fn', onClick: handleClear },
    { label: '±', type: 'fn', onClick: handleNegate },
    { label: '%', type: 'fn', onClick: handlePercent },
    { label: '÷', type: 'op', onClick: () => handleOperator('÷') },
    { label: '7', type: 'num', onClick: () => handleDigit('7') },
    { label: '8', type: 'num', onClick: () => handleDigit('8') },
    { label: '9', type: 'num', onClick: () => handleDigit('9') },
    { label: '×', type: 'op', onClick: () => handleOperator('×') },
    { label: '4', type: 'num', onClick: () => handleDigit('4') },
    { label: '5', type: 'num', onClick: () => handleDigit('5') },
    { label: '6', type: 'num', onClick: () => handleDigit('6') },
    { label: '-', type: 'op', onClick: () => handleOperator('-') },
    { label: '1', type: 'num', onClick: () => handleDigit('1') },
    { label: '2', type: 'num', onClick: () => handleDigit('2') },
    { label: '3', type: 'num', onClick: () => handleDigit('3') },
    { label: '+', type: 'op', onClick: () => handleOperator('+') },
    { label: '0', type: 'num', span: true, onClick: () => handleDigit('0') },
    { label: '.', type: 'num', onClick: () => handleDigit('.') },
    { label: '=', type: 'eq', onClick: handleEquals },
  ];

  return (
    <div className="grid grid-cols-1 gap-6 lg:grid-cols-[360px_minmax(0,1fr)]">
      <div className="rounded-2xl border border-slate-200 bg-white p-5 dark:border-slate-800 dark:bg-[#131A26]">
        <div className="mb-4 rounded-xl bg-slate-100 px-4 py-4 text-right dark:bg-[#0B0F17]">
          <div className="min-h-[18px] text-xs font-mono text-slate-500 tabular-nums dark:text-slate-400">
            {prev !== null && op ? `${prev} ${op}` : ''}
          </div>
          <div className="mt-1 flex items-center justify-between gap-2">
            <button
              type="button"
              onClick={handleBackspace}
              aria-label="Backspace"
              className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg text-slate-400 hover:bg-slate-200 hover:text-slate-800 dark:hover:bg-slate-800 dark:hover:text-white"
            >
              <Delete className="h-4 w-4" />
            </button>
            <div className="truncate font-display text-3xl font-bold tracking-tight text-slate-900 tabular-nums dark:text-white">
              {display}
            </div>
          </div>
        </div>

        <div className="grid grid-cols-4 gap-2.5">
          {keys.map((k) => (
            <button
              key={k.label}
              type="button"
              onClick={k.onClick}
              style={
                k.type === 'eq'
                  ? { backgroundColor: accentColor }
                  : undefined
              }
              className={`h-13 rounded-xl text-base font-semibold transition-transform active:scale-95 ${
                k.span ? 'col-span-2' : ''
              } ${
                k.type === 'eq'
                  ? 'text-white hover:opacity-95'
                  : k.type === 'op'
                    ? 'bg-slate-900/8 text-slate-900 hover:bg-slate-900/15 dark:bg-white/10 dark:text-white dark:hover:bg-white/15'
                    : k.type === 'fn'
                      ? 'bg-slate-200/80 text-slate-800 hover:bg-slate-300/80 dark:bg-slate-800 dark:text-slate-200 dark:hover:bg-slate-700'
                      : 'border border-slate-200 bg-slate-50 text-slate-900 hover:bg-slate-100 dark:border-slate-700 dark:bg-[#0B0F17] dark:text-white dark:hover:bg-[#1B2434]'
              }`}
            >
              {k.label}
            </button>
          ))}
        </div>
        <p className="mt-3 text-center text-[11px] text-slate-500 dark:text-slate-400">
          Keyboard supported on PC (0–9, + - * /, Enter, Esc)
        </p>
      </div>

      {/* Calculation History */}
      <div className="rounded-2xl border border-slate-200 bg-white p-5 dark:border-slate-800 dark:bg-[#131A26]">
        <div className="flex items-center justify-between gap-2 border-b border-slate-200 pb-3 dark:border-slate-800">
          <h3 className="font-display text-sm font-bold text-slate-900 dark:text-white">
            Recent Calculations
          </h3>
          {history.length > 0 && (
            <button
              type="button"
              onClick={() => setHistory([])}
              className="inline-flex items-center gap-1 text-xs font-medium text-slate-500 hover:text-red-500 dark:text-slate-400"
            >
              <Trash2 className="h-3.5 w-3.5" />
              <span>Clear</span>
            </button>
          )}
        </div>
        {history.length === 0 ? (
          <p className="py-12 text-center text-xs text-slate-500 dark:text-slate-400">
            Your calculations will appear here. Click any result to reuse it.
          </p>
        ) : (
          <div className="mt-3 divide-y divide-slate-100 dark:divide-slate-800">
            {history.map((entry, idx) => (
              <button
                key={`${entry.expr}-${idx}`}
                type="button"
                onClick={() => {
                  setDisplay(entry.result);
                  setResetNext(true);
                }}
                className="flex w-full items-center justify-between py-2.5 text-left hover:opacity-80"
              >
                <span className="font-mono text-xs text-slate-500 tabular-nums dark:text-slate-400">
                  {entry.expr} =
                </span>
                <span className="font-display text-sm font-bold text-slate-900 tabular-nums dark:text-white">
                  {entry.result}
                </span>
              </button>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
