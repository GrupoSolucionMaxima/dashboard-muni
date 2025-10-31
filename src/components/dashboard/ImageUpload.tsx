// src/components/dashboard/ImageUpload.tsx - CÓDIGO FINAL Y COMPLETO

import { useState, useRef, useEffect, useMemo } from "react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { ImageIcon, X, Video } from "lucide-react"; 

// === CONFIGURACIÓN ===
const API_BASE = "https://msj.gruponbf-testlab.com";
const BASE_URL = API_BASE.replace(/\/+$/, "") + "/storage/"; 

interface ExistingImage {
    id: number;
    path: string; 
}

interface ImageUploadProps {
    existingImages: ExistingImage[]; 
    newFiles: File[]; 
    onNewFilesChange: (files: File[]) => void; 
    onExistingImageDelete: (imageId: number) => void;
    allowMultiple?: boolean;
}

const getImageSource = (item: File | ExistingImage): string => {
    if (item instanceof File) {
        try { return URL.createObjectURL(item); } 
        catch (e) { return ""; }
    } else {
        const path = item.path.replace(/^\/+/, ""); 
        return `${BASE_URL}${path}`;
    }
};

const getContentType = (item: File | ExistingImage): string => {
    if (item instanceof File) {
        return item.type;
    }
    const path = item.path.toLowerCase();
    if (path.endsWith('.mp4') || path.endsWith('.mov')) {
        return 'video/';
    }
    return 'image/';
};


const ImageUpload = ({ 
    existingImages, 
    newFiles,       
    onNewFilesChange, 
    onExistingImageDelete, 
    allowMultiple = true 
}: ImageUploadProps) => {
  
  // BLINDAJE: Usamos variables intermedias que siempre son arrays
  const finalExistingImages = existingImages || [];
  const finalNewFiles = newFiles || []; 

  const [isDragging, setIsDragging] = useState(false);
  const fileInputRef = useRef<HTMLInputElement>(null);

  const allImages = useMemo(() => [
    ...finalExistingImages,
    ...finalNewFiles,
  ], [finalExistingImages, finalNewFiles]);

  // Limpieza de URLs
  useEffect(() => {
    return () => {
      finalNewFiles.forEach(file => {
          try {
             URL.revokeObjectURL(getImageSource(file));
          } catch (e) { }
      });
    };
  }, [finalNewFiles]); 

  // Handlers de Drag and Drop (sin cambios significativos)
  const handleDragOver = (e: React.DragEvent) => {
    e.preventDefault();
    setIsDragging(true);
  };

  const handleDragLeave = () => {
    setIsDragging(false);
  };

  const handleDrop = (e: React.DragEvent) => {
    e.preventDefault();
    setIsDragging(false);
    
    const files = Array.from(e.dataTransfer.files);
    handleFiles(files);
  };

  // Lógica de manejo de archivos
  const handleFiles = (files: File[]) => {
    let finalFiles = files;

    if (!onNewFilesChange) {
        console.error("onNewFilesChange prop no fue pasada."); 
        return; 
    }
    
    if (!allowMultiple) {
        finalFiles = files.slice(-1); 
        onNewFilesChange(finalFiles); 
    } else {
        // Concatenamos los archivos existentes con los nuevos
        onNewFilesChange([...finalNewFiles, ...finalFiles]); 
    }
  };

  const handleFileSelect = (e: React.ChangeEvent<HTMLInputElement>) => {
    if (e.target.files) {
        handleFiles(Array.from(e.target.files));
        e.target.value = ''; 
    }
  };

  const handleRemove = (index: number) => {
    const itemToRemove = allImages[index];
    
    if (itemToRemove instanceof File) {
        // Es un archivo nuevo (local)
        const newFileIndex = index - finalExistingImages.length;
        
        URL.revokeObjectURL(getImageSource(itemToRemove)); 
        
        if (onNewFilesChange) {
            onNewFilesChange(finalNewFiles.filter((_, i) => i !== newFileIndex));
        }
        
    } else {
        // Es una imagen existente (servidor)
        onExistingImageDelete(itemToRemove.id);
    }
  };

  return (
    <div className="grid md:grid-cols-2 gap-0 rounded-lg overflow-hidden border border-border">
      {/* Left side - Drop zone */}
      <div
        onDragOver={handleDragOver}
        onDragLeave={handleDragLeave}
        onDrop={handleDrop}
        className={`
          relative min-h-[400px] p-8 flex items-center justify-center
          bg-gradient-to-br from-cyan-500/20 via-purple-500/20 to-pink-500/20
          transition-all duration-300
          ${isDragging ? 'border-4 border-dashed border-cyan-500' : ''}
        `}
      >
        <div className="text-center z-10">
          <div className="border-4 border-dashed border-white/40 rounded-lg p-12 backdrop-blur-sm">
            <p className="text-2xl font-medium text-foreground/80">
              Suelta {allowMultiple ? "Archivos" : "Archivo"} Aquí
            </p>
          </div>
        </div>
         <div className="absolute bottom-4 left-4">
          <svg width="120" height="100" viewBox="0 0 120 100" className="opacity-80">
            <ellipse cx="20" cy="85" rx="8" ry="12" fill="#2d5a3d"/>
            <ellipse cx="100" cy="85" rx="8" ry="12" fill="#2d5a3d"/>
            <ellipse cx="110" cy="90" rx="6" ry="10" fill="#2d5a3d"/>
            <rect x="40" y="50" width="40" height="40" fill="#e8a74e" rx="2"/>
            <rect x="42" y="55" width="8" height="8" fill="#fff" opacity="0.8"/>
            <rect x="52" y="55" width="8" height="8" fill="#fff" opacity="0.8"/>
            <rect x="62" y="55" width="8" height="8" fill="#fff" opacity="0.8"/>
            <rect x="72" y="55" width="6" height="6" fill="#fff" opacity="0.8"/>
            <rect x="42" y="66" width="8" height="8" fill="#fff" opacity="0.8"/>
            <rect x="52" y="66" width="8" height="8" fill="#fff" opacity="0.8"/>
            <rect x="62" y="66" width="8" height="8" fill="#fff" opacity="0.8"/>
            <rect x="42" y="77" width="8" height="8" fill="#fff" opacity="0.8"/>
            <rect x="52" y="77" width="8" height="8" fill="#fff" opacity="0.8"/>
            <rect x="62" y="77" width="8" height="8" fill="#fff" opacity="0.8"/>
            <line x1="35" y1="90" x2="35" y2="60" stroke="#d4752e" strokeWidth="2"/>
            <line x1="32" y1="90" x2="32" y2="60" stroke="#d4752e" strokeWidth="2"/>
            <line x1="32" y1="85" x2="35" y2="85" stroke="#d4752e" strokeWidth="2"/>
            <line x1="32" y1="75" x2="35" y2="75" stroke="#d4752e" strokeWidth="2"/>
            <line x1="32" y1="65" x2="35" y2="65" stroke="#d4752e" strokeWidth="2"/>
          </svg>
        </div>
      </div>

      {/* Right side - Options */}
      <div className="bg-muted p-8 flex flex-col items-center justify-center gap-6">
        <Button
          type="button"
          onClick={() => fileInputRef.current?.click()}
          className="gap-2 bg-background hover:bg-background/80 text-foreground border border-border"
          size="lg"
        >
          <ImageIcon className="w-5 h-5" />
          Elija Foto/video
        </Button>

        <input
          ref={fileInputRef}
          type="file"
          accept="image/*,video/mp4,video/quicktime" 
          multiple={allowMultiple}
          onChange={handleFileSelect}
          className="hidden"
        />
      </div>

      {/* Preview files */}
      {allImages.length > 0 && (
        <div className="col-span-2 p-4 bg-card border-t border-border">
          <h3 className="text-sm font-medium mb-3">
            {allowMultiple ? `Archivos cargados (${allImages.length})` : "Archivo cargado"}
          </h3>
          <div className="grid grid-cols-4 gap-3">
            {allImages.map((item, index) => {
              const src = getImageSource(item);
              const isVideo = getContentType(item).startsWith('video/');
              const name = item instanceof File ? item.name : item.path.split('/').pop();
              
              const key = item instanceof File ? `new-${item.name}-${index}` : `existing-${item.id}`;
              
              return (
                <div key={key} className="relative group aspect-square">
                  
                  {isVideo ? (
                      <div className="w-full h-full flex flex-col items-center justify-center bg-gray-900 rounded-lg border border-border text-white text-xs p-2 text-center overflow-hidden">
                          <Video className="w-8 h-8 mb-2" />
                          <span className="truncate">{name}</span>
                      </div>
                  ) : (
                      <img
                          src={src}
                          alt={`Preview ${index + 1}`}
                          className="w-full h-full object-cover rounded-lg border border-border"
                      />
                  )}
                  
                  <button
                    type="button"
                    onClick={() => handleRemove(index)}
                    className="absolute top-1 right-1 p-1 bg-destructive text-destructive-foreground rounded-full opacity-0 group-hover:opacity-100 transition-opacity"
                  >
                    <X className="w-4 h-4" />
                  </button>
                  
                  <span className="absolute bottom-1 left-1 px-2 py-0.5 text-[10px] bg-black/50 text-white rounded">
                      {item instanceof File ? 'Nuevo' : 'Existente'}
                  </span>
                  
                </div>
              )})}
          </div>
        </div>
      )}
    </div>
  );
};

export default ImageUpload