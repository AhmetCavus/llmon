import type { AdminOverview, Copy } from "@llmon/shared";

function Tile({ label, value }: { label: string; value: string }) {
  return (
    <div className="tile">
      <span>{label}</span>
      <strong>{value}</strong>
    </div>
  );
}

export function Overview({ overview, copy }: { overview: AdminOverview; copy: Copy }) {
  const text = copy.admin.overview;
  const system = copy.admin.system;
  const count = (value: number) => value.toLocaleString(copy.dateLocale);

  return (
    <>
      <section aria-labelledby="people-title">
        <h2 id="people-title">{text.peopleTitle}</h2>
        <div className="tiles">
          <Tile label={text.users} value={count(overview.users)} />
          <Tile label={text.activeUsersThisWeek} value={count(overview.activeUsersThisWeek)} />
          <Tile label={text.newUsersThisWeek} value={count(overview.newUsersThisWeek)} />
          <Tile label={text.twoFactorUsers} value={count(overview.twoFactorUsers)} />
          <Tile label={text.admins} value={count(overview.admins)} />
        </div>
      </section>
      <section aria-labelledby="system-title">
        <h2 id="system-title">{system.title}</h2>
        <dl className="panel facts">
          <div>
            <dt>{system.version}</dt>
            <dd>{overview.system.version}</dd>
          </div>
          <div>
            <dt>{system.mail}</dt>
            <dd>
              <span className={`badge ${overview.system.mailConfigured ? "good" : "warn"}`}>
                {overview.system.mailConfigured ? system.mailOn : system.mailOff}
              </span>
            </dd>
          </div>
          <div>
            <dt>{system.model}</dt>
            <dd>
              {overview.system.model.id && <span>{overview.system.model.id} </span>}
              <span className={`badge ${overview.system.model.available ? "good" : "warn"}`}>
                {!overview.system.model.id
                  ? system.modelMissing
                  : overview.system.model.available
                    ? system.modelOn
                    : system.modelOff}
              </span>
            </dd>
          </div>
        </dl>
      </section>
    </>
  );
}
