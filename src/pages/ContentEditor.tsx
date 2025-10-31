// src/pages/ContentEditor.tsx - CÓDIGO COMPLETO Y CORREGIDO

import { useParams, useNavigate } from "react-router-dom";
import { useEffect, useState, useMemo } from "react";
import axios from "axios";
import { format } from "date-fns";
import { es } from "date-fns/locale";
import { CalendarIcon, ArrowLeft, Save } from "lucide-react";

// Componentes de UI
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Label } from "@/components/ui/label";
import { Calendar } from "@/components/ui/calendar";
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover";
import { Badge } from "@/components/ui/badge";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { cn } from "@/lib/utils";
import { useToast } from "@/hooks/use-toast";

// Componentes del Dashboard
import DashboardHeader from "@/components/dashboard/DashboardHeader";
import DashboardSidebar from "@/components/dashboard/DashboardSidebar";
import ImageUpload from "@/components/dashboard/ImageUpload"; // Asegúrate de tener este componente actualizado

// === Config API ===
const API_BASE = "https://msj.gruponbf-testlab.com";
const ARTICLES_URL = `${API_BASE.replace(/\/+$/, "")}/api/articles`;

// Tipado para la imagen que viene del servidor (ServerImage)
type ServerImage = {
  id: number;
  path: string;
  sort_order?: number | null;
  created_at?: string | null;
};

// Tipado del artículo
type ArticleFromApi = {
  id: number;
  title: string;
  slug: string;
  category: string;
  address: string;
  location_url: string | null;
  description: string;
  notes: string | null;
  created_at: string | null;
  publish_date: string; // YYYY-MM-DD
  status?: "queue" | "finished";
  images?: ServerImage[]; // Usamos el tipado más estricto
  others: string | null;
};

interface FormData {
  title: string;
  category: string;
  address: string;
  location: string;
  description: string;
  notes: string;
}

interface OtherData {
    schedules: string;
    phone: string;
    web: string;
    email: string;
    neighborhood: string;
    dateFrom: Date | undefined; 
    dateTo: Date | undefined;   
}

const parseDateString = (dateStr: string | undefined): Date | undefined => {
    if (!dateStr) return undefined;
    try {
        // Intentar parsear como ISO string si incluye T o Z. Si no, añadir T00:00:00
        const dateToParse = dateStr.includes('T') || dateStr.includes('Z') ? dateStr : dateStr + 'T00:00:00';
        const d = new Date(dateToParse); 
        return isNaN(d.getTime()) ? undefined : d;
    } catch (e) {
        return undefined;
    }
}

const categories = [
    "Descubre", "Eventos", "Rutas", "Experiencia", "Info. Viajero", 
    "Armonía Urbana", "Arte y Cultura", "Deporte y Recreación", 
    "Economía Local", "Gastronomía", "Patrimonio",
];

const DEFAULT_OTHER_DATA: OtherData = {
    schedules: "", phone: "", web: "", email: "", neighborhood: "",
    dateFrom: undefined, dateTo: undefined,
};

// Obtiene el inicio de hoy (medianoche) para la restricción
const startOfToday = new Date(new Date().setHours(0, 0, 0, 0));


export default function ContentEditor() {
  const { id } = useParams();
  const navigate = useNavigate();
  const { toast } = useToast();

  const [sidebarOpen, setSidebarOpen] = useState(false);
  const [loading, setLoading] = useState(true);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");

  const [article, setArticle] = useState<ArticleFromApi | null>(null);

  const [publishDate, setPublishDate] = useState<Date>(new Date());
  const [errors, setErrors] = useState<Record<string, boolean>>({});

  // ⭐️ ESTADOS DE IMAGENES CORREGIDOS
  const [newFiles, setNewFiles] = useState<File[]>([]); // Archivos File[] para subida
  const [existingImages, setExistingImages] = useState<ServerImage[]>([]); // Imágenes del servidor (ID y Path)
  const [imagesToDelete, setImagesToDelete] = useState<number[]>([]); // IDs de imágenes existentes a eliminar

  const [formData, setFormData] = useState<FormData>({
    title: "", category: "", address: "", location: "", description: "", notes: "",
  });

  const [otherData, setOtherData] = useState<OtherData>(DEFAULT_OTHER_DATA);

  const isToday = format(publishDate, "yyyy-MM-dd") === format(new Date(), "yyyy-MM-dd");
  const status = isToday ? "finished" : "queue";

  const handleFormChange = (e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement>) => {
    const { id, value } = e.target;
    setFormData({ ...formData, [id]: value });
    if (errors[id]) setErrors({ ...errors, [id]: false });
  };
  
  const handleOtherDataChange = (e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement>) => {
    const { id, value } = e.target;
    setOtherData({ ...otherData, [id]: value });
  };

  const handleSelectChange = (value: string) => {
    setFormData({ ...formData, category: value });
    if (errors.category) setErrors({ ...errors, category: false });
  };

  const validate = () => {
    const newErrors: Record<string, boolean> = {};
    return newErrors;
  };

  // ⭐️ MANEJO DE ELIMINACIÓN DE IMÁGENES EXISTENTES
  const handleExistingImageDelete = (imageId: number) => {
      // 1. Añadir el ID a la lista de 'imagesToDelete'
      setImagesToDelete(prev => {
          if (!prev.includes(imageId)) {
              return [...prev, imageId];
          }
          return prev;
      });
      
      // 2. Filtrar el ID de la lista de 'existingImages' para actualizar la UI
      setExistingImages(prev => prev.filter(img => img.id !== imageId));
  };


  // Carga por ID (Actualizado para inicializar existingImages)
  useEffect(() => {
    if (!id) return; // Salir si no hay ID
    let alive = true;
    const run = async () => {
      setLoading(true);
      setError("");
      try {
        const res = await axios.get(`${ARTICLES_URL}/${id}`, {
          headers: { Accept: "application/json" },
          timeout: 10000,
        });

        const data = res.data;
        const a: ArticleFromApi = (data?.data ?? data) as ArticleFromApi;

        if (!alive) return;
        setArticle(a);

        setFormData({
            title: a.title ?? "", category: a.category ?? "", address: a.address ?? "",
            location: a.location_url ?? "", description: a.description ?? "", notes: a.notes ?? "",
        });

        let parsedOthers: any = {};
        if (a.others) {
            try {
                parsedOthers = JSON.parse(a.others);
            } catch (e) {
                console.error("Error al parsear el campo 'others'", e);
            }
        }
        
        const initialOtherData: OtherData = {
             schedules: parsedOthers.schedules ?? "", phone: parsedOthers.phone ?? "",
             web: parsedOthers.web ?? "", email: parsedOthers.email ?? "",
             neighborhood: parsedOthers.neighborhood ?? "",
             dateFrom: parseDateString(parsedOthers.dateFrom), 
             dateTo: parseDateString(parsedOthers.dateTo),   
        };
        setOtherData(initialOtherData);


        setPublishDate(parseDateString(a.publish_date) || new Date());

        // ⭐️ CORRECTO: Inicializar estados de imagen
        if (a.images?.length) {
            // Guardamos los objetos de la API que contienen id y path
            setExistingImages(a.images.map(img => ({ id: img.id, path: img.path })));
        } else {
            setExistingImages([]);
        }

        // Reseteamos los archivos nuevos y las imágenes a borrar
        setNewFiles([]); 
        setImagesToDelete([]);


      } catch (e: any) {
        if (!alive) return;
        setError(e?.message || "No se pudo cargar el artículo");
      } finally {
        if (!alive) return;
        setLoading(false);
      }
    };
    run();
    return () => { alive = false; };
  }, [id]);

  // Guardar cambios (PUT/PATCH con FormData)
  const handleSave = async (e?: React.FormEvent) => {
    e?.preventDefault();
    if (!article) return;

    const v = validate();
    if (Object.keys(v).length > 0) {
      setErrors(v);
      toast({
        title: "Advertencia",
        description: "Revisa los campos si deseas corregir algún error de formato.",
        variant: "destructive",
      });
      return;
    }

    // 1. Crear el objeto 'others'
    const otherDataForPayload = {
        schedules: otherData.schedules || undefined,
        phone: otherData.phone || undefined,
        web: otherData.web || undefined,
        email: otherData.email || undefined,
        neighborhood: otherData.neighborhood || undefined,
        dateFrom: otherData.dateFrom ? format(otherData.dateFrom, "yyyy-MM-dd") : undefined,
        dateTo: otherData.dateTo ? format(otherData.dateTo, "yyyy-MM-dd") : undefined,
    };
    
    // 2. Limpiar 'others' de undefined/vacíos y serializar
    const cleanOtherData = Object.fromEntries(
        Object.entries(otherDataForPayload).filter(([_, value]) => value !== undefined)
    );
    const othersPayload = Object.keys(cleanOtherData).length > 0
                          ? JSON.stringify(cleanOtherData) 
                          : null;

    // 3. Payload principal (campos que se envían por separado en FormData)
    const payload = {
        title: formData.title.trim() || null,
        category: formData.category || null,
        address: formData.address.trim() || null,
        location_url: formData.location.trim() || null, // Usar location_url para el backend
        description: formData.description.trim() || null,
        notes: formData.notes?.trim() || null,
        publish_date: format(publishDate, "yyyy-MM-dd"),
        others: othersPayload,
    };

    // 4. Construir FormData (Necesario para la subida de archivos)
    const formDataPayload = new FormData();
    
    // Añadir campos de texto/JSON
    Object.entries(payload).forEach(([key, value]) => {
        if (value !== null) {
            formDataPayload.append(key, String(value));
        }
    });

    // ⭐️ Añadir archivos nuevos (File[])
    newFiles.forEach((file) => {
        formDataPayload.append(`new_images[]`, file, file.name);
    });
    
    // ⭐️ Añadir IDs de imágenes a eliminar
    imagesToDelete.forEach((id) => {
        formDataPayload.append(`images_to_delete[]`, String(id));
    });
    
    try {
      setBusy(true);
      setError("");
      setErrors({});

      // Usamos POST con query param _method=PATCH para enviar archivos
      await axios.post(`${ARTICLES_URL}/${article.id}?_method=PATCH`, formDataPayload, {
        headers: {
          // No necesitamos 'application/json' ni siquiera 'multipart/form-data',
          // Axios lo establece automáticamente, pero si tienes problemas puedes forzarlo:
          // "Content-Type": "multipart/form-data", 
          ...(localStorage.getItem("token") ? { Authorization: `Bearer ${localStorage.getItem("token")}` } : {}),
        },
        timeout: 45000, // Extender el timeout por si hay archivos grandes
      });

      toast({
        title: "Contenido actualizado",
        description: "Los cambios han sido guardados exitosamente",
      });

      // Recargar la página o navegar al dashboard
      navigate("/dashboard"); 
    } catch (e: any) {
         // ... (Manejo de errores)
         const errorMessage = e.response?.data?.message || "Ocurrió un error inesperado al guardar.";
         const validationErrors = e.response?.data?.errors;
         
         if (e?.response?.status === 422) {
            console.error("Errores de validación del servidor:", validationErrors);
            toast({
              title: "Error de validación",
              description: "Revisa los datos. El servidor encontró un problema.",
              variant: "destructive",
            });
          } else {
            toast({
              title: "Error al guardar",
              description: errorMessage,
              variant: "destructive",
            });
          }
    } finally {
      setBusy(false);
    }
  };


  if (loading || !article) {
    return (
        <div className="min-h-screen bg-background pt-16 px-4">Cargando...</div>
    );
  }

  // --- Renderización ---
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
              Volver
            </Button>

            <Button type="button" onClick={handleSave} className="gap-2" disabled={busy}>
              <Save className="w-4 h-4" />
              {busy ? "Guardando..." : "Guardar Cambios"}
            </Button>
          </div>

          <h1 className="text-3xl font-bold mb-8">Editar Contenido #{article.id}</h1>

          {/* ... (otros campos de formulario) ... */}
          
          <form onSubmit={handleSave} className="space-y-6">
            {/* ... (Información Básica, Ubicación, Detalles Adicionales, Descripción) ... */}
            
            <div className="bg-card rounded-lg border border-border p-6 space-y-4">
              <h2 className="text-xl font-semibold mb-4">Información Básica</h2>

              <div className="space-y-2">
                <Label htmlFor="title">Título</Label>
                <Input
                  id="title"
                  value={formData.title}
                  onChange={handleFormChange}
                  placeholder="Ej: Parque Central"
                />
              </div>

              {/* SELECT de Categoría */}
              <div className="space-y-2">
                <Label htmlFor="category">Categoría</Label>
                <Select
                  value={formData.category}
                  onValueChange={handleSelectChange}
                >
                  <SelectTrigger id="category">
                    <SelectValue placeholder="Selecciona una categoría" />
                  </SelectTrigger>
                  <SelectContent>
                    {categories.map((cat) => (
                      <SelectItem key={cat} value={cat}>
                        {cat}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>

              {/* Calendar de Fecha de Publicación */}
              <div className="space-y-2">
                <Label htmlFor="publishDate">Fecha de publicación</Label>
                <Popover>
                  <PopoverTrigger asChild>
                    <Button
                      id="publishDate"
                      variant="outline"
                      className={cn(
                        "w-full justify-start text-left font-normal",
                        !publishDate && "text-muted-foreground"
                      )}
                    >
                      <CalendarIcon className="mr-2 h-4 w-4" />
                      {publishDate
                        ? format(publishDate, "PPP", { locale: es })
                        : "Selecciona una fecha"}
                    </Button>
                  </PopoverTrigger>
                  <PopoverContent className="w-auto p-0" align="start">
                    <Calendar
                      mode="single"
                      selected={publishDate}
                      onSelect={(date) => date && setPublishDate(date)}
                      disabled={(date) => date < startOfToday}
                      initialFocus
                      className={cn("p-3 pointer-events-auto")}
                      locale={es}
                    />
                  </PopoverContent>
                </Popover>
              </div>
            </div>

            <div className="bg-card rounded-lg border border-border p-6 space-y-4">
              <h2 className="text-xl font-semibold mb-4">Ubicación</h2>

              <div className="space-y-2">
                <Label htmlFor="address">Dirección básica</Label>
                <Input
                  id="address"
                  value={formData.address}
                  onChange={handleFormChange}
                  placeholder="Ej: San José, Costa Rica"
                />
              </div>

              <div className="space-y-2">
                <Label htmlFor="location">Geolocalización (Google Maps URL)</Label>
                <Input
                  id="location"
                  value={formData.location}
                  onChange={handleFormChange}
                  placeholder="https://maps.google.com/?q=9.9333,-84.0833"
                />
              </div>
            </div>

            <div className="bg-card rounded-lg border border-border p-6 space-y-4">
              <h2 className="text-xl font-semibold mb-4">Detalles Adicionales</h2>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                
                <div className="space-y-2">
                  <Label htmlFor="schedules">Horarios</Label>
                  <Input
                    id="schedules"
                    value={otherData.schedules}
                    onChange={handleOtherDataChange}
                    placeholder="Ej: Lunes a Sábado, 8am - 5pm"
                  />
                </div>
                
                <div className="space-y-2">
                  <Label htmlFor="neighborhood">Barrio</Label>
                  <Input
                    id="neighborhood"
                    value={otherData.neighborhood}
                    onChange={handleOtherDataChange}
                    placeholder="Ej: Barrio Chino"
                  />
                </div>

                <div className="space-y-2">
                  <Label htmlFor="dateFrom">Fecha Desde</Label>
                  <Popover>
                    <PopoverTrigger asChild>
                      <Button
                        id="dateFrom"
                        variant="outline"
                        className={cn(
                          "w-full justify-start text-left font-normal",
                          !otherData.dateFrom && "text-muted-foreground"
                        )}
                      >
                        <CalendarIcon className="mr-2 h-4 w-4" />
                        {otherData.dateFrom
                          ? format(otherData.dateFrom, "PPP", { locale: es })
                          : "Selecciona una fecha"}
                      </Button>
                    </PopoverTrigger>
                    <PopoverContent className="w-auto p-0" align="start">
                      <Calendar
                        mode="single"
                        selected={otherData.dateFrom}
                        onSelect={(date) => setOtherData({ ...otherData, dateFrom: date })}
                        disabled={(date) => date < startOfToday} 
                        initialFocus
                        className={cn("p-3 pointer-events-auto")}
                        locale={es}
                      />
                    </PopoverContent>
                  </Popover>
                </div>
                
                <div className="space-y-2">
                  <Label htmlFor="dateTo">Fecha Hasta</Label>
                  <Popover>
                    <PopoverTrigger asChild>
                      <Button
                        id="dateTo"
                        variant="outline"
                        className={cn(
                          "w-full justify-start text-left font-normal",
                          !otherData.dateTo && "text-muted-foreground"
                        )}
                      >
                        <CalendarIcon className="mr-2 h-4 w-4" />
                        {otherData.dateTo
                          ? format(otherData.dateTo, "PPP", { locale: es })
                          : "Selecciona una fecha"}
                      </Button>
                    </PopoverTrigger>
                    <PopoverContent className="w-auto p-0" align="start">
                      <Calendar
                        mode="single"
                        selected={otherData.dateTo}
                        onSelect={(date) => setOtherData({ ...otherData, dateTo: date })}
                        disabled={(date) => date < startOfToday}
                        initialFocus
                        className={cn("p-3 pointer-events-auto")}
                        locale={es}
                      />
                    </PopoverContent>
                  </Popover>
                </div>
                
                <div className="space-y-2">
                  <Label htmlFor="phone">Número</Label>
                  <Input
                    id="phone"
                    value={otherData.phone}
                    onChange={handleOtherDataChange}
                    placeholder="Ej: +506 2222-2222"
                  />
                </div>

                <div className="space-y-2">
                  <Label htmlFor="web">Web (URL)</Label>
                  <Input
                    id="web"
                    value={otherData.web}
                    onChange={handleOtherDataChange}
                    placeholder="Ej: https://sanjose.com"
                  />
                </div>

                <div className="space-y-2">
                  <Label htmlFor="email">Contacto (correo)</Label>
                  <Input
                    id="email"
                    type="email"
                    value={otherData.email}
                    onChange={handleOtherDataChange}
                    placeholder="Ej: info@sanjose.com"
                  />
                </div>
                
                <div className="hidden md:block"></div> 

              </div>
            </div>

            <div className="bg-card rounded-lg border border-border p-6 space-y-4">
              <h2 className="text-xl font-semibold mb-4">Descripción</h2>

              <div className="space-y-2">
                <Label htmlFor="description">Acerca de</Label>
                <Textarea
                  id="description"
                  value={formData.description}
                  onChange={handleFormChange}
                  placeholder="Describe el contenido..."
                  rows={6}
                />
              </div>
            </div>


            {/* ⭐️ SECCIÓN DE IMÁGENES CORREGIDA */}
            <div className="bg-card rounded-lg border border-border p-6 space-y-4">
              <div className="flex items-center justify-between mb-4">
                <h2 className="text-xl font-semibold">Imágenes y Videos</h2>
              </div>
              <ImageUpload
                newFiles={newFiles}
                onNewFilesChange={setNewFiles}
                existingImages={existingImages}
                onExistingImageDelete={handleExistingImageDelete}
              />
              <p className="text-xs text-muted-foreground">
                Imágenes existentes: **{existingImages.length}** - Archivos nuevos: **{newFiles.length}** - A eliminar: **{imagesToDelete.length}**
              </p>
            </div>

            {/* Notas */}
            <div className="bg-card rounded-lg border border-border p-6 space-y-4">
              <h2 className="text-xl font-semibold mb-4">Notas</h2>

              <div className="space-y-2">
                <Label htmlFor="notes">Notas adicionales</Label>
                <Textarea
                  id="notes"
                  value={formData.notes}
                  onChange={handleFormChange}
                  placeholder="Agrega notas o comentarios sobre este contenido..."
                  rows={4}
                />
              </div>
            </div>

            <button type="submit" className="hidden" />
          </form>
        </div>
      </main>
    </div>
  );
} 