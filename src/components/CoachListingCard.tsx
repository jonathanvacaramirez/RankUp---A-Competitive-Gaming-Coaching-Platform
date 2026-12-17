import {
  ArrowRight,
  Bookmark,
  CalendarDays,
  Globe2,
  Sparkles,
  Star,
  Trophy,
} from "lucide-react";
import { reasons, type Coach, type Search } from "../data/coaches";

interface CoachListingCardProps {
  coach: Coach;
  search?: Search;
  saved?: boolean;
  onOpen?: () => void;
  onSave?: () => void;
  profile?: boolean;
}

export function CoachPortrait({ coach }: { coach: Coach }) {
  if (coach.portrait)
    return (
      <img
        alt=""
        src={coach.portrait}
        style={{
          position: "absolute",
          inset: 0,
          width: "100%",
          height: "100%",
          objectFit: "cover",
          zIndex: -2,
        }}
      />
    );
  if (!coach.demo) return null;
  const id = coach.id;
  // Portraits are arranged in two columns, with four rows in the sheet.
  const portrait = [1, 4, 5, 6, 8, 7, 2, 3].indexOf(id);
  if (portrait < 0) return null;
  return (
    <span
      className="portrait"
      aria-hidden="true"
      style={{
        backgroundPosition: `${(portrait % 2) * 100}% ${(Math.floor(portrait / 2) * 100) / 3}%`,
      }}
    />
  );
}

export function CoachRating({ review }: { review: Coach["review"] }) {
  return (
    <span className="rating">
      {review ? (
        review.count ? (
          <>
            <Star size={15} fill="currentColor" />{" "}
            <b>{review.stars.toFixed(2)}</b> ({review.count} reviews)
          </>
        ) : (
          "No reviews yet"
        )
      ) : (
        "Reviews unavailable"
      )}
    </span>
  );
}

export function CoachListingCard({
  coach,
  search,
  saved,
  onSave,
  onOpen,
  profile,
}: CoachListingCardProps) {
  const { id, name, rank, region, zone, hourlyRate, review, next } = coach;
  const fit =
    search && coach.game === search.game ? reasons(coach, search) : [];
  const local = new Intl.DateTimeFormat("en-US", {
    weekday: "short",
    month: "short",
    day: "numeric",
    hour: "numeric",
    minute: "2-digit",
    timeZone: search?.zone ?? zone,
    timeZoneName: "short",
  });
  return (
    <article className="card">
      <div className="identity">
        <CoachPortrait coach={coach} />
        <div className="byline">
          <h3>{name}</h3>
          <CoachRating review={review} />
        </div>
        {onSave && (
          <button
            className="save"
            aria-label={`Save ${name}`}
            aria-pressed={saved}
            onClick={onSave}
          >
            <Bookmark fill={saved ? "currentColor" : "none"} />
          </button>
        )}
      </div>
      <div className="details">
        <p>
          <Trophy />
          {coach.game} · {rank}
        </p>
        <p>
          <Globe2 />
          {region} · {zone.split("/").at(-1)?.replaceAll("_", " ")}
        </p>
      </div>
      <div className="skills">
        {coach.specialties.map((skill) => (
          <span key={skill}>{skill}</span>
        ))}
      </div>
      {!profile && <p className="approach">{coach.approach}</p>}
      {search && (
        <p className="fit">
          <Sparkles />
          {fit.length
            ? fit.length === 2
              ? `Teaches ${search.goal.toLowerCase()} at ${search.rank} level`
              : fit.join("")
            : `Teaches ${coach.levels[0]} to ${coach.levels.at(-1)}`}
        </p>
      )}
      {profile && (
        <section>
          <h4>Coaching approach</h4>
          {coach.approach}
          <h4>Player ranks</h4>
          {coach.levels.join(", ")}
          <h4>Coach time zone</h4>
          {zone.replaceAll("_", " ")}
          <h4>Next session in your time zone</h4>
        </section>
      )}
      <p className="time">
        <CalendarDays />
        {next && next.getTime() > Date.now()
          ? local.format(next)
          : "No upcoming sessions"}
      </p>
      <footer>
        <strong>${hourlyRate}/hr</strong>
        {profile ? (
          coach.demo && <span>Sample profile</span>
        ) : (
          <a
            aria-label={`View profile for ${name}`}
            href={`#coach/${id}`}
            onClick={(event) => {
              if (
                !onOpen ||
                event.metaKey ||
                event.ctrlKey ||
                event.shiftKey ||
                event.altKey
              )
                return;
              event.preventDefault();
              onOpen();
            }}
          >
            View profile <ArrowRight />
          </a>
        )}
      </footer>
    </article>
  );
}
