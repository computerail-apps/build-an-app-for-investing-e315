import { useState } from "react";
import NavBar from "./components/NavBar";
import AuthModal from "./components/AuthModal";
import Dashboard from "./components/Dashboard";
import Watchlist from "./components/Watchlist";
import Portfolio from "./components/Portfolio";
import CoinDetail from "./components/CoinDetail";
import { useHashRoute } from "./lib/useHashRoute";

export default function App() {
  const [route, navigate] = useHashRoute();
  const [showAuth, setShowAuth] = useState(false);

  let content: JSX.Element;

  if (route.startsWith("/coin/")) {
    const coinId = route.split("/coin/")[1];
    content = <CoinDetail coinId={coinId} navigate={navigate} />;
  } else if (route === "/watchlist") {
    content = <Watchlist navigate={navigate} onAuthClick={() => setShowAuth(true)} />;
  } else if (route === "/portfolio") {
    content = <Portfolio navigate={navigate} onAuthClick={() => setShowAuth(true)} />;
  } else {
    content = <Dashboard navigate={navigate} />;
  }

  return (
    <div className="min-h-screen bg-slate-950">
      <NavBar route={route} navigate={navigate} onAuthClick={() => setShowAuth(true)} />
      {content}
      {showAuth && <AuthModal onClose={() => setShowAuth(false)} />}
    </div>
  );
}
