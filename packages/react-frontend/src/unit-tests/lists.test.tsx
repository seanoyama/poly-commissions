/** @jest-environment jsdom */
import { beforeEach, expect, jest, test } from "@jest/globals";
import { cleanup, fireEvent, render, screen, waitFor } from "@testing-library/react";

const useAuth = jest.fn<any>();
const getSession = jest.fn<any>();
jest.unstable_mockModule("../SessionContext", () => ({ useAuth }));
jest.unstable_mockModule("../supabase", () => ({ supabase: { auth: { getSession } } }));
jest.unstable_mockModule("../constants", () => ({ API_URL: "https://api.test" }));
jest.unstable_mockModule("../services/userData", () => ({ UserName: ({ uuid }: { uuid: string }) => <span>{uuid}</span> }));
const { default: PostsList } = await import("../PostsList");
const { default: MessagesList } = await import("../MessagesList");
const { default: BarterRequestsList } = await import("../BarterRequestsList");

beforeEach(() => {
  cleanup();
  jest.resetAllMocks();
  useAuth.mockReturnValue({ user: { id: "recipient" } });
  getSession.mockResolvedValue({ data: { session: { access_token: "token" } } });
});

test("loads and displays posts filtered by user", async () => {
  const fetchMock = jest.fn<any>().mockResolvedValue({ ok: true, json: async () => [{ id: "post", title: "Desk", price: 20, category: "Furniture", location: "SLO", images: ["photo.jpg"], user_id: "recipient" }] });
  globalThis.fetch = fetchMock;
  render(<PostsList user_id="recipient" />);
  expect(await screen.findByText("Desk")).toBeTruthy();
  expect(fetchMock).toHaveBeenCalledWith("https://api.test/posts?user_id=recipient");
  expect(screen.getByRole("link", { name: "View More" }).getAttribute("href")).toBe("/posts/post");
});

test("shows an error when posts cannot be loaded", async () => {
  globalThis.fetch = jest.fn<any>().mockResolvedValue({ ok: false });
  render(<PostsList />);
  expect(await screen.findByText("Could not load posts")).toBeTruthy();
});

test("loads messages for the selected chat", async () => {
  const fetchMock = jest.fn<any>().mockResolvedValue({ ok: true, json: async () => [{ id: "m", user_id: "author", body: "Hello", created_at: "2026-01-01T12:00:00Z" }] });
  globalThis.fetch = fetchMock;
  render(<MessagesList chat_id="chat" />);
  expect(await screen.findByText("Hello")).toBeTruthy();
  expect(fetchMock).toHaveBeenCalledWith("https://api.test/messages?chat_id=chat");
});

test("loads barter requests and lets the recipient accept", async () => {
  const request = { id: "request", chat_id: "chat", proposer_id: "other", recipient_id: "recipient", status: "pending", requested_post_id: "post", requested_post: { title: "Desk" }, offered_post: null, off_app_offer_text: "Art" };
  const fetchMock = jest.fn<any>()
    .mockResolvedValueOnce({ ok: true, json: async () => [request] })
    .mockResolvedValueOnce({ ok: true })
    .mockResolvedValue({ ok: true, json: async () => [{ ...request, status: "accepted" }] });
  globalThis.fetch = fetchMock;
  const onRequestsLoaded = jest.fn();
  render(<BarterRequestsList chatId="chat" onRequestsLoaded={onRequestsLoaded} />);
  fireEvent.click(await screen.findByRole("button", { name: "Accept" }));
  await waitFor(() => expect(screen.getByText("accepted")).toBeTruthy());
  expect(fetchMock.mock.calls[1][0]).toBe("https://api.test/exchange-requests/request");
  expect(fetchMock.mock.calls[1][1]).toEqual(expect.objectContaining({ method: "PATCH", body: JSON.stringify({ status: "accepted" }), headers: { "Content-Type": "application/json", Authorization: "Bearer token" } }));
  expect(onRequestsLoaded).toHaveBeenCalled();
});

test("shows an expired session when loading barter requests", async () => {
  getSession.mockResolvedValue({ data: { session: null } });
  const fetchMock = jest.fn<any>();
  globalThis.fetch = fetchMock;
  render(<BarterRequestsList chatId="chat" onRequestsLoaded={jest.fn()} />);
  expect((await screen.findByRole("alert")).textContent).toContain("session has expired");
  expect(fetchMock).not.toHaveBeenCalled();
});
