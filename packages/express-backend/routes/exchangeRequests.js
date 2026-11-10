import express from "express";
import { supabase } from "../utils/supabase.js";

const router = express.Router();

const fail = (res, err) =>
  res.status(500).json({ error: `Request failed: ${err.message}` });

async function findOrCreateChat(firstUserId, secondUserId) {
  const { data: existing, error: existingError } = await supabase
    .from("chats")
    .select("*")
    .or(`and(user_one.eq.${firstUserId},user_two.eq.${secondUserId}),and(user_one.eq.${secondUserId},user_two.eq.${firstUserId})`)
    .maybeSingle();
  if (existingError) throw existingError;
  if (existing) return existing;

  const [user_one, user_two] = [firstUserId, secondUserId].sort();
  const { data, error } = await supabase
    .from("chats")
    .insert({ user_one, user_two })
    .select()
    .single();
  if (error) throw error;
  return data;
}

router.get("/", async (req, res) => {
  const { chat_id } = req.query;
  if (typeof chat_id !== "string") {
    return res.status(400).json({ error: "chat_id is required." });
  }

  try {
    const { data, error } = await supabase
      .from("exchange_requests")
      .select("*, requested_post:posts!exchange_requests_requested_post_id_fkey(title), offered_post:posts!exchange_requests_offered_post_id_fkey(title)")
      .eq("chat_id", chat_id)
      .order("created_at", { ascending: true });
    if (error) throw error;
    res.send(data);
  } catch (err) {
    fail(res, err);
  }
});

router.post("/", async (req, res) => {
  const { user_id, requested_post_id, offered_post_id, off_app_offer_text, note } = req.body;
  const hasPostOffer = typeof offered_post_id === "string" && offered_post_id.length > 0;
  const hasTextOffer = typeof off_app_offer_text === "string" && off_app_offer_text.trim().length > 0;
  if (typeof user_id !== "string" || typeof requested_post_id !== "string" || hasPostOffer === hasTextOffer) {
    return res.status(400).json({ error: "Choose exactly one PolyCommission or off-app offer." });
  }

  try {
    const { data: requestedPost, error: requestedError } = await supabase
      .from("posts")
      .select("id, title, user_id")
      .eq("id", requested_post_id)
      .maybeSingle();
    if (requestedError) throw requestedError;
    if (!requestedPost) return res.status(404).json({ error: "Requested PolyCommission not found." });
    if (requestedPost.user_id === user_id) {
      return res.status(400).json({ error: "You cannot make an offer on your own post." });
    }

    if (hasPostOffer) {
      const { data: offeredPost, error: offeredError } = await supabase
        .from("posts")
        .select("user_id")
        .eq("id", offered_post_id)
        .maybeSingle();
      if (offeredError) throw offeredError;
      if (!offeredPost || offeredPost.user_id !== user_id) {
        return res.status(400).json({ error: "You can only offer one of your own PolyCommissions." });
      }
    }

    const chat = await findOrCreateChat(user_id, requestedPost.user_id);
    const { data: request, error: requestError } = await supabase
      .from("exchange_requests")
      .insert({
        chat_id: chat.id,
        requested_post_id,
        proposer_id: user_id,
        recipient_id: requestedPost.user_id,
        offered_post_id: hasPostOffer ? offered_post_id : null,
        off_app_offer_text: hasTextOffer ? off_app_offer_text.trim() : null,
        note: typeof note === "string" && note.trim() ? note.trim() : null,
      })
      .select()
      .single();
    if (requestError) throw requestError;

    const { error: messageError } = await supabase.from("messages").insert({
      chat_id: chat.id,
      user_id,
      body: `New barter request for ${requestedPost.title}.`,
    });
    if (messageError) throw messageError;
    res.status(201).json({ request, chat_id: chat.id });
  } catch (err) {
    fail(res, err);
  }
});

router.patch("/:id", async (req, res) => {
  const { user_id, status } = req.body;
  if (typeof user_id !== "string" || !["accepted", "declined"].includes(status)) {
    return res.status(400).json({ error: "A user and accepted or declined status are required." });
  }

  try {
    const { data: request, error } = await supabase
      .from("exchange_requests")
      .select("*")
      .eq("id", req.params.id)
      .maybeSingle();
    if (error) throw error;
    if (!request) return res.status(404).json({ error: "Barter request not found." });
    if (request.recipient_id !== user_id) return res.status(403).json({ error: "Only the recipient can respond." });
    if (request.status !== "pending") return res.status(409).json({ error: "This request has already been resolved." });

    const { data: updated, error: updateError } = await supabase
      .from("exchange_requests")
      .update({ status, responded_at: new Date().toISOString() })
      .eq("id", request.id)
      .select()
      .single();
    if (updateError) throw updateError;
    await supabase.from("messages").insert({
      chat_id: request.chat_id,
      user_id,
      body: `Barter request ${status}.`,
    });
    res.send(updated);
  } catch (err) {
    fail(res, err);
  }
});

export default router;
