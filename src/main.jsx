import React, { useEffect, useState } from "react";
import { createRoot } from "react-dom/client";
import "./styles.css";
import l1 from "../public/data/lecture-01.json";
import l2 from "../public/data/lecture-02.json";
import l3 from "../public/data/lecture-03.json";
import l4 from "../public/data/lecture-04.json";
import note1 from "./notes/lecture-01.md?raw";
import note2 from "./notes/lecture-02.md?raw";
import note3 from "./notes/lecture-03.md?raw";
import note4 from "./notes/lecture-04.md?raw";

const lectures = [
  { ...l1, notes: note1 },
  { ...l2, notes: note2 },
  { ...l3, notes: note3 },
  { ...l4, notes: note4 },
];
const KEY = "quiz-trainer-state-v1";
function shuffle(list) {
  const result = [...list];
  for (let index = result.length - 1; index > 0; index -= 1) {
    const randomIndex = Math.floor(Math.random() * (index + 1));
    [result[index], result[randomIndex]] = [result[randomIndex], result[index]];
  }
  return result;
}

const shuffleOptions = (question) => ({
  ...question,
  options: shuffle(question.options),
});

function answersMatch(selected, correct) {
  if (selected.length !== correct.length) return false;
  const selectedIds = new Set(selected);
  return correct.every((id) => selectedIds.has(id));
}
const allQuestions = () =>
  lectures.flatMap((lecture) =>
    lecture.questions.map((question) => ({
      ...question,
      lectureId: lecture.id,
      lectureTitle: lecture.title,
    })),
  );

function readState() {
  try {
    return (
      JSON.parse(localStorage.getItem(KEY)) || { questions: {}, tests: [] }
    );
  } catch {
    return { questions: {}, tests: [] };
  }
}
function category(question, stats = {}) {
  const stat = stats[question.id];
  if (!stat?.attempts) return "new";
  const recentResults = stat.recentResults || [];
  const recentWrong = recentResults.filter((result) => !result).length;
  if (stat.streak >= 3) return "mastered";
  if (
    stat.lastCorrect === false ||
    recentWrong >= 2 ||
    stat.wrong > stat.correct
  )
    return "problem";
  return "normal";
}
function pickQuestions(pool, count, stats) {
  const groups = { problem: [], new: [], mastered: [], normal: [] };
  pool.forEach((question) => groups[category(question, stats)].push(question));
  const picked = [];
  const used = new Set();
  [
    ["problem", 0.4],
    ["new", 0.4],
    ["mastered", 0.2],
  ].forEach(([name, ratio]) =>
    shuffle(groups[name])
      .slice(0, Math.round(count * ratio))
      .forEach((question) => {
        picked.push(question);
        used.add(question.id);
      }),
  );
  return shuffle([
    ...picked,
    ...shuffle(pool.filter((question) => !used.has(question.id))),
  ]).slice(0, Math.min(count, pool.length));
}

function App() {
  const [stats, setStats] = useState(readState);
  const [screen, setScreen] = useState("home");
  const [session, setSession] = useState(null);
  const [selectedLecture, setSelectedLecture] = useState(null);
  useEffect(() => localStorage.setItem(KEY, JSON.stringify(stats)), [stats]);
  const begin = (pool, title, count) => {
    setSession({
      title,
      questions: pickQuestions(pool, count, stats.questions).map(
        shuffleOptions,
      ),
      index: 0,
      answers: [],
      selected: [],
      answered: false,
      hint: false,
    });
    setScreen("quiz");
  };
  const startLecture = (lecture) =>
    begin(
      lecture.questions.map((question) => ({
        ...question,
        lectureId: lecture.id,
        lectureTitle: lecture.title,
      })),
      lecture.title,
      lecture.questions.length,
    );
  const openNotes = (lecture) => {
    setSelectedLecture(lecture);
    setScreen("notes");
  };
  const openQuestionBank = (lecture) => {
    setSelectedLecture(lecture);
    setScreen("question-bank");
  };
  return (
    <main className="app">
      <header>
        <button
          className="brand brand-button"
          onClick={() => setScreen("home")}
        >
          <span className="brand-mark">Q</span>
          <span>
            <strong>Quiz Trainer</strong>
            <small>Подготовка к зачёту</small>
          </span>
        </button>
        {screen !== "home" && (
          <button className="link" onClick={() => setScreen("home")}>
            ← На главную
          </button>
        )}
      </header>
      {screen === "home" && (
        <Home
          stats={stats}
          onLecture={startLecture}
          onMixed={begin}
          onNotes={openNotes}
          onQuestionBank={openQuestionBank}
          onWrong={() => setScreen("wrong")}
        />
      )}
      {screen === "quiz" && (
        <Quiz
          session={session}
          setSession={setSession}
          setStats={setStats}
          finish={() => setScreen("result")}
        />
      )}
      {screen === "result" && (
        <Result
          session={session}
          onHome={() => setScreen("home")}
          onAgain={() =>
            begin(session.questions, session.title, session.questions.length)
          }
        />
      )}
      {screen === "wrong" && (
        <WrongAnswers
          stats={stats}
          onStart={(question) => begin([question], "Повторение ошибок", 1)}
        />
      )}
      {screen === "notes" && (
        <Notes lecture={selectedLecture} onStart={startLecture} />
      )}
      {screen === "question-bank" && <QuestionBank lecture={selectedLecture} />}
    </main>
  );
}

function Home({ stats, onLecture, onMixed, onNotes, onQuestionBank, onWrong }) {
  const [amount, setAmount] = useState(10);
  const all = allQuestions();
  const attempts = Object.values(stats.questions).reduce(
    (sum, stat) => sum + (stat.attempts || 0),
    0,
  );
  const correct = Object.values(stats.questions).reduce(
    (sum, stat) => sum + (stat.correct || 0),
    0,
  );
  const rate = attempts ? Math.round((correct / attempts) * 100) : 0;
  return (
    <>
      <section className="hero">
        <p className="eyebrow">ТВОЙ ТРЕНАЖЁР</p>
        <h1>
          Знания закрепляются
          <br />
          <em>практикой.</em>
        </h1>
        <p className="lead">
          Проходи лекции, возвращайся к сложным вопросам и отслеживай свой
          прогресс.
        </p>
        <div className="stats">
          <div>
            <b>{all.length}</b>
            <span>вопросов</span>
          </div>
          <div>
            <b>{attempts}</b>
            <span>ответов</span>
          </div>
          <div>
            <b>{rate}%</b>
            <span>точность</span>
          </div>
        </div>
      </section>
      <section className="section-head">
        <div>
          <p className="eyebrow">МАТЕРИАЛЫ</p>
          <h2>Выбери лекцию</h2>
        </div>
        <div className="mixed">
          <select
            value={amount}
            onChange={(event) => setAmount(Number(event.target.value))}
          >
            <option value={10}>10 вопросов</option>
            <option value={20}>20 вопросов</option>
            <option value={30}>30 вопросов</option>
            <option value={40}>40 вопросов</option>
            <option value={50}>50 вопросов</option>
            <option value={100}>100 вопросов</option>
            <option value={all.length}>Все вопросы</option>
          </select>
          <button
            className="primary"
            disabled={!all.length}
            onClick={() => onMixed(all, "Общий тест", amount)}
          >
            Начать общий тест →
          </button>
        </div>
      </section>
      <div className="lecture-grid">
        {lectures.map((lecture, index) => (
          <LectureCard
            key={lecture.id}
            lecture={lecture}
            index={index}
            stats={stats}
            onStart={onLecture}
            onNotes={onNotes}
            onQuestionBank={onQuestionBank}
          />
        ))}
      </div>
      <section className="review-panel">
        <div>
          <p className="eyebrow">ПОВТОРЕНИЕ</p>
          <h2>Закрепи сложные места</h2>
          <p>Все вопросы, на которые был дан неправильный ответ.</p>
        </div>
        <button className="outline" onClick={onWrong}>
          Открыть ошибки →
        </button>
      </section>
      <footer>
        Статистика хранится только в этом браузере ·{" "}
        <button
          className="link"
          onClick={() => {
            localStorage.removeItem(KEY);
            location.reload();
          }}
        >
          Сбросить прогресс
        </button>
      </footer>
    </>
  );
}

function LectureCard({
  lecture,
  index,
  stats,
  onStart,
  onNotes,
  onQuestionBank,
}) {
  const attempts = lecture.questions.reduce(
    (sum, question) => sum + (stats.questions[question.id]?.attempts || 0),
    0,
  );
  const correct = lecture.questions.reduce(
    (sum, question) => sum + (stats.questions[question.id]?.correct || 0),
    0,
  );
  const rate = attempts ? Math.round((correct / attempts) * 100) : null;
  return (
    <article className="lecture-card">
      <div className="card-top">
        <span className="number">0{index + 1}</span>
        <span className="pill">{lecture.questions.length} вопросов</span>
      </div>
      <h3>{lecture.title}</h3>
      <p>{lecture.description}</p>
      <div className="lecture-rate">
        {rate === null ? "Новая лекция" : `${rate}% правильных ответов`}
      </div>
      <div className="card-bottom">
        <button className="link" onClick={() => onNotes(lecture)}>
          Материал лекции
        </button>
        <button className="link" onClick={() => onQuestionBank(lecture)}>
          Все вопросы
        </button>
        <button className="outline" onClick={() => onStart(lecture)}>
          Начать тест →
        </button>
      </div>
    </article>
  );
}

function Quiz({ session, setSession, setStats, finish }) {
  const question = session.questions[session.index];
  if (!question) return null;
  const chosen = session.selected || [];
  const checkAnswer = () => {
    if (!chosen.length || session.answered) return;
    const isCorrect = answersMatch(chosen, question.correct);
    setSession({
      ...session,
      answered: true,
      answers: [...session.answers, isCorrect],
    });
    setStats((previous) => {
      const old = previous.questions[question.id] || {
        attempts: 0,
        correct: 0,
        wrong: 0,
        streak: 0,
      };
      const next = {
        ...old,
        attempts: old.attempts + 1,
        correct: old.correct + (isCorrect ? 1 : 0),
        wrong: old.wrong + (isCorrect ? 0 : 1),
        streak: isCorrect ? old.streak + 1 : 0,
        lastCorrect: isCorrect,
        lastAnswered: new Date().toISOString(),
        recentResults: [...(old.recentResults || []), isCorrect].slice(-5),
      };
      return {
        ...previous,
        questions: { ...previous.questions, [question.id]: next },
      };
    });
  };
  const nextQuestion = () =>
    session.index + 1 >= session.questions.length
      ? finish()
      : setSession({
          ...session,
          index: session.index + 1,
          selected: [],
          answered: false,
          hint: false,
        });
  const progress = Math.round(
    ((session.index + (session.answered ? 1 : 0)) / session.questions.length) *
      100,
  );
  return (
    <section className="quiz">
      <div className="quiz-meta">
        <span>{session.title}</span>
        <b>
          {session.index + 1} <i>/ {session.questions.length}</i>
        </b>
      </div>
      <div className="progress">
        <span style={{ width: `${progress}%` }} />
      </div>
      <div className="question">
        <p className="eyebrow">
          ВОПРОС {String(session.index + 1).padStart(2, "0")}
        </p>
        <h1>{question.question}</h1>
        <p className="answer-mode">
          {question.type === "multiple"
            ? "Выберите все правильные варианты"
            : "Выберите один вариант"}
        </p>
        {!session.answered && (
          <button
            className="hint"
            onClick={() => setSession({ ...session, hint: true })}
          >
            💡 Подсказка
          </button>
        )}
        {session.hint && !session.answered && (
          <div className="hint-box">{question.hint}</div>
        )}
        <div className="options">
          {question.options.map((option, optionIndex) => (
            <button
              key={option.id}
              className={`option ${chosen.includes(option.id) ? "chosen" : ""} ${session.answered && question.correct.includes(option.id) ? "correct" : ""} ${session.answered && chosen.includes(option.id) && !question.correct.includes(option.id) ? "wrong" : ""}`}
              onClick={() =>
                !session.answered &&
                setSession({
                  ...session,
                  selected:
                    question.type === "multiple"
                      ? chosen.includes(option.id)
                        ? chosen.filter((id) => id !== option.id)
                        : [...chosen, option.id]
                      : [option.id],
                })
              }
            >
              <span>{String.fromCharCode(65 + optionIndex)}</span>
              {option.text}
              {session.answered && question.correct.includes(option.id) && (
                <b>✓</b>
              )}
            </button>
          ))}
        </div>
        {session.answered && (
          <div
            className={`explanation ${answersMatch(chosen, question.correct) ? "good" : "bad"}`}
          >
            <strong>
              {answersMatch(chosen, question.correct) ? "Верно!" : "Не совсем"}
            </strong>
            <p>{question.explanation}</p>
          </div>
        )}
        <button
          className={`${session.answered ? "primary" : "secondary"} wide`}
          disabled={!chosen.length}
          onClick={session.answered ? nextQuestion : checkAnswer}
        >
          {session.answered
            ? session.index + 1 === session.questions.length
              ? "Завершить тест"
              : "Следующий вопрос →"
            : "Проверить ответ"}
        </button>
      </div>
    </section>
  );
}

function Result({ session, onHome, onAgain }) {
  const good = session.answers.filter(Boolean).length;
  const percent = Math.round((good / session.questions.length) * 100);
  return (
    <section className="result">
      <div className="result-icon">{percent >= 70 ? "✓" : "↗"}</div>
      <p className="eyebrow">ТЕСТ ЗАВЕРШЁН</p>
      <h1>Отличная работа!</h1>
      <p className="lead">Ты прошёл: {session.title}</p>
      <div className="score">
        <b>{percent}%</b>
        <span>
          <strong>{good}</strong> правильных из {session.questions.length}
        </span>
      </div>
      <div className="result-actions">
        <button className="primary" onClick={onAgain}>
          Пройти ещё раз
        </button>
        <button className="outline" onClick={onHome}>
          На главную
        </button>
      </div>
    </section>
  );
}

function WrongAnswers({ stats, onStart }) {
  const wrong = allQuestions().filter(
    (question) => stats.questions[question.id]?.wrong > 0,
  );
  return (
    <section className="content-page">
      <p className="eyebrow">ПОВТОРЕНИЕ</p>
      <h1>Ошибочные вопросы</h1>
      <p className="lead">
        Здесь собраны вопросы, на которые ты отвечал неправильно.
      </p>
      {wrong.length ? (
        <div className="wrong-list">
          {wrong.map((question) => (
            <article className="wrong-item" key={question.id}>
              <span className="pill">{question.lectureTitle}</span>
              <h3>{question.question}</h3>
              <p>
                Ошибок: {stats.questions[question.id].wrong} · Попыток:{" "}
                {stats.questions[question.id].attempts}
              </p>
              <button className="outline" onClick={() => onStart(question)}>
                Повторить вопрос
              </button>
            </article>
          ))}
        </div>
      ) : (
        <div className="empty-state">
          Пока нет ошибочных вопросов — продолжай в том же духе!
        </div>
      )}
    </section>
  );
}

function Notes({ lecture, onStart }) {
  const blocks = lecture.notes.split(/\n(?=##? )/).filter(Boolean);
  return (
    <section className="content-page notes-page">
      <div className="notes-head">
        <div>
          <p className="eyebrow">МАТЕРИАЛ ЛЕКЦИИ</p>
          <h1>{lecture.title}</h1>
          <p className="lead">{lecture.description}</p>
        </div>
        <button className="primary" onClick={() => onStart(lecture)}>
          Проверить себя →
        </button>
      </div>
      <div className="notes-content">
        {blocks.map((block, index) => {
          const lines = block.trim().split("\n");
          const title = lines.shift().replace(/^#+\s*/, "");
          return (
            <section key={index}>
              <h2>{title}</h2>
              {lines.map((line, lineIndex) =>
                line.startsWith("- ") ? (
                  <li key={lineIndex}>{line.slice(2)}</li>
                ) : line.trim() ? (
                  <p key={lineIndex}>{line}</p>
                ) : null,
              )}
            </section>
          );
        })}
      </div>
    </section>
  );
}

function QuestionBank({ lecture }) {
  return (
    <section className="content-page question-bank-page">
      <div className="notes-head">
        <div>
          <p className="eyebrow">БАНК ВОПРОСОВ</p>
          <h1>{lecture.title}</h1>
          <p className="lead">
            Все вопросы лекции с правильными ответами, подсказками и
            пояснениями.
          </p>
        </div>
        <span className="pill">{lecture.questions.length} вопросов</span>
      </div>
      <div className="question-bank-list">
        {lecture.questions.map((question, index) => (
          <article className="bank-question" key={question.id}>
            <div className="bank-question-meta">
              <span className="number">
                Вопрос {String(index + 1).padStart(2, "0")}
              </span>
              <span className={`difficulty difficulty-${question.difficulty}`}>
                {question.difficulty}
              </span>
              <span className="pill">{question.topic}</span>
            </div>
            <h2>{question.question}</h2>
            <div className="bank-options">
              {question.options.map((option, optionIndex) => (
                <div
                  className={`bank-option ${question.correct.includes(option.id) ? "bank-option-correct" : ""}`}
                  key={option.id}
                >
                  <span>{String.fromCharCode(65 + optionIndex)}</span>
                  {option.text}
                  {question.correct.includes(option.id) && (
                    <b>✓ Правильный ответ</b>
                  )}
                </div>
              ))}
            </div>
            <div className="bank-explanation">
              <strong>💡 Подсказка</strong>
              <p>{question.hint}</p>
              <strong>Пояснение</strong>
              <p>{question.explanation}</p>
            </div>
          </article>
        ))}
      </div>
    </section>
  );
}

createRoot(document.getElementById("root")).render(<App />);
