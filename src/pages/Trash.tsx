import { useEffect, useMemo, useState } from "react";
import { useNavigate } from "react-router-dom";
import { Button } from "@/components/ui/button";
import { ArrowLeft, RotateCcw, Trash2 } from "lucide-react";
import { useToast } from "@/hooks/use-toast";
import DashboardHeader from "@/components/dashboard/DashboardHeader";
import DashboardSidebar from "@/components/dashboard/DashboardSidebar";
import ContentTable from "@/components/dashboard/ContentTable";
import type { ContentItem } from "@/components/dashboard/ContentTable";
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from "@/components/ui/alert-dialog";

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
  deleted_at?: string | null;
};

const formatDate = (d?: string | null) => (d ? d.slice(0, 10) : "");
const computeStatus = (
  publishDate: string,
  incoming?: "queue" | "finished"
): "queue" | "finished" => {
  if (incoming === "queue" || incoming === "finished") return incoming;
  const today = new Date().toISOString().slice(0, 10);
  return publishDate && publishDate <= today ? "finished" : "queue";
};

const mapArticle = (a: ArticleFromApi): ContentItem => {
  const publishDate = formatDate(a.publish_date);
  const uploadDate = formatDate(a.created_at);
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

const Trash = () => {
  const navigate = useNavigate();
  const { toast } = useToast();

  const [sidebarOpen, setSidebarOpen] = useState(false);
  const [trashedContent, setTrashedContent] = useState<ContentItem[]>([]);
  const [selectedItems, setSelectedItems] = useState<Set<string>>(new Set());

  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string>("");

  const [restoring, setRestoring] = useState(false);
  const [deleting, setDeleting] = useState(false);
  const [showDeleteDialog, setShowDeleteDialog] = useState(false);

  // Cargar papelera
  const fetchTrash = async () => {
    setLoading(true);
    setError("");
    try {
      const res = await fetch(`${API_URL}/trash`, {
        method: "GET",
        headers: { Accept: "application/json", ...authHeader },
        mode: "cors",
        credentials: "include",
      });

      if (!res.ok) {
        const t = await res.text();
        throw new Error(`HTTP ${res.status} - ${t}`);
      }
      const json = await res.json();
      if (!json || json.ok !== true || !Array.isArray(json.data)) {
        throw new Error("Respuesta inesperada del servidor");
      }
      setTrashedContent(json.data.map(mapArticle));
    } catch (e: any) {
      setError(e?.message || "Error al cargar papelera");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchTrash();
  }, []);

  const toggleSelection = (id: string) => {
    const next = new Set(selectedItems);
    next.has(id) ? next.delete(id) : next.add(id);
    setSelectedItems(next);
  };

  const selectedCount = selectedItems.size;

  // Restaurar seleccionados
  const handleRestore = async () => {
    if (selectedCount === 0 || restoring) return;

    setRestoring(true);
    setError("");

    // Optimistic update (sacamos de la lista)
    const before = [...trashedContent];
    const remaining = trashedContent.filter((c) => !selectedItems.has(c.id));
    setTrashedContent(remaining);

    try {
      const ids = Array.from(selectedItems);
      const results = await Promise.allSettled(
        ids.map((id) =>
          fetch(`${API_URL}/${id}/restore`, {
            method: "PATCH",
            headers: { Accept: "application/json", ...authHeader },
            mode: "cors",
            credentials: "include",
          })
        )
      );

      const failed: string[] = [];
      for (let i = 0; i < results.length; i++) {
        const r = results[i];
        const id = ids[i];
        if (r.status === "fulfilled") {
          if (!r.value.ok) failed.push(id);
        } else {
          failed.push(id);
        }
      }

      if (failed.length > 0) {
        // rollback parcial
        const failedSet = new Set(failed);
        const restored = before.filter(
          (row) => failedSet.has(row.id) || remaining.some((r) => r.id === row.id)
        );
        setTrashedContent(restored);
        toast({
          title: "Algunas restauraciones fallaron",
          description: `No se restauraron ${failed.length} elemento(s).`,
          variant: "destructive",
        });
      } else {
        setSelectedItems(new Set());
        toast({
          title: "Restaurado",
          description: `${selectedCount} elemento${
            selectedCount > 1 ? "s" : ""
          } restaurado${selectedCount > 1 ? "s" : ""}.`,
        });
      }
    } catch (e: any) {
      setTrashedContent(before);
      toast({
        title: "Error al restaurar",
        description: e?.message || "Intenta nuevamente",
        variant: "destructive",
      });
    } finally {
      setRestoring(false);
    }
  };

  // Eliminación definitiva
  const handlePermanentDelete = async () => {
    if (selectedCount === 0 || deleting) return;

    setShowDeleteDialog(false);
    setDeleting(true);
    setError("");

    // Optimistic update
    const before = [...trashedContent];
    const remaining = trashedContent.filter((c) => !selectedItems.has(c.id));
    setTrashedContent(remaining);

    try {
      const ids = Array.from(selectedItems);
      const results = await Promise.allSettled(
        ids.map((id) =>
         fetch(`${API_URL}/${id}/force`, {
            method: "DELETE",
            headers: { Accept: "application/json", ...authHeader },
            mode: "cors",
            credentials: "include",
          })
        )
      );

      const failed: string[] = [];
      for (let i = 0; i < results.length; i++) {
        const r = results[i];
        const id = ids[i];
        if (r.status === "fulfilled") {
          if (!r.value.ok) failed.push(id);
        } else {
          failed.push(id);
        }
      }

      if (failed.length > 0) {
        const failedSet = new Set(failed);
        const restored = before.filter(
          (row) => failedSet.has(row.id) || remaining.some((r) => r.id === row.id)
        );
        setTrashedContent(restored);
        toast({
          title: "Algunas eliminaciones fallaron",
          description: `No se eliminaron ${failed.length} elemento(s).`,
          variant: "destructive",
        });
      } else {
        setSelectedItems(new Set());
        toast({
          title: "Eliminado permanentemente",
          description: `${selectedCount} elemento${
            selectedCount > 1 ? "s" : ""
          } eliminado${selectedCount > 1 ? "s" : ""}.`,
          variant: "destructive",
        });
      }
    } catch (e: any) {
      setTrashedContent(before);
      toast({
        title: "Error al eliminar",
        description: e?.message || "Intenta nuevamente",
        variant: "destructive",
      });
    } finally {
      setDeleting(false);
    }
  };

  const empty = !loading && trashedContent.length === 0;

  return (
    <div className="min-h-screen bg-background">
      <DashboardHeader onMenuClick={() => setSidebarOpen(!sidebarOpen)} />
      <DashboardSidebar isOpen={sidebarOpen} onClose={() => setSidebarOpen(false)} />

      <main className="pt-16 px-4 md:px-8 lg:px-12 pb-8">
        <div className="max-w-7xl mx-auto">
          <div className="flex items-center justify-between mb-6">
            <div className="flex items-center gap-4">
              <Button
                variant="ghost"
                className="gap-2"
                onClick={() => navigate("/dashboard")}
              >
                <ArrowLeft className="w-4 h-4" />
                Volver
              </Button>
              <h1 className="text-3xl font-bold">Papelera</h1>
            </div>
          </div>

          {loading && (
            <div className="mb-6 p-4 bg-muted rounded-lg">Cargando papelera…</div>
          )}

          {error && !loading && (
            <div className="mb-6 p-4 rounded-lg border border-destructive/40 text-destructive">
              Error: {error}
            </div>
          )}

          {empty ? (
            <div className="text-center py-12">
              <Trash2 className="w-16 h-16 mx-auto text-muted-foreground mb-4" />
              <p className="text-xl font-medium text-muted-foreground mb-2">
                La papelera está vacía
              </p>
              <p className="text-sm text-muted-foreground">
                Los elementos eliminados aparecerán aquí
              </p>
            </div>
          ) : (
            <>
              {/* Acciones */}
              <div className="flex justify-end gap-2 mb-4">
                <Button
                  size="sm"
                  variant="outline"
                  className="gap-2"
                  onClick={handleRestore}
                  disabled={selectedCount === 0 || restoring}
                >
                  <RotateCcw className="w-4 h-4" />
                  {restoring ? "Restaurando…" : "Restaurar"}
                </Button>
                <Button
                  size="sm"
                  variant="destructive"
                  className="gap-2"
                  onClick={() => setShowDeleteDialog(true)}
                  disabled={selectedCount === 0 || deleting}
                >
                  <Trash2 className="w-4 h-4" />
                  {deleting ? "Eliminando…" : "Eliminar permanentemente"}
                </Button>
              </div>

              {/* Tabla: filas NO clickeables */}
              <ContentTable
                content={trashedContent}
                selectedItems={selectedItems}
                onToggleSelection={toggleSelection}
                rowClickable={false}
              />
            </>
          )}
        </div>
      </main>

      {/* Confirmación eliminar definitivo */}
      <AlertDialog open={showDeleteDialog} onOpenChange={setShowDeleteDialog}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>¿Eliminar permanentemente?</AlertDialogTitle>
            <AlertDialogDescription>
              Esta acción no se puede deshacer. Los elementos seleccionados se
              eliminarán definitivamente del sistema.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>Cancelar</AlertDialogCancel>
            <AlertDialogAction
              onClick={handlePermanentDelete}
              className="bg-destructive text-destructive-foreground hover:bg-destructive/90"
            >
              Confirmar
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </div>
  );
};

export default Trash;
