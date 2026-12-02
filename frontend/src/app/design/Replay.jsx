import { RotateCcw } from 'lucide-react';
import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { Button } from '../../shared/ui/index.js';

/** Remounts its children each time the button is pressed, so entrance animations play again. */
export default function Replay({ children, label }) {
  const { t } = useTranslation();
  const [run, setRun] = useState(0);
  return (
    <div className="flex flex-col gap-3">
      <div>
        <Button variant="secondary" size="sm" icon={RotateCcw} onClick={() => setRun((n) => n + 1)}>
          {label ?? t('design.replay')}
        </Button>
      </div>
      <div key={run}>{children}</div>
    </div>
  );
}
