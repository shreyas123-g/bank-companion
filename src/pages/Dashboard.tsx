import { useState } from "react";
import { useAuth } from "@/contexts/AuthContext";
import { api } from "@/lib/api";
import { Button } from "@/components/ui/button";
import { useToast } from "@/hooks/use-toast";
import { useNavigate } from "react-router-dom";
import { Eye, EyeOff, LogOut, Wallet } from "lucide-react";

const Dashboard = () => {
  const { user, token, logout } = useAuth();
  const [balance, setBalance] = useState<number | null>(null);
  const [revealed, setRevealed] = useState(false);
  const [loading, setLoading] = useState(false);
  const { toast } = useToast();
  const navigate = useNavigate();

  const handleReveal = async () => {
    if (revealed) {
      setRevealed(false);
      return;
    }
    setLoading(true);
    try {
      const data = await api.checkBalance(token!);
      setBalance(data.balance);
      setRevealed(true);
    } catch (err: any) {
      toast({ title: "Error", description: err.message, variant: "destructive" });
    } finally {
      setLoading(false);
    }
  };

  const handleLogout = () => {
    logout();
    navigate("/login");
  };

  const formatCurrency = (amount: number) =>
    new Intl.NumberFormat("en-IN", { style: "currency", currency: "INR" }).format(amount);

  return (
    <div className="min-h-screen px-4 py-8" style={{ background: "linear-gradient(180deg, hsl(220 50% 6%) 0%, hsl(220 40% 10%) 100%)" }}>
      <div className="max-w-2xl mx-auto space-y-8">
        {/* Header */}
        <div className="flex items-center justify-between">
          <div>
            <h1 className="text-2xl font-bold text-primary">KodBank</h1>
            <p className="text-muted-foreground text-sm">Welcome, {user?.name}</p>
          </div>
          <Button variant="outline" size="sm" onClick={handleLogout} className="border-border text-muted-foreground hover:text-foreground">
            <LogOut size={16} className="mr-2" /> Logout
          </Button>
        </div>

        {/* Balance Card */}
        <div className="glass-card glow-gold rounded-2xl p-8 space-y-6">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-full gold-gradient flex items-center justify-center">
              <Wallet size={20} className="text-primary-foreground" />
            </div>
            <div>
              <p className="text-sm text-muted-foreground">Available Balance</p>
              <p className="text-3xl font-bold font-serif tracking-tight text-foreground">
                {revealed && balance !== null ? formatCurrency(balance) : "₹ ••••••"}
              </p>
            </div>
          </div>

          <Button onClick={handleReveal} disabled={loading} className="w-full gold-gradient text-primary-foreground font-semibold h-12 hover:opacity-90 transition-opacity">
            {loading ? (
              "Loading..."
            ) : revealed ? (
              <><EyeOff size={18} className="mr-2" /> Hide Balance</>
            ) : (
              <><Eye size={18} className="mr-2" /> Reveal Balance</>
            )}
          </Button>
        </div>

        {/* Info Cards */}
        <div className="grid grid-cols-2 gap-4">
          <div className="glass-card rounded-xl p-5 space-y-1">
            <p className="text-xs text-muted-foreground uppercase tracking-widest">Account</p>
            <p className="text-sm font-medium text-foreground">{user?.email}</p>
          </div>
          <div className="glass-card rounded-xl p-5 space-y-1">
            <p className="text-xs text-muted-foreground uppercase tracking-widest">Status</p>
            <p className="text-sm font-medium" style={{ color: "hsl(142 70% 55%)" }}>● Active</p>
          </div>
        </div>

        {/* JWT Token */}
        <div className="glass-card rounded-xl p-5 space-y-2">
          <p className="text-xs text-muted-foreground uppercase tracking-widest">JWT Token</p>
          <p className="text-xs font-mono text-foreground break-all select-all bg-secondary/50 rounded-lg p-3">{token}</p>
        </div>
      </div>
    </div>
  );
};

export default Dashboard;
