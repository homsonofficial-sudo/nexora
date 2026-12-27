/**
 * Role capabilities. This mirrors the database RLS matrix in
 * supabase/migrations/20261227000000_init.sql — the database and the
 * server are the authority; these helpers only drive UI visibility
 * and early, friendly error messages in Server Actions.
 */
export type WorkspaceRole = "owner" | "admin" | "member" | "viewer";

const RANK: Record<WorkspaceRole, number> = {
  viewer: 0,
  member: 1,
  admin: 2,
  owner: 3,
};

export function atLeast(role: WorkspaceRole, minimum: WorkspaceRole): boolean {
  return RANK[role] >= RANK[minimum];
}

/** Create/edit projects and tasks, comment. Viewers are read-only. */
export function canWrite(role: WorkspaceRole): boolean {
  return atLeast(role, "member");
}

/** Invite members, change roles, edit workspace settings. */
export function canAdminister(role: WorkspaceRole): boolean {
  return atLeast(role, "admin");
}

/** Delete workspace, transfer ownership. */
export function isOwner(role: WorkspaceRole): boolean {
  return role === "owner";
}
