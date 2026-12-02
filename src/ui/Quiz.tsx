import { useEffect, useState } from 'react';
import { quizFor, TOPICS, type QuizQ } from '../data/quiz';
import { Btn, Es } from '../core/i18n';
import { getState } from '../core/store';
import { bumpStat } from '../core/rewards';
import { sfx } from '../core/audio';
import { speak } from '../core/speech';
import { shuffle } from '../core/util';
import type { Level } from '../core/types';

interface Pending {
  q: QuizQ;
  options: string[];
  resolve: (ok: boolean) => void;
}
let pending: Pending | null = null;
const ls = new Set<(p: Pending | null) => void>();
const emit = () => ls.forEach((l) => l(pending));

const recent: string[] = [];

/** Ask a grammar/vocabulary question. Resolves true if answered correctly. */
export function askQuiz(level?: Level): Promise<boolean> {
  const lv = level ?? getState().settings.level;
  let pool = quizFor(lv).filter((x) => !recent.includes(x.q));
  if (!pool.length) pool = quizFor(lv);
  const q = pool[Math.floor(Math.random() * pool.length)];
  recent.push(q.q);
  if (recent.length > 25) recent.shift();
  return new Promise((resolve) => {
    pending = { q, options: shuffle(q.options), resolve };
    emit();
  });
}

export function QuizLayer() {
  const [p, setP] = useState<Pending | null>(pending);
  const [chosen, setChosen] = useState<string | null>(null);
  useEffect(() => {
    ls.add(setP);
    return () => {
      ls.delete(setP);
    };
  }, []);
  useEffect(() => setChosen(null), [p]);
  if (!p) return null;
  const correct = p.q.options[p.q.answer];
  const answered = chosen !== null;
  const ok = chosen === correct;
  const choose = (o: string) => {
    if (answered) return;
    setChosen(o);
    const good = o === correct;
    sfx(good ? 'good' : 'bad');
    bumpStat('quizTotal');
    if (good) bumpStat('quizCorrect');
    speak(p.q.q.replace(/___/, correct).replace(/^Lee: /, ''), {});
  };
  const close = () => {
    const r = p.resolve;
    pending = null;
    emit();
    r(ok);
  };
  return (
    <div className="modal-back">
      <div className="modal quiz">
        <div className="quiz-head">
          <span className="pill">{p.q.level}</span>
          <Es t={p.q.topic} hy={TOPICS[p.q.topic]} className="muted" />
        </div>
        <h3>
          <Es t="Pregunta de español" />
        </h3>
        <p className="quiz-q">
          <Es t={p.q.q} hy={p.q.hy} />
        </p>
        <div className="quiz-opts">
          {p.options.map((o) => (
            <button
              key={o}
              className={`opt ${answered ? (o === correct ? 'right' : o === chosen ? 'wrong' : '') : ''}`}
              onClick={() => choose(o)}
            >
              {o}
            </button>
          ))}
        </div>
        {answered && (
          <div className={`quiz-fb ${ok ? 'ok' : 'ko'}`}>
            {ok ? <Es t="¡Correcto!" /> : (
              <>
                <Es t="Incorrecto" />. <Es t="La respuesta correcta es" />: <b>{correct}</b>
              </>
            )}
          </div>
        )}
        {answered && <Btn t="Continuar" onClick={close} className="primary" />}
      </div>
    </div>
  );
}
