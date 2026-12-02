import { useEffect, useState } from "react";
import "./App.css";
// import Checkout from "./paypal";
import { supabase } from "./supabase";

type Post = {
  id: string;
  title: string;
  price: number;
  category: string;
  location: string;
  images: string;
};
type PostsListProps = {
  user_id?: string;
  refreshKey?: number;
};

export default function PostsList({ user_id, refreshKey }: PostsListProps) {

  const [posts, setPosts] = useState<Post[]>([]);
  const [error, setError] = useState<string>("");
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    let active = true;

    const loadPosts = async () => {
      try {
        let query = supabase.from("posts").select("*");
        if (user_id) query = query.eq("user_id", user_id);

        const { data, error } = await query;
        if (error) throw error;
        if (active) {
          setPosts(data as Post[]);
          setError("");
        }
      } catch (err) {
        if (active) {
          setError(
            err instanceof Error ? err.message : "Could not load posts."
          );
        }
      } finally {
        if (active) setLoading(false);
      }
    };

    void loadPosts();
    return () => {
      active = false;
    };
  }, [user_id, refreshKey]);

  return (
    <section className="posts-lists">
      {error && <p className="error-message">{error}</p>}
      {loading && posts.length === 0 && <p>Loading...</p>}
      {!loading && !error && posts.length === 0 && (
        <p>No posts yet.</p>
      )}

      <section className="posts-list-grid">
        {posts.map((post) => (
          <div>
            <article className="posts-list-card" key={post.id}>
              <img
                className="posts-list-image"
                src={post.images[0]}
                alt={post.title}
              />

              <div className="posts-list-info">
                <h2>${post.price}</h2>
                <p className="posts-list-title">{post.title}</p>
                <p className="posts-list-details">
                  {post.category} · {post.location}
                </p>
                <a
                  href={`/posts/${post.id}`}>
                  View More
                </a>
              </div>
            </article>
            <br></br>
          </div>
        ))}
      </section>
    </section>
  );
}
