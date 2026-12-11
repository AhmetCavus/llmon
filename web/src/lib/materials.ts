import { learnerTags, type Material, type MaterialTag } from "@llmon/shared";
import { useCallback, useEffect, useMemo, useState } from "react";
import { useLearning } from "./learning";

export type LearnerMaterials = {
  materials: Material[];
  /** Every tag the learner uses, for suggestions. */
  tags: MaterialTag[];
  loaded: boolean;
  error: string | null;
  reload: () => Promise<void>;
};

/**
 * The learner's materials, loaded where they are shown (Focus and the Materials view) rather
 * than with the workspace data, since no other page needs them.
 */
export function useMaterials(): LearnerMaterials {
  const { session, failure } = useLearning();
  const [materials, setMaterials] = useState<Material[]>([]);
  const [loaded, setLoaded] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const reload = useCallback(async () => {
    try {
      setMaterials(await session.api.materials());
      setError(null);
    } catch (failed) {
      setError(failure(failed));
    } finally {
      setLoaded(true);
    }
  }, [failure, session.api]);
  useEffect(() => {
    void reload();
  }, [reload]);
  const tags = useMemo(() => learnerTags(materials), [materials]);
  return { materials, tags, loaded, error, reload };
}
