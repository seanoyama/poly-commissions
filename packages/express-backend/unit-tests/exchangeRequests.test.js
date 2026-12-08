import { jest } from "@jest/globals";

const getUser = jest.fn();
const from = jest.fn();
const createUserClient = jest.fn(() => ({ from }));
jest.unstable_mockModule("../utils/supabase.js", () => ({
  supabase: { auth: { getUser } },
  createUserClient
}));
const { default: router } = await import("../routes/exchangeRequests.js");

const userId = "11111111-1111-4111-8111-111111111111";
const recipientId = "22222222-2222-4222-8222-222222222222";
const postId = "33333333-3333-4333-8333-333333333333";
const offerId = "44444444-4444-4444-8444-444444444444";
const chatId = "55555555-5555-4555-8555-555555555555";
const requestId = "66666666-6666-4666-8666-666666666666";

function handler(method, path) {
  return router.stack.find((layer) => layer.route?.path === path && layer.route.methods[method])
    .route.stack.find((layer) => layer.method === method).handle;
}

function response() {
  return { status: jest.fn().mockReturnThis(), json: jest.fn().mockReturnThis(), send: jest.fn().mockReturnThis() };
}

function query(result) {
  const q = {};
  for (const method of ["select", "eq", "or", "order", "insert", "update"]) {
    q[method] = jest.fn().mockReturnValue(q);
  }
  q.maybeSingle = jest.fn().mockResolvedValue(result);
  q.single = jest.fn().mockResolvedValue(result);
  q.then = (resolve, reject) => Promise.resolve(result).then(resolve, reject);
  from.mockReturnValueOnce(q);
  return q;
}

const ok = (data) => ({ data, error: null });
const req = (extra = {}) => ({ user: { id: userId }, accessToken: "token", ...extra });

beforeEach(() => {
  jest.resetAllMocks();
  createUserClient.mockReturnValue({ from });
});

describe("authentication", () => {
  const middleware = router.stack.find((layer) => !layer.route).handle;

  test("requires a bearer token", async () => {
    const res = response();
    const next = jest.fn();
    await middleware({ get: () => undefined }, res, next);
    expect(res.status).toHaveBeenCalledWith(401);
    expect(next).not.toHaveBeenCalled();
  });

  test("rejects an invalid session", async () => {
    getUser.mockResolvedValue({ data: { user: null }, error: new Error("expired") });
    const res = response();
    await middleware({ get: () => "Bearer bad" }, res, jest.fn());
    expect(res.status).toHaveBeenCalledWith(401);
    expect(res.json).toHaveBeenCalledWith({ error: "Invalid or expired session." });
  });

  test("attaches the authenticated user and token", async () => {
    getUser.mockResolvedValue(ok({ user: { id: userId } }));
    const request = { get: () => "Bearer token" };
    const next = jest.fn();
    await middleware(request, response(), next);
    expect(request.user.id).toBe(userId);
    expect(request.accessToken).toBe("token");
    expect(next).toHaveBeenCalled();
  });
});

describe("GET /", () => {
  test("returns requests for the chat in creation order", async () => {
    const requests = [{ id: requestId }];
    const q = query(ok(requests));
    const res = response();
    await handler("get", "/")(req({ query: { chat_id: chatId } }), res);
    expect(createUserClient).toHaveBeenCalledWith("token");
    expect(q.eq).toHaveBeenCalledWith("chat_id", chatId);
    expect(q.order).toHaveBeenCalledWith("created_at", { ascending: true });
    expect(res.send).toHaveBeenCalledWith(requests);
  });
});

describe("POST /", () => {
  test.each([
    { requested_post_id: postId },
    { requested_post_id: postId, offered_post_id: offerId, off_app_offer_text: "art" }
  ])("rejects invalid offer %j", async (body) => {
    const res = response();
    await handler("post", "/")(req({ body }), res);
    expect(res.status).toHaveBeenCalledWith(400);
    expect(from).not.toHaveBeenCalled();
  });

  test("rejects offers on the user's own post", async () => {
    query(ok({ id: postId, user_id: userId }));
    const res = response();
    await handler("post", "/")(req({ body: { requested_post_id: postId, off_app_offer_text: "art" } }), res);
    expect(res.status).toHaveBeenCalledWith(400);
    expect(res.json).toHaveBeenCalledWith({ error: "You cannot make an offer on your own post." });
  });

  test("rejects an offered post owned by another user", async () => {
    query(ok({ id: postId, user_id: recipientId }));
    query(ok({ user_id: recipientId }));
    const res = response();
    await handler("post", "/")(req({ body: { requested_post_id: postId, offered_post_id: offerId } }), res);
    expect(res.status).toHaveBeenCalledWith(400);
    expect(res.json).toHaveBeenCalledWith({ error: "You can only offer one of your own PolyCommissions." });
  });

  test("creates a text offer in an existing chat and sends a message", async () => {
    query(ok({ id: postId, title: "Portrait", user_id: recipientId }));
    const chatQuery = query(ok({ id: chatId }));
    const insert = query(ok({ id: requestId }));
    const message = query(ok(null));
    const res = response();
    await handler("post", "/")(req({ body: { requested_post_id: postId, off_app_offer_text: "  art  ", note: " hello " } }), res);
    expect(chatQuery.or).toHaveBeenCalledWith(`and(user_one.eq.${userId},user_two.eq.${recipientId}),and(user_one.eq.${recipientId},user_two.eq.${userId})`);
    expect(insert.insert).toHaveBeenCalledWith({ chat_id: chatId, requested_post_id: postId, proposer_id: userId, recipient_id: recipientId, offered_post_id: null, off_app_offer_text: "art", note: "hello" });
    expect(message.insert).toHaveBeenCalledWith({ chat_id: chatId, user_id: userId, body: "New barter request for Portrait." });
    expect(res.status).toHaveBeenCalledWith(201);
    expect(res.json).toHaveBeenCalledWith({ request: { id: requestId }, chat_id: chatId });
  });

  test("creates a chat for an owned post offer when none exists", async () => {
    query(ok({ id: postId, title: "Portrait", user_id: recipientId }));
    query(ok({ user_id: userId }));
    query(ok(null));
    const chat = query(ok({ id: chatId }));
    const insert = query(ok({ id: requestId }));
    query(ok(null));
    const res = response();
    await handler("post", "/")(req({ body: { requested_post_id: postId, offered_post_id: offerId } }), res);
    expect(chat.insert).toHaveBeenCalledWith({ user_one: userId, user_two: recipientId });
    expect(insert.insert).toHaveBeenCalledWith(expect.objectContaining({ offered_post_id: offerId, off_app_offer_text: null, note: null }));
    expect(res.status).toHaveBeenCalledWith(201);
  });
});

describe("PATCH /:id", () => {
  test("rejects an invalid response status", async () => {
    const res = response();
    await handler("patch", "/:id")(req({ params: { id: requestId }, body: { status: "pending" } }), res);
    expect(res.status).toHaveBeenCalledWith(400);
  });

  test.each([
    [null, 404],
    [{ recipient_id: recipientId, status: "pending" }, 403],
    [{ recipient_id: userId, status: "accepted" }, 409]
  ])("rejects unavailable or unauthorized requests", async (request, status) => {
    query(ok(request));
    const res = response();
    await handler("patch", "/:id")(req({ params: { id: requestId }, body: { status: "accepted" } }), res);
    expect(res.status).toHaveBeenCalledWith(status);
  });

  test.each(["accepted", "declined"])("allows the recipient to respond %s", async (status) => {
    query(ok({ id: requestId, chat_id: chatId, recipient_id: userId, status: "pending" }));
    const update = query(ok({ id: requestId, status }));
    const message = query(ok(null));
    const res = response();
    await handler("patch", "/:id")(req({ params: { id: requestId }, body: { status } }), res);
    expect(update.update).toHaveBeenCalledWith({ status, responded_at: expect.any(String) });
    expect(update.eq).toHaveBeenCalledWith("id", requestId);
    expect(message.insert).toHaveBeenCalledWith({ chat_id: chatId, user_id: userId, body: `Barter request ${status}.` });
    expect(res.send).toHaveBeenCalledWith({ id: requestId, status });
  });
});

test("returns a 500 response for database errors", async () => {
  const log = jest.spyOn(console, "error").mockImplementation(() => {});
  query({ data: null, error: { message: "unavailable", code: "DB_ERROR" } });
  const res = response();
  await handler("get", "/")(req({ query: { chat_id: chatId } }), res);
  expect(res.status).toHaveBeenCalledWith(500);
  expect(res.json).toHaveBeenCalledWith({ error: "Request failed: unavailable", code: "DB_ERROR" });
  log.mockRestore();
});
