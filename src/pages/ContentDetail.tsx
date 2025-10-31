import { useState, useEffect } from "react";
import { useParams, useNavigate } from "react-router-dom";
import { format } from "date-fns";
import { es } from "date-fns/locale";
import { CalendarIcon } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Calendar } from "@/components/ui/calendar";
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover";
import { Badge } from "@/components/ui/badge";
import { ArrowLeft, Edit } from "lucide-react";
import { cn } from "@/lib/utils";
import { useToast } from "@/hooks/use-toast";
import DashboardHeader from "@/components/dashboard/DashboardHeader";
import DashboardSidebar from "@/components/dashboard/DashboardSidebar";
import ImageUpload from "@/components/dashboard/ImageUpload";

const ContentDetail = () => {
  const { id } = useParams();
  const navigate = useNavigate();
  const { toast } = useToast();
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const [isEditing, setIsEditing] = useState<string | null>(null);

  const [images, setImages] = useState<string[]>([]);
  const [publishDate, setPublishDate] = useState<Date>(new Date());
  
  const [content, setContent] = useState({
    title: "",
    address: "",
    description: "",
    location: "",
    notes: "",
  });

  useEffect(() => {
    // Load content from localStorage
    const storedContent = JSON.parse(localStorage.getItem("content") || "[]");
    const currentContent = storedContent.find((item: any) => item.id === id);
    
    if (currentContent) {
      setContent({
        title: currentContent.title,
        address: currentContent.address || "",
        description: currentContent.description || "",
        location: currentContent.location || "",
        notes: currentContent.notes || "",
      });
      
      if (currentContent.publishDate) {
        setPublishDate(new Date(currentContent.publishDate));
      }
    }

    // Load images
    const contentImages = JSON.parse(localStorage.getItem("contentImages") || "{}");
    if (contentImages[id || ""]) {
      setImages(contentImages[id || ""]);
    }
  }, [id]);

  // Calculate status based on publish date
  const isToday = format(publishDate, 'yyyy-MM-dd') === format(new Date(), 'yyyy-MM-dd');
  const status = isToday ? "finished" : "queue";

  const handleEdit = (field: string) => {
    setIsEditing(field);
  };

  const handleSave = () => {
    if (!id) return;

    // Save to localStorage
    const storedContent = JSON.parse(localStorage.getItem("content") || "[]");
    const updatedContent = storedContent.map((item: any) => {
      if (item.id === id) {
        return {
          ...item,
          ...content,
          publishDate: format(publishDate, 'yyyy-MM-dd'),
          status: isToday ? "finished" : "queue",
        };
      }
      return item;
    });

    localStorage.setItem("content", JSON.stringify(updatedContent));

    // Save images
    const contentImages = JSON.parse(localStorage.getItem("contentImages") || "{}");
    contentImages[id] = images;
    localStorage.setItem("contentImages", JSON.stringify(contentImages));

    setIsEditing(null);

    toast({
      title: "Guardado",
      description: "Los cambios han sido guardados exitosamente",
    });
  };

  return (
    <div className="min-h-screen bg-background">
      <DashboardHeader onMenuClick={() => setSidebarOpen(!sidebarOpen)} />
      <DashboardSidebar isOpen={sidebarOpen} onClose={() => setSidebarOpen(false)} />
      
      <main className="pt-16 px-4 md:px-8 lg:px-12 pb-8">
        <div className="max-w-4xl mx-auto">
          <Button
            variant="ghost"
            className="gap-2 mb-6"
            onClick={() => navigate("/dashboard")}
          >
            <ArrowLeft className="w-4 h-4" />
            Volver
          </Button>

          <div className="space-y-6">
            {/* Status Badge */}
            <div className="flex items-center gap-2">
              <Badge variant={status === "finished" ? "default" : "secondary"}>
                {status === "finished" ? "Finalizado" : "En cola"}
              </Badge>
              <span className="text-sm text-muted-foreground">
                Se publicará: {format(publishDate, "PPP", { locale: es })}
              </span>
            </div>

            {/* Title Section */}
            <div className="bg-card rounded-lg border border-border p-6">
              <div className="flex items-start justify-between mb-4">
                <h2 className="text-xl font-semibold">Título</h2>
                <Button
                  size="sm"
                  variant="outline"
                  className="gap-2"
                  onClick={() => isEditing === "title" ? handleSave() : handleEdit("title")}
                >
                  <Edit className="w-4 h-4" />
                  {isEditing === "title" ? "Guardar" : "Editar"}
                </Button>
              </div>
              {isEditing === "title" ? (
                <Input
                  value={content.title}
                  onChange={(e) => setContent({ ...content, title: e.target.value })}
                />
              ) : (
                <p className="text-lg">{content.title}</p>
              )}
            </div>

            {/* Address Section */}
            <div className="bg-card rounded-lg border border-border p-6">
              <div className="flex items-start justify-between mb-4">
                <h2 className="text-xl font-semibold">Dirección básica</h2>
                <Button
                  size="sm"
                  variant="outline"
                  className="gap-2"
                  onClick={() => isEditing === "address" ? handleSave() : handleEdit("address")}
                >
                  <Edit className="w-4 h-4" />
                  {isEditing === "address" ? "Guardar" : "Editar"}
                </Button>
              </div>
              {isEditing === "address" ? (
                <Input
                  value={content.address}
                  onChange={(e) => setContent({ ...content, address: e.target.value })}
                />
              ) : (
                <p>{content.address}</p>
              )}
            </div>

            {/* Publish Date Section */}
            <div className="bg-card rounded-lg border border-border p-6">
              <div className="flex items-start justify-between mb-4">
                <h2 className="text-xl font-semibold">Fecha de publicación</h2>
                <Button
                  size="sm"
                  variant="outline"
                  className="gap-2"
                  onClick={() => isEditing === "publishDate" ? handleSave() : handleEdit("publishDate")}
                >
                  <Edit className="w-4 h-4" />
                  {isEditing === "publishDate" ? "Guardar" : "Editar"}
                </Button>
              </div>
              {isEditing === "publishDate" ? (
                <Popover>
                  <PopoverTrigger asChild>
                    <Button
                      variant="outline"
                      className={cn(
                        "w-full justify-start text-left font-normal",
                        !publishDate && "text-muted-foreground"
                      )}
                    >
                      <CalendarIcon className="mr-2 h-4 w-4" />
                      {publishDate ? format(publishDate, "PPP", { locale: es }) : "Selecciona una fecha"}
                    </Button>
                  </PopoverTrigger>
                  <PopoverContent className="w-auto p-0" align="start">
                    <Calendar
                      mode="single"
                      selected={publishDate}
                      onSelect={(date) => date && setPublishDate(date)}
                      disabled={(date) => date < new Date(new Date().setHours(0, 0, 0, 0))}
                      initialFocus
                      className={cn("p-3 pointer-events-auto")}
                      locale={es}
                    />
                  </PopoverContent>
                </Popover>
              ) : (
                <p>{format(publishDate, "PPP", { locale: es })}</p>
              )}
            </div>

            {/* About Section */}
            <div className="bg-card rounded-lg border border-border p-6">
              <div className="flex items-start justify-between mb-4">
                <h2 className="text-xl font-semibold">Acerca de</h2>
                <Button
                  size="sm"
                  variant="outline"
                  className="gap-2"
                  onClick={() => isEditing === "description" ? handleSave() : handleEdit("description")}
                >
                  <Edit className="w-4 h-4" />
                  {isEditing === "description" ? "Guardar" : "Editar"}
                </Button>
              </div>
              {isEditing === "description" ? (
                <Textarea
                  value={content.description}
                  onChange={(e) => setContent({ ...content, description: e.target.value })}
                  rows={4}
                />
              ) : (
                <p>{content.description}</p>
              )}
            </div>

            {/* Location Section */}
            <div className="bg-card rounded-lg border border-border p-6">
              <div className="flex items-start justify-between mb-4">
                <h2 className="text-xl font-semibold">Geolocalización</h2>
                <Button
                  size="sm"
                  variant="outline"
                  className="gap-2"
                  onClick={() => isEditing === "location" ? handleSave() : handleEdit("location")}
                >
                  <Edit className="w-4 h-4" />
                  {isEditing === "location" ? "Guardar" : "Editar"}
                </Button>
              </div>
              {isEditing === "location" ? (
                <Input
                  value={content.location}
                  onChange={(e) => setContent({ ...content, location: e.target.value })}
                  placeholder="URL de Google Maps"
                />
              ) : content.location ? (
                <a
                  href={content.location}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="text-primary hover:underline"
                >
                  Ver en Google Maps
                </a>
              ) : (
                <p className="text-muted-foreground">No se ha configurado una ubicación</p>
              )}
            </div>

            {/* Images Section */}
            <div className="bg-card rounded-lg border border-border p-6">
              <div className="flex items-start justify-between mb-4">
                <h2 className="text-xl font-semibold">Imágenes y Videos</h2>
                <Button
                  size="sm"
                  variant="outline"
                  className="gap-2"
                  onClick={() => isEditing === "images" ? handleSave() : handleEdit("images")}
                >
                  <Edit className="w-4 h-4" />
                  {isEditing === "images" ? "Guardar" : "Editar"}
                </Button>
              </div>
              {isEditing === "images" ? (
                <ImageUpload images={images} onChange={setImages} />
              ) : (
                <div>
                  {images.length > 0 ? (
                    <div className="grid grid-cols-3 gap-3">
                      {images.map((image, index) => (
                        <img
                          key={index}
                          src={image}
                          alt={`${content.title} ${index + 1}`}
                          className="w-full aspect-square object-cover rounded-lg border border-border"
                        />
                      ))}
                    </div>
                  ) : (
                    <p className="text-muted-foreground">No hay imágenes cargadas</p>
                  )}
                </div>
              )}
            </div>

            {/* Notes Section */}
            <div className="bg-card rounded-lg border border-border p-6">
              <div className="flex items-start justify-between mb-4">
                <h2 className="text-xl font-semibold">Notas</h2>
                <Button
                  size="sm"
                  variant="outline"
                  className="gap-2"
                  onClick={() => isEditing === "notes" ? handleSave() : handleEdit("notes")}
                >
                  <Edit className="w-4 h-4" />
                  {isEditing === "notes" ? "Guardar" : "Editar"}
                </Button>
              </div>
              {isEditing === "notes" ? (
                <Textarea
                  value={content.notes}
                  onChange={(e) => setContent({ ...content, notes: e.target.value })}
                  rows={3}
                  placeholder="Agrega notas sobre este contenido..."
                />
              ) : (
                <p className={content.notes ? "" : "text-muted-foreground"}>
                  {content.notes || "Sin notas"}
                </p>
              )}
            </div>
          </div>
        </div>
      </main>
    </div>
  );
};

export default ContentDetail;
