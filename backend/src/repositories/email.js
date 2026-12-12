export async function claimEmail(pool) {
  const result = await pool.query("select app.claim_email() as job");
  return result.rows[0].job;
}
export async function finishEmail(pool, { id, lease }, outcome) {
  const result = await pool.query("select app.finish_email($1,$2,$3) as ok", [
    id,
    lease,
    outcome,
  ]);
  if (!result.rows[0].ok) throw Error("Email lease expired");
}
