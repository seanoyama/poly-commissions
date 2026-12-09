import "../App.css";

import SinglePost from "../singlePost";
import { useParams } from "react-router-dom";

export default function ProfilePage() {
  const { uuid } = useParams<{ uuid: string }>();
  if (!uuid) {
    return <div>Post ID not found</div>;
  }
  return (
    <div className="main">
      <title>Post | PolyCommissions</title>
      <SinglePost id={uuid} />;
    </div>
  );
}
