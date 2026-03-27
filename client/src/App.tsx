import { Switch, Route, Router } from "wouter";
import { useHashLocation } from "wouter/use-hash-location";
import { QueryClientProvider } from "@tanstack/react-query";
import { queryClient } from "./lib/queryClient";
import { Toaster } from "@/components/ui/toaster";
import { useState, createContext, useContext } from "react";

import Landing from "./pages/landing";
import Questionnaire from "./pages/questionnaire";
import ReportUpload from "./pages/report-upload";
import FormulaResult from "./pages/formula-result";
import Cart from "./pages/cart";
import OrderStatus from "./pages/order-status";
import PharmacistDashboard from "./pages/pharmacist-dashboard";
import NotFound from "./pages/not-found";

// Auth Context
interface AuthUser {
  id: number;
  email: string;
  name: string;
  role: string;
}

interface AuthContextType {
  user: AuthUser | null;
  login: (user: AuthUser) => void;
  logout: () => void;
}

export const AuthContext = createContext<AuthContextType>({
  user: null,
  login: () => {},
  logout: () => {},
});

export const useAuth = () => useContext(AuthContext);

function App() {
  const [user, setUser] = useState<AuthUser | null>(null);

  const login = (u: AuthUser) => setUser(u);
  const logout = () => setUser(null);

  return (
    <QueryClientProvider client={queryClient}>
      <AuthContext.Provider value={{ user, login, logout }}>
        <Router hook={useHashLocation}>
          <Switch>
            <Route path="/" component={Landing} />
            <Route path="/questionnaire" component={Questionnaire} />
            <Route path="/upload" component={ReportUpload} />
            <Route path="/formula/:id" component={FormulaResult} />
            <Route path="/cart/:formulaId" component={Cart} />
            <Route path="/order/:id" component={OrderStatus} />
            <Route path="/admin" component={PharmacistDashboard} />
            <Route component={NotFound} />
          </Switch>
        </Router>
        <Toaster />
      </AuthContext.Provider>
    </QueryClientProvider>
  );
}

export default App;
