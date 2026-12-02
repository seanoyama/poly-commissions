import "../App.css";
import { useEffect, useState } from "react";
import { supabase } from "../supabase";

type UserNameRecord = {
  id: string;
  name: string;
};

export function UserName({ uuid }: { uuid?: string | number }) {
  const [user, getUser] = useState<UserNameRecord>();
  useEffect(() => {
    let active = true;
    const loadUser = async () => {
      if (!uuid) return;
      const { data, error } = await supabase
        .from("users")
        .select("id, name")
        .eq("id", uuid)
        .maybeSingle();
      if (error) {
        console.error("Could not load user name:", error);
        return;
      }
      if (active) getUser(data ? (data as UserNameRecord) : undefined);
    };
    void loadUser();
    return () => {
      active = false;
    };
  }, [uuid]);

  return <>
  {user?.name}
  </>

}