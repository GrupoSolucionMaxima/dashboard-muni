// src/pages/Dashboard.tsx
import { useState, useEffect, useMemo } from "react";
import { useNavigate, useSearchParams } from "react-router-dom";
import { Button } from "@/components/ui/button";
import { X, Plus, Trash2 } from "lucide-react";
import DashboardHeader from "@/components/dashboard/DashboardHeader";
import DashboardSidebar from "@/components/dashboard/DashboardSidebar";
import CategoryDropdown from "@/components/dashboard/CategoryDropdown";
import ContentTable from "@/components/dashboard/ContentTable";
import OnboardingTour, { OnboardingStep } from "@/components/dashboard/OnboardingTour";

export interface ContentItem {
  id: string;                // ContentTable espera string; convertimos id numérico -> string
  title: string;
  category: string;
  uploadDate: string;        // YYYY-MM-DD (usamos created_at)
  publishDate: string;       // YYYY-MM-DD (publish_date)
  status: "queue" | "finished";
  notes: string;
}

// ==== Lista de Categorías Completa (Añadida) ====
export const ALL_CATEGORIES = [
    "Descubre",
    "Eventos",
    "Rutas",
    "Experiencia",
    "Info. Viajero",
    "Armonía Urbana",
    "Arte y Cultura",
    "Deporte y Recreación",
    "Economía Local",
    "Gastronomía",
    "Patrimonio",
];
// ===============================================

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
  publish_date: string;     // "YYYY-MM-DD"
  created_at: string | null;
  status?: "queue" | "finished";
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
  };
};

const Dashboard = () => {
  const navigate = useNavigate();
  const [searchParams, setSearchParams] = useSearchParams();

  const [sidebarOpen, setSidebarOpen] = useState(false);
  // El estado debe ser "all" o una categoría de ALL_CATEGORIES
  const [selectedCategory, setSelectedCategory] = useState<string>("all"); 
  const [selectedView, setSelectedView] = useState<string>("all");
  const [content, setContent] = useState<ContentItem[]>([]);

  const [selectedItems, setSelectedItems] = useState<Set<string>>(new Set());

  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string>("");

  const [showOnboarding, setShowOnboarding] = useState(false);

  // estado para eliminación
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

    if (!localStorage.getItem("hasSeenOnboarding")) {
      setShowOnboarding(true);
    }

    return () => controller.abort();
  }, []);

  const onboardingSteps: OnboardingStep[] = [
    {
      target: ".dashboard-header",
      title: "Bienvenido al Dashboard",
      description: "Desde aquí podrás gestionar todo el contenido de la app San José te quiere aquí",
      position: "bottom",
      openSidebar: false,
    },
    {
      target: ".sidebar-button",
      title: "Menú de Navegación",
      description: "Abre el menú lateral para acceder a configuración, papelera y más opciones",
      position: "right",
      openSidebar: false,
    },
    {
      target: ".sidebar-search",
      title: "Búsqueda de Contenido",
      description: "Usa esta barra para encontrar rápidamente contenido por título, categoría o notas",
      position: "bottom",
      openSidebar: true,
    },
    {
      target: ".sidebar-trash",
      title: "Papelera",
      description: "Aquí verás contenidos eliminados y podrás restaurarlos",
      position: "right",
      openSidebar: true,
    },
    {
      target: ".category-dropdown",
      title: "Filtrar por Categoría",
      description: "Filtra por categorías como Descubre, Eventos, Rutas, etc.",
      position: "bottom",
      openSidebar: false,
    },
    {
      target: ".add-content-button",
      title: "Agregar Contenido",
      description: "Crea nuevos artículos, lugares, eventos y más",
      position: "bottom",
      openSidebar: false,
    },
    {
      target: ".delete-button",
      title: "Eliminar Contenido",
      description: "Selecciona filas y presiona eliminar para mover a la papelera",
      position: "top",
      openSidebar: false,
    },
    {
      target: ".content-table",
      title: "Lista de Contenidos",
      description: "Haz clic en una fila para editarla",
      position: "top",
      openSidebar: false,
    },
  ];

  const handleOnboardingComplete = () => {
    localStorage.setItem("hasSeenOnboarding", "true");
    setShowOnboarding(false);
  };

  const clearSearch = () => setSearchParams({});

  // ==== Filtros ====
  const filteredContent = useMemo(() => {
    return content.filter((item) => {
      if (searchQuery) {
        const q = searchQuery.toLowerCase();
        const matches =
          item.title.toLowerCase().includes(q) ||
          item.category.toLowerCase().includes(q) ||
          (item.notes || "").toLowerCase().includes(q);
        if (!matches) return false;
      }
      // Filtro por categoría: solo si no es "all"
      if (selectedCategory !== "all" && item.category !== selectedCategory) return false;
      
      // Los filtros de vista ('places', 'galleries') son más restrictivos. 
      // Si quieres que sigan funcionando, debes definir a qué categoría corresponden.
      // Basado en tu código, los comentarios de "Lugares/Sitios" y "Galerías" no son categorías en ALL_CATEGORIES.
      // Si quieres unificar, estas vistas deberían usar selectedCategory.
      
      // *Mantenemos la lógica original de selectedView por si la necesitas, pero es redundante/inconsistente con el CategoryDropdown*
      if (selectedView === "places" && item.category !== "Lugares") return false;
      if (selectedView === "galleries" && item.category !== "Galerías") return false;
      
      return true;
    });
  }, [content, searchQuery, selectedCategory, selectedView]);

  // ==== Eliminar -> Papelera (soft delete en backend) ====
  const handleDelete = async () => {
    if (selectedItems.size === 0 || deleting) return;

    // Confirmación simple (puedes cambiar a un modal)
    if (!window.confirm(`¿Mover a la papelera ${selectedItems.size} elemento(s)?`)) return;

    setDeleting(true);
    setError("");

    // estado previo por si necesitamos rollback
    const before = [...content];

    // Optimistic update: sacamos en UI de una vez
    const remainingOptimistic = content.filter((c) => !selectedItems.has(c.id));
    setContent(remainingOptimistic);

    try {
      // Llamadas DELETE en paralelo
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

      // Verificar fallos
      const failed: string[] = [];
      for (let i = 0; i < results.length; i++) {
        const r = results[i];
        const id = ids[i];
        if (r.status === "fulfilled") {
          const res = r.value;
          if (!res.ok) {
            failed.push(id);
          }
        } else {
          failed.push(id);
        }
      }

      if (failed.length > 0) {
        // rollback parcial: reinsertar fallidos
        const failedSet = new Set(failed);
        const restored = before.filter(
          (row) => failedSet.has(row.id) || remainingOptimistic.some(r => r.id === row.id)
        );
        setContent(restored);
        setError(
          `No se pudo mover a la papelera ${failed.length} elemento(s). Verifica tu sesión o permisos.`
        );
      } else {
        // éxito total
        setSelectedItems(new Set());
      }
    } catch (e: any) {
      // rollback total
      setContent(before);
      setError(e?.message || "Error al eliminar. Intenta nuevamente.");
    } finally {
      setDeleting(false);
    }
  };

  const toggleSelection = (id: string) => {
    const next = new Set(selectedItems);
    next.has(id) ? next.delete(id) : next.add(id);
    setSelectedItems(next);
  };

  return (
    <div className="min-h-screen bg-background">
      <div className="dashboard-header">
        <DashboardHeader onMenuClick={() => setSidebarOpen(!sidebarOpen)} />
      </div>
      <DashboardSidebar isOpen={sidebarOpen} onClose={() => setSidebarOpen(false)} />

      <main className="pt-16 px-4 md:px-8 lg:px-12 pb-8">
        <div className="max-w-7xl mx-auto">
          <h1 className="text-3xl font-bold mb-6 mt-6">Contenidos del App</h1>

          {/* Banner de error / loading */}
          {loading && (
            <div className="mb-6 p-4 bg-muted rounded-lg">
              Cargando artículos…
            </div>
          )}
          {error && !loading && (
            <div className="mb-6 p-4 rounded-lg border border-destructive/40 text-destructive">
              Error: {error}
            </div>
          )}

          {/* Search Results Banner */}
          {searchQuery && (
            <div className="mb-6 p-4 bg-muted rounded-lg flex items-center justify-between">
              <div>
                <p className="text-sm text-muted-foreground">Resultados de búsqueda para:</p>
                <p className="font-semibold text-lg">"{searchQuery}"</p>
                <p className="text-sm text-muted-foreground mt-1">
                  {filteredContent.length} resultado{filteredContent.length !== 1 ? "s" : ""} encontrado
                  {filteredContent.length !== 1 ? "s" : ""}
                </p>
              </div>
              <Button variant="ghost" size="sm" onClick={clearSearch} className="gap-2">
                <X className="w-4 h-4" />
                Limpiar búsqueda
              </Button>
            </div>
          )}

          {/* Navigation */}
          <div className="flex flex-wrap items-center gap-4 mb-6">
            <Button
              variant={selectedView === "all" ? "default" : "ghost"}
              onClick={() => setSelectedView("all")}
            >
              Inicio
            </Button>

            <div className="category-dropdown">
              <CategoryDropdown
                selectedCategory={selectedCategory}
                onSelectCategory={setSelectedCategory}
                categories={ALL_CATEGORIES} 
              />
            </div>

            {/* <Button
              variant={selectedView === "places" ? "default" : "ghost"}
              onClick={() => setSelectedView("places")}
            >
              Lugares/Sitios
            </Button>
             */}
            {/* <Button
              variant={selectedView === "galleries" ? "default" : "ghost"}
              onClick={() => setSelectedView("galleries")}
            >
              Galerías
            </Button> */}
          </div>

          {/* Actions */}
          <div className="flex justify-end gap-2 mb-4">
            <Button
              size="sm"
              className="gap-2 add-content-button"
              onClick={() => navigate("/add-content")}
            >
              <Plus className="w-4 h-4" />
              Agregar
            </Button>
            <Button
              size="sm"
              variant="destructive"
              className="gap-2 delete-button"
              onClick={handleDelete}
              disabled={selectedItems.size === 0 || deleting}
            >
              <Trash2 className="w-4 h-4" />
              {deleting ? "Eliminando…" : "Eliminar"}
            </Button>
          </div>

          {/* Table */}
          <div className="content-table">
            <ContentTable
              content={filteredContent}
              selectedItems={selectedItems}
              onToggleSelection={toggleSelection}
            />
          </div>
        </div>
      </main>

      {/* Onboarding Tour */}
      {showOnboarding && (
        <OnboardingTour
          steps={onboardingSteps}
          onComplete={handleOnboardingComplete}
          onOpenSidebar={() => setSidebarOpen(true)}
          onCloseSidebar={() => setSidebarOpen(false)}
        />
      )}
    </div>
  );
};

export default Dashboard