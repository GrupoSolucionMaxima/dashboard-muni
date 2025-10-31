// src/pages/AddVideo.tsx
import { useState } from "react";
import axios from "axios";
import { useNavigate } from "react-router-dom";
import { ArrowLeft, Save } from "lucide-react";

// Componentes de UI
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { useToast } from "@/hooks/use-toast";

// Componentes del Dashboard
import DashboardHeader from "@/components/dashboard/DashboardHeader";
import DashboardSidebar from "@/components/dashboard/DashboardSidebar";
import ImageUpload from "@/components/dashboard/ImageUpload";

// const ARTICLES_URL = "http://51.222.27.194/api/articles";
const ARTICLES_URL = "https://msj.gruponbf-testlab.com/api/articles";

const AddVideo = () => {
  const navigate = useNavigate();
  const { toast } = useToast();
  const [sidebarOpen, setSidebarOpen] = useState(false);
  
  // Estados para archivos y subida
  const [files, setFiles] = useState<File[]>([]); 
  const [busy, setBusy] = useState(false);
  const [uploadProgress, setUploadProgress] = useState(0); 
  const [isUploading, setIsUploading] = useState(false);

  // ESTADOS INICIALES: Todos con string vacío (para los campos 'nullable' del backend)
  const [formData, setFormData] = useState({
    title: "",
    address: "",      
    location: "",     
    description: "",  
    notes: "",        
  });
  
  // Usamos HTMLInputElement | HTMLTextAreaElement para soportar textareas si los añades
  const handleFormChange = (e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement>) => {
    const { id, value } = e.target;
    setFormData({ ...formData, [id]: value });
  };
  
  const handleFileChange = (newFiles: File[]) => {
      setFiles(newFiles); 
  }

  const handleSubmit = async (e?: React.FormEvent) => {
    e?.preventDefault();

    if (!formData.title.trim()) {
      toast({
        title: "Advertencia",
        description: "El título es obligatorio.",
        variant: "destructive",
      });
      return;
    }

    if (files.length === 0) {
      toast({
        title: "Advertencia",
        description: "Debes subir un video o imagen.",
        variant: "destructive",
      });
      return;
    }

    // 1. Crear FormData
    const data = new FormData();
    data.append("title", formData.title.trim());
    data.append("category", "Rutas"); 
    data.append("publish_date", new Date().toISOString().slice(0, 10)); 

    // ENVIAR TODOS LOS CAMPOS 'NULLABLE' DEL BACKEND con string vacío
    data.append("address", formData.address.trim()); 
    data.append("location", formData.location.trim()); 
    data.append("description", formData.description.trim());
    data.append("notes", formData.notes.trim());

    // 2. Agregar los archivos y el 'sort' al FormData
    files.forEach((file, index) => {
      // images[] debe tener la sintaxis de array
      data.append("images[]", file); 
      // ⭐ SOLUCIÓN FINAL para sort: Enviar como array de índices individuales
      data.append("sort[]", index.toString()); 
    });

    try {
      setBusy(true);
      setIsUploading(true); 

      // 3. Enviar con el Content-Type por defecto y monitorear el progreso
      await axios.post(ARTICLES_URL, data, {
        headers: {
          ...(localStorage.getItem("token") ? { Authorization: `Bearer ${localStorage.getItem("token")}` } : {}),
        },
        timeout: 0, 
        
        onUploadProgress: (progressEvent) => {
          if (progressEvent.total) {
            const percentCompleted = Math.round((progressEvent.loaded * 100) / progressEvent.total);
            setUploadProgress(percentCompleted);
          }
        },
        
        transformResponse: [function (data, headers) {
            if (headers && headers['content-type'] && headers['content-type'].includes('application/json')) {
                try {
                    return JSON.parse(data);
                } catch (e) {
                    return data; 
                }
            }
            return data;
        }],
      });

      toast({
        title: "Video subido",
        description: "El video ha sido agregado exitosamente.",
      });

      navigate("/dashboard/videos"); 
    } catch (e: any) {
        const response = e?.response;
        let errorTitle = "Error al guardar";
        let errorDescription = "Ocurrió un error inesperado o de red.";

        if (response?.status === 422) {
            const errorDetails = response.data?.errors;
            errorTitle = "Error de Validación (422)";
            errorDescription = "Revisa los datos. El servidor encontró un problema.";
            if (errorDetails) {
                 const firstErrorKey = Object.keys(errorDetails)[0];
                 errorDescription = errorDetails[firstErrorKey][0] || errorDescription;
            }
        } else if (e.code === 'ERR_NETWORK' || response?.status === 413) {
            errorTitle = "Error de Subida";
            errorDescription = "El video excede el límite de tamaño o hubo un problema de conexión.";
        } else if (response?.data && typeof response.data === 'string') {
             errorTitle = "Error Crítico del Servidor (500)";
             errorDescription = `El servidor devolvió una respuesta inesperada. Detalles: ${response.data.substring(0, 50)}...`;
        } else if (response?.data?.message) {
            errorDescription = response.data.message;
        }

        toast({
            title: errorTitle,
            description: errorDescription,
            variant: "destructive",
        });

    } finally {
      setBusy(false);
      setIsUploading(false);
      setUploadProgress(0);
    }
  };

  return (
    <div className="min-h-screen bg-background">
      <DashboardHeader onMenuClick={() => setSidebarOpen(!sidebarOpen)} />
      <DashboardSidebar isOpen={sidebarOpen} onClose={() => setSidebarOpen(false)} />

      <main className="pt-16 px-4 md:px-8 lg:px-12 pb-8">
        <div className="max-w-5xl mx-auto">
          <div className="flex items-center justify-between mb-6">
            <Button
              variant="ghost"
              className="gap-2"
              onClick={() => navigate("/dashboard")}
              type="button"
            >
              <ArrowLeft className="w-4 h-4" />
              Volver al Dashboard
            </Button>

            <Button type="button" onClick={handleSubmit} className="gap-2" disabled={busy || isUploading}>
              <Save className="w-4 h-4" />
              {busy || isUploading ? "Subiendo..." : "Guardar Video"}
            </Button>
          </div>

          <h1 className="text-3xl font-bold mb-8">Subir Video para Rutas</h1>

          <form onSubmit={handleSubmit} className="space-y-6">
            {/* Información Básica */}
            <div className="bg-card rounded-lg border border-border p-6 space-y-4">
              <h2 className="text-xl font-semibold mb-4">Información Básica</h2>

              <div className="space-y-2">
                <Label htmlFor="title">Título del Video (Ruta)</Label>
                <Input
                  id="title"
                  value={formData.title}
                  onChange={handleFormChange}
                  placeholder="Ej: Ruta del Café - Parte 1"
                />
              </div>
            </div>

            {/* Subida de Video */}
            <div className="bg-card rounded-lg border border-border p-6 space-y-4">
              <div className="flex items-center justify-between mb-4">
                <h2 className="text-xl font-semibold">Subir Video MP4/MOV</h2>
              </div>
              <ImageUpload
                images={files} 
                onChange={handleFileChange} 
                allowMultiple={false} 
              />
              <p className="text-xs text-muted-foreground">
                Sube un video MP4 o MOV.
              </p>
            </div>
            
            <button type="submit" className="hidden" />
          </form>
        </div>
      </main>
      
      {/* OVERLAY DE PROGRESO */}
      <UploadOverlay 
        progress={uploadProgress} 
        isVisible={isUploading} 
      />
    </div>
  );
};

// Componente para el Overlay
const UploadOverlay = ({ progress, isVisible }: { progress: number, isVisible: boolean }) => {
    if (!isVisible) return null;

    return (
        <div className="fixed inset-0 bg-black/70 z-[100] flex flex-col items-center justify-center p-4 transition-opacity duration-300">
            <div className="bg-white p-8 rounded-lg shadow-2xl w-full max-w-sm text-center">
                <h3 className="text-xl font-bold mb-4 text-primary">Cargando Video...</h3>
                
                {/* Contador de Porcentaje */}
                <p className="text-3xl font-extrabold mb-4 text-gray-700">
                    {progress}%
                </p>

                {/* Barra de Progreso */}
                <div className="w-full bg-gray-200 rounded-full h-2.5 mb-4">
                    <div 
                        className="bg-primary h-2.5 rounded-full transition-all duration-300" 
                        style={{ width: `${progress}%` }}
                    ></div>
                </div>

                <p className="text-sm text-gray-500">
                    No cierres esta ventana. La subida de archivos grandes puede tardar.
                </p>
            </div>
        </div>
    );
};

export default AddVideo;