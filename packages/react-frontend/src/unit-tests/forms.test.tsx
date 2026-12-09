/** @jest-environment jsdom */
import { beforeEach, expect, jest, test } from "@jest/globals";
import {
  cleanup,
  fireEvent,
  render,
  screen,
  waitFor
} from "@testing-library/react";

const signIn = jest.fn<
  (credentials: {
    email: string;
    password: string;
  }) => Promise<{
    data: { user: { email: string } | null; session: unknown };
    error: { message: string } | null;
  }>
>();
jest.unstable_mockModule("../supabase", () => ({
  supabase: { auth: { signInWithPassword: signIn } }
}));
jest.unstable_mockModule("../constants", () => ({
  API_URL: "https://api.test"
}));
const { default: LoginForm } = await import("../LoginForm");
const { default: SignupForm } = await import("../SignupForm");
const { default: MessageForm } = await import("../MessageForm");
const { default: ChatForm } = await import("../ChatForm");

beforeEach(() => {
  cleanup();
  jest.resetAllMocks();
});

test("logs in with the entered credentials", async () => {
  signIn.mockResolvedValue({
    data: { user: { email: "a@calpoly.edu" }, session: {} },
    error: null
  });
  render(<LoginForm />);
  fireEvent.change(screen.getByLabelText("Email"), {
    target: { value: "a@calpoly.edu" }
  });
  fireEvent.change(screen.getByLabelText("Password"), {
    target: { value: "password" }
  });
  fireEvent.submit(
    screen
      .getByRole("button", { name: "Log in" })
      .closest("form")!
  );
  expect(
    await screen.findByText("Logged in as a@calpoly.edu.")
  ).toBeTruthy();
  expect(signIn).toHaveBeenCalledWith({
    email: "a@calpoly.edu",
    password: "password"
  });
});

test("shows a login error", async () => {
  signIn.mockResolvedValue({
    data: { user: null, session: null },
    error: { message: "Invalid credentials" }
  });
  render(<LoginForm />);
  fireEvent.submit(
    screen
      .getByRole("button", { name: "Log in" })
      .closest("form")!
  );
  expect((await screen.findByRole("alert")).textContent).toBe(
    "Invalid credentials"
  );
});

test("signup requires a Cal Poly email", async () => {
  const fetchMock = jest.fn<typeof fetch>();
  globalThis.fetch = fetchMock;
  render(<SignupForm />);
  fireEvent.change(screen.getByLabelText("Email"), {
    target: { value: "user@example.com" }
  });
  fireEvent.submit(
    screen
      .getByRole("button", { name: "Sign up" })
      .closest("form")!
  );
  expect(
    (await screen.findByRole("alert")).textContent
  ).toContain("@calpoly.edu");
  expect(fetchMock).not.toHaveBeenCalled();
});

test("signup sends account details and displays success", async () => {
  const fetchMock = jest.fn<typeof fetch>().mockResolvedValue({
    ok: true,
    json: async () => ({ name: "Alex" })
  } as Response);
  globalThis.fetch = fetchMock;
  render(<SignupForm />);
  fireEvent.change(screen.getByLabelText("Name"), {
    target: { value: " Alex " }
  });
  fireEvent.change(screen.getByLabelText("Email"), {
    target: { value: "alex@calpoly.edu" }
  });
  fireEvent.change(screen.getByLabelText("New password"), {
    target: { value: "password" }
  });
  fireEvent.submit(
    screen
      .getByRole("button", { name: "Sign up" })
      .closest("form")!
  );
  expect(
    await screen.findByText("Account created for Alex.")
  ).toBeTruthy();
  expect(
    JSON.parse(
      (fetchMock.mock.calls[0][1] as RequestInit).body as string
    )
  ).toEqual({
    name: "Alex",
    email: "alex@calpoly.edu",
    password: "password"
  });
});

test("sends a trimmed message and refreshes the list", async () => {
  const fetchMock = jest
    .fn<typeof fetch>()
    .mockResolvedValue({ ok: true } as Response);
  globalThis.fetch = fetchMock;
  const onMessageSent = jest.fn();
  render(
    <MessageForm
      chat_id="chat"
      user_id="user"
      onMessageSent={onMessageSent}
    />
  );
  fireEvent.change(screen.getByRole("textbox"), {
    target: { value: " hello " }
  });
  fireEvent.submit(
    screen
      .getByRole("button", { name: "Send" })
      .closest("form")!
  );
  await waitFor(() =>
    expect(onMessageSent).toHaveBeenCalledTimes(1)
  );
  expect(
    JSON.parse(
      (fetchMock.mock.calls[0][1] as RequestInit).body as string
    )
  ).toEqual({
    body: "hello",
    chat_id: "chat",
    user_id: "user"
  });
  expect(
    (screen.getByRole("textbox") as HTMLInputElement).value
  ).toBe("");
});

test("reports a failed message without refreshing", async () => {
  globalThis.fetch = jest.fn<typeof fetch>().mockResolvedValue({
    ok: false,
    text: async () => "Send failed"
  } as Response);
  const onMessageSent = jest.fn();
  render(
    <MessageForm
      chat_id="chat"
      user_id="user"
      onMessageSent={onMessageSent}
    />
  );
  fireEvent.change(screen.getByRole("textbox"), {
    target: { value: "hello" }
  });
  fireEvent.submit(
    screen
      .getByRole("button", { name: "Send" })
      .closest("form")!
  );
  expect((await screen.findByRole("alert")).textContent).toBe(
    "Send failed"
  );
  expect(onMessageSent).not.toHaveBeenCalled();
});

test("creates a chat and calls its refresh callback", async () => {
  const fetchMock = jest
    .fn<typeof fetch>()
    .mockResolvedValueOnce({ ok: true, json: async () => [] } as Response)
    .mockResolvedValueOnce({ ok: true, json: async () => ({ id: "chat" }) } as Response);
  globalThis.fetch = fetchMock;
  const onChatCreate = jest.fn();
  render(
    <ChatForm
      user_one="one"
      user_two="two"
      post_id="post"
      onChatCreate={onChatCreate}
    />
  );
  await waitFor(() => expect(fetchMock).toHaveBeenCalledTimes(1));
  fireEvent.submit(
    screen
      .getByRole("button", { name: "Create" })
      .closest("form")!
  );
  await waitFor(() =>
    expect(onChatCreate).toHaveBeenCalledTimes(1)
  );
  expect(
    JSON.parse(
      (fetchMock.mock.calls[1][1] as RequestInit).body as string
    )
  ).toEqual({
    user_one: "one",
    user_two: "two",
    post_id: "post"
  });
});
