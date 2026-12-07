import "../App.css";

export default function LandingPage() {
  return (
    <div className="main">
      <div className="landing-page">
        <div className="landing-header">
          <h1>PolyCommissions</h1>
          <h3>Your one-stop site for trade between fellow Mustangs.</h3>
        </div>
        <ol>
          <li>
            Create your Account
            <p>Use your Cal Poly email when signing up. This ensures everyone you're working with are Cal Poly students!</p>
          </li>
          <li>
            Explore Posts
            <p>Find commissions of all variety, from nail art to cooking!</p>
          </li>
          <li>
            Chat with Mustangs
            <p>Under each Post, you can create a Chat with each respective user.</p>
          </li>
          <li>
            Create your own Post
            <p>Click "Make Post" to begin promoting your own commissions!</p>
          </li>
          <li>Barter with Mustangs
            <p>Under each Post, click "Propose a barter" to offer a service exchange!</p>
          </li>
        </ol>
        
      </div>
        
        
    </div>
  );
}
