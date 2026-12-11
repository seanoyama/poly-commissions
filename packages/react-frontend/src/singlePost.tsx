import { useEffect, useState } from "react";
import { UserName } from "./services/userData";
import ChatForm from "./ChatForm";
import BarterOfferForm from "./BarterOfferForm";

import { useAuth } from "./authContext";
import { API_URL } from "./constants";
import Checkout from "./paypal";

// consider having a script that just has a bunch of types we use
type Post = {
  id: string;
  user_id: string;
  title: string;
  price: number;
  category: string;
  location: string;
  images: string[];
};

interface SinglePostProps {
  id: string;
}

export default function SinglePost({ id }: SinglePostProps) {
  const [refreshKey, setRefreshKey] = useState(0);

  const { user } = useAuth();

  // make urls by concatenating with post id
  const url = `${API_URL}/posts/${id}`;
  const [post, getPost] = useState<Post>();
  useEffect(() => {
    fetch(url)
      .then((response) => {
        if (!response.ok) {
          throw new Error("Could not load post");
        }

        return response.json() as Promise<Post>;
      })
      .then((data) => {
        getPost(data);
      })
      .catch((err: Error) => {
        console.log(err);
      });
  }, [refreshKey, url]);
  console.log(post?.images[0]);
  return (
    <section>
      <h1>Post: {post?.title}</h1>
      <h3>Created by: <a href={`/users/${post?.user_id}`}><UserName uuid={`${post?.user_id}`}></UserName></a></h3>
      <h2>{post?.category}</h2>
      <section className="post-page-image">
        <img src={post?.images[0]}></img>
      </section>
      <p>Price: {post?.price}</p>

      <p>
        Create new chat with{" "}
        {post?.user_id && <UserName uuid={post.user_id} />}:
      </p>

      <ChatForm
        user_one={post?.user_id}
        user_two={user?.id}
        post_id={post?.id}
        onChatCreate={() => setRefreshKey((key) => key + 1)}
      />
      {post && user && post.user_id !== user.id && (
        <BarterOfferForm
          postId={post.id}
          postTitle={post.title}
        />
      )}
      <section className="paypal">
        {post && <Checkout key={post.id} postId={post.id} />}
      </section>
    </section>
  );
}
