import { useEffect, useRef, useState, type FormEvent } from "react";
import { supabase } from "../data/auth";
import { games, regions, type Game } from "../data/coaches";
import type { Tables } from "../data/database.types";

type Application = Tables<"my_coach_application">;
const zones = ["UTC", ...Intl.supportedValuesOf("timeZone")];
const localZone = Intl.DateTimeFormat().resolvedOptions().timeZone;

export function CoachApplication({
  setBusy,
}: {
  setBusy: (busy: boolean) => void;
}) {
  const [application, setApplication] = useState<Application | null>();
  const [failed, setFailed] = useState(false);
  const [attempt, reload] = useState(0);
  const [editing, setEditing] = useState(false);
  const heading = useRef<HTMLHeadingElement>(null);
  useEffect(() => {
    const controller = new AbortController();
    void supabase!
      .from("my_coach_application")
      .select()
      .abortSignal(controller.signal)
      .maybeSingle()
      .then(({ data, error }) => {
        if (controller.signal.aborted) return;
        setFailed(!!error);
        if (!error) setApplication(data);
      });
    return () => controller.abort();
  }, [attempt]);
  useEffect(() => {
    if (attempt && application) heading.current?.focus();
  }, [attempt, application]);
  function refresh() {
    setApplication(undefined);
    setFailed(false);
    setEditing(false);
    reload((n) => n + 1);
  }
  if (failed)
    return (
      <div role="alert">
        Couldn’t load your application.<button onClick={refresh}>Retry</button>
      </div>
    );
  if (application === undefined)
    return <p role="status">Checking application status…</p>;
  if (!application && !editing)
    return (
      <button className="primary applyTrigger" onClick={() => setEditing(true)}>
        Become a coach
      </button>
    );
  const returned = application?.status === "returned";
  return (
    <section className="review application">
      <h3 ref={heading} tabIndex={-1}>
        Coach application
      </h3>
      {application && (
        <>
          <p role="status">
            {returned
              ? "Changes requested"
              : application.status === "approved"
                ? "Application approved"
                : "Application pending review"}
          </p>
          {returned && <p className="feedback">{application.feedback}</p>}
          {!editing && (
            <>
              <p>
                {application.name} · {application.game} · {application.rank}
                <br />
                USD {(application.hourly_rate_minor / 100).toFixed(2)} per hour
              </p>
              <small>
                Submitted{" "}
                {new Date(application.submitted_at).toLocaleDateString()}
              </small>
              {returned ? (
                <button onClick={() => setEditing(true)}>
                  Edit application
                </button>
              ) : (
                <button onClick={refresh}>Refresh status</button>
              )}
            </>
          )}
        </>
      )}
      {editing && (
        <ApplicationForm
          initial={application}
          setBusy={setBusy}
          done={refresh}
          cancel={() => setEditing(false)}
        />
      )}
    </section>
  );
}

function ApplicationForm({
  initial,
  setBusy,
  done,
  cancel,
}: {
  initial: Application | null;
  setBusy: (busy: boolean) => void;
  done: () => void;
  cancel: () => void;
}) {
  const [game, setGame] = useState<Game>((initial?.game as Game) ?? "Valorant");
  const [error, setError] = useState("");
  const [sending, setSending] = useState(false);
  const name = useRef<HTMLInputElement>(null);
  useEffect(() => name.current?.focus(), []);
  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (sending) return;
    const form = new FormData(event.currentTarget);
    const value = (field: string) => String(form.get(field)).trim();
    const links = value("links")
      .split(/\r?\n/)
      .map((link) => link.trim())
      .filter(Boolean);
    if (
      links.length > 3 ||
      links.some(
        (link) =>
          link.length > 500 ||
          !URL.canParse(link) ||
          !/^https:\/\/[a-zA-Z0-9.-]+(:\d+)?([/?#]\S*)?$/.test(link),
      )
    ) {
      setError(
        "Enter up to three valid HTTPS links, one per line, with at most 500 characters each.",
      );
      return;
    }
    if (["display", "experience", "approach"].some((key) => !value(key))) {
      setError("Enter a display name, experience and coaching approach.");
      return;
    }
    setSending(true);
    setBusy(true);
    setError("");
    try {
      const { error } = await supabase!.rpc("apply_to_coach", {
        previous_id: initial?.id ?? "",
        display_name: value("display"),
        selected_game: game,
        player_rank: value("rank"),
        background_text: value("experience"),
        region: value("region"),
        time_zone: value("zone"),
        description: value("approach"),
        rate_minor: Math.round(Number(value("price")) * 100),
        links,
      });
      if (error) {
        setError(
          "Couldn’t submit. Check your details or reopen Account to check for a pending application.",
        );
        return;
      }
      done();
    } finally {
      setSending(false);
      setBusy(false);
    }
  }
  return (
    <>
      <p>
        Tell us about your coaching. Your details stay private during review.
        You can still book sessions as a player.
      </p>
      <form onSubmit={submit}>
        <label>
          Display name
          <input
            name="display"
            ref={name}
            required
            maxLength={60}
            defaultValue={initial?.name}
          />
        </label>
        <div className="applicationPair">
          <label>
            Game
            <select
              value={game}
              onChange={(e) => setGame(e.target.value as Game)}
            >
              {Object.keys(games).map((g) => (
                <option key={g}>{g}</option>
              ))}
            </select>
          </label>
          <label>
            Current rank
            <select
              name="rank"
              key={game}
              required
              defaultValue={initial?.game === game ? initial.rank : ""}
            >
              <option value="" disabled>
                Select rank
              </option>
              {games[game].ranks.map((rank) => (
                <option key={rank}>{rank}</option>
              ))}
            </select>
          </label>
        </div>
        <label>
          Coaching experience
          <textarea
            name="experience"
            required
            maxLength={1500}
            defaultValue={initial?.experience}
          />
        </label>
        <label>
          Region
          <select
            name="region"
            required
            defaultValue={initial?.region_code ?? ""}
          >
            <option value="" disabled>
              Select region
            </option>
            {regions.map((region) => (
              <option key={region} value={region.split(" ")[0]}>
                {region}
              </option>
            ))}
          </select>
        </label>
        <label>
          Time zone
          <select name="zone" defaultValue={initial?.zone ?? localZone}>
            {zones.map((zone) => (
              <option key={zone}>{zone}</option>
            ))}
          </select>
        </label>
        <label>
          Coaching approach
          <textarea
            name="approach"
            required
            maxLength={1000}
            defaultValue={initial?.approach}
          />
        </label>
        <label>
          Hourly rate (USD)
          <input
            name="price"
            type="number"
            required
            min="0.01"
            max="21474836.47"
            step="0.01"
            defaultValue={initial ? initial.hourly_rate_minor / 100 : undefined}
          />
        </label>
        <label>
          Supporting links (optional)
          <textarea
            name="links"
            placeholder="Up to 3 HTTPS links, one per line"
            defaultValue={initial?.profile_links.join("\n")}
          />
        </label>
        {error && <span role="alert">{error}</span>}
        <button className="primary" disabled={sending}>
          {sending
            ? "Submitting…"
            : initial
              ? "Resubmit application"
              : "Submit application"}
        </button>
        <button type="button" onClick={cancel} disabled={sending}>
          Cancel
        </button>
      </form>
    </>
  );
}
