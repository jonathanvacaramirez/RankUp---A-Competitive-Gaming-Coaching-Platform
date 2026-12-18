import { AvailableSessions } from "./components/Schedule";
import { Account } from "./components/Account";
import { InvalidDirectory, requestDirectory } from "./data/loadDirectory";
import { useEffect, useRef, useState } from "react";
import {
  Bookmark,
  ChevronDown,
  Crosshair,
  Gamepad2,
  Globe2,
  MapPin,
  Search as SearchIcon,
  Shield,
  SlidersHorizontal,
  X,
  type LucideIcon,
} from "lucide-react";
import "@fontsource/anton/latin-400.css";
import "@fontsource-variable/inter";
import "./App.css";
import {
  CoachListingCard,
  CoachPortrait,
  CoachRating,
} from "./components/CoachListingCard";

import {
  games,
  matches,
  regions,
  type Coach,
  type Search,
} from "./data/coaches";

const detected = Intl.DateTimeFormat().resolvedOptions().timeZone || "UTC";
const zones = [
  ...new Set(["UTC", detected, ...Intl.supportedValuesOf("timeZone")]),
];
const regionLabels = new Map(
  regions.map((label) => [
    label.split(" - ").at(-1)?.trim() ?? label,
    label.trim(),
  ]),
);
const initial: Search = {
  game: "Valorant",
  rank: "Gold",
  goal: "Aim training",
  region: "North America",
  zone: detected,
};

function Field({
  label,
  icon: Icon,
  options,
  value,
  change,
}: {
  label: string;
  icon: LucideIcon;
  options: string[];
  value: string;
  change: (value: string) => void;
}) {
  return (
    <label>
      {label}
      <span className="select">
        <Icon />
        <select
          value={value}
          title={value.replaceAll("_", " ")}
          onChange={(event) => change(event.target.value)}
        >
          {options.map((item) => (
            <option key={item} value={item}>
              {(label === "Time zone"
                ? (item.split("/").at(-1) ?? item)
                : label === "Region"
                  ? (regionLabels.get(item) ?? item)
                  : item
              ).replaceAll("_", " ")}
            </option>
          ))}
        </select>
        <ChevronDown />
      </span>
    </label>
  );
}

function readSaved(): number[] {
  try {
    const saved: unknown = JSON.parse(
      localStorage.getItem("savedCoaches") ?? "[]",
    );
    return Array.isArray(saved) ? saved.filter(Number.isInteger) : [];
  } catch {
    return [];
  }
}

export default function App() {
  const [filtersOpen, setFiltersOpen] = useState(false);
  const [selectedId, setSelectedId] = useState<number>();
  const [draft, setDraft] = useState(initial);
  const [search, setSearch] = useState(initial);
  const [saved, setSaved] = useState(readSaved);
  const [savedOnly, setSavedOnly] = useState(false);
  const [directory, setDirectory] = useState<readonly Coach[]>();
  const [failure, setFailure] = useState<string>();
  const [hash, setHash] = useState(location.hash);
  const shortlist = useRef<HTMLDivElement>(null);
  const dialog = useRef<HTMLDialogElement>(null);
  const heading = useRef<HTMLHeadingElement>(null);
  const [attempt, setAttempt] = useState(0);
  useEffect(() => {
    setFailure(undefined);
    return requestDirectory(
      (rows) => {
        setDirectory(rows);
        const ids = new Set(rows.map((row) => row.id));
        setSaved((previous) => previous.filter((id) => ids.has(id)));
      },
      (error) =>
        setFailure(
          error instanceof InvalidDirectory
            ? "Coach data is incomplete or invalid."
            : "Couldn't load coaches.",
        ),
    );
  }, [attempt]);
  useEffect(() => {
    const update = () => setHash(location.hash);
    window.addEventListener("hashchange", update);
    return () => window.removeEventListener("hashchange", update);
  }, []);
  useEffect(() => {
    try {
      localStorage.setItem("savedCoaches", JSON.stringify(saved));
    } catch {
      /* Session only */
    }
  }, [saved]);

  const sessionCoach = directory?.find((c) => hash === `#coach/${c.id}`);
  useEffect(() => {
    if (sessionCoach) dialog.current?.showModal();
    else dialog.current?.close();
  }, [sessionCoach]);
  function closeSessions() {
    if (history.state?.fromDiscovery) {
      history.back();
      return;
    }
    history.replaceState(null, "", location.pathname + location.search);
    setHash("");
  }
  const results = savedOnly
    ? directory?.filter((c) => saved.includes(c.id))
    : matches(directory ?? [], search);
  const selected =
    results?.find((coach) => coach.id === selectedId) ?? results?.[0];
  useEffect(() => {
    const list = shortlist.current;
    const active = list?.querySelector<HTMLButtonElement>(
      '[aria-pressed="true"]',
    );
    if (!list || !active) return;
    const bounds = list.getBoundingClientRect();
    const row = active.getBoundingClientRect();
    if (row.left < bounds.left) list.scrollLeft += row.left - bounds.left;
    if (row.right > bounds.right) list.scrollLeft += row.right - bounds.right;
    if (row.top < bounds.top) list.scrollTop += row.top - bounds.top;
    if (row.bottom > bounds.bottom)
      list.scrollTop += row.bottom - bounds.bottom;
  }, [selected, search, savedOnly]);
  function card(coach: Coach) {
    const active = saved.includes(coach.id);
    return (
      <CoachListingCard
        key={coach.id}
        coach={coach}
        saved={active}
        search={search}
        onOpen={() => {
          const address = `#coach/${coach.id}`;
          history.pushState({ fromDiscovery: true }, "", address);
          setHash(address);
        }}
        onSave={() =>
          setSaved(
            active
              ? saved.filter((id) => id !== coach.id)
              : [...saved, coach.id],
          )
        }
      />
    );
  }
  function find() {
    setSelectedId(undefined);
    setFiltersOpen(false);
    setSavedOnly(false);
    setSearch({ ...draft });
    requestAnimationFrame(() => {
      heading.current?.focus({ preventScroll: true });
      heading.current?.scrollIntoView({ block: "nearest" });
    });
  }
  return (
    <>
      <header>
        <div className="wrap">
          <div className="brand">
            <svg viewBox="0 0 36 36" aria-hidden="true">
              <path d="M1 13 18 2l17 11v8L18 10 1 21Z" />
              <path d="M6 23 18 15l12 8v8l-12-8-12 8Z" />
            </svg>
            RankUp
          </div>
          <button
            className="saved"
            aria-pressed={savedOnly}
            onClick={() => setSavedOnly(!savedOnly)}
          >
            <Bookmark /> <span>Saved coaches</span>
            {saved.length > 0 && ` (${saved.length})`}
          </button>
          <Account
            zone={search.zone}
            onPublish={() => setAttempt((value) => value + 1)}
          />
        </div>
      </header>
      <main>
        <h1 className="sr-only">Find your next coach</h1>
        <div className="wrap content">
          <button
            className="filterToggle"
            aria-expanded={filtersOpen}
            aria-controls="filters"
            onClick={() => setFiltersOpen(!filtersOpen)}
          >
            <span>
              {search.game}{" "}
              <span aria-hidden="true" style={{ color: "var(--blue)" }}>
                +
              </span>{" "}
              {search.rank}{" "}
              <span aria-hidden="true" style={{ color: "var(--blue)" }}>
                +
              </span>{" "}
              {search.goal}
            </span>
            <b
              style={{
                display: "inline-flex",
                alignItems: "center",
                gap: 5,
                border: "1px solid currentColor",
                borderRadius: 5,
                padding: "8px",
              }}
            >
              <SlidersHorizontal aria-hidden="true" size={16} />
              {filtersOpen ? "Close" : "Filters (5)"}
            </b>
          </button>
          <form
            id="filters"
            className={filtersOpen ? "expanded" : ""}
            onSubmit={(event) => {
              event.preventDefault();
              find();
            }}
          >
            <div className="filterTitle">
              <h2>
                <SlidersHorizontal />
                Filters
              </h2>
              <button
                type="button"
                onClick={() => {
                  setSelectedId(undefined);
                  setDraft(initial);
                  setSearch(initial);
                  setSavedOnly(false);
                }}
              >
                Reset
              </button>
            </div>
            <Field
              label="Game"
              icon={Gamepad2}
              value={draft.game}
              options={Object.keys(games)}
              change={(game) => {
                if (
                  game === "Valorant" ||
                  game === "League of Legends" ||
                  game === "Rocket League"
                ) {
                  setDraft({
                    ...draft,
                    game,
                    rank: "Gold",
                    goal: games[game].goals[0] ?? "",
                  });
                }
              }}
            />
            <Field
              label="Your rank"
              icon={Shield}
              options={games[draft.game].ranks}
              value={draft.rank}
              change={(rank) => setDraft({ ...draft, rank })}
            />
            <Field
              label="Improvement goal"
              icon={Crosshair}
              options={games[draft.game].goals}
              value={draft.goal}
              change={(goal) => setDraft({ ...draft, goal })}
            />
            <Field
              label="Region"
              icon={MapPin}
              options={Array.from(regionLabels.keys())}
              value={draft.region}
              change={(region) => setDraft({ ...draft, region })}
            />
            <Field
              label="Time zone"
              icon={Globe2}
              options={zones}
              value={draft.zone}
              change={(zone) => setDraft({ ...draft, zone })}
            />
            <button className="primary">
              <SearchIcon />
              Find coaches
            </button>
          </form>
          {directory && hash.startsWith("#coach/") && !sessionCoach && (
            <p role="status">
              This coach is unavailable.{" "}
              <button onClick={closeSessions}>Dismiss</button>
            </p>
          )}
          <div className="discovery">
            <section aria-labelledby="results">
              <div className="bar">
                <h2 id="results" ref={heading} tabIndex={-1} aria-live="polite">
                  {savedOnly ? "Saved coaches" : "Your matches"}{" "}
                  <span>{results?.length}</span>
                </h2>
                {savedOnly ? (
                  <button onClick={() => setSavedOnly(false)}>
                    All matches
                  </button>
                ) : (
                  <span>
                    <MapPin />
                    {search.region} first
                  </span>
                )}
              </div>
              <p className="sample">
                {directory?.some((coach) => coach.demo) && "Sample listings · "}
                Next sessions in {search.zone.replaceAll("_", " ")}
              </p>
              {failure ? (
                <p role="alert">
                  {failure}{" "}
                  <button onClick={() => setAttempt((value) => value + 1)}>
                    Try again
                  </button>
                </p>
              ) : !directory ? (
                <p role="status">Loading coaches…</p>
              ) : !results?.length ? (
                <p role="status">
                  {savedOnly
                    ? "Use the bookmark on a coach to save them here."
                    : "No coaches for this game yet. Choose another game."}
                </p>
              ) : (
                <>
                  {!savedOnly && results[0]?.region !== search.region && (
                    <p role="status">
                      No coaches in {search.region} for {search.game} yet.
                      Showing other regions.
                    </p>
                  )}
                  <div
                    ref={shortlist}
                    className="shortlist"
                    role="group"
                    aria-label="Choose a coach"
                  >
                    {results.map((coach) => (
                      <button
                        key={coach.id}
                        className="choice"
                        aria-pressed={selected?.id === coach.id}
                        aria-controls="spotlight"
                        onClick={() => setSelectedId(coach.id)}
                      >
                        <span className="thumbnail">
                          <CoachPortrait coach={coach} />
                        </span>
                        <span className="summary">
                          <b>{coach.name}</b>
                          <CoachRating review={coach.review} />
                          <span>
                            {coach.game} · {coach.rank}
                          </span>
                        </span>
                        <strong>${coach.hourlyRate}/hr</strong>
                      </button>
                    ))}
                  </div>
                </>
              )}
            </section>
            {selected && (
              <section id="spotlight" aria-label="Selected coach">
                <span className="sr-only" role="status">
                  {selected.name} selected, ${selected.hourlyRate} per hour
                </span>
                {card(selected)}
              </section>
            )}
          </div>
        </div>
      </main>
      <dialog
        ref={dialog}
        className="sessionDialog"
        aria-labelledby="session-title"
        onCancel={closeSessions}
      >
        <div className="sessionHeading">
          <h2 id="session-title">Sessions with {sessionCoach?.name}</h2>
          <button className="close" aria-label="Close" onClick={closeSessions}>
            <X aria-hidden="true" />
          </button>
        </div>
        {sessionCoach && (
          <AvailableSessions
            key={sessionCoach.id}
            listing={sessionCoach.id}
            zone={search.zone}
          />
        )}
      </dialog>
    </>
  );
}
