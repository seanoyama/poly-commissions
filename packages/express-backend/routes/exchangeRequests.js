import express from "express";
import {
  createUserClient,
  supabase
} from "../utils/supabase.js";

const router = express.Router();

const fail = (res, err) => {
  console.error("Exchange request failed:", {
    code: err.code,
    message: err.message,
    details: err.details,
    hint: err.hint
  });
  res.status(500).json({
    error: `Request failed: ${err.message}`,
    code: err.code
  });
};
const isUuid = (value) =>
  typeof value === "string" &&
  /^[0-9a-f]{8}-[0-9a-f]{4}-[1-5][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i.test(
    value
  );

async function requireUser(req, res, next) {
  const authorization = req.get("authorization");
  const token = authorization?.match(/^Bearer\s+(.+)$/i)?.[1];
  if (!token) {
    return res
      .status(401)
      .json({ error: "Authentication required." });
  }

  const { data, error } = await supabase.auth.getUser(token);
  if (error || !data.user) {
    return res
      .status(401)
      .json({ error: "Invalid or expired session." });
  }

  req.user = data.user;
  req.accessToken = token;
  next();
}

async function findOrCreateChat(db, firstUserId, secondUserId) {
  const { data: existing, error: existingError } = await db
    .from("chats")
    .select("*")
    .or(
      `and(user_one.eq.${firstUserId},user_two.eq.${secondUserId}),and(user_one.eq.${secondUserId},user_two.eq.${firstUserId})`
    )
    .maybeSingle();
  if (existingError) throw existingError;
  if (existing) return existing;

  const [user_one, user_two] = [
    firstUserId,
    secondUserId
  ].sort();
  const { data, error } = await db
    .from("chats")
    .insert({ user_one, user_two })
    .select()
    .single();
  if (error) throw error;
  return data;
}

router.use(requireUser);

router.get("/", async (req, res) => {
  const { chat_id } = req.query;
  if (!isUuid(chat_id)) {
    return res
      .status(400)
      .json({ error: "chat_id is required." });
  }

  try {
    const db = createUserClient(req.accessToken);
    const { data, error } = await db
      .from("exchange_requests")
      .select(
        "*, requested_post:posts!exchange_requests_requested_post_id_fkey(title), offered_post:posts!exchange_requests_offered_post_id_fkey(title)"
      )
      .eq("chat_id", chat_id)
      .order("created_at", { ascending: true });
    if (error) throw error;
    res.send(data);
  } catch (err) {
    fail(res, err);
  }
});

router.post("/", async (req, res) => {
  const {
    requested_post_id,
    offered_post_id,
    off_app_offer_text,
    note
  } = req.body;
  const user_id = req.user.id;
  const hasPostOffer =
    typeof offered_post_id === "string" &&
    offered_post_id.length > 0;
  const hasTextOffer =
    typeof off_app_offer_text === "string" &&
    off_app_offer_text.trim().length > 0;
  if (
    !isUuid(requested_post_id) ||
    (hasPostOffer && !isUuid(offered_post_id)) ||
    hasPostOffer === hasTextOffer
  ) {
    return res
      .status(400)
      .json({
        error:
          "Choose exactly one PolyCommission or off-app offer."
      });
  }

  try {
    const db = createUserClient(req.accessToken);
    const { data: requestedPost, error: requestedError } =
      await db
        .from("posts")
        .select("id, title, user_id")
        .eq("id", requested_post_id)
        .maybeSingle();
    if (requestedError) throw requestedError;
    if (!requestedPost)
      return res
        .status(404)
        .json({ error: "Requested PolyCommission not found." });
    if (requestedPost.user_id === user_id) {
      return res
        .status(400)
        .json({
          error: "You cannot make an offer on your own post."
        });
    }

    if (hasPostOffer) {
      const { data: offeredPost, error: offeredError } =
        await db
          .from("posts")
          .select("user_id")
          .eq("id", offered_post_id)
          .maybeSingle();
      if (offeredError) throw offeredError;
      if (!offeredPost || offeredPost.user_id !== user_id) {
        return res
          .status(400)
          .json({
            error:
              "You can only offer one of your own PolyCommissions."
          });
      }
    }

    const chat = await findOrCreateChat(
      db,
      user_id,
      requestedPost.user_id
    );
    const { data: request, error: requestError } = await db
      .from("exchange_requests")
      .insert({
        chat_id: chat.id,
        requested_post_id,
        proposer_id: user_id,
        recipient_id: requestedPost.user_id,
        offered_post_id: hasPostOffer ? offered_post_id : null,
        off_app_offer_text: hasTextOffer
          ? off_app_offer_text.trim()
          : null,
        note:
          typeof note === "string" && note.trim()
            ? note.trim()
            : null
      })
      .select()
      .single();
    if (requestError) throw requestError;

    const { error: messageError } = await db
      .from("messages")
      .insert({
        chat_id: chat.id,
        user_id,
        body: `New barter request for ${requestedPost.title}.`
      });
    if (messageError) throw messageError;
    res.status(201).json({ request, chat_id: chat.id });
  } catch (err) {
    fail(res, err);
  }
});

router.patch("/:id", async (req, res) => {
  const { status } = req.body;
  const user_id = req.user.id;
  if (
    !isUuid(req.params.id) ||
    !["accepted", "declined"].includes(status)
  ) {
    return res
      .status(400)
      .json({
        error: "An accepted or declined status is required."
      });
  }

  try {
    const db = createUserClient(req.accessToken);
    const { data: request, error } = await db
      .from("exchange_requests")
      .select("*")
      .eq("id", req.params.id)
      .maybeSingle();
    if (error) throw error;
    if (!request)
      return res
        .status(404)
        .json({ error: "Barter request not found." });
    if (request.recipient_id !== user_id)
      return res
        .status(403)
        .json({ error: "Only the recipient can respond." });
    if (request.status !== "pending")
      return res
        .status(409)
        .json({
          error: "This request has already been resolved."
        });

    const { data: updated, error: updateError } = await db
      .from("exchange_requests")
      .update({
        status,
        responded_at: new Date().toISOString()
      })
      .eq("id", request.id)
      .select()
      .single();
    if (updateError) throw updateError;
    await db.from("messages").insert({
      chat_id: request.chat_id,
      user_id,
      body: `Barter request ${status}.`
    });
    res.send(updated);
  } catch (err) {
    fail(res, err);
  }
});

export default router;
