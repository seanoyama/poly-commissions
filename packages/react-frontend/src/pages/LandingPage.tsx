import "../App.css";

export default function LandingPage() {
  return (
    <div className="main">
      <div className="landing-page">
        <div className="landing-header">
          <h1>PolyCommissions</h1>
          <h3>Your one-stop site for trade between fellow Mustangs.</h3>
          <p>For students who want to offer or commission services, Poly Commissions is a general software which allows trading services with fellow students. Our product ensures that users are Cal Poly Students and allows not only payment but also the exchange of services.</p>
        </div>
        <ol className="landing-steps">
          <li>
            <span className="step-title">Create your Account</span>
            <p>Use your Cal Poly email when signing up. This ensures everyone you're working with are Cal Poly students!</p>
          </li>
          <li>
            <span className="step-title">Explore Posts</span>
            <p>Find commissions of all variety, from nail art to cooking!</p>
          </li>
          <li>
            <span className="step-title">Chat with Mustangs</span>
            <p>Under each Post, you can create a Chat with each respective user.</p>
          </li>
          <li>
            <span className="step-title">Create your own Post</span>
            <p>Click "Make Post" to begin promoting your own commissions!</p>
          </li>
          <li>
            <span className="step-title">Barter with Mustangs</span>
            <p>Under each Post, click "Propose a barter" to offer a service exchange!</p>
          </li>
        </ol>
      </div>
    </div>
  );
}