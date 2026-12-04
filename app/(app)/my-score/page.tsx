'use client';

import { SCORE_WINDOWS } from '@/lib/scoring';
import { ScoreDetailView, WindowPicker, useScoreWindow } from '@/components/scoring';
import { PageHeader } from '@/components/ui';

export default function MyScorePage() {
  const win = useScoreWindow(30);
  const windowLabel = SCORE_WINDOWS.find((w) => w.value === win.key)?.label ?? `${win.days} days`;
  return (
    <div>
      <PageHeader
        icon="trophy"
        eyebrow="Performance"
        title="My score"
        subtitle="Your score starts at 0. You lose 1 point for each working day a step runs past its target. Days spent waiting on the client don't count against you. Closer to 0 is better."
        actions={<WindowPicker value={win.key} onChange={win.set} />}
      />
      <ScoreDetailView personId={null} windowDays={win.days} windowLabel={windowLabel} />
    </div>
  );
}
