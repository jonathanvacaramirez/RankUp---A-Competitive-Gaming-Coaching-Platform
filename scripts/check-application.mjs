import assert from "node:assert/strict";

export async function checkApplication({ applicant, other, guest, sql }) {
  const payload = {
    previous_id: "",
    display_name: "Test applicant",
    selected_game: "Rocket League",
    player_rank: "Champion",
    background_text: "Team coaching",
    region: "EU",
    time_zone: "Europe/Paris",
    description: "Replay analysis",
    rate_minor: 2550,
    links: ["https://example.org/profile"],
  };
  const submit = (user, changes = {}) =>
    user.rpc("apply_to_coach", { ...payload, ...changes });
  const read = async (user) => {
    const { data, error } = await user.from("my_coach_application").select();
    assert.ifError(error);
    return data;
  };
  const snapshot = () =>
    sql(
      "select jsonb_agg(to_jsonb(l) order by id) from public.public_listings l",
    );
  const before = snapshot();
  assert.ok((await guest.from("my_coach_application").select()).error);
  assert.ok((await submit(guest)).error);
  assert.ok((await submit(other)).error);
  for (const invalid of [
    { player_rank: "Radiant" },
    { time_zone: "Invalid" },
    { links: ["http://example.org"] },
    { rate_minor: 0 },
    { description: " " },
  ])
    assert.ok((await submit(applicant, invalid)).error);
  const attempts = await Promise.all([submit(applicant), submit(applicant)]);
  assert.equal(attempts.filter((r) => !r.error).length, 1);
  const [first] = await read(applicant);
  assert.equal(first.status, "pending");
  assert.deepEqual(first.profile_links, payload.links);
  assert.deepEqual(await read(other), []);
  assert.ok((await submit(applicant, { previous_id: first.id })).error);
  assert.ok(
    (
      await applicant
        .from("my_coach_application")
        .update({ status: "approved" })
        .eq("id", first.id)
    ).error,
  );
  assert.match(first.id, /^[a-f0-9-]{36}$/);
  // Simulate Step 3 returning this temporary submission.
  sql(
    `update private.coach_applications set status='returned',feedback='Add details' where id='${first.id}'`,
  );
  assert.equal((await read(applicant))[0].feedback, "Add details");
  assert.ok((await submit(applicant)).error);
  const second = await submit(applicant, {
    previous_id: first.id,
    background_text: "Two years coaching teams",
    links: [],
  });
  assert.ifError(second.error);
  assert.notEqual(first.id, second.data);
  const rows = await read(applicant);
  assert.equal(rows.length, 1);
  assert.equal(rows[0].status, "pending");
  assert.equal(rows[0].experience, "Two years coaching teams");
  assert.equal(rows[0].feedback, null);
  assert.equal(
    (await applicant.from("my_account").select().single()).data.role,
    "player",
  );
  assert.equal(snapshot(), before);
  console.log(
    "Application privacy, duplicate prevention, feedback, resubmission and directory isolation passed.",
  );
}
