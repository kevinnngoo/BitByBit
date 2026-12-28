import { cleanup, fireEvent, render, screen, waitFor } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { AuthCallback } from "./auth-callback";

const m = vi.hoisted(() => ({
  replace: vi.fn(),
  setSession: vi.fn(async () => ({ error: null as null | { message: string } })),
  getUser: vi.fn(async (jwt: string) => jwt && ({ data: { user: { email: "stranger@example.com" } as null | { email: string } }, error: null })),
  getSession: vi.fn(async () => ({ data: { session: null as unknown } })),
  hashAtClientCreation: [] as string[],
}));
vi.mock("next/navigation", () => ({ useRouter: () => ({ replace: m.replace }) }));
vi.mock("@/sync/engine", () => ({ startSync: vi.fn() }));
vi.mock("@/sync/supabase", () => ({
  supabase: () => {
    m.hashAtClientCreation.push(window.location.hash);
    return {
      auth: {
        setSession: m.setSession,
        getUser: m.getUser,
        getSession: m.getSession,
        onAuthStateChange: () => ({ data: { subscription: { unsubscribe() {} } } }),
      },
    };
  },
}));

const TOKENS = "#access_token=a.b.c&refresh_token=r1&type=invite";

describe("sign-in link page", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    m.hashAtClientCreation.length = 0;
  });
  afterEach(cleanup);

  it("names the account and signs in only after the person agrees", async () => {
    window.history.replaceState(null, "", `/auth/callback${TOKENS}`);
    render(<AuthCallback />);
    expect(await screen.findByText("stranger@example.com")).toBeInTheDocument();
    // The email comes from the auth server, not from text inside the link.
    expect(m.getUser).toHaveBeenCalledWith("a.b.c");
    expect(m.setSession).not.toHaveBeenCalled();
    expect(m.replace).not.toHaveBeenCalled();

    fireEvent.click(screen.getByRole("button", { name: "Yes, sign in" }));
    await waitFor(() => expect(m.setSession).toHaveBeenCalledWith({ access_token: "a.b.c", refresh_token: "r1" }));
    await waitFor(() => expect(m.replace).toHaveBeenCalledWith("/profile"));
  });

  it("never signs in when declined", async () => {
    window.history.replaceState(null, "", `/auth/callback${TOKENS}`);
    render(<AuthCallback />);
    fireEvent.click(await screen.findByRole("button", { name: "No, that's not me" }));
    expect(m.replace).toHaveBeenCalledWith("/today");
    expect(m.setSession).not.toHaveBeenCalled();
  });

  it("takes the tokens out of the address bar before the auth client can see them", async () => {
    window.history.replaceState(null, "", `/auth/callback${TOKENS}`);
    render(<AuthCallback />);
    await screen.findByText("stranger@example.com");
    expect(m.hashAtClientCreation.every((h) => h === "")).toBe(true);
    expect(window.location.hash).toBe("");
  });

  it("asks even when this browser is already signed in", async () => {
    m.getSession.mockResolvedValue({ data: { session: { user: {} } } });
    window.history.replaceState(null, "", `/auth/callback${TOKENS}`);
    render(<AuthCallback />);
    await screen.findByText("stranger@example.com");
    expect(m.replace).not.toHaveBeenCalled();
    m.getSession.mockResolvedValue({ data: { session: null } });
  });

  it("shows our own message for a bad link, never text from the address", async () => {
    window.history.replaceState(null, "", "/auth/callback#error=x&error_description=Call+555-0100+to+unlock");
    render(<AuthCallback />);
    expect(await screen.findByText(/invalid or has expired/)).toBeInTheDocument();
    expect(screen.queryByText(/555/)).toBeNull();
  });
});
