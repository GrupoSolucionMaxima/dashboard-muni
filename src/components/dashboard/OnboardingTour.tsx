import { useState, useEffect } from "react";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { X } from "lucide-react";

export interface OnboardingStep {
  target: string;
  title: string;
  description: string;
  position?: "top" | "bottom" | "left" | "right";
  openSidebar?: boolean;
}

interface OnboardingTourProps {
  steps: OnboardingStep[];
  onComplete: () => void;
  onOpenSidebar?: () => void;
  onCloseSidebar?: () => void;
}

const OnboardingTour = ({ steps, onComplete, onOpenSidebar, onCloseSidebar }: OnboardingTourProps) => {
  const [currentStep, setCurrentStep] = useState(0);
  const [targetRect, setTargetRect] = useState<DOMRect | null>(null);

  useEffect(() => {
    const updateTargetPosition = () => {
      const currentStepData = steps[currentStep];
      
      // Abrir o cerrar sidebar según sea necesario
      if (currentStepData.openSidebar && onOpenSidebar) {
        onOpenSidebar();
        // Esperar a que el sidebar se abra antes de buscar el elemento
        setTimeout(() => {
          const targetElement = document.querySelector(currentStepData.target);
          if (targetElement) {
            setTargetRect(targetElement.getBoundingClientRect());
            targetElement.scrollIntoView({ behavior: "smooth", block: "center" });
          }
        }, 350); // Esperar la animación del sidebar
      } else {
        if (!currentStepData.openSidebar && onCloseSidebar) {
          onCloseSidebar();
        }
        const targetElement = document.querySelector(currentStepData.target);
        if (targetElement) {
          setTargetRect(targetElement.getBoundingClientRect());
          targetElement.scrollIntoView({ behavior: "smooth", block: "center" });
        }
      }
    };

    updateTargetPosition();
    window.addEventListener("resize", updateTargetPosition);
    window.addEventListener("scroll", updateTargetPosition);

    return () => {
      window.removeEventListener("resize", updateTargetPosition);
      window.removeEventListener("scroll", updateTargetPosition);
    };
  }, [currentStep, steps, onOpenSidebar, onCloseSidebar]);

  const handleNext = () => {
    if (currentStep < steps.length - 1) {
      setCurrentStep(currentStep + 1);
    } else {
      onComplete();
    }
  };

  const handlePrevious = () => {
    if (currentStep > 0) {
      setCurrentStep(currentStep - 1);
    }
  };

  const handleSkip = () => {
    onComplete();
  };

  const getCardPosition = () => {
    if (!targetRect) {
      // Si no hay targetRect, centrar la tarjeta
      return {
        top: "50%",
        left: "50%",
        transform: "translate(-50%, -50%)",
      };
    }

    const position = steps[currentStep].position || "bottom";
    const padding = 20;
    const cardHeight = 300; // Altura aproximada de la tarjeta

    switch (position) {
      case "top":
        return {
          top: `${Math.max(padding, targetRect.top - cardHeight - padding)}px`,
          left: `${Math.max(padding, Math.min(targetRect.left, window.innerWidth - 320 - padding))}px`,
        };
      case "bottom":
        return {
          top: `${Math.min(window.innerHeight - cardHeight - padding, targetRect.bottom + padding)}px`,
          left: `${Math.max(padding, Math.min(targetRect.left, window.innerWidth - 320 - padding))}px`,
        };
      case "left":
        return {
          top: `${Math.max(padding, Math.min(targetRect.top, window.innerHeight - cardHeight - padding))}px`,
          left: `${Math.max(padding, targetRect.left - 340)}px`,
        };
      case "right":
        return {
          top: `${Math.max(padding, Math.min(targetRect.top, window.innerHeight - cardHeight - padding))}px`,
          left: `${Math.min(window.innerWidth - 320 - padding, targetRect.right + padding)}px`,
        };
      default:
        return {
          top: `${Math.min(window.innerHeight - cardHeight - padding, targetRect.bottom + padding)}px`,
          left: `${Math.max(padding, Math.min(targetRect.left, window.innerWidth - 320 - padding))}px`,
        };
    }
  };

  return (
    <div className="fixed inset-0 z-[100]">
      {/* Overlay */}
      <div className="absolute inset-0 bg-black/70 animate-fade-in" />

      {/* Spotlight */}
      {targetRect && (
        <div
          className="absolute pointer-events-none animate-fade-in"
          style={{
            top: `${targetRect.top - 4}px`,
            left: `${targetRect.left - 4}px`,
            width: `${targetRect.width + 8}px`,
            height: `${targetRect.height + 8}px`,
            boxShadow: "0 0 0 4px hsl(var(--primary)), 0 0 0 9999px rgba(0, 0, 0, 0.7)",
            borderRadius: "8px",
            transition: "all 0.3s ease-in-out",
          }}
        />
      )}

      {/* Info Card - Siempre visible */}
      <Card
        className="fixed w-80 animate-scale-in z-[101]"
        style={getCardPosition()}
      >
        <CardHeader className="relative pb-3">
          <Button
            variant="ghost"
            size="icon"
            className="absolute top-2 right-2 h-6 w-6"
            onClick={handleSkip}
          >
            <X className="h-4 w-4" />
          </Button>
          <CardTitle className="text-lg pr-8">{steps[currentStep]?.title || "Cargando..."}</CardTitle>
        </CardHeader>
        <CardContent className="space-y-4">
          <p className="text-sm text-muted-foreground">
            {steps[currentStep]?.description || "Cargando descripción..."}
          </p>

          <div className="flex items-center justify-between text-xs text-muted-foreground">
            <span>
              Paso {currentStep + 1} de {steps.length}
            </span>
          </div>

          <div className="flex gap-2">
            <Button
              variant="outline"
              size="sm"
              onClick={handlePrevious}
              disabled={currentStep === 0}
              className="flex-1"
            >
              Anterior
            </Button>
            <Button size="sm" onClick={handleNext} className="flex-1">
              {currentStep === steps.length - 1 ? "Finalizar" : "Siguiente"}
            </Button>
          </div>

          <Button
            variant="ghost"
            size="sm"
            onClick={handleSkip}
            className="w-full text-xs"
          >
            Saltar tutorial
          </Button>
        </CardContent>
      </Card>
    </div>
  );
};

export default OnboardingTour;
