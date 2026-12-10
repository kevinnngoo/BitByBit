/**
 * Local data belongs to the last account that synced on this device (recorded in sync meta),
 * or to nobody (guest data). Guest data joins the account that signs in. Another account's
 * data never does: it is set aside so a shared browser can't mix two people's progress.
 */
export type LocalDataAction = "merge" | "set-aside";

export function localDataOnSignIn(owner: string | null, signingIn: string): LocalDataAction {
  return owner === null || owner === signingIn ? "merge" : "set-aside";
}
