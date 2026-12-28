import { useCallback, useEffect, useState } from 'react';
import { fetchVariant, sendEvent, type ExperimentEvent, type Variant } from '../api/experiment';

/**
 * The user's side of the A/B test. Without an answer from the server the user sees A but is not
 * part of the experiment, so `track` sends nothing: such users would make A's result wrong.
 */
export function useExperiment(username: string) {
  // undefined: still asking. null: not in the experiment.
  const [variant, setVariant] = useState<Variant | null | undefined>(undefined);

  useEffect(() => {
    let active = true;
    void fetchVariant(username).then((answer) => {
      if (!active) return;
      setVariant(answer);
      if (answer) sendEvent(username, answer, 'variant_shown');
    });
    return () => {
      active = false;
    };
  }, [username]);

  const track = useCallback(
    (event: ExperimentEvent) => {
      if (variant) sendEvent(username, variant, event);
    },
    [username, variant],
  );

  return { loading: variant === undefined, showsQuickChoices: variant === 'B', track };
}
