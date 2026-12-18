import { useState, useEffect, type FormEvent } from "react";
import { supabase } from "../data/auth";
import type { Tables } from "../data/database.types";
import { games, regions, type Game } from "../data/coaches";

type Revision = Tables<"listing_review">;
type Listing = Tables<"public_listings">;
const zones = ["UTC", ...Intl.supportedValuesOf("timeZone")];

export function ListingReview({
  role,
  coachId,
  onPublish,
}: {
  role: "coach" | "staff";
  coachId: string | null;
  onPublish: () => void;
}) {
  const [rows, setRows] = useState<Revision[]>();
  const [live, setLive] = useState<Listing | null>(null);
  const [attempt, reload] = useState(0);
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState("");
  const [failed, setFailed] = useState(false);
  useEffect(() => {
    const controller = new AbortController();
    const signal = controller.signal;
    setRows(undefined);
    setFailed(false);
    async function load() {
      const result = await supabase!
        .from("listing_review")
        .select()
        .order("submitted_at")
        .abortSignal(signal);
      if (signal.aborted) return;
      if (result.error) {
        setFailed(true);
        return;
      }
      if (coachId && !result.data.length) {
        const current = await supabase!
          .from("public_listings")
          .select()
          .eq("coach_id", coachId)
          .abortSignal(signal)
          .maybeSingle();
        if (signal.aborted) return;
        if (current.error) {
          setFailed(true);
          return;
        }
        setLive(current.data);
      }
      setRows(result.data);
    }
    void load();
    return () => controller.abort();
  }, [attempt, coachId, role]);

  async function decide(row: Revision, approve: boolean, note: string) {
    if (busy) return;
    setBusy(true);
    const { error } = await supabase!.rpc("review_listing", {
      revision_id: row.id,
      approve,
      note,
    });
    setBusy(false);
    if (error) {
      setMessage("Decision failed. Refresh to check the latest submission.");
      return;
    }
    setMessage(approve ? "Listing published." : "Returned to coach.");
    if (approve) onPublish();
    reload((n) => n + 1);
  }
  return (
    <div className="review">
      <h3>{role === "staff" ? "Review listings" : "Your coaching listing"}</h3>
      {message && <p role="status">{message}</p>}
      {failed ? (
        <p role="alert">Couldn’t load listings.</p>
      ) : !rows ? (
        <p>Loading…</p>
      ) : role === "coach" ? (
        <Editor
          revision={rows[0]}
          live={live}
          onSent={() => {
            setMessage("Submitted for review.");
            reload((n) => n + 1);
          }}
        />
      ) : rows.length === 0 ? (
        <p>No listings awaiting review.</p>
      ) : (
        rows.map((row) => (
          <form
            key={row.id}
            onSubmit={(event) => {
              event.preventDefault();
              const note = String(
                new FormData(event.currentTarget).get("note"),
              ).trim();
              if (!note) {
                setMessage("Add feedback before returning a listing.");
                return;
              }
              void decide(row, false, note);
            }}
          >
            <strong>
              {row.name} · {row.game}
            </strong>
            <span>
              {row.rank} · {row.region_code} · {row.zone}
            </span>
            <span>
              USD ${(row.hourly_rate_minor / 100).toFixed(2)} per hour
            </span>
            <span>Teaches {row.levels.join(", ")}</span>
            <span>{row.specialties.join(" · ")}</span>
            <span>{row.approach}</span>
            <button
              className="primary"
              type="button"
              disabled={busy}
              onClick={() => decide(row, true, "")}
            >
              Approve and publish
            </button>
            <label>
              Feedback for changes
              <textarea name="note" required maxLength={1000} />
            </label>
            <button disabled={busy}>Return for edits</button>
          </form>
        ))
      )}
      {(role === "staff" || failed) && (
        <button
          disabled={busy}
          onClick={() => {
            setMessage("");
            reload((n) => n + 1);
          }}
        >
          Refresh
        </button>
      )}
    </div>
  );
}

function Editor({
  revision,
  live,
  onSent,
}: {
  revision: Revision | undefined;
  live: Listing | null;
  onSent: () => void;
}) {
  const initial = revision ?? live;
  const [game, setGame] = useState<Game>((initial?.game as Game) ?? "Valorant");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (busy) return;
    const data = new FormData(event.currentTarget);
    const value = (key: string) => String(data.get(key)).trim();
    const goals = data.getAll("goals").map(String);
    const levels = data.getAll("levels").map(String);
    if (!goals.length || !levels.length) {
      setError("Select at least one player rank and one specialty.");
      return;
    }
    setBusy(true);
    const result = await supabase!.rpc("submit_listing", {
      previous_id: revision?.id ?? "",
      display_name: value("display"),
      time_zone: value("zone"),
      selected_game: game,
      coach_rank: value("rank"),
      taught_levels: levels,
      goals,
      description: value("description"),
      region: value("region"),
      price_minor: Math.round(Number(value("rate")) * 100),
    });
    setBusy(false);
    if (result.error)
      setError(
        "Couldn’t submit. Check the fields or reopen Account to load the latest revision.",
      );
    else onSent();
  }
  return (
    <form onSubmit={submit}>
      {revision && (
        <strong>
          {
            {
              pending: "Awaiting review",
              approved: "Published",
              returned: "Changes requested",
            }[revision.status]
          }
        </strong>
      )}
      {revision?.feedback && <span>{revision.feedback}</span>}
      <label>
        Display name
        <input
          required
          name="display"
          maxLength={60}
          defaultValue={initial?.name}
        />
      </label>
      <label>
        Game
        <select value={game} onChange={(e) => setGame(e.target.value as Game)}>
          {Object.keys(games).map((g) => (
            <option key={g}>{g}</option>
          ))}
        </select>
      </label>
      <label>
        Your rank
        <select
          key={game}
          name="rank"
          defaultValue={initial?.game === game ? initial.rank : undefined}
        >
          {games[game].ranks.map((r) => (
            <option key={r}>{r}</option>
          ))}
        </select>
      </label>
      {(["levels", "goals"] as const).map((field) => {
        const ranks = field === "levels";
        return (
          <fieldset key={game + field}>
            <legend>{ranks ? "Player ranks" : "Specialties"}</legend>
            {(ranks ? games[game].ranks : games[game].goals).map((item) => (
              <label key={item}>
                <input
                  type="checkbox"
                  name={field}
                  value={item}
                  defaultChecked={
                    initial?.game === game &&
                    (ranks ? initial.levels : initial.specialties).includes(
                      item,
                    )
                  }
                />
                {item}
              </label>
            ))}
          </fieldset>
        );
      })}
      <label>
        Region
        <select name="region" defaultValue={initial?.region_code}>
          {regions.map((r) => (
            <option key={r} value={r.split(" ")[0]}>
              {r}
            </option>
          ))}
        </select>
      </label>
      <label>
        Time zone
        <select
          name="zone"
          defaultValue={
            initial?.zone ?? Intl.DateTimeFormat().resolvedOptions().timeZone
          }
        >
          {zones.map((z) => (
            <option key={z}>{z}</option>
          ))}
        </select>
      </label>
      <label>
        Hourly rate (USD)
        <input
          required
          name="rate"
          type="number"
          min="0.01"
          step="0.01"
          max="21474836.47"
          defaultValue={initial ? initial.hourly_rate_minor / 100 : undefined}
        />
      </label>
      <label>
        Coaching approach
        <textarea
          required
          name="description"
          maxLength={1000}
          defaultValue={initial?.approach}
        />
      </label>
      {error && <span role="alert">{error}</span>}
      <button className="primary" disabled={busy}>
        {busy ? "Submitting…" : "Submit for review"}
      </button>
    </form>
  );
}
