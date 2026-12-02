import { useParams } from "react-router-dom";
import { useEffect, useState } from "react";
import PostsList from "./PostsList";
import { supabase } from "./supabase";

export default function Profile() {
  type User = {
    id: string;
    name: string;
    email: string;
    phone: string;
    on_campus: boolean;
    created_at: string;
  };

  const { uuid } = useParams();
  const [user, getUser] = useState<User>();
  useEffect(() => {
    let active = true;
    const loadUser = async () => {
      if (!uuid) return;
      const { data, error } = await supabase
        .from("users")
        .select("*")
        .eq("id", uuid)
        .maybeSingle();
      if (error) {
        console.error("Could not load profile:", error);
        return;
      }
      if (active) getUser(data ? (data as User) : undefined);
    };
    void loadUser();
    return () => {
      active = false;
    };
  }, [uuid]);
  return (
    <>
      <h1>Profile</h1>
      <h2>Name: {user?.name}</h2>
      <h2>Contact: {user?.email}</h2>
      <p>hello I am {user?.name} and this is my amazing bio!</p>
      <br></br>
      <h2>{user?.name}'s Posts</h2>
      <PostsList user_id={uuid} />
    </>
  );
}
