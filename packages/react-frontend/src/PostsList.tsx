import { useEffect, useState } from "react";
import "./App.css";
import BarterOfferForm from "./BarterOfferForm";
import { useAuth } from "./SessionContext";

import { API_URL } from "./constants";

type Post = {
  id: string;

  title: string;
  price: number;
  category: string;
  location: string;
  images: string[];
  user_id: string;
};

interface PostsListProps {
  user_id?: string | number;
  refreshKey?: number;
}

export default function PostsList({
  user_id,
  refreshKey
}: PostsListProps) {
  const { user } = useAuth();

  const [posts, setPosts] = useState<Post[]>([]);
  const [error, setError] = useState<string>("");
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    let url = `${API_URL}/posts`;
    if (user_id) {
      url += `?user_id=${encodeURIComponent(user_id)}`;
    }

    // eslint-disable-next-line react-hooks/set-state-in-effect
    setLoading(true);
    setError("");

    fetch(url)
      .then((response) => {
        if (!response.ok) {
          throw new Error("Could not load posts");
        }
        return response.json() as Promise<Post[]>;
      })
      .then((data) => {
        setPosts(data);
      })
      .catch((err: Error) => {
        setError(err.message);
      })
      .finally(() => {
        setLoading(false);
      });
  }, [user_id, refreshKey]);

  return (
    <section className="posts">
      <section className="posts-lists">
        {error && <p className="error-message">{error}</p>}
        {loading && posts.length === 0 && <p>Loading...</p>}
        {!loading && !error && posts.length === 0 && (
          <p>No posts yet.</p>
        )}

        <section className="posts-list-grid">
          {posts.map((post) => (
            <section className="posts-list-card" key={post.id}>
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
                {user && post.user_id !== user.id && (
                  <BarterOfferForm
                    postId={post.id}
                    postTitle={post.title}
                  />
                )}
              </div>
              <a href={`/posts/${post.id}`}>View More</a>
            </section>
          ))}
        </section>
      </section>
    </section>
  );
}
