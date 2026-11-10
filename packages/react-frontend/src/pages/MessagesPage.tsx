import "../App.css";
import { useParams } from "react-router-dom";
import MessagesList from "../MessagesList";
import BarterRequestsList from "../BarterRequestsList";

export default function MessagesPage() {
  const { chat_id } = useParams();
  return (
    <div className="main">
      <h1>Messages</h1>
      <MessagesList chat_id={chat_id}/>
      <BarterRequestsList chatId={chat_id}/>
    </div>
  );
}
