// src/pages/AddContent.tsx - CÓDIGO CORREGIDO PARA USAR FormData Y EL NUEVO ImageUpload

import { useState } from "react";
import axios from "axios";
import { useNavigate } from "react-router-dom";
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
import ImageUpload from "@/components/dashboard/ImageUpload";

const ARTICLES_URL = "https://msj.gruponbf-testlab.com/api/articles";

// Interfaz para los nuevos datos en 'others'
interface OtherData {
    schedules: string;
    phone: string;
    web: string;
    email: string;
    neighborhood: string;
    dateFrom: Date | undefined; 
    dateTo: Date | undefined;   
}

// Valores por defecto para el objeto 'others'
const DEFAULT_OTHER_DATA: OtherData = {
    schedules: "", phone: "", web: "", email: "", neighborhood: "",
    dateFrom: undefined, dateTo: undefined,
};

const categories = [
    "Descubre", "Eventos", "Rutas", "Experiencia", "Info. Viajero",
    "Armonía Urbana", "Arte y Cultura", "Deporte y Recreación",
    "Economía Local", "Gastronomía", "Patrimonio",
];

const startOfToday = new Date(new Date().setHours(0, 0, 0, 0));

const AddContent = () => {
  const navigate = useNavigate();
  const { toast } = useToast();
  const [sidebarOpen, setSidebarOpen] = useState(false);
  
  // ⭐️ CAMBIO CLAVE 1: Usamos File[] para los nuevos archivos (consistente con ImageUpload)
  const [newFiles, setNewFiles] = useState<File[]>([]); 
  
  const [publishDate, setPublishDate] = useState<Date>(new Date());
  const [errors, setErrors] = useState<Record<string, boolean>>({});
  const [busy, setBusy] = useState(false);

  const [formData, setFormData] = useState({
    title: "", category: "", address: "", location: "", description: "", notes: "",
  });

  const [otherData, setOtherData] = useState<OtherData>(DEFAULT_OTHER_DATA);

  // El status se calcula, no se guarda directamente en el estado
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

  const validate = () => {
    const newErrors: Record<string, boolean> = {};
    // La validación se omite por ahora, pero se mantiene la estructura
    return newErrors;
  };

  const handleSelectChange = (value: string) => {
    setFormData({ ...formData, category: value });
    if (errors.category) setErrors({ ...errors, category: false });
  };


  const handleSubmit = async (e?: React.FormEvent) => {
    e?.preventDefault();
    if (busy) return; 

    const v = validate();
    if (Object.keys(v).length > 0) {
      setErrors(v);
      toast({
        title: "Advertencia",
        description: "Revisa los campos si deseas corregir algún error de formato.",
        variant: "destructive",
      });
      return; // Importante detener la ejecución si hay errores
    }

    // 1. Crear y serializar el objeto 'others'
    const otherDataForPayload = {
      schedules: otherData.schedules || undefined, phone: otherData.phone || undefined,
      web: otherData.web || undefined, email: otherData.email || undefined,
      neighborhood: otherData.neighborhood || undefined,
      dateFrom: otherData.dateFrom ? format(otherData.dateFrom, "yyyy-MM-dd") : undefined,
      dateTo: otherData.dateTo ? format(otherData.dateTo, "yyyy-MM-dd") : undefined,
    };
    
    const cleanOtherData = Object.fromEntries(
        Object.entries(otherDataForPayload).filter(([_, value]) => value !== undefined)
    );
    const othersPayload = Object.keys(cleanOtherData).length > 0
                          ? JSON.stringify(cleanOtherData) 
                          : null;

    // 2. Payload principal (campos de texto)
    const payloadText = {
      title: formData.title.trim() || null,
      category: formData.category || null,
      address: formData.address.trim() || null,
      location_url: formData.location.trim() || null, // Nota: el campo de la API es location_url
      description: formData.description.trim() || null,
      notes: formData.notes?.trim() || null,
      publish_date: format(publishDate, "yyyy-MM-dd"),
      status: status, // Añadir el status
      others: othersPayload,
      // No incluimos 'images_base64' ni 'sort' aquí, se usa FormData para los archivos
    };

    // ⭐️ CAMBIO CLAVE 2: Usar FormData para enviar archivos y campos
    const formDataPayload = new FormData();
    
    // Añadir campos de texto
    Object.entries(payloadText).forEach(([key, value]) => {
        if (value !== null) {
            formDataPayload.append(key, String(value));
        }
    });
    
    // ⭐️ Añadir archivos con el mismo nombre que en la edición: 'images[]'
    if (newFiles.length > 0) {
        newFiles.forEach((file) => {
            formDataPayload.append(`images[]`, file, file.name);
        });
    }

    try {
      setBusy(true);
      setErrors({});

      // ⭐️ CAMBIO CLAVE 3: Enviar FormData. Axios lo detecta automáticamente como multipart/form-data
      await axios.post(ARTICLES_URL, formDataPayload, {
        headers: {
          // Ya no necesitamos Content-Type: application/json
          ...(localStorage.getItem("token") ? { Authorization: `Bearer ${localStorage.getItem("token")}` } : {}),
        },
        timeout: 45000, // Aumentar el timeout por la subida de archivos
      });

      toast({
        title: "Contenido creado",
        description: "El contenido ha sido agregado exitosamente",
      });

      navigate("/dashboard");
    } catch (e: any) {
       const message = e.response?.data?.message || "Ocurrió un error inesperado al guardar.";
       
       toast({
         title: "Error al guardar",
         description: message,
         variant: "destructive",
       });
       console.error("Error al guardar:", e.response?.data || e);
    } finally {
      setBusy(false);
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
              Volver
            </Button>

            <Button type="button" onClick={handleSubmit} className="gap-2" disabled={busy}>
              <Save className="w-4 h-4" />
              {busy ? "Guardando..." : "Guardar Contenido"}
            </Button>
          </div>

          <h1 className="text-3xl font-bold mb-8">Agregar Nuevo Contenido</h1>

          {/* Status Preview */}
          <div className="flex items-center gap-2 mb-6">
            <Badge variant={status === "finished" ? "default" : "secondary"}>
              Estado: {status === "finished" ? "Finalizado" : "En cola"}
            </Badge>
            <span className="text-sm text-muted-foreground">
              {isToday
                ? "Se publicará inmediatamente"
                : `Se publicará: ${format(publishDate, "PPP", { locale: es })}`}
            </span>
          </div>

          <form onSubmit={handleSubmit} className="space-y-6">
            {/* Información Básica */}
            <div className="bg-card rounded-lg border border-border p-6 space-y-4">
              <h2 className="text-xl font-semibold mb-4">Información Básica</h2>

              <div className="space-y-2">
                <Label htmlFor="title">Título</Label>
                <Input id="title" value={formData.title} onChange={handleFormChange} placeholder="Ej: Parque Central"/>
              </div>

              <div className="space-y-2">
                <Label htmlFor="category">Categoría</Label>
                <Select value={formData.category} onValueChange={handleSelectChange}>
                  <SelectTrigger id="category"><SelectValue placeholder="Selecciona una categoría" /></SelectTrigger>
                  <SelectContent>
                    {categories.map((cat) => (<SelectItem key={cat} value={cat}>{cat}</SelectItem>))}
                  </SelectContent>
                </Select>
              </div>

              <div className="space-y-2">
                <Label htmlFor="publishDate">Fecha de publicación</Label>
                <Popover>
                  <PopoverTrigger asChild>
                    <Button id="publishDate" variant="outline" className={cn("w-full justify-start text-left font-normal", !publishDate && "text-muted-foreground")}>
                      <CalendarIcon className="mr-2 h-4 w-4" />
                      {publishDate ? format(publishDate, "PPP", { locale: es }) : "Selecciona una fecha"}
                    </Button>
                  </PopoverTrigger>
                  <PopoverContent className="w-auto p-0" align="start">
                    <Calendar mode="single" selected={publishDate} onSelect={(date) => date && setPublishDate(date)} disabled={(date) => date < startOfToday} initialFocus className={cn("p-3 pointer-events-auto")} locale={es} />
                  </PopoverContent>
                </Popover>
              </div>
            </div>

            {/* Ubicación */}
            <div className="bg-card rounded-lg border border-border p-6 space-y-4">
              <h2 className="text-xl font-semibold mb-4">Ubicación</h2>
              <div className="space-y-2"><Label htmlFor="address">Dirección básica</Label><Input id="address" value={formData.address} onChange={handleFormChange} placeholder="Ej: San José, Costa Rica"/></div>
              <div className="space-y-2"><Label htmlFor="location">Geolocalización (Google Maps URL)</Label><Input id="location" value={formData.location} onChange={handleFormChange} placeholder="https://maps.google.com/?q=9.9333,-84.0833"/></div>
            </div>
            
            {/* Detalles Adicionales */}
            <div className="bg-card rounded-lg border border-border p-6 space-y-4">
              <h2 className="text-xl font-semibold mb-4">Detalles Adicionales</h2>
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div className="space-y-2"><Label htmlFor="schedules">Horarios</Label><Input id="schedules" value={otherData.schedules} onChange={handleOtherDataChange} placeholder="Ej: Lunes a Sábado, 8am - 5pm"/></div>
                <div className="space-y-2"><Label htmlFor="neighborhood">Barrio</Label><Input id="neighborhood" value={otherData.neighborhood} onChange={handleOtherDataChange} placeholder="Ej: Barrio Chino"/></div>
                
                {/* Fecha Desde */}
                <div className="space-y-2">
                  <Label htmlFor="dateFrom">Fecha Desde</Label>
                  <Popover><PopoverTrigger asChild><Button id="dateFrom" variant="outline" className={cn("w-full justify-start text-left font-normal", !otherData.dateFrom && "text-muted-foreground")}><CalendarIcon className="mr-2 h-4 w-4" />{otherData.dateFrom ? format(otherData.dateFrom, "PPP", { locale: es }) : "Selecciona una fecha"}</Button></PopoverTrigger>
                  <PopoverContent className="w-auto p-0" align="start"><Calendar mode="single" selected={otherData.dateFrom} onSelect={(date) => setOtherData({ ...otherData, dateFrom: date })} disabled={(date) => date < startOfToday} initialFocus className={cn("p-3 pointer-events-auto")} locale={es} /></PopoverContent></Popover>
                </div>
                
                {/* Fecha Hasta */}
                <div className="space-y-2">
                  <Label htmlFor="dateTo">Fecha Hasta</Label>
                  <Popover><PopoverTrigger asChild><Button id="dateTo" variant="outline" className={cn("w-full justify-start text-left font-normal", !otherData.dateTo && "text-muted-foreground")}><CalendarIcon className="mr-2 h-4 w-4" />{otherData.dateTo ? format(otherData.dateTo, "PPP", { locale: es }) : "Selecciona una fecha"}</Button></PopoverTrigger>
                  <PopoverContent className="w-auto p-0" align="start"><Calendar mode="single" selected={otherData.dateTo} onSelect={(date) => setOtherData({ ...otherData, dateTo: date })} disabled={(date) => date < startOfToday} initialFocus className={cn("p-3 pointer-events-auto")} locale={es} /></PopoverContent></Popover>
                </div>
                
                <div className="space-y-2"><Label htmlFor="phone">Número</Label><Input id="phone" value={otherData.phone} onChange={handleOtherDataChange} placeholder="Ej: +506 2222-2222"/></div>
                <div className="space-y-2"><Label htmlFor="web">Web (URL)</Label><Input id="web" value={otherData.web} onChange={handleOtherDataChange} placeholder="Ej: https://sanjose.com"/></div>
                <div className="space-y-2"><Label htmlFor="email">Contacto (correo)</Label><Input id="email" type="email" value={otherData.email} onChange={handleOtherDataChange} placeholder="Ej: info@sanjose.com"/></div>
                <div className="hidden md:block"></div> 
              </div>
            </div>

            {/* Descripción */}
            <div className="bg-card rounded-lg border border-border p-6 space-y-4">
              <h2 className="text-xl font-semibold mb-4">Descripción</h2>
              <div className="space-y-2"><Label htmlFor="description">Acerca de</Label><Textarea id="description" value={formData.description} onChange={handleFormChange} placeholder="Describe el contenido..." rows={6}/></div>
            </div>

            {/* ⭐️ IMÁGENES: Usa el nuevo componente y estado */}
            <div className="bg-card rounded-lg border border-border p-6 space-y-4">
              <div className="flex items-center justify-between mb-4">
                <h2 className="text-xl font-semibold">Imágenes y Videos</h2>
              </div>
              <ImageUpload
                newFiles={newFiles} // Le pasamos el array de Files
                onNewFilesChange={(files) => setNewFiles(files)} // Le pasamos el setter
                existingImages={[]} // No hay imágenes existentes al crear
                onExistingImageDelete={() => {}} // No hay delete al crear
              />
              <p className="text-xs text-muted-foreground">
                Sube las imágenes y videos que acompañarán el contenido.
              </p>
            </div>

            {/* Notas */}
            <div className="bg-card rounded-lg border border-border p-6 space-y-4">
              <h2 className="text-xl font-semibold mb-4">Notas</h2>
              <div className="space-y-2"><Label htmlFor="notes">Notas adicionales</Label><Textarea id="notes" value={formData.notes} onChange={handleFormChange} placeholder="Agrega notas o comentarios sobre este contenido..." rows={4}/></div>
            </div>

            <button type="submit" className="hidden" />
          </form>
        </div>
      </main>
    </div>
  );
};

export default AddContent