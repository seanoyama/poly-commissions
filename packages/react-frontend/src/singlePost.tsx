import { useEffect, useState } from "react";
import { UserName } from "./services/userData";
import ChatForm from "./ChatForm";
import BarterOfferForm from "./BarterOfferForm";

import { useAuth } from "./SessionContext";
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
  images: string;
};

export default function SinglePost(props: any) {
  const id = props.id.uuid;
  const [refreshKey, setRefreshKey] = useState(0);

  const { user } = useAuth();

  // make urls by concatenating with post id
  const url = `${API_URL}/posts/${id}`;
  console.log(url);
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
  }, [refreshKey]);
  console.log(post?.images[0]);
  return (
    <>
    <h1>Post: {post?.title}</h1>
        <h3>Created by: <a href={`/users/${post?.user_id}`}><UserName uuid={post?.user_id}></UserName></a></h3>
        <h2>{post?.category}</h2>
    <div className="single-post-elements">
      <div>
        <section className="post-page-image">
          <img src={post?.images[0]}></img>
        </section>
      </div>
      <div>
        <p>Price: {post?.price}</p>
        <p>
          Create new chat with <UserName uuid={post?.user_id} />:
          <ChatForm
          user_one={post?.user_id}
          user_two={user?.id}
          post_id={post?.id}
          onChatCreate={() => setRefreshKey((key) => key + 1)}
        />
        </p>   
        {post && user && post.user_id !== user.id && (
          <BarterOfferForm postId={post.id} postTitle={post.title} />
        )}
        <section className="paypal">
          <Checkout />
        </section>

      </div>
    </div>
      
      
    </>
  );
}
