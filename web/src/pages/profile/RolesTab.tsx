import { useEffect, useState } from "react";
import { Icon } from "../../components/Icon";
import { RoleDialog } from "../../components/learn/RoleDialog";
import { RoleList } from "../../components/learn/RoleList";
import { useLearning } from "../../lib/learning";
import { usePreferences } from "../../lib/preferences";
import { navigate, profilePath, useRoute } from "../../lib/router";
import { ProfileHead } from "./ProfileHead";

/**
 * The Roles page: roles the learner holds or aims for, with their coverage. `?role=<id>`
 * opens that role, as a skill's role source does; an unknown id opens nothing.
 */
export function RolesTab() {
  const { copy } = usePreferences();
  const { loaded, roles } = useLearning();
  const route = useRoute();
  const [open, setOpen] = useState<{ id: string | null } | null>(null);

  const linked = route.query.get("role");
  useEffect(() => {
    if (!linked || !loaded) {
      return;
    }
    const isKnownRole = roles.some((role) => role.id === linked);
    if (isKnownRole) {
      setOpen({ id: linked });
    }
    navigate(profilePath("roles"), { replace: true });
  }, [linked, loaded, roles]);

  const openRole = open?.id ? roles.find((role) => role.id === open.id) : null;
  const isDialogShown = open !== null && (open.id === null || Boolean(openRole));

  return (
    <>
      <ProfileHead
        page="roles"
        actions={
          <button type="button" className="btn primary" onClick={() => setOpen({ id: null })}>
            <Icon name="plus" size={15} /> {copy.roles.add}
          </button>
        }
      />
      <RoleList onOpen={(id) => setOpen({ id })} />
      {isDialogShown && (
        <RoleDialog
          key={open?.id ?? "new"}
          role={openRole ?? null}
          onClose={() => setOpen(null)}
          onOpen={(id) => setOpen({ id })}
        />
      )}
    </>
  );
}
