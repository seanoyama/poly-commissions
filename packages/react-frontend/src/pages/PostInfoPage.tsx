import "../App.css";

import SinglePost from "../singlePost";
import {useParams} from "react-router-dom";

export default function ProfilePage() {
  const uuid = useParams();
    return (
    <div className="main">
      <title>Post | PolyCommissions</title>
      <SinglePost id={uuid} />
    </div>
  );
}
