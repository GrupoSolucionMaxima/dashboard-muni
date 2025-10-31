import { useState } from "react";
import { useNavigate } from "react-router-dom";
// ⭐️ Importamos FileText para el nuevo enlace
import { Home, Settings, FileText, Trash2, Search, Video } from "lucide-react"; 
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { cn } from "@/lib/utils";

interface DashboardSidebarProps {
  isOpen: boolean;
  onClose: () => void;
}

const DashboardSidebar = ({ isOpen, onClose }: DashboardSidebarProps) => {
  const navigate = useNavigate();
  const user = JSON.parse(localStorage.getItem("user") || "{}");
  const [searchQuery, setSearchQuery] = useState("");

  const handleSearch = (e: React.FormEvent) => {
    e.preventDefault();
    if (searchQuery.trim()) {
      navigate(`/dashboard?search=${encodeURIComponent(searchQuery.trim())}`);
      setSearchQuery("");
      onClose();
    }
  };

  return (
    <>
      {/* Overlay */}
      {isOpen && (
        <div
          className="fixed inset-0 bg-black/50 z-40 lg:hidden"
          onClick={onClose}
        />
      )}

      {/* Sidebar */}
      <aside
        className={cn(
          "fixed top-16 left-0 bottom-0 w-64 bg-sidebar border-r border-sidebar-border z-40 transform transition-transform duration-300 ease-in-out",
          isOpen ? "translate-x-0" : "-translate-x-full"
        )}
      >
        <div className="p-4 space-y-6">
          {/* User info */}
          <div className="flex items-center gap-3 pb-4 border-b border-sidebar-border">
            <div className="w-10 h-10 rounded-full bg-primary text-primary-foreground flex items-center justify-center font-semibold">
              {user.name?.[0] || "U"}
            </div>
            <div className="flex-1">
              <p className="font-medium text-sidebar-foreground">{user.name || "Usuario"}</p>
              <p className="text-xs text-muted-foreground">{user.email || ""}</p>
            </div>
          </div>

          {/* Search */}
          <form onSubmit={handleSearch} className="relative sidebar-search">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-muted-foreground" />
            <Input 
              placeholder="Buscar contenidos..." 
              className="pl-9"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
            />
          </form>

          {/* Navigation */}
          <nav className="space-y-2">
            <Button 
              variant="ghost" 
              className="w-full justify-start gap-3"
              onClick={() => {
                navigate("/dashboard");
                onClose();
              }}
            >
              <Home className="w-4 h-4" />
              Inicio
            </Button>
            
            {/* ⭐️ ENLACE PARA LA NUEVA PÁGINA DE VIDEOS ⭐️ */}
            <Button 
              variant="ghost" 
              className="w-full justify-start gap-3"
              onClick={() => {
                navigate("/dashboard/videos"); // ⭐️ Nueva ruta para el listado de videos
                onClose();
              }}
            >
              <Video className="w-4 h-4" />
              Videos para Rutas
            </Button>

            <Button 
              variant="ghost" 
              className="w-full justify-start gap-3"
              onClick={() => {
                navigate("/settings");
                onClose();
              }}
            >
              <Settings className="w-4 h-4" />
              Configuración
            </Button>
            
            <Button 
              variant="ghost" 
              className="w-full justify-start gap-3 sidebar-trash"
              onClick={() => {
                navigate("/trash");
                onClose();
              }}
            >
              <Trash2 className="w-4 h-4" />
              Papelera
            </Button>
          </nav>
        </div>
      </aside>
    </>
  );
};

export default DashboardSidebar;