import { useEffect, useState } from "react";
import { UserName } from "./services/userData";
import ChatForm from "./ChatForm";

import { useAuth } from "./useAuth";
import { supabase } from "./supabase";
import Checkout from "./paypal";

// consider having a script that just has a bunch of types we use
type Post = {
  id: string;
  user_id: string;
  title: string;
  price: number;
  category: string;
  location: string;
  images: string;
};

type SinglePostProps = {
  id: { uuid?: string };
};

export default function SinglePost({ id: routeParams }: SinglePostProps) {
  const id = routeParams.uuid;
  const [refreshKey, setRefreshKey] = useState(0);

  const { user } = useAuth();

  const [post, getPost] = useState<Post>();
  useEffect(() => {
    let active = true;
    const loadPost = async () => {
      if (!id) return;
      const { data, error } = await supabase
        .from("posts")
        .select("*")
        .eq("id", id)
        .maybeSingle();
      if (error) {
        console.error("Could not load post:", error);
        return;
      }
      if (active) getPost(data ? (data as Post) : undefined);
    };
    void loadPost();
    return () => {
      active = false;
    };
  }, [id, refreshKey]);
  return (
    <>
      <h1>Post: {post?.title}</h1>
      <h2>{post?.category}</h2>
      <img src={post?.images[0]}></img>
      <p>Price: {post?.price}</p>

      <p>
        Create new chat with <UserName uuid={post?.user_id} />:
      </p>

      <ChatForm
        user_one={post?.user_id}
        user_two={user?.id}
        post_id={post?.id}
        onChatCreate={() => setRefreshKey((key) => key + 1)}
      />
      <section className="paypal">
        <Checkout />
      </section>
    </>
  );
}
