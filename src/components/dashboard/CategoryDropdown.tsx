// src/components/dashboard/CategoryDropdown.tsx

import { ChevronDown } from "lucide-react";
import { Button } from "@/components/ui/button";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import React, { useMemo } from "react";

interface CategoryDropdownProps {
  selectedCategory: string;
  onSelectCategory: (category: string) => void;
  // Añadimos el prop 'categories' que recibe la lista de strings del Dashboard
  categories: string[]; 
}

const CategoryDropdown: React.FC<CategoryDropdownProps> = ({ 
    selectedCategory, 
    onSelectCategory, 
    categories: propCategories // Renombramos para evitar conflicto
}) => {
  
  // 1. Prepara la lista completa de categorías para el Dropdown
  // Incluimos la opción "all" y luego mapeamos las categorías pasadas por prop
  const allDropdownItems = useMemo(() => {
    const list = [
        { id: "all", label: "Todas las categorías" }
    ];
    propCategories.forEach(cat => {
        list.push({ id: cat, label: cat });
    });
    return list;
  }, [propCategories]);

  // 2. Encuentra la categoría actualmente seleccionada para el texto del botón
  const currentCategory = allDropdownItems.find((c) => c.id === selectedCategory);

  return (
    <DropdownMenu>
      <DropdownMenuTrigger asChild>
        <Button variant="ghost" className="gap-2">
          {/* Muestra el label de la categoría seleccionada, o el valor por defecto si no se encuentra */}
          {currentCategory?.label || "Todas las categorías"}
          <ChevronDown className="w-4 h-4" />
        </Button>
      </DropdownMenuTrigger>
      <DropdownMenuContent align="start" className="w-56">
        {/* Mapea la lista completa (incluyendo "all") para los items del menú */}
        {allDropdownItems.map((category) => (
          <DropdownMenuItem
            key={category.id}
            onClick={() => onSelectCategory(category.id)}
            // Opcional: puedes aplicar un estilo diferente al seleccionado si quieres
            className={selectedCategory === category.id ? "font-semibold bg-accent" : ""}
          >
            {category.label}
          </DropdownMenuItem>
        ))}
      </DropdownMenuContent>
    </DropdownMenu>
  );
};

export default CategoryDropdown