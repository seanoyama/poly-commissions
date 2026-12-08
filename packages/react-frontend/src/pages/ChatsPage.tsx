import "../App.css";
import ChatsList from "../ChatsList";

export default function ChatsPage() {
  return (
    <div className="main">
      <title>Your Messages | PolyCommissions</title>
      <h1>Messages</h1>
      <ChatsList />
    </div>
  );
}
