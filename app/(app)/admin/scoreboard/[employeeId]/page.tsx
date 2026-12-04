'use client';

import Link from 'next/link';
import { use } from 'react';
import { SCORE_WINDOWS, useScorePerson } from '@/lib/scoring';
import { ScoreDetailView, WindowPicker, useScoreWindow } from '@/components/scoring';
import { Button, PageHeader } from '@/components/ui';

export default function PersonScorePage({ params }: { params: Promise<{ employeeId: string }> }) {
  const { employeeId } = use(params);
  const win = useScoreWindow(30);
  const windowLabel = SCORE_WINDOWS.find((w) => w.value === win.key)?.label ?? `${win.days} days`;
  const { data } = useScorePerson(employeeId, win.days);

  return (
    <div>
      <PageHeader
        icon={data?.role === 'CLIENT' ? 'building' : 'user'}
        eyebrow={data ? (data.role === 'CLIENT' ? 'Client score' : data.status === 'ACTIVE' ? 'Employee score' : 'Employee score · deactivated') : 'Score'}
        title={data?.name ?? 'Score'}
        subtitle="Starts at 0. Each working day an item runs past its target costs 1 point. Closer to 0 is better."
        actions={
          <Link href="/admin/scoreboard">
            <Button variant="secondary" icon="arrow-right">
              Scoreboard
            </Button>
          </Link>
        }
      />
      <div className="mb-5 flex justify-end">
        <WindowPicker value={win.key} onChange={win.set} />
      </div>
      <ScoreDetailView personId={employeeId} windowDays={win.days} windowLabel={windowLabel} />
    </div>
  );
}
