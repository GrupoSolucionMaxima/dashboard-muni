// src/pages/VideoDashboard.tsx (Copia modificada de Dashboard.tsx)
import { useState, useEffect, useMemo } from "react";
import { useNavigate, useSearchParams } from "react-router-dom";
import { Button } from "@/components/ui/button";
import { Plus, X , Trash2 } from "lucide-react";
import DashboardHeader from "@/components/dashboard/DashboardHeader";
import DashboardSidebar from "@/components/dashboard/DashboardSidebar";
import ContentTable from "@/components/dashboard/ContentTable";

export interface ContentItem {
  id: string;
  title: string;
  category: string;
  uploadDate: string;
  publishDate: string;
  status: "queue" | "finished";
  notes: string;
  // ⭐️ Nuevo campo para filtrar:
  video_path: string | null; 
}

// ==== Config API ====
// const API_BASE = "http://51.222.27.194";
const API_BASE = "https://msj.gruponbf-testlab.com";
const API_URL = `${API_BASE.replace(/\/+$/, "")}/api/articles`;

const TOKEN = localStorage.getItem("token");
const authHeader = TOKEN ? { Authorization: `Bearer ${TOKEN}` } : {};

type ArticleFromApi = {
  id: number;
  title: string;
  category: string;
  notes: string | null;
  publish_date: string;
  created_at: string | null;
  status?: "queue" | "finished";
  // ⭐️ Aseguramos que el backend nos envíe esto
  video_path: string | null; 
};

const formatDate = (d?: string | null) => {
  if (!d) return "";
  return d.length >= 10 ? d.slice(0, 10) : d;
};

const computeStatus = (publishDate: string, incoming?: "queue" | "finished"): "queue" | "finished" => {
  if (incoming === "queue" || incoming === "finished") return incoming;
  const today = new Date().toISOString().slice(0, 10);
  return publishDate && publishDate <= today ? "finished" : "queue";
};

const mapArticle = (a: ArticleFromApi): ContentItem => {
  const publishDate = formatDate(a.publish_date);
  const uploadDate  = formatDate(a.created_at);
  return {
    id: String(a.id),
    title: a.title,
    category: a.category,
    notes: a.notes ?? "",
    publishDate,
    uploadDate,
    status: computeStatus(publishDate, a.status),
    video_path: a.video_path, // ⭐️ Mapeamos el path del video
  };
};

const VideoDashboard = () => {
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();

  const [sidebarOpen, setSidebarOpen] = useState(false);
  const [content, setContent] = useState<ContentItem[]>([]);
  const [selectedItems, setSelectedItems] = useState<Set<string>>(new Set());

  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string>("");
  const [deleting, setDeleting] = useState(false);

  const searchQuery = searchParams.get("search") || "";

  // ==== Fetch del backend ====
  useEffect(() => {
    const controller = new AbortController();
    const run = async () => {
      setLoading(true);
      setError("");
      try {
        const res = await fetch(API_URL, {
          method: "GET",
          headers: {
            Accept: "application/json",
            ...authHeader,
          },
          mode: "cors",
          credentials: "include",
          signal: controller.signal,
        });
        if (!res.ok) {
          const text = await res.text();
          throw new Error(`HTTP ${res.status} - ${text}`);
        }
        const json = await res.json();
        if (!json || json.ok !== true || !Array.isArray(json.data)) {
          throw new Error("Respuesta inesperada del servidor");
        }
        const mapped = json.data.map(mapArticle);
        setContent(mapped);
      } catch (e: any) {
        setError(e?.message || "Error cargando artículos");
      } finally {
        setLoading(false);
      }
    };
    run();

    return () => controller.abort();
  }, []);

  // ⭐️ FILTRO CLAVE: Solo mostrar artículos que tengan video
  const filteredContent = useMemo(() => {
    return content.filter((item) => {
      // ⭐️ Solo incluimos si video_path existe (no es nulo)
      if (!item.video_path) return false; 

      if (searchQuery) {
        const q = searchQuery.toLowerCase();
        const matches =
          item.title.toLowerCase().includes(q) ||
          item.category.toLowerCase().includes(q) ||
          (item.notes || "").toLowerCase().includes(q);
        if (!matches) return false;
      }
      return true;
    });
  }, [content, searchQuery]);

  // ==== Eliminar -> Papelera (soft delete en backend) ====
  const handleDelete = async () => {
    if (selectedItems.size === 0 || deleting) return;

    if (!window.confirm(`¿Mover a la papelera ${selectedItems.size} elemento(s)?`)) return;

    setDeleting(true);
    setError("");

    // Optimistic update
    const remainingOptimistic = content.filter((c) => !selectedItems.has(c.id));
    setContent(remainingOptimistic);

    try {
      const ids = Array.from(selectedItems);
      const results = await Promise.allSettled(
        ids.map((id) =>
          fetch(`${API_URL}/${id}`, {
            method: "DELETE",
            headers: {
              Accept: "application/json",
              ...authHeader,
            },
            mode: "cors",
            credentials: "include",
          })
        )
      );

      // Si alguno falló, recargamos (no hacemos rollback complejo)
      const failed = results.some((r) => r.status === "rejected" || (r as any).value?.ok === false);
      if (failed) {
        // Simple recarga para resincronizar si algo falló
        alert("Algunos elementos fallaron al eliminarse. Recargando lista...");
        window.location.reload(); 
      }
      setSelectedItems(new Set()); // Limpiar selección
    } catch (e: any) {
      setError("Error en la eliminación. Recarga la página.");
    } finally {
      setDeleting(false);
    }
  };


  return (
    <div className="min-h-screen bg-background">
      <DashboardHeader onMenuClick={() => setSidebarOpen(!sidebarOpen)} />
      <DashboardSidebar isOpen={sidebarOpen} onClose={() => setSidebarOpen(false)} />

      <main className="pt-16 px-4 md:px-8 lg:px-12 pb-8">
        <div className="max-w-7xl mx-auto mt-10">
          <div className="flex items-center justify-between mb-6">
            <h1 className="text-3xl font-bold ">Videos para Rutas</h1>
            <div className="flex gap-2">
              <Button 
                variant="default"
                className="gap-2 add-content-button"
                onClick={() => navigate("/add-video")} // ⭐️ Navega al nuevo formulario
              >
                <Plus className="w-4 h-4" />
                Subir Video
              </Button>

              <Button
                variant="destructive"
                className="gap-2 delete-button"
                disabled={selectedItems.size === 0 || deleting}
                onClick={handleDelete}
              >
                <Trash2 className="w-4 h-4" />
                {deleting ? "Moviendo..." : "Eliminar Seleccionados"}
              </Button>
            </div>
          </div>
          
          <div className="flex justify-between items-center mb-4">
            {searchQuery ? (
              <div className="text-sm text-muted-foreground">
                Resultados para: <span className="font-semibold">{searchQuery}</span>
                <Button variant="link" className="text-sm p-0 ml-2 h-auto" onClick={() => navigate("/dashboard/videos")}>
                    <X className="w-3 h-3 mr-1" />
                    Limpiar Búsqueda
                </Button>
              </div>
            ) : (
              // ⭐️ No usamos CategoryDropdown aquí, ya que el filtro es forzado por video_path
              <p className="text-sm text-muted-foreground">
              </p>
            )}
          </div>
          
          {/* Tabla de Contenido */}
          <div className="content-table">
            <ContentTable
              content={filteredContent}
              loading={loading}
              error={error}
              selectedItems={selectedItems}
              setSelectedItems={setSelectedItems}
              // ⭐️ Usamos la ruta de edición de artículos existente
              onEdit={(id) => navigate(`/edit-article/${id}`)} 
            />
          </div>
        </div>
      </main>
    </div>
  );
};

export default VideoDashboard;