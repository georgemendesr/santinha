import { AlertCircle, Wifi, WifiOff } from "lucide-react";
import { isOffline } from "@/lib/localDatabase";
import { useEffect, useState } from "react";

export function OfflineIndicator() {
  const [offline, setOffline] = useState(false);

  useEffect(() => {
    // Verifica a cada 2 segundos
    const interval = setInterval(() => {
      setOffline(isOffline());
    }, 2000);

    return () => clearInterval(interval);
  }, []);

  if (!offline) return null;

  return (
    <div className="fixed top-4 right-4 z-50 animate-in slide-in-from-top">
      <div className="bg-yellow-50 border-2 border-yellow-400 rounded-xl px-4 py-3 shadow-lg flex items-center gap-3">
        <WifiOff className="h-5 w-5 text-yellow-600 animate-pulse" />
        <div>
          <p className="text-sm font-bold text-yellow-900">Modo Offline</p>
          <p className="text-xs text-yellow-700">Usando dados locais temporários</p>
        </div>
      </div>
    </div>
  );
}
