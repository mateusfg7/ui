import { useMemo, useState } from 'react';

import prism from 'prismjs';
import Editor from 'react-simple-code-editor';
import 'prismjs/components/prism-markup';
import 'prismjs/components/prism-regex';
import 'prismjs/themes/prism.css';

import { cn } from '~/common/lib/utils';

import { Badge } from '~/common/components/ui/badge';
import { Label } from '~/common/components/ui/label';
import { Textarea } from '~/common/components/ui/textarea';
import { Toggle } from '~/common/components/ui/toggle';

type RegexValue = {
  pattern: string;
  flags: string; // ex: "im"
};

type Props = {
  value?: RegexValue;
  onChange?: (v: RegexValue) => void;
  className?: string;
  placeholderPattern?: string;
};

const FLAG_LIST = ['i', 'g', 'm', 's', 'u'] as const;

export default function RegexBuilder({
  value = { pattern: '', flags: 'i' },
  onChange,
  className,
  placeholderPattern = '^Cadastro:',
}: Props) {
  const [pattern, setPattern] = useState(value.pattern);
  const [flags, setFlags] = useState(value.flags || '');
  const [sample, setSample] = useState(
    'Cadastro: Clientes Mais Satisfeitos do Brasil'
  );
  const [error, setError] = useState<string | null>(null);

  // constrói regex com try/catch
  const regex = useMemo(() => {
    try {
      const r = new RegExp(pattern, flags);
      setError(null);
      return r;
    } catch (e: any) {
      setError(e?.message || 'Invalid regex');
      return null;
    }
  }, [pattern, flags]);

  // encontra matches e grupos
  const matches = useMemo(() => {
    if (!regex) {
      return [];
    }
    if (!sample) {
      return [];
    }
    const list: { text: string; index: number; groups: string[] }[] = [];
    const re = new RegExp(
      regex.source,
      regex.flags.includes('g') ? regex.flags : `${regex.flags}g`
    );
    let m: RegExpExecArray | null;
    while ((m = re.exec(sample)) !== null) {
      list.push({
        text: m[0],
        index: m.index,
        groups: m.slice(1),
      });

      if (m.index === re.lastIndex) {
        re.lastIndex++;
      } // evita loop
    }
    return list;
  }, [regex, sample]);

  // renderiza sample com <mark> nos matches
  const highlightedSample = useMemo(() => {
    if (!(regex && sample) || matches.length === 0) {
      return sample;
    }
    let out = '';
    let cursor = 0;

    for (const m of matches) {
      out += escapeHtml(sample.slice(cursor, m.index));
      out += `<mark class="px-0.5 rounded">${escapeHtml(m.text)}</mark>`;
      cursor = m.index + m.text.length;
    }

    out += escapeHtml(sample.slice(cursor));
    return out;
  }, [matches, regex, sample]);

  const onToggleFlag = (flag: string) => {
    setFlags((prev) => {
      const has = prev.includes(flag);
      const next = has ? prev.replace(flag, '') : prev + flag;
      onChange?.({ pattern, flags: next });
      return next;
    });
  };

  const onPatternChange = (code: string) => {
    setPattern(code);
    onChange?.({ pattern: code, flags });
  };

  return (
    <div className={cn('space-y-4', className)}>
      <div className="space-y-2">
        <Label className="font-medium text-sm">Padrão (Regex)</Label>
        <div className="rounded-md border bg-background font-mono text-sm">
          <Editor
            className="min-h-[42px] outline-none"
            highlight={(code) =>
              prism.highlight(code, prism.languages.regex, 'regex')
            }
            onValueChange={onPatternChange}
            padding={12}
            placeholder={placeholderPattern}
            style={{ whiteSpace: 'pre' }}
            value={pattern}
          />
        </div>
        {error ? (
          <p className="text-red-600 text-xs">Erro: {error}</p>
        ) : (
          <p className="text-muted-foreground text-xs">
            Flags ativas: <code>/{flags || '(nenhuma)'}</code>
          </p>
        )}
        <div className="flex gap-2">
          {FLAG_LIST.map((f) => (
            <Toggle
              aria-label={`Toggle flag ${f}`}
              className="h-7 px-2"
              key={f}
              onPressedChange={() => onToggleFlag(f)}
              pressed={flags.includes(f)}
            >
              {f}
            </Toggle>
          ))}
        </div>
        <div className="flex flex-wrap gap-2 pt-1">
          {/* helpers rápidos */}
          {[
            '^',
            '$',
            '\\d',
            '\\w',
            '\\s',
            '.',
            '(',
            ')',
            '[',
            ']',
            '+',
            '*',
            '?',
            '{',
            '}',
            '\\b',
            '\\S',
            '\\D',
          ].map((tok) => (
            <Badge
              className="cursor-pointer"
              key={tok}
              onClick={() => onPatternChange(pattern + tok)}
              variant="secondary"
            >
              {tok}
            </Badge>
          ))}
        </div>
      </div>

      <div className="space-y-2">
        <Label className="font-medium text-sm">Texto de teste</Label>
        <Textarea
          className="min-h-[120px]"
          onChange={(e) => setSample(e.target.value)}
          value={sample}
        />
        <div className="text-muted-foreground text-sm">Prévia de realce</div>
        <div
          className="rounded-md border p-3 font-mono text-sm leading-6"
          dangerouslySetInnerHTML={{ __html: highlightedSample }}
        />
      </div>

      <div className="space-y-2">
        <div className="font-medium text-sm">Matches ({matches.length})</div>
        <div className="grid gap-2">
          {matches.map((m, idx) => (
            <div className="rounded-md border p-2 text-sm" key={idx}>
              <div>
                <span className="font-semibold">[{idx}]</span> “{m.text}” @{' '}
                {m.index}
              </div>
              {m.groups.length > 0 && (
                <div className="pt-1 text-xs">
                  Grupos:{' '}
                  {m.groups.map((g, i) => (
                    <Badge className="mr-1" key={i} variant="outline">
                      {i + 1}: {g ?? '—'}
                    </Badge>
                  ))}
                </div>
              )}
            </div>
          ))}
          {matches.length === 0 && (
            <div className="text-muted-foreground text-sm">Nenhum match.</div>
          )}
        </div>
      </div>
    </div>
  );
}

function escapeHtml(s: string) {
  return s
    .replaceAll('&', '&amp;')
    .replaceAll('<', '&lt;')
    .replaceAll('>', '&gt;')
    .replaceAll('"', '&quot;')
    .replaceAll("'", '&#039;');
}
