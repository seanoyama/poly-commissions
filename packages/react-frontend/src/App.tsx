import "./App.css";
import Navbar from "./navbar";
import Sidebar from "./sidebar";
import RoutesFE from "./routesFE";
import { BrowserRouter } from "react-router-dom";
import {AuthProvider} from "./SessionContext";

function App() {
  return (
    <>
    <AuthProvider>
      <BrowserRouter>
      <head><meta name="google-adsense-account" content="ca-pub-7137607233060106"/></head>
        <section className="page">
          
          <Sidebar />
          <Navbar />
          
          <RoutesFE />
        </section>
      </BrowserRouter>
    </AuthProvider>
    </>
  );
}

export default App;
