/** @jest-environment jsdom */
import { beforeEach, expect, jest, test } from "@jest/globals";
import {
  cleanup,
  fireEvent,
  render,
  screen,
  waitFor
} from "@testing-library/react";

const useAuth = jest.fn<() => unknown>();
const getSession = jest.fn<() => Promise<unknown>>();
jest.unstable_mockModule("../SessionContext", () => ({
  useAuth
}));
jest.unstable_mockModule("../supabase", () => ({
  supabase: { auth: { getSession } }
}));
jest.unstable_mockModule("../constants", () => ({
  API_URL: "https://api.test"
}));
const { default: BarterOfferForm } =
  await import("../BarterOfferForm");
const postId = "33333333-3333-4333-8333-333333333333";

beforeEach(() => {
  cleanup();
  jest.resetAllMocks();
  useAuth.mockReturnValue({ user: { id: "user" } });
  getSession.mockResolvedValue({
    data: { session: { access_token: "token" } }
  });
});

test("submits an off-app offer with the session token", async () => {
  const fetchMock = jest
    .fn<typeof fetch>()
    .mockResolvedValueOnce({
      ok: true,
      json: () => Promise.resolve([])
    } as unknown as Response)
    .mockResolvedValueOnce({
      ok: false,
      json: () => Promise.resolve({ error: "Offer rejected" })
    } as unknown as Response);

  globalThis.fetch = fetchMock;
  render(<BarterOfferForm postId={postId} postTitle="Desk" />);
  fireEvent.click(screen.getByLabelText("Something off-app"));
  fireEvent.change(
    screen.getByLabelText("Describe your offer"),
    { target: { value: "Painting" } }
  );
  fireEvent.submit(
    screen
      .getByRole("button", { name: "Send barter request" })
      .closest("form")!
  );
  expect((await screen.findByRole("alert")).textContent).toBe(
    "Offer rejected"
  );
  expect(fetchMock.mock.calls[1][0]).toBe(
    "https://api.test/exchange-requests"
  );
  expect(fetchMock.mock.calls[1][1]).toEqual(
    expect.objectContaining({
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        Authorization: "Bearer token"
      },
      body: JSON.stringify({
        requested_post_id: postId,
        off_app_offer_text: "Painting",
        note: ""
      })
    })
  );
});

test("requires a selected post before submitting a post offer", async () => {
  const fetchMock = jest.fn<typeof fetch>().mockResolvedValue({
    ok: true,
    json: () => Promise.resolve([])
  } as unknown as Response);

  globalThis.fetch = fetchMock;
  render(<BarterOfferForm postId={postId} postTitle="Desk" />);
  await waitFor(() =>
    expect(fetchMock).toHaveBeenCalledTimes(1)
  );
  fireEvent.submit(
    screen
      .getByRole("button", { name: "Send barter request" })
      .closest("form")!
  );
  expect(
    (await screen.findByRole("alert")).textContent
  ).toContain("Choose a valid PolyCommission");
  expect(fetchMock).toHaveBeenCalledTimes(1);
});
