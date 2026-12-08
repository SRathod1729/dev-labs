'use client';

import { useAuth } from '@clerk/nextjs';
import type { Difficulty as Level } from '@dev-labs/shared/labs';
import { ArrowRight } from 'lucide-react';
import Link from 'next/link';
import { Difficulty, LinkButton } from '../../../components';
import { StatusIcon, useProgress, type Status } from '../progress';

export type Stage = {
  id: string;
  title: string;
  lessons: { slug: string; title: string; intro: string; difficulty: Level }[];
};

const two = (n: number) => String(n).padStart(2, '0');

/** The learning path with Clerk's token for reading progress. */
export function LearningPathWithAccount({ stages }: { stages: readonly Stage[] }) {
  const { getToken } = useAuth();
  return <LearningPath stages={stages} getToken={getToken} />;
}

/**
 * The LLD track as an ordered path of stages. Each lesson is a node on the stage's line,
 * and the first lesson not yet solved is marked as up next.
 */
export function LearningPath({ stages, getToken }: { stages: readonly Stage[]; getToken?: () => Promise<string | null> }) {
  const progress = useProgress(getToken);
  const statusOf = (slug: string): Status => progress?.[slug] ?? 'todo';
  const lessons = stages.flatMap(stage => stage.lessons);
  // Up next: the first lesson in path order that is not finished. LLD labs are never "solved"
  // until they have tests, so an attempted lesson stays up next until the learner moves on.
  const upNext = progress ? lessons.find(lesson => statusOf(lesson.slug) === 'todo') ?? lessons[0] : lessons[0];
  const started = lessons.filter(lesson => statusOf(lesson.slug) !== 'todo').length;
  const stageDone = (stage: Stage) => stage.lessons.filter(lesson => statusOf(lesson.slug) !== 'todo').length;
  const complete = stages.filter(stage => stageDone(stage) === stage.lessons.length).length;

  return <>
    <section className="path-overview" aria-label="Your progress">
      <div className="path-meter">
        <div className="path-meter-label">
          <span><b>{progress ? started : '–'}</b> of {lessons.length} lessons started</span>
          <span>{progress ? complete : '–'} of {stages.length} stages complete</span>
        </div>
        <div className="path-bar" role="progressbar" aria-label="Lessons started" aria-valuemin={0} aria-valuemax={lessons.length} aria-valuenow={started}>
          <i style={{ width: `${(started / lessons.length) * 100}%` }} />
        </div>
      </div>
      <LinkButton appearance="primary" href={`/labs/${upNext.slug}`} iconAfter={<ArrowRight size={16} aria-hidden />}>
        {started ? 'Continue' : 'Start'}: {upNext.title}
      </LinkButton>
    </section>

    <div className="path-layout">
      <ol className="path">{stages.map((stage, stageIndex) => {
        const done = stageDone(stage);
        return <li key={stage.id} className="path-stage" id={stage.id}>
          <header className="path-stage-head">
            <span className="path-stage-number">{two(stageIndex + 1)}</span>
            <div>
              <h2>{stage.title}</h2>
              <p>{stage.lessons.length} {stage.lessons.length === 1 ? 'lesson' : 'lessons'}{progress ? ` · ${done} started` : ''}</p>
            </div>
            <div className="path-bar small" aria-hidden><i style={{ width: `${(done / stage.lessons.length) * 100}%` }} /></div>
          </header>
          <ol className="path-lessons">{stage.lessons.map(lesson => {
            const status = statusOf(lesson.slug);
            const next = lesson.slug === upNext.slug;
            return <li key={lesson.slug} className={`path-lesson ${status}${next ? ' next' : ''}`}>
              <span className="path-node"><StatusIcon status={status} size={18} /></span>
              <div className="path-lesson-body">
                {next && <span className="ui-eyebrow">Up next</span>}
                <Link href={`/labs/${lesson.slug}`} className="path-lesson-title">{lesson.title}</Link>
                <p>{lesson.intro}</p>
              </div>
              <Difficulty level={lesson.difficulty} />
            </li>;
          })}</ol>
        </li>;
      })}</ol>

      <nav className="path-map" aria-label="Stages">
        <h2>Stages</h2>
        <ol>{stages.map((stage, index) => {
          const done = stageDone(stage);
          const finished = progress && done === stage.lessons.length;
          return <li key={stage.id}>
            <a href={`#${stage.id}`} className={finished ? 'finished' : undefined}>
              <span className="path-map-number">{two(index + 1)}</span>
              <span className="path-map-title">{stage.title}</span>
              <span className="path-map-count">{progress ? `${done}/` : ''}{stage.lessons.length}</span>
            </a>
          </li>;
        })}</ol>
      </nav>
    </div>
  </>;
}
