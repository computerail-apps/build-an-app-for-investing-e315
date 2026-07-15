import { LineChart, Star, Wallet, LogOut, LogIn } from "lucide-react";
import { useAuth } from "../lib/useAuth";

type Props = {
  route: string;
  navigate: (path: string) => void;
  onAuthClick: () => void;
};

export default function NavBar({ route, navigate, onAuthClick }: Props) {
  const { user, signOut } = useAuth();

  const linkClass = (path: string) =>
    `flex items-center gap-1.5 px-3 py-2 rounded-md text-sm font-medium transition-colors ${
      route === path || route.startsWith(path + "/")
        ? "bg-slate-800 text-white"
        : "text-slate-400 hover:text-white hover:bg-slate-800/60"
    }`;

  return (
    <nav className="sticky top-0 z-20 border-b border-slate-800 bg-slate-950/90 backdrop-blur">
      <div className="mx-auto flex max-w-6xl items-center justify-between px-4 py-3">
        <button
          onClick={() => navigate("/dashboard")}
          className="flex items-center gap-2 text-lg font-bold text-white"
        >
          <LineChart className="h-6 w-6 text-emerald-400" />
          Ledger
        </button>
        <div className="flex items-center gap-1">
          <button
            className={linkClass("/dashboard")}
            onClick={() => navigate("/dashboard")}
          >
            <LineChart className="h-4 w-4" /> Dashboard
          </button>
          <button
            className={linkClass("/watchlist")}
            onClick={() => navigate("/watchlist")}
          >
            <Star className="h-4 w-4" /> Watchlist
          </button>
          <button
            className={linkClass("/portfolio")}
            onClick={() => navigate("/portfolio")}
          >
            <Wallet className="h-4 w-4" /> Portfolio
          </button>
        </div>
        <div>
          {user ? (
            <button
              onClick={() => signOut()}
              className="flex items-center gap-1.5 rounded-md bg-slate-800 px-3 py-2 text-sm font-medium text-slate-200 hover:bg-slate-700"
            >
              <LogOut className="h-4 w-4" />
              Sign out
            </button>
          ) : (
            <button
              onClick={onAuthClick}
              className="flex items-center gap-1.5 rounded-md bg-emerald-500 px-3 py-2 text-sm font-medium text-slate-950 hover:bg-emerald-400"
            >
              <LogIn className="h-4 w-4" />
              Sign in
            </button>
          )}
        </div>
      </div>
    </nav>
  );
}
