'use client';

import { useState } from 'react';
import { QUIZ_QUESTIONS } from '@/data/quiz';
import { solarisAudio } from '@/utils/audio';

interface QuizScreenProps {
  bestScore: number | null;
  quizzesCompleted: number;
  onCompleteQuiz: (score: number) => void;
}

export default function QuizScreen({
  bestScore,
  quizzesCompleted,
  onCompleteQuiz,
}: QuizScreenProps) {
  const [currentIndex, setCurrentIndex] = useState(0);
  const [selectedOption, setSelectedOption] = useState<number | null>(null);
  const [score, setScore] = useState(0);
  const [finished, setFinished] = useState(false);

  const currentQuestion = QUIZ_QUESTIONS[currentIndex];
  const answered = selectedOption !== null;
  const isCorrect = selectedOption === currentQuestion.correctIndex;

  const handleChoose = (idx: number) => {
    if (answered) return;
    setSelectedOption(idx);
    if (idx === currentQuestion.correctIndex) {
      solarisAudio.playChime('confirm');
      setScore((s) => s + 1);
    } else {
      solarisAudio.playChime('tap');
    }
  };

  const handleNext = () => {
    solarisAudio.playChime('select');
    if (currentIndex + 1 < QUIZ_QUESTIONS.length) {
      setCurrentIndex((i) => i + 1);
      setSelectedOption(null);
    } else {
      setFinished(true);
      onCompleteQuiz(score);
    }
  };

  const handleRestart = () => {
    solarisAudio.playChime('confirm');
    setCurrentIndex(0);
    setSelectedOption(null);
    setScore(0);
    setFinished(false);
  };

  return (
    <section
      aria-label="Solar System Space Quiz"
      className="fixed inset-0 z-30 overflow-y-auto bg-[#03050d]/88 px-4 pb-28 pt-safe backdrop-blur-md solaris-scroll md:pl-28 md:pr-8 md:pb-10"
    >
      <div className="mx-auto max-w-2xl pt-3">
        <div className="flex flex-wrap items-end justify-between gap-3">
          <div>
            <p className="font-mono text-[11px] uppercase tracking-[0.24em] text-[#4da3ff]">
              ASTRONOMY CHALLENGE · 10 QUESTIONS
            </p>
            <h1 className="mt-1 text-2xl font-semibold tracking-tight text-white sm:text-3xl">
              Space Knowledge Quiz
            </h1>
          </div>

          <div className="solaris-glass-soft rounded-2xl px-3.5 py-2 text-right">
            <p className="font-mono text-[9px] uppercase tracking-[0.14em] text-[#a8b4c8]">
              Best Score
            </p>
            <p className="font-mono text-sm font-semibold text-[#ffc857]">
              {bestScore !== null ? `${bestScore} / ${QUIZ_QUESTIONS.length}` : '—'}
            </p>
          </div>
        </div>

        {finished ? (
          <div className="solaris-glass mt-6 rounded-3xl p-6 text-center sm:p-8">
            <p className="font-mono text-xs uppercase tracking-[0.22em] text-[#ffc857]">
              MISSION DEBRIEF COMPLETE
            </p>
            <h2 className="mt-3 text-4xl font-semibold text-white">
              {score} / {QUIZ_QUESTIONS.length}
            </h2>
            <p className="mt-2 text-sm text-[#a8b4c8]">
              {score >= 9
                ? 'Exceptional command of orbital mechanics and planetary astrophysics.'
                : score >= 6
                ? 'Solid cosmic intuition! Review the planetary cards to reach 10/10.'
                : 'Every voyage starts with curiosity — explore the planets and try again!'}
            </p>
            <p className="mt-2 font-mono text-xs text-[#a8b4c8]/75">
              Completed runs: {quizzesCompleted}
            </p>

            <button
              type="button"
              onClick={handleRestart}
              className="mt-6 min-h-[48px] rounded-2xl bg-gradient-to-r from-[#4da3ff] to-[#9b72ff] px-8 text-xs font-semibold uppercase tracking-[0.18em] text-white transition hover:brightness-110"
            >
              Restart Quiz
            </button>
          </div>
        ) : (
          <div className="solaris-glass mt-6 rounded-3xl p-5 sm:p-7">
            {/* Progress & Score Header */}
            <div className="flex items-center justify-between font-mono text-xs text-[#a8b4c8]">
              <span>
                Question {currentIndex + 1} of {QUIZ_QUESTIONS.length}
              </span>
              <span className="text-white">Score: {score}</span>
            </div>
            <div className="mt-2.5 h-1.5 overflow-hidden rounded-full bg-[#080e1c]">
              <div
                className="h-full rounded-full bg-gradient-to-r from-[#4da3ff] to-[#9b72ff] transition-all duration-300"
                style={{
                  width: `${((currentIndex + (answered ? 1 : 0)) / QUIZ_QUESTIONS.length) * 100}%`,
                }}
              />
            </div>

            {/* Topic & Question */}
            <span className="mt-5 inline-block rounded-full bg-[#9b72ff]/18 px-3 py-1 font-mono text-[10px] uppercase tracking-[0.16em] text-[#9b72ff]">
              {currentQuestion.topic}
            </span>
            <h2 className="mt-3 text-lg font-semibold leading-snug text-white sm:text-xl">
              {currentQuestion.question}
            </h2>

            {/* Options */}
            <div className="mt-5 space-y-2.5">
              {currentQuestion.options.map((opt, idx) => {
                const isSelected = selectedOption === idx;
                const isRightOption = idx === currentQuestion.correctIndex;

                let style =
                  'border-white/12 bg-[#080e1c]/80 text-[#a8b4c8] hover:border-[#4da3ff]/45 hover:text-white';
                if (answered) {
                  if (isRightOption) {
                    style = 'border-emerald-400/70 bg-emerald-500/15 text-white';
                  } else if (isSelected) {
                    style = 'border-rose-400/70 bg-rose-500/15 text-white';
                  } else {
                    style = 'border-white/8 bg-[#080e1c]/40 text-[#a8b4c8]/60';
                  }
                }

                return (
                  <button
                    key={idx}
                    type="button"
                    disabled={answered}
                    onClick={() => handleChoose(idx)}
                    className={`flex min-h-[52px] w-full items-center justify-between gap-3 rounded-2xl border px-4 py-3 text-left text-sm transition ${style}`}
                  >
                    <span>{opt}</span>
                    {answered && isRightOption && (
                      <span className="font-mono text-xs text-emerald-300">✓</span>
                    )}
                    {answered && isSelected && !isRightOption && (
                      <span className="font-mono text-xs text-rose-300">✕</span>
                    )}
                  </button>
                );
              })}
            </div>

            {/* Explanation + Next */}
            {answered && (
              <div className="mt-5 rounded-2xl border border-white/12 bg-[#080e1c]/90 p-4">
                <p
                  className={`font-mono text-[11px] uppercase tracking-[0.16em] ${
                    isCorrect ? 'text-emerald-300' : 'text-[#ffc857]'
                  }`}
                >
                  {isCorrect ? 'Correct Observation' : 'Scientific Explanation'}
                </p>
                <p className="mt-1.5 text-xs leading-relaxed text-[#a8b4c8]">
                  {currentQuestion.explanation}
                </p>
                <button
                  type="button"
                  onClick={handleNext}
                  className="mt-4 min-h-[44px] w-full rounded-xl bg-[#4da3ff] px-5 text-xs font-semibold uppercase tracking-[0.16em] text-white transition hover:brightness-110"
                >
                  {currentIndex + 1 < QUIZ_QUESTIONS.length ? 'Next Question' : 'View Final Score'}
                </button>
              </div>
            )}
          </div>
        )}
      </div>
    </section>
  );
}
